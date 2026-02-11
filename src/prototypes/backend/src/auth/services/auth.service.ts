import { Injectable, UnauthorizedException, BadRequestException } from '@nestjs/common';
import { UsersService } from '../../users/services/users.service';
import * as bcrypt from 'bcryptjs';
import { JwtService } from '@nestjs/jwt';
import { OAuth2Client } from 'google-auth-library';
import * as crypto from 'crypto';
import { createPublicKey } from 'crypto';
import * as jwt from 'jsonwebtoken';
import { EmailService } from '../../config/email.service';

@Injectable()
export class AuthService {
  private googleClient = new OAuth2Client();

  constructor(
    private readonly usersService: UsersService,
    private readonly jwtService: JwtService,
    private readonly emailService: EmailService,
  ) {}

  // -----------------------------------
  // REGISTER + EMAIL VERIFICATION
  // -----------------------------------
  async register(name: string, email: string, password: string, role: 'customer' | 'tailor' = 'customer') {
    const existingUser = await this.usersService.findByEmail(email);
    if (existingUser) throw new UnauthorizedException('Email already exists');

    const hashed = await bcrypt.hash(password, 10);

    const verificationToken = crypto.randomBytes(40).toString('hex');

    const isTailor = role === 'tailor';

    const user = await this.usersService.create({
      name,
      email,
      password: hashed,
      role,
      isEmailVerified: false,
      accountStatus: isTailor ? 'pending' : 'active',
      emailVerificationToken: verificationToken,
      emailVerificationTokenExpires: new Date(Date.now() + 1000 * 60 * 60 * 24),
    });

    await this.emailService.sendVerificationEmail(user.email, verificationToken);

    if (isTailor) {
      return {
        message: 'Registration successful! Please verify your email. Your tailor account will be reviewed by an admin before you can log in.',
        requiresApproval: true,
      };
    }

    // Generate JWT token with refresh token for mobile app (customers only)
    const tokens = await this.generateToken(user, true);

    return {
      message: 'Registration successful! Please verify your email.',
      ...tokens,
    };
  }

  // -----------------------------------
  // VERIFY EMAIL
  // -----------------------------------
  async verifyEmail(token: string) {
    const user = await this.usersService.findByVerificationToken(token);

    if (!user) throw new BadRequestException('Invalid or expired verification token');

    user.isEmailVerified = true;
    user.emailVerificationToken = null;
    user.emailVerificationTokenExpires = null;
    await user.save();

    return { message: 'Email verified successfully!' };
  }

  // -----------------------------------
  // LOGIN (EMAIL + PASSWORD) WITH REMEMBER ME
  // -----------------------------------
  async login(email: string, password: string, rememberMe: boolean = false) {
    const user = await this.usersService.findByEmail(email);
    if (!user) throw new UnauthorizedException('Invalid credentials');

    const match = await bcrypt.compare(password, user.password);
    if (!match) throw new UnauthorizedException('Invalid credentials');

    if (!user.isEmailVerified) {
      throw new UnauthorizedException('Email not verified. Check your inbox.');
    }

    if (user.accountStatus === 'pending') {
      throw new UnauthorizedException('Your account is pending admin approval. You will receive an email once approved.');
    }

    if (user.accountStatus !== 'active') {
      throw new UnauthorizedException('Account is suspended or deleted');
    }

    // Update last login
    user.lastLogin = new Date();
    await user.save();

    return this.generateToken(user, rememberMe);
  }

