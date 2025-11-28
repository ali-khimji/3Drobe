import {
  Controller,
  Post,
  Get,
  Body,
  Query,
  BadRequestException,
  UnauthorizedException,
  Res,
} from '@nestjs/common';
import { AuthService } from '../services/auth.service';
import { RegisterDto } from '../dto/register.dto';
import { LoginDto } from '../dto/login.dto';
import { GoogleLoginDto } from '../dto/google-login.dto';
import { AuthResponseDto } from '../dto/auth-response.dto';
import { ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import { RequestPasswordResetDto } from '../dto/request-password-reset.dto';
import { ResetPasswordDto } from '../dto/reset-password.dto';
import { join } from 'path';


@ApiTags('Auth')
@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  // -------------------------------------------------
  // REGISTER USER
  // -------------------------------------------------
  @Post('register')
  @ApiOperation({ summary: 'Register a new user' })
  @ApiResponse({ status: 201, description: 'Verification email sent' })
  @ApiResponse({ status: 400, description: 'Invalid input' })
  @ApiResponse({ status: 401, description: 'Email already exists' })
  async register(@Body() body: RegisterDto) {
    try {
      const { name, email, password } = body;
      return await this.authService.register(name, email, password);
    } catch (err) {
      if (err instanceof UnauthorizedException) throw err;
      throw new BadRequestException('Invalid input');
    }
  }

  // -------------------------------------------------
  // VERIFY EMAIL — SERVE HTML PAGE
  // -------------------------------------------------
  @Get('verify-email')
  @ApiOperation({
    summary: 'Verify a user email via token sent to email inbox',
  })
  @ApiResponse({ status: 200, description: 'Email verified successfully' })
  @ApiResponse({ status: 400, description: 'Invalid or expired token' })
  async verifyEmail(@Query('token') token: string, @Res() res: any) {
    try {
      await this.authService.verifyEmail(token);

      return res.sendFile(
  join(process.cwd(), 'public', 'email-verified.html'),
);

    } catch (err) {
      return res
        .status(400)
        .json({ message: 'Invalid or expired verification token' });
    }
  }


  // -------------------------------------------------
  // LOGIN WITH EMAIL + PASSWORD
  // -------------------------------------------------
  @Post('login')
  @ApiOperation({ summary: 'Login with email and password' })
  @ApiResponse({ status: 200, type: AuthResponseDto })
  @ApiResponse({ status: 400, description: 'Invalid input' })
  @ApiResponse({ status: 401, description: 'Invalid credentials' })
  async login(@Body() body: LoginDto): Promise<AuthResponseDto> {
    try {
      const { email, password } = body;
      return await this.authService.login(email, password);
    } catch (err) {
      if (err instanceof UnauthorizedException) throw err;
      throw new BadRequestException('Invalid input');
    }
  }

  @Post('request-password-reset')
  @ApiOperation({ summary: 'Request a password reset email' })
  async requestPasswordReset(@Body() body: RequestPasswordResetDto) {
  return await this.authService.requestPasswordReset(body.email);
}


@Post('reset-password')
@ApiOperation({ summary: 'Reset password using token' })
async resetPassword(@Body() body: ResetPasswordDto) {
  return await this.authService.resetPassword(body.token, body.newPassword);
}



  // -------------------------------------------------
  // LOGIN WITH GOOGLE
  // -------------------------------------------------
  @Post('login/google')
  @ApiOperation({ summary: 'Login with Google ID token' })
  @ApiResponse({ status: 200, type: AuthResponseDto })
  @ApiResponse({ status: 400, description: 'Invalid input' })
  @ApiResponse({ status: 401, description: 'Invalid Google token' })
  async loginWithGoogle(
    @Body() body: GoogleLoginDto,
  ): Promise<AuthResponseDto> {
    try {
      return await this.authService.loginWithGoogle(body.idToken);
    } catch (err) {
      if (err instanceof UnauthorizedException) throw err;
      throw new BadRequestException('Invalid input or Google token');
    }
  }


  
}
