import { Injectable, UnauthorizedException, BadRequestException } from '@nestjs/common';
import { UsersService } from '../../users/services/users.service';
import * as bcrypt from 'bcryptjs';
import { JwtService } from '@nestjs/jwt';
import { OAuth2Client } from 'google-auth-library';
import * as crypto from 'crypto';
import { sendVerificationEmail } from '../utils/email.util';
import { sendPasswordResetEmail } from '../utils/email-reset.util';

@Injectable()
export class AuthService {
  private googleClient = new OAuth2Client();

  constructor(
    private readonly usersService: UsersService,
    private readonly jwtService: JwtService,
  ) {}

  // -----------------------------------
  // REGISTER + EMAIL VERIFICATION
  // -----------------------------------
  async register(name: string, email: string, password: string) {
    const existingUser = await this.usersService.findByEmail(email);
    if (existingUser) throw new UnauthorizedException('Email already exists');

    const hashed = await bcrypt.hash(password, 10);

    const verificationToken = crypto.randomBytes(40).toString('hex');

    const user = await this.usersService.create({
      name,
      email,
      password: hashed,
      role: 'normal', // DEFAULT ROLE
      isEmailVerified: false,
      emailVerificationToken: verificationToken,
      emailVerificationTokenExpires: new Date(Date.now() + 1000 * 60 * 60 * 24),
    });

    await sendVerificationEmail(user.email, verificationToken);

    return {
      message: 'Registration successful! Please verify your email.',
      email: user.email,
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
  // LOGIN (EMAIL + PASSWORD)
  // -----------------------------------
  async login(email: string, password: string) {
    const user = await this.usersService.findByEmail(email);
    if (!user) throw new UnauthorizedException('Invalid credentials');

    const match = await bcrypt.compare(password, user.password);
    if (!match) throw new UnauthorizedException('Invalid credentials');

    if (!user.isEmailVerified) {
      throw new UnauthorizedException('Email not verified. Check your inbox.');
    }

    return this.generateToken(user);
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
          });
        } else {
          // Create new user
          user = await this.usersService.create({
            name,
            email,
            googleId: sub,
            avatarUrl: picture,
          });
        }
      }

      return this.generateToken(user);
    } catch (error) {
      throw new UnauthorizedException('Google login failed');
    }
  }

  // -----------------------------------
  // JWT GENERATION (NOW WITH ROLE INCLUDED)
  // -----------------------------------
  private generateToken(user: any) {
    const payload = { 
      sub: user._id, 
      email: user.email,
      role: user.role, // 🔥 Include role inside JWT token
    };

    return {
      user_access_token: this.jwtService.sign(payload),
      id: user._id?.toString?.() ?? user._id,
      name: user.name,
      email: user.email,
      role: user.role, // 🔥 Return role to frontend
    };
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

    await sendPasswordResetEmail(email, resetToken);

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
}
