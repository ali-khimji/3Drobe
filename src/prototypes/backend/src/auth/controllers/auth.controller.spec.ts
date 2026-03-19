import { Test, TestingModule } from '@nestjs/testing';
import { AuthController } from './auth.controller';
import { AuthService } from '../services/auth.service';
import { RegisterDto } from '../dto/register.dto';
import { LoginDto, GoogleLoginDto, AppleLoginDto, RefreshTokenDto } from '../dto/login.dto';
import { RequestPasswordResetDto, ResetPasswordDto } from '../dto/reset-password.dto';
import { UnauthorizedException, BadRequestException } from '@nestjs/common';

describe('AuthController', () => {
  let controller: AuthController;
  let authService: any;

  beforeEach(async () => {
    authService = {
      register: jest.fn(),
      login: jest.fn(),
      loginWithGoogle: jest.fn(),
      loginWithApple: jest.fn(),
      verifyEmail: jest.fn(),
      requestPasswordReset: jest.fn(),
      resetPassword: jest.fn(),
      refreshAccessToken: jest.fn(),
      logout: jest.fn(),
      changePassword: jest.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      controllers: [AuthController],
      providers: [{ provide: AuthService, useValue: authService }],
    }).compile();

    controller = module.get<AuthController>(AuthController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });

  // -----------------------------------------
  // REGISTER
  // -----------------------------------------
  describe('register', () => {
    it('should return registration response with token on success', async () => {
      const dto: RegisterDto = { name: 'John', email: 'a@b.com', password: 'ValidPass123!' };
      const result = {
        message: 'Registration successful! Please verify your email.',
        user_access_token: 'jwt-token',
        refresh_token: 'refresh-token',
        id: '1',
        name: 'John',
        email: 'a@b.com',
        role: 'customer',
      };
      authService.register.mockResolvedValue(result);

      expect(await controller.register(dto)).toEqual(result);
      expect(authService.register).toHaveBeenCalledWith('John', 'a@b.com', 'ValidPass123!', undefined);
    });

    it('should throw UnauthorizedException if email exists', async () => {
      authService.register.mockRejectedValue(new UnauthorizedException('Email already exists'));
      await expect(controller.register({ name: 'Test', email: 'exists@test.com', password: 'ValidPass123!' }))
        .rejects.toThrow(UnauthorizedException);
    });
  });

  // -----------------------------------------
  // VERIFY EMAIL
  // -----------------------------------------
  describe('verifyEmail', () => {
    it('should verify email successfully and send file', async () => {
      const token = 'abc123';
      const mockRes = {
        sendFile: jest.fn(),
        status: jest.fn().mockReturnThis(),
        json: jest.fn(),
      };

      authService.verifyEmail.mockResolvedValue({ message: 'Email verified successfully!' });

      await controller.verifyEmail(token, mockRes);

      expect(authService.verifyEmail).toHaveBeenCalledWith(token);
      expect(mockRes.sendFile).toHaveBeenCalled();
    });

    it('should return 400 on invalid token', async () => {
      const token = 'invalid';
      const mockRes = {
        sendFile: jest.fn(),
        status: jest.fn().mockReturnThis(),
        json: jest.fn(),
      };

      authService.verifyEmail.mockRejectedValue(new Error('Invalid token'));

      await controller.verifyEmail(token, mockRes);

      expect(mockRes.status).toHaveBeenCalledWith(400);
      expect(mockRes.json).toHaveBeenCalledWith({ message: 'Invalid or expired verification token' });
    });
  });

  // -----------------------------------------
  // LOGIN
  // -----------------------------------------
  describe('login', () => {
    it('should return auth response on success', async () => {
      const dto: LoginDto = { email: 'a@b.com', password: 'ValidPass123!', rememberMe: false };
      const result = {
        user_access_token: 'token',
        id: '1',
        name: 'John',
        email: 'a@b.com',
        role: 'customer',
      };
      authService.login.mockResolvedValue(result);

      expect(await controller.login(dto)).toEqual(result);
      expect(authService.login).toHaveBeenCalledWith('a@b.com', 'ValidPass123!', false);
    });

    it('should return auth response with refresh token when rememberMe is true', async () => {
      const dto: LoginDto = { email: 'a@b.com', password: 'ValidPass123!', rememberMe: true };
      const result = {
        user_access_token: 'token',
        refresh_token: 'refresh-token',
        id: '1',
        name: 'John',
        email: 'a@b.com',
        role: 'customer',
      };
      authService.login.mockResolvedValue(result);

      expect(await controller.login(dto)).toEqual(result);
      expect(authService.login).toHaveBeenCalledWith('a@b.com', 'ValidPass123!', true);
    });

    it('should throw UnauthorizedException on invalid credentials', async () => {
      authService.login.mockRejectedValue(new UnauthorizedException('Invalid credentials'));
      await expect(controller.login({ email: 'a@b.com', password: 'wrong' }))
        .rejects.toThrow(UnauthorizedException);
    });

    it('should throw UnauthorizedException if email not verified', async () => {
      authService.login.mockRejectedValue(new UnauthorizedException('Email not verified. Check your inbox.'));
      await expect(controller.login({ email: 'a@b.com', password: 'ValidPass123!' }))
        .rejects.toThrow(UnauthorizedException);
    });
  });

  // -----------------------------------------
  // REQUEST PASSWORD RESET
  // -----------------------------------------
  describe('requestPasswordReset', () => {
    it('should return success message', async () => {
      const dto: RequestPasswordResetDto = { email: 'a@b.com' };
      const result = { message: 'Password reset email sent if the account exists.' };
      authService.requestPasswordReset.mockResolvedValue(result);

      expect(await controller.requestPasswordReset(dto)).toEqual(result);
      expect(authService.requestPasswordReset).toHaveBeenCalledWith('a@b.com');
    });

    it('should return same message even if email does not exist', async () => {
      const dto: RequestPasswordResetDto = { email: 'nonexistent@b.com' };
      const result = { message: 'Password reset email sent if the account exists.' };
      authService.requestPasswordReset.mockResolvedValue(result);

      expect(await controller.requestPasswordReset(dto)).toEqual(result);
    });
  });

  // -----------------------------------------
  // RESET PASSWORD
  // -----------------------------------------
  describe('resetPassword', () => {
    it('should return success message on valid token', async () => {
      const dto: ResetPasswordDto = { token: 'valid-token', newPassword: 'NewPass123!' };
      const result = { message: 'Password has been reset successfully.' };
      authService.resetPassword.mockResolvedValue(result);

      expect(await controller.resetPassword(dto)).toEqual(result);
      expect(authService.resetPassword).toHaveBeenCalledWith('valid-token', 'NewPass123!');
    });

    it('should throw BadRequestException on invalid token', async () => {
      authService.resetPassword.mockRejectedValue(new BadRequestException('Invalid or expired token'));
      await expect(controller.resetPassword({ token: 'invalid', newPassword: 'NewPass123!' }))
        .rejects.toThrow(BadRequestException);
    });
  });

  // -----------------------------------------
  // GOOGLE LOGIN
  // -----------------------------------------
  describe('loginWithGoogle', () => {
    it('should return AuthResponse on success', async () => {
      const dto: GoogleLoginDto = { idToken: 'google-token' };
      const result = {
        user_access_token: 'token',
        id: '1',
        name: 'John',
        email: 'john@gmail.com',
        role: 'customer',
      };

      authService.loginWithGoogle.mockResolvedValue(result);

      expect(await controller.loginWithGoogle(dto)).toEqual(result);
      expect(authService.loginWithGoogle).toHaveBeenCalledWith('google-token');
    });

    it('should throw UnauthorizedException on invalid Google token', async () => {
      authService.loginWithGoogle.mockRejectedValue(new UnauthorizedException('Google login failed'));
      await expect(controller.loginWithGoogle({ idToken: 'invalid' }))
        .rejects.toThrow(UnauthorizedException);
    });
  });

  // -----------------------------------------
  // APPLE LOGIN
  // -----------------------------------------
  describe('loginWithApple', () => {
    it('should return AuthResponse on success', async () => {
      const dto: AppleLoginDto = { idToken: 'apple-token', fullName: 'John Doe' };
      const result = {
        user_access_token: 'token',
        id: '1',
        name: 'John Doe',
        email: 'john@icloud.com',
        role: 'customer',
      };

      authService.loginWithApple.mockResolvedValue(result);

      expect(await controller.loginWithApple(dto)).toEqual(result);
      expect(authService.loginWithApple).toHaveBeenCalledWith('apple-token', 'John Doe');
    });

    it('should return AuthResponse on success without fullName', async () => {
      const dto: AppleLoginDto = { idToken: 'apple-token' };
      const result = {
        user_access_token: 'token',
        id: '1',
        name: 'john',
        email: 'john@icloud.com',
        role: 'customer',
      };

      authService.loginWithApple.mockResolvedValue(result);

      expect(await controller.loginWithApple(dto)).toEqual(result);
      expect(authService.loginWithApple).toHaveBeenCalledWith('apple-token', undefined);
    });

    it('should throw UnauthorizedException on invalid Apple token', async () => {
      authService.loginWithApple.mockRejectedValue(new UnauthorizedException('Apple login failed'));
      await expect(controller.loginWithApple({ idToken: 'invalid' }))
        .rejects.toThrow(UnauthorizedException);
    });
  });

  // -----------------------------------------
  // REFRESH TOKEN
  // -----------------------------------------
  describe('refreshToken', () => {
    it('should return new tokens on valid refresh token', async () => {
      const dto: RefreshTokenDto = { refreshToken: 'valid-refresh-token' };
      const result = {
        user_access_token: 'new-access-token',
        refresh_token: 'new-refresh-token',
      };

      authService.refreshAccessToken.mockResolvedValue(result);

      expect(await controller.refreshToken(dto)).toEqual(result);
      expect(authService.refreshAccessToken).toHaveBeenCalledWith('valid-refresh-token');
    });

    it('should throw UnauthorizedException on invalid refresh token', async () => {
      authService.refreshAccessToken.mockRejectedValue(new UnauthorizedException('Invalid or expired refresh token'));
      await expect(controller.refreshToken({ refreshToken: 'invalid' }))
        .rejects.toThrow(UnauthorizedException);
    });
  });

  // -----------------------------------------
  // LOGOUT
  // -----------------------------------------
  describe('logout', () => {
    it('should return success message on logout', async () => {
      const mockReq = { user: { _id: 'user-123' } };
      const result = { message: 'Logged out successfully' };

      authService.logout.mockResolvedValue(result);

      expect(await controller.logout(mockReq)).toEqual(result);
      expect(authService.logout).toHaveBeenCalledWith('user-123');
    });
  });

  // -----------------------------------------
  // CHANGE PASSWORD
  // -----------------------------------------
  describe('changePassword', () => {
    it('should change password successfully', async () => {
      const mockReq = { user: { _id: 'user-123' } };
      const dto = { oldPassword: 'OldPass123!', newPassword: 'NewPass123!' };
      const result = { message: 'Password has been changed successfully.' };

      authService.changePassword.mockResolvedValue(result);

      expect(await controller.changePassword(mockReq, dto)).toEqual(result);
      expect(authService.changePassword).toHaveBeenCalledWith('user-123', 'OldPass123!', 'NewPass123!');
    });

    it('should throw UnauthorizedException on wrong old password', async () => {
      const mockReq = { user: { _id: 'user-123' } };
      const dto = { oldPassword: 'WrongPass!', newPassword: 'NewPass123!' };

      authService.changePassword.mockRejectedValue(new UnauthorizedException('Current password is incorrect'));

      await expect(controller.changePassword(mockReq, dto)).rejects.toThrow(UnauthorizedException);
    });

    it('should throw BadRequestException for OAuth user', async () => {
      const mockReq = { user: { _id: 'user-123' } };
      const dto = { oldPassword: 'OldPass!', newPassword: 'NewPass123!' };

      authService.changePassword.mockRejectedValue(new BadRequestException('Cannot change password for OAuth account'));

      await expect(controller.changePassword(mockReq, dto)).rejects.toThrow(BadRequestException);
    });
  });

  // -----------------------------------------
  // SERVE RESET PASSWORD PAGE
  // -----------------------------------------
  describe('serveResetPassword', () => {
    it('should serve the reset password HTML page', async () => {
      const mockRes = {
        sendFile: jest.fn(),
      };

      await controller.serveResetPassword('some-token', mockRes);

      expect(mockRes.sendFile).toHaveBeenCalled();
      const filePath = mockRes.sendFile.mock.calls[0][0];
      expect(filePath).toContain('reset-password.html');
    });
  });
});
