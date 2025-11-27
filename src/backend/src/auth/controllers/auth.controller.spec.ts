import { Test, TestingModule } from '@nestjs/testing';
import { AuthController } from './auth.controller';
import { AuthService } from '../services/auth.service';
import { RegisterDto } from '../dto/register.dto';
import { LoginDto } from '../dto/login.dto';
import { GoogleLoginDto } from '../dto/google-login.dto';
import { VerifyEmailDto } from '../dto/email-verify.dto';
import { UnauthorizedException, BadRequestException } from '@nestjs/common';

describe('AuthController', () => {
  let controller: AuthController;
  let authService: any;

  beforeEach(async () => {
    authService = {
      register: jest.fn(),
      login: jest.fn(),
      loginWithGoogle: jest.fn(),
      verifyEmail: jest.fn(),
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
    it('should return success message on registration', async () => {
      const dto: RegisterDto = { name: 'John', email: 'a@b.com', password: 'pass' };
      const result = { message: 'Registration successful! Please verify your email.' };
      authService.register.mockResolvedValue(result);

      expect(await controller.register(dto)).toEqual(result);
    });

    it('should throw UnauthorizedException if email exists', async () => {
      authService.register.mockRejectedValue(new UnauthorizedException());
      await expect(controller.register({ name: '', email: '', password: '' }))
        .rejects.toThrow(UnauthorizedException);
    });

    it('should throw BadRequestException on other errors', async () => {
      authService.register.mockRejectedValue(new Error('fail'));
      await expect(controller.register({ name: '', email: '', password: '' }))
        .rejects.toThrow(BadRequestException);
    });
  });

  // -----------------------------------------
  // VERIFY EMAIL
  // -----------------------------------------
  describe('verifyEmail', () => {
    it('should verify email successfully', async () => {
      const dto: VerifyEmailDto = { token: 'abc123' };
      const result = { message: 'Email verified successfully!' };

      authService.verifyEmail.mockResolvedValue(result);

      expect(await controller.verifyEmail(dto)).toEqual(result);
    });

    it('should throw BadRequestException on invalid token', async () => {
      authService.verifyEmail.mockRejectedValue(new Error('invalid'));
      await expect(controller.verifyEmail({ token: '' }))
        .rejects.toThrow(BadRequestException);
    });
  });

  // -----------------------------------------
  // LOGIN
  // -----------------------------------------
  describe('login', () => {
    it('should return token on success', async () => {
      const dto: LoginDto = { email: 'a@b.com', password: 'pass' };
      const result = { user_access_token: 'token', id: '1', name: 'John', email: 'a@b.com' };
      authService.login.mockResolvedValue(result);

      expect(await controller.login(dto)).toEqual(result);
    });

    it('should throw UnauthorizedException on invalid credentials', async () => {
      authService.login.mockRejectedValue(new UnauthorizedException());
      await expect(controller.login({ email: '', password: '' }))
        .rejects.toThrow(UnauthorizedException);
    });

    it('should throw BadRequestException on other errors', async () => {
      authService.login.mockRejectedValue(new Error('fail'));
      await expect(controller.login({ email: '', password: '' }))
        .rejects.toThrow(BadRequestException);
    });
  });

  // -----------------------------------------
  // GOOGLE LOGIN
  // -----------------------------------------
  describe('loginWithGoogle', () => {
    it('should return AuthResponse on success', async () => {
      const dto: GoogleLoginDto = { idToken: 'token' };
      const result = { user_access_token: 'token', id: '1', name: 'ashraf', email: 'ash@b.com' };

      authService.loginWithGoogle.mockResolvedValue(result);

      expect(await controller.loginWithGoogle(dto)).toEqual(result);
    });

    it('should throw UnauthorizedException on invalid Google token', async () => {
      authService.loginWithGoogle.mockRejectedValue(new UnauthorizedException());
      await expect(controller.loginWithGoogle({ idToken: '' }))
        .rejects.toThrow(UnauthorizedException);
    });

    it('should throw BadRequestException on other errors', async () => {
      authService.loginWithGoogle.mockRejectedValue(new Error('fail'));
      await expect(controller.loginWithGoogle({ idToken: '' }))
        .rejects.toThrow(BadRequestException);
    });
  });
});
