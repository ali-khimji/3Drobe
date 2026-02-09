import {
  Controller,
  Post,
  Get,
  Body,
  Query,
  BadRequestException,
  UnauthorizedException,
  Res,
  Req,
  UseGuards,
  Logger,
} from '@nestjs/common';
import { AuthService } from '../services/auth.service';
import { RegisterDto } from '../dto/register.dto';
import { RegisterTailorDto, RegisterTailorResponseDto } from '../dto/register-tailor.dto';
import { LoginDto, GoogleLoginDto, AppleLoginDto, RefreshTokenDto } from '../dto/login.dto';
import { RequestPasswordResetDto, ResetPasswordDto } from '../dto/reset-password.dto';
import { ChangePasswordDto } from '../dto/change-password.dto';
import { AuthResponseDto } from '../dto/auth-response.dto';
import { RegisterResponseDto } from '../dto/register-response.dto';
import { RefreshTokenResponseDto } from '../dto/refresh-token-response.dto';
import { ApiOperation, ApiResponse, ApiTags, ApiBearerAuth } from '@nestjs/swagger';
import { JwtAuthGuard } from '../guards/jwt-auth.guard';
import { join } from 'path';

@ApiTags('Auth')
@Controller('auth')
export class AuthController {
  private readonly logger = new Logger(AuthController.name);

  constructor(private readonly authService: AuthService) {}

  // -------------------------------------------------
  // REGISTER USER
  // -------------------------------------------------
  @Post('register')
  @ApiOperation({ summary: 'Register a new user' })
  @ApiResponse({ status: 201, description: 'User registered with access token', type: RegisterResponseDto })
  @ApiResponse({ status: 400, description: 'Invalid input' })
  @ApiResponse({ status: 401, description: 'Email already exists' })
  async register(@Body() body: RegisterDto): Promise<RegisterResponseDto> {
    const { name, email, password } = body;
    return await this.authService.register(name, email, password);
  }

  // -------------------------------------------------
  // REGISTER TAILOR (PENDING APPROVAL)
  // -------------------------------------------------
  @Post('register-tailor')
  @ApiOperation({
    summary: 'Register a new tailor account',
    description: 'Register as a tailor. Account will be pending admin approval before allowing login.',
  })
  @ApiResponse({
    status: 201,
    description: 'Tailor registered and pending approval',
    type: RegisterTailorResponseDto,
  })
  @ApiResponse({ status: 400, description: 'Invalid input' })
  @ApiResponse({ status: 401, description: 'Email already exists' })
  async registerTailor(@Body() body: RegisterTailorDto): Promise<RegisterTailorResponseDto> {
    const { name, email, password, ...tailorDetails } = body;
    return await this.authService.registerTailor(name, email, password, tailorDetails);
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
    const { email, password, rememberMe } = body;
    return await this.authService.login(email, password, rememberMe || false);
  }

  @Post('request-password-reset')
  @ApiOperation({ summary: 'Request a password reset email' })
  @ApiResponse({ status: 200, description: 'Password reset email sent if account exists', schema: { properties: { message: { type: 'string', example: 'Password reset email sent if the account exists.' } } } })
  @ApiResponse({ status: 400, description: 'Invalid input' })
  async requestPasswordReset(@Body() body: RequestPasswordResetDto) {
    return await this.authService.requestPasswordReset(body.email);
  }

  @Post('reset-password')
  @ApiOperation({ summary: 'Reset password using token' })
  @ApiResponse({ status: 200, description: 'Password reset successfully', schema: { properties: { message: { type: 'string', example: 'Password has been reset successfully.' } } } })
  @ApiResponse({ status: 400, description: 'Invalid or expired token' })
  async resetPassword(@Body() body: ResetPasswordDto) {
    // Log minimal info to help debug incoming requests (never log raw passwords in production)
    this.logger.log(
      `Reset password request received — token present: ${!!body?.token}, newPassword length: ${body?.newPassword?.length ?? 0}`,
    );

    try {
      const result = await this.authService.resetPassword(body.token, body.newPassword);
      this.logger.log('Password reset successful');
      return result;
    } catch (err) {
      this.logger.error('Password reset failed', err?.stack ?? err);
      // Re-throw the error so Nest's exception filters return the correct HTTP response
      throw err;
    }
  }

  // -------------------------------------------------
  // SERVE RESET PASSWORD PAGE
  // -------------------------------------------------
  @Get('reset-password')
  @ApiOperation({ summary: 'Serve reset password page' })
  @ApiResponse({ status: 200, description: 'Reset password page' })
  async serveResetPassword(@Query('token') token: string, @Res() res: any) {
    return res.sendFile(join(process.cwd(), 'public', 'reset-password.html'));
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
    return await this.authService.loginWithGoogle(body.idToken);
  }

  // -------------------------------------------------
  // LOGIN WITH APPLE
  // -------------------------------------------------
  @Post('login/apple')
  @ApiOperation({ summary: 'Login with Apple ID token' })
  @ApiResponse({ status: 200, type: AuthResponseDto })
  @ApiResponse({ status: 400, description: 'Invalid input' })
  @ApiResponse({ status: 401, description: 'Invalid Apple token' })
  async loginWithApple(
    @Body() body: AppleLoginDto,
  ): Promise<AuthResponseDto> {
    return await this.authService.loginWithApple(body.idToken, body.fullName);
  }

  // -------------------------------------------------
  // REFRESH ACCESS TOKEN
  // -------------------------------------------------
  @Post('refresh')
  @ApiOperation({ summary: 'Refresh access token using refresh token' })
  @ApiResponse({ status: 200, description: 'New access token and refresh token', type: RefreshTokenResponseDto })
  @ApiResponse({ status: 401, description: 'Invalid or expired refresh token' })
  async refreshToken(@Body() body: RefreshTokenDto): Promise<RefreshTokenResponseDto> {
    return await this.authService.refreshAccessToken(body.refreshToken);
  }

  // -------------------------------------------------
  // LOGOUT (REVOKE REFRESH TOKEN)
  // -------------------------------------------------
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @Post('logout')
  @ApiOperation({ summary: 'Logout and revoke refresh token' })
  @ApiResponse({ status: 200, description: 'Logged out successfully' })
  async logout(@Req() req: any) {
    return await this.authService.logout(req.user._id);
  }

  // -------------------------------------------------
  // CHANGE PASSWORD (AUTHENTICATED USER)
  // -------------------------------------------------
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @Post('change-password')
  @ApiOperation({ summary: 'Change password for authenticated user' })
  @ApiResponse({ status: 200, description: 'Password changed successfully', schema: { properties: { message: { type: 'string', example: 'Password has been changed successfully.' } } } })
  @ApiResponse({ status: 400, description: 'Invalid input or OAuth account' })
  @ApiResponse({ status: 401, description: 'Current password is incorrect' })
  async changePassword(@Req() req: any, @Body() body: ChangePasswordDto) {
    return await this.authService.changePassword(req.user._id, body.oldPassword, body.newPassword);
  }
}
