import { Injectable, UnauthorizedException } from '@nestjs/common';
import { UsersService } from '../../users/services/users.service';
import * as bcrypt from 'bcryptjs';
import { JwtService } from '@nestjs/jwt';
import { OAuth2Client } from 'google-auth-library';

@Injectable()
export class AuthService {
  private googleClient = new OAuth2Client(process.env.GOOGLE_CLIENT_ID);

  constructor(
  private readonly usersService: UsersService,
  private readonly jwtService: JwtService,
) {}

  async register(name: string, email: string, password: string) {
    const existingUser = await this.usersService.findByEmail(email);
    if (existingUser) throw new UnauthorizedException('Email already exists');

    const hashed = await bcrypt.hash(password, 10);

    const user = await this.usersService.create({
      name,
      email,
      password: hashed,
    });

    return this.generateToken(user);
  }

  async login(email: string, password: string) {
    const user = await this.usersService.findByEmail(email);
    if (!user) throw new UnauthorizedException('Invalid credentials');

    const match = await bcrypt.compare(password, user.password);
    if (!match) throw new UnauthorizedException('Invalid credentials');

    return this.generateToken(user);
  }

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

  private generateToken(user: any) {
    const payload = { sub: user._id, email: user.email };
    return {
      user_access_token: this.jwtService.sign(payload),
      id: user._id?.toString?.() ?? user._id,
      name: user.name,
      email: user.email,
    };
  }
}
