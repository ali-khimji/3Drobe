import { Injectable, UnauthorizedException } from '@nestjs/common';
import { UsersService } from '../users/users.service';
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
      });
    }

    return this.generateToken(user);
  }

  private generateToken(user: any) {
  const payload = { sub: user._id, email: user.email };

  // Convert mongoose document → plain object
  const userObj = user.toObject ? user.toObject() : user;

  // Remove hashed password
  delete userObj.password;

  return {
    access_token: this.jwtService.sign(payload),
    user: userObj,
  };
}

}
