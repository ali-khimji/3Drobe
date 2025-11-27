import { Injectable, UnauthorizedException, BadRequestException } from '@nestjs/common';
import { UsersService } from '../../users/services/users.service';
import * as bcrypt from 'bcryptjs';
import { JwtService } from '@nestjs/jwt';
import { OAuth2Client } from 'google-auth-library';
import * as crypto from 'crypto';
import { sendVerificationEmail } from '../utils/email.util';

@Injectable()
export class AuthService {
  private googleClient = new OAuth2Client(process.env.GOOGLE_CLIENT_ID);

  constructor(
    private readonly usersService: UsersService,
    private readonly jwtService: JwtService,
  ) {}

  // -----------------------------------
  // REGISTER (WITH EMAIL VERIFICATION)
  // -----------------------------------
  async register(name: string, email: string, password: string) {
    const existingUser = await this.usersService.findByEmail(email);
    if (existingUser) throw new UnauthorizedException('Email already exists');

    const hashed = await bcrypt.hash(password, 10);

    // Generate email verification token
    const verificationToken = crypto.randomBytes(40).toString('hex');

    const user = await this.usersService.create({
      name,
      email,
      password: hashed,
      isEmailVerified: false,
      emailVerificationToken: verificationToken,
      emailVerificationTokenExpires: new Date(Date.now() + 1000 * 60 * 60 * 24), // 24 hrs
    });

    // Send verification email
    await sendVerificationEmail(user.email, verificationToken);

    return {
      message: 'Registration successful! Please verify your email.',
      email: user.email,
    };
  }

  // --------------------------
  // VERIFY EMAIL HANDLER
  // --------------------------
  async verifyEmail(token: string) {
    const user = await this.usersService.findByVerificationToken(token);

    if (!user) {
      throw new BadRequestException('Invalid or expired verification token');
    }

    user.isEmailVerified = true;
    user.emailVerificationToken = null;
    user.emailVerificationTokenExpires = null;
    await user.save();

    return { message: 'Email verified successfully!' };
  }


  // --------------------------
  // LOGIN (BLOCK IF NOT VERIFIED)
  // --------------------------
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

  // --------------------------
  // GOOGLE LOGIN
  // --------------------------
  async loginWithGoogle(idToken: string) {
    const ticket = await this.googleClient.verifyIdToken({
      idToken,
      audience: process.env.GOOGLE_CLIENT_ID,
    });

    const payload = ticket.getPayload();
    if (!payload) throw new UnauthorizedException('Google login failed');

    const { sub, email, name, picture } = payload;

    let user = await this.usersService.findByGoogleId(sub);

    if (!user) {
      user = await this.usersService.create({
        name,
        email,
        googleId: sub,
        avatarUrl: picture,
        isEmailVerified: true, // Google users are always "verified"
      });
    }

    return this.generateToken(user);
  }

  // --------------------------
  // JWT GENERATION
  // --------------------------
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