  // -----------------------------------
  // GOOGLE LOGIN (WEB + MOBILE)
  // -----------------------------------
  async loginWithGoogle(idToken: string) {
    try {
      const ticket = await this.googleClient.verifyIdToken({
        idToken,
        audience: [
          process.env.GOOGLE_CLIENT_ID,
          process.env.GOOGLE_IOS_CLIENT_ID,
          process.env.GOOGLE_ANDROID_CLIENT_ID
        ].filter((id): id is string => !!id),
      });

      const payload = ticket.getPayload();
      if (!payload) throw new UnauthorizedException('Google login failed: No payload');
      if (!payload.email) throw new UnauthorizedException('Google login failed: No email in token');
      
      const { sub, email, name, picture } = payload;

      // First, try to find user by Google ID
      let user = await this.usersService.findByGoogleId(sub);

      if (!user) {
        // If no user with this Google ID, check if user exists with this email
        const existingUserByEmail = await this.usersService.findByEmail(email);
        
        if (existingUserByEmail) {
          // Link Google account to existing user
          user = await this.usersService.update(existingUserByEmail._id.toString(), {
            googleId: sub,
            avatarUrl: picture || existingUserByEmail.avatarUrl,
            isEmailVerified: true, // Google emails are verified
            lastLogin: new Date(),
          });
        } else {
          // Create new user
          user = await this.usersService.create({
            name,
            email,
            googleId: sub,
            avatarUrl: picture,
            isEmailVerified: true, // Google emails are verified
            lastLogin: new Date(),
          });
        }
      } else {
        // Update last login
        user.lastLogin = new Date();
        await user.save();
      }

      return this.generateToken(user);
    } catch (error) {
      throw new UnauthorizedException('Google login failed');
    }
  }

  // -----------------------------------
  // APPLE LOGIN (WEB + MOBILE)
  // -----------------------------------
  async loginWithApple(idToken: string, fullName?: string) {
    const appleClientId = process.env.APPLE_CLIENT_ID;
    if (!appleClientId) {
      throw new BadRequestException('Apple Sign In is not configured. Add APPLE_CLIENT_ID to .env to enable this feature.');
    }

    try {
      // Verify Apple identity token using Apple's public keys
      const { sub, email } = await this.verifyAppleToken(idToken, appleClientId);
      if (!email) throw new UnauthorizedException('Apple login failed: No email in token');

      const name = fullName || email.split('@')[0];

      // First, try to find user by Apple ID
      let user = await this.usersService.findByAppleId(sub);

      if (!user) {
        // If no user with this Apple ID, check if user exists with this email
        const existingUserByEmail = await this.usersService.findByEmail(email);

        if (existingUserByEmail) {
          // Link Apple account to existing user
          user = await this.usersService.update(existingUserByEmail._id.toString(), {
            appleId: sub,
            isEmailVerified: true,
            lastLogin: new Date(),
          });
        } else {
          // Create new user
          user = await this.usersService.create({
            name,
            email,
            appleId: sub,
            isEmailVerified: true,
            lastLogin: new Date(),
          });
        }
      } else {
        user.lastLogin = new Date();
        await user.save();
      }

      return this.generateToken(user);
    } catch (error) {
      if (error instanceof BadRequestException) throw error;
      throw new UnauthorizedException('Apple login failed');
    }
  }

  // -----------------------------------
  // VERIFY APPLE IDENTITY TOKEN
  // -----------------------------------
  private async verifyAppleToken(idToken: string, audience: string): Promise<{ sub: string; email: string }> {
    // Fetch Apple's public keys
    const response = await fetch('https://appleid.apple.com/auth/keys');
    const { keys } = await response.json();

    // Decode token header to find the matching key
    const tokenHeader = JSON.parse(
      Buffer.from(idToken.split('.')[0], 'base64url').toString(),
    );
    const appleKey = keys.find((k: any) => k.kid === tokenHeader.kid);
    if (!appleKey) throw new UnauthorizedException('Apple login failed: Signing key not found');

    // Create public key from Apple's JWK
    const publicKey = createPublicKey({ key: appleKey, format: 'jwk' });

    // Verify the JWT signature, issuer, and audience
    const decoded = jwt.verify(idToken, publicKey, {
      algorithms: ['RS256'],
      issuer: 'https://appleid.apple.com',
      audience,
    }) as any;

    return { sub: decoded.sub, email: decoded.email };
  }

  // -----------------------------------
  // JWT GENERATION WITH REFRESH TOKEN
  // -----------------------------------
  private async generateToken(user: any, rememberMe: boolean = false) {
    const payload = { 
      sub: user._id, 
      email: user.email,
      role: user.role,
    };

    const accessToken = this.jwtService.sign(payload, { expiresIn: '1h' });

    let refreshToken: string | null = null;
    let refreshTokenExpires: Date | null = null;

    // Generate refresh token if "remember me" is enabled
    if (rememberMe) {
      refreshToken = crypto.randomBytes(64).toString('hex');
      refreshTokenExpires = new Date(Date.now() + 180 * 24 * 60 * 60 * 1000); // 180 days

      // Store refresh token in database
      user.refreshToken = refreshToken;
      user.refreshTokenExpires = refreshTokenExpires;
      await user.save();
    }

    return {
      user_access_token: accessToken,
      refresh_token: refreshToken || undefined,
      id: user._id?.toString?.() ?? user._id,
      name: user.name,
      email: user.email,
      role: user.role,
    };
  }

