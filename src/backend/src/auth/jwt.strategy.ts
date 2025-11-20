import { Injectable } from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';
import { UsersService } from '../users/services/users.service';

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  constructor(private readonly usersService: UsersService) {
    console.log('🟦 JwtStrategy constructor START');

    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      ignoreExpiration: false,
      secretOrKey: process.env.JWT_SECRET || 'defaultsecret',
    });

    console.log('🟩 JwtStrategy constructor END');
    console.log('🟩 JWT SECRET LOADED:', process.env.JWT_SECRET);
  }

  async validate(payload: any) {
  console.log('🟡 validate() CALLED — payload:', payload);

  const user = await this.usersService.findById(payload.sub);

  if (!user) {
    console.log('🔴 User not found in DB — ID:', payload.sub);
    return null;
  }

  console.log('🟢 User found, attaching to req:', user.email);

  return {
    _id: user._id,
    email: user.email,
    name: user.name,
  };
}
}