  // -----------------------------------
  // REFRESH ACCESS TOKEN
  // -----------------------------------
  async refreshAccessToken(refreshToken: string) {
    const user = await this.usersService.findOne({
      refreshToken,
      refreshTokenExpires: { $gt: new Date() },
    });

    if (!user) {
      throw new UnauthorizedException('Invalid or expired refresh token');
    }

    // Generate new access token
    const payload = { 
      sub: user._id, 
      email: user.email,
      role: user.role,
    };

    const accessToken = this.jwtService.sign(payload, { expiresIn: '1h' });

    // Optionally rotate refresh token for extra security
    const newRefreshToken = crypto.randomBytes(64).toString('hex');
    const newRefreshTokenExpires = new Date(Date.now() + 180 * 24 * 60 * 60 * 1000);

    user.refreshToken = newRefreshToken;
    user.refreshTokenExpires = newRefreshTokenExpires;
    await user.save();

    return {
      user_access_token: accessToken,
      refresh_token: newRefreshToken,
    };
  }

  // -----------------------------------
  // LOGOUT (REVOKE REFRESH TOKEN)
  // -----------------------------------
  async logout(userId: string) {
    const user = await this.usersService.findById(userId);
    if (user) {
      user.refreshToken = null;
      user.refreshTokenExpires = null;
      await user.save();
    }
    return { message: 'Logged out successfully' };
  }

  // -----------------------------------
  // SEND TAILOR ACCOUNT EMAIL
  // -----------------------------------
  async sendTailorAccountEmail(email: string, password: string, adminName: string): Promise<boolean> {
    return this.emailService.sendTailorAccountEmail(email, password, adminName);
  }

  // -----------------------------------
  // REQUEST PASSWORD RESET
  // -----------------------------------
  async requestPasswordReset(email: string) {
    const user = await this.usersService.findByEmail(email);

    if (!user) {
      return { message: 'Password reset email sent if the account exists.' };
    }

    const resetToken = crypto.randomBytes(32).toString('hex');

    user.passwordResetToken = resetToken;
    user.passwordResetExpires = new Date(Date.now() + 1000 * 60 * 15);
    await user.save();

    await this.emailService.sendPasswordResetEmail(email, resetToken);

    return { message: 'Password reset email sent if the account exists.' };
  }

  // -----------------------------------
  // RESET PASSWORD
  // -----------------------------------
  async resetPassword(token: string, newPassword: string) {
    const user = await this.usersService.findOne({
      passwordResetToken: token,
    });

    if (
      !user ||
      !user.passwordResetExpires ||
      user.passwordResetExpires < new Date()
    ) {
      throw new BadRequestException('Invalid or expired token');
    }

    const hashed = await bcrypt.hash(newPassword, 10);

    user.password = hashed;
    user.passwordResetToken = null;
    user.passwordResetExpires = null;

    await user.save();

    return { message: 'Password has been reset successfully.' };
  }

  // -----------------------------------
  // CHANGE PASSWORD (AUTHENTICATED USER)
  // -----------------------------------
  async changePassword(userId: string, oldPassword: string, newPassword: string) {
    const user = await this.usersService.findById(userId);

    if (!user) {
      throw new UnauthorizedException('User not found');
    }

    // Check if user has a password (OAuth users might not have one)
    if (!user.password) {
      throw new BadRequestException('Cannot change password for OAuth-authenticated accounts');
    }

    // Verify old password
    const isPasswordValid = await bcrypt.compare(oldPassword, user.password);
    if (!isPasswordValid) {
      throw new UnauthorizedException('Current password is incorrect');
    }

    // Hash and save new password
    const hashed = await bcrypt.hash(newPassword, 10);
    user.password = hashed;
    await user.save();

    return { message: 'Password has been changed successfully.' };
  }
}

