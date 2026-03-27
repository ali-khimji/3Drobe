import { Test, TestingModule } from '@nestjs/testing';
import { AuthService } from './auth.service';
import { UsersService } from '../../users/services/users.service';
import { EmailService } from '../../config/email.service';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcryptjs';
import { UnauthorizedException, BadRequestException } from '@nestjs/common';

// ---- MOCKS ----
jest.mock('bcryptjs', () => ({
  hash: jest.fn(),
  compare: jest.fn(),
}));

const mockUsersService = {
  findByEmail: jest.fn(),
  findByGoogleId: jest.fn(),
  findByAppleId: jest.fn(),
  findByVerificationToken: jest.fn(),
  findById: jest.fn(),
  findOne: jest.fn(),
  create: jest.fn(),
  update: jest.fn(),
};

const mockEmailService = {
  sendVerificationEmail: jest.fn().mockResolvedValue(true),
  sendPasswordResetEmail: jest.fn().mockResolvedValue(true),
  sendTailorAccountEmail: jest.fn().mockResolvedValue(true),
};

const mockJwtService = {
  sign: jest.fn(),
};

// ---- Google OAuth Mock ----
const mockVerifyIdToken = jest.fn();

jest.mock('google-auth-library', () => {
  return {
    OAuth2Client: class {
      verifyIdToken = mockVerifyIdToken;
    },
  };
});

describe('AuthService', () => {
  let service: AuthService;
  let usersService: typeof mockUsersService;
  let emailService: typeof mockEmailService;
  let jwtService: typeof mockJwtService;

  beforeEach(async () => {
    process.env.GOOGLE_CLIENT_ID = 'test-google-client';
    process.env.APPLE_CLIENT_ID = 'test-apple-client';

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AuthService,
        { provide: UsersService, useValue: mockUsersService },
        { provide: EmailService, useValue: mockEmailService },
        { provide: JwtService, useValue: mockJwtService },
      ],
    }).compile();

    service = module.get(AuthService);
    usersService = module.get(UsersService);
    emailService = module.get(EmailService);
    jwtService = module.get(JwtService);
  });

  afterEach(() => {
    jest.clearAllMocks();
    mockVerifyIdToken.mockReset();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  it('register() should create user and return message', async () => {
    usersService.findByEmail.mockResolvedValue(null);
    (bcrypt.hash as jest.Mock).mockResolvedValue('hashed');
    usersService.create.mockResolvedValue({ 
      _id: '1', 
      name: 'Ash', 
      email: 'a@b.com', 
      password: 'hashed',
      role: 'customer',
      save: jest.fn().mockResolvedValue(undefined)
    });

    const result = await service.register('Ash', 'a@b.com', 'ValidPass123!');

    expect(result).toHaveProperty('message');
    expect(result).toHaveProperty('email', 'a@b.com');
  });

  it('register() should throw if email exists', async () => {
    usersService.findByEmail.mockResolvedValue({ _id: '1' });
    await expect(service.register('Ash', 'test@example.com', 'ValidPass123!')).rejects.toThrow(UnauthorizedException);
  });

  it('register() should return requiresApproval for tailor role', async () => {
    usersService.findByEmail.mockResolvedValue(null);
    (bcrypt.hash as jest.Mock).mockResolvedValue('hashed');
    usersService.create.mockResolvedValue({
      _id: '1',
      name: 'Tailor',
      email: 't@b.com',
      password: 'hashed',
      role: 'tailor',
      save: jest.fn().mockResolvedValue(undefined),
    });

    const result = await service.register('Tailor', 't@b.com', 'ValidPass123!', 'tailor');

    expect(result).toHaveProperty('requiresApproval', true);
    expect(result.message).toContain('tailor account will be reviewed');
  });

  it('login() should throw on invalid email', async () => {
    usersService.findByEmail.mockResolvedValue(null);
    await expect(service.login('x@example.com', 'pass')).rejects.toThrow(UnauthorizedException);
  });

  it('login() should throw on wrong password', async () => {
    usersService.findByEmail.mockResolvedValue({ _id: '1', password: 'hashed' });
    (bcrypt.compare as jest.Mock).mockResolvedValue(false);
    await expect(service.login('x@example.com', 'wrong')).rejects.toThrow(UnauthorizedException);
  });

  it('login() should return a token on success', async () => {
    const mockUser = { 
      _id: '123', 
      email: 'a@b.com', 
      password: 'hashed', 
      name: 'Ash',
      role: 'customer',
      accountStatus: 'active',
      isEmailVerified: true,
      lastLogin: new Date(),
      save: jest.fn().mockResolvedValue(undefined)
    };
    usersService.findByEmail.mockResolvedValue(mockUser);
    (bcrypt.compare as jest.Mock).mockResolvedValue(true);
    jwtService.sign.mockReturnValue('fake-jwt');

    const result = await service.login('a@b.com', 'ValidPass123!');
    expect(result).toEqual({ 
      user_access_token: 'fake-jwt', 
      id: '123', 
      name: 'Ash', 
      email: 'a@b.com',
      role: 'customer',
      refresh_token: undefined
    });
  });

  it('loginWithGoogle() should throw if payload is missing', async () => {
    mockVerifyIdToken.mockResolvedValue({ getPayload: () => null });
    await expect(service.loginWithGoogle('badtoken')).rejects.toThrow(UnauthorizedException);
  });

  it('loginWithGoogle() should create user if not found', async () => {
    const payload = { sub: 'subid', email: 'a@b.com', name: 'Ash', picture: 'pic' };
    mockVerifyIdToken.mockResolvedValue({ getPayload: () => payload });
    usersService.findByGoogleId.mockResolvedValue(null);
    usersService.findByEmail.mockResolvedValue(null);
    usersService.create.mockResolvedValue({ 
      _id: '1', 
      name: 'Ash', 
      email: 'a@b.com',
      role: 'customer'
    });
    jwtService.sign.mockReturnValue('jwt');

    const result = await service.loginWithGoogle('token');
    expect(result).toEqual({ 
      user_access_token: 'jwt', 
      id: '1', 
      name: 'Ash', 
      email: 'a@b.com',
      role: 'customer',
      refresh_token: undefined
    });
  });

  it('loginWithGoogle() should return token if user exists', async () => {
    const payload = { sub: 'subid', email: 'a@b.com', name: 'Ash', picture: 'pic' };
    const mockUser = { 
      _id: '1', 
      name: 'Ash', 
      email: 'a@b.com',
      role: 'customer',
      lastLogin: new Date(),
      save: jest.fn().mockResolvedValue(undefined)
    };
    mockVerifyIdToken.mockResolvedValue({ getPayload: () => payload });
    usersService.findByGoogleId.mockResolvedValue(mockUser);
    jwtService.sign.mockReturnValue('jwt');

    const result = await service.loginWithGoogle('token');
    expect(result).toEqual({ 
      user_access_token: 'jwt', 
      id: '1', 
      name: 'Ash', 
      email: 'a@b.com',
      role: 'customer',
      refresh_token: undefined
    });
  });

  it('generateToken() should return correct structure', async () => {
    const user = { _id: '1', name: 'Ash', email: 'a@b.com', role: 'customer', save: jest.fn() };
    jwtService.sign.mockReturnValue('jwt');

    const result = await (service as any).generateToken(user, false);
    expect(result).toEqual({ 
      user_access_token: 'jwt', 
      id: '1', 
      name: 'Ash', 
      email: 'a@b.com',
      role: 'customer',
      refresh_token: undefined
    });
  });

  it('generateToken() should return refresh token when rememberMe is true', async () => {
    const user = { _id: '1', name: 'Ash', email: 'a@b.com', role: 'customer', save: jest.fn() };
    jwtService.sign.mockReturnValue('jwt');

    const result = await (service as any).generateToken(user, true);
    expect(result.user_access_token).toBe('jwt');
    expect(result.refresh_token).toBeDefined();
    expect(user.save).toHaveBeenCalled();
  });

  // -----------------------------------------
  // VERIFY EMAIL
  // -----------------------------------------
  describe('verifyEmail', () => {
    it('should verify email successfully', async () => {
      const mockUser = {
        isEmailVerified: false,
        emailVerificationToken: 'token',
        emailVerificationTokenExpires: new Date(),
        save: jest.fn().mockResolvedValue(undefined),
      };
      usersService.findByVerificationToken.mockResolvedValue(mockUser);

      const result = await service.verifyEmail('token');

      expect(result.message).toBe('Email verified successfully!');
      expect(mockUser.isEmailVerified).toBe(true);
      expect(mockUser.emailVerificationToken).toBeNull();
      expect(mockUser.save).toHaveBeenCalled();
    });

    it('should throw BadRequestException for invalid token', async () => {
      usersService.findByVerificationToken.mockResolvedValue(null);

      await expect(service.verifyEmail('invalid-token')).rejects.toThrow(BadRequestException);
    });
  });

  // -----------------------------------------
  // LOGIN WITH EMAIL NOT VERIFIED
  // -----------------------------------------
  describe('login() email verification', () => {
    it('should throw UnauthorizedException if email not verified', async () => {
      const mockUser = { 
        _id: '123', 
        email: 'a@b.com', 
        password: 'hashed', 
        name: 'Ash',
        role: 'customer',
        isEmailVerified: false,
      };
      usersService.findByEmail.mockResolvedValue(mockUser);
      (bcrypt.compare as jest.Mock).mockResolvedValue(true);

      await expect(service.login('a@b.com', 'ValidPass123!')).rejects.toThrow(UnauthorizedException);
    });

    it('should throw UnauthorizedException if account is pending', async () => {
      const mockUser = {
        _id: '123',
        email: 'a@b.com',
        password: 'hashed',
        name: 'Ash',
        role: 'tailor',
        accountStatus: 'pending',
        isEmailVerified: true,
      };
      usersService.findByEmail.mockResolvedValue(mockUser);
      (bcrypt.compare as jest.Mock).mockResolvedValue(true);

      await expect(service.login('a@b.com', 'ValidPass123!')).rejects.toThrow(UnauthorizedException);
    });

    it('should throw UnauthorizedException if account is suspended', async () => {
      const mockUser = {
        _id: '123',
        email: 'a@b.com',
        password: 'hashed',
        name: 'Ash',
        role: 'customer',
        accountStatus: 'suspended',
        isEmailVerified: true,
      };
      usersService.findByEmail.mockResolvedValue(mockUser);
      (bcrypt.compare as jest.Mock).mockResolvedValue(true);

      await expect(service.login('a@b.com', 'ValidPass123!')).rejects.toThrow(UnauthorizedException);
    });

    it('should return token with refresh when rememberMe is true', async () => {
      const mockUser = { 
        _id: '123', 
        email: 'a@b.com', 
        password: 'hashed', 
        name: 'Ash',
        role: 'customer',
        accountStatus: 'active',
        isEmailVerified: true,
        lastLogin: new Date(),
        save: jest.fn().mockResolvedValue(undefined)
      };
      usersService.findByEmail.mockResolvedValue(mockUser);
      (bcrypt.compare as jest.Mock).mockResolvedValue(true);
      jwtService.sign.mockReturnValue('fake-jwt');

      const result = await service.login('a@b.com', 'ValidPass123!', true);
      expect(result.user_access_token).toBe('fake-jwt');
      expect(result.refresh_token).toBeDefined();
    });
  });

  // -----------------------------------------
  // APPLE LOGIN
  // -----------------------------------------
  describe('loginWithApple', () => {
    beforeEach(() => {
      // Mock the private verifyAppleToken method
      jest.spyOn(service as any, 'verifyAppleToken').mockResolvedValue(null);
    });

    it('should throw if payload is missing', async () => {
      (service as any).verifyAppleToken.mockResolvedValueOnce({
        sub: null,
        email: null,
      });
      await expect(service.loginWithApple('badtoken')).rejects.toThrow(UnauthorizedException);
    });

    it('should create user if not found', async () => {
      (service as any).verifyAppleToken.mockResolvedValueOnce({
        sub: 'appleid',
        email: 'a@b.com',
      });
      usersService.findByAppleId.mockResolvedValue(null);
      usersService.findByEmail.mockResolvedValue(null);
      usersService.create.mockResolvedValue({ 
        _id: '1', 
        name: 'Ash', 
        email: 'a@b.com',
        role: 'customer'
      });
      jwtService.sign.mockReturnValue('jwt');

      const result = await service.loginWithApple('token', 'Ash');
      expect(result).toEqual({ 
        user_access_token: 'jwt', 
        id: '1', 
        name: 'Ash', 
        email: 'a@b.com',
        role: 'customer',
        refresh_token: undefined
      });
    });

    it('should link Apple account to existing user by email', async () => {
      (service as any).verifyAppleToken.mockResolvedValueOnce({
        sub: 'appleid',
        email: 'a@b.com',
      });
      usersService.findByAppleId.mockResolvedValue(null);
      const existingUser = { _id: '1', name: 'Ash', email: 'a@b.com', role: 'customer' };
      usersService.findByEmail.mockResolvedValue(existingUser);
      usersService.update.mockResolvedValue({ ...existingUser, appleId: 'appleid' });
      jwtService.sign.mockReturnValue('jwt');

      const result = await service.loginWithApple('token');
      expect(usersService.update).toHaveBeenCalled();
      expect(result.user_access_token).toBe('jwt');
    });

    it('should return token if user exists by Apple ID', async () => {
      (service as any).verifyAppleToken.mockResolvedValueOnce({
        sub: 'appleid',
        email: 'a@b.com',
      });
      const mockUser = { 
        _id: '1', 
        name: 'Ash', 
        email: 'a@b.com',
        role: 'customer',
        lastLogin: new Date(),
        save: jest.fn().mockResolvedValue(undefined)
      };
      usersService.findByAppleId.mockResolvedValue(mockUser);
      jwtService.sign.mockReturnValue('jwt');

      const result = await service.loginWithApple('token');
      expect(result).toEqual({ 
        user_access_token: 'jwt', 
        id: '1', 
        name: 'Ash', 
        email: 'a@b.com',
        role: 'customer',
        refresh_token: undefined
      });
    });
  });

  // -----------------------------------------
  // GOOGLE LOGIN - LINK ACCOUNT
  // -----------------------------------------
  describe('loginWithGoogle() link account', () => {
    it('should link Google account to existing user by email', async () => {
      const payload = { sub: 'googleid', email: 'a@b.com', name: 'Ash', picture: 'pic' };
      mockVerifyIdToken.mockResolvedValue({ getPayload: () => payload });
      usersService.findByGoogleId.mockResolvedValue(null);
      const existingUser = { _id: '1', name: 'Ash', email: 'a@b.com', role: 'customer' };
      usersService.findByEmail.mockResolvedValue(existingUser);
      usersService.update.mockResolvedValue({ ...existingUser, googleId: 'googleid' });
      jwtService.sign.mockReturnValue('jwt');

      const result = await service.loginWithGoogle('token');
      expect(usersService.update).toHaveBeenCalled();
      expect(result.user_access_token).toBe('jwt');
    });
  });

  // -----------------------------------------
  // REFRESH ACCESS TOKEN
  // -----------------------------------------
  describe('refreshAccessToken', () => {
    it('should return new tokens on valid refresh token', async () => {
      const mockUser = {
        _id: '1',
        email: 'a@b.com',
        role: 'customer',
        save: jest.fn().mockResolvedValue(undefined),
      };
      usersService.findOne.mockResolvedValue(mockUser);
      jwtService.sign.mockReturnValue('new-jwt');

      const result = await service.refreshAccessToken('valid-refresh-token');

      expect(result.user_access_token).toBe('new-jwt');
      expect(result.refresh_token).toBeDefined();
      expect(mockUser.save).toHaveBeenCalled();
    });

    it('should throw UnauthorizedException for invalid refresh token', async () => {
      usersService.findOne.mockResolvedValue(null);

      await expect(service.refreshAccessToken('invalid-token')).rejects.toThrow(UnauthorizedException);
    });
  });

  // -----------------------------------------
  // LOGOUT
  // -----------------------------------------
  describe('logout', () => {
    it('should revoke refresh token', async () => {
      const mockUser = {
        refreshToken: 'token',
        refreshTokenExpires: new Date(),
        save: jest.fn().mockResolvedValue(undefined),
      };
      usersService.findById.mockResolvedValue(mockUser);

      const result = await service.logout('user-123');

      expect(result.message).toBe('Logged out successfully');
      expect(mockUser.refreshToken).toBeNull();
      expect(mockUser.refreshTokenExpires).toBeNull();
      expect(mockUser.save).toHaveBeenCalled();
    });

    it('should handle non-existent user gracefully', async () => {
      usersService.findById.mockResolvedValue(null);

      const result = await service.logout('non-existent');

      expect(result.message).toBe('Logged out successfully');
    });
  });

  // -----------------------------------------
  // REQUEST PASSWORD RESET
  // -----------------------------------------
  describe('requestPasswordReset', () => {
    it('should send reset email for existing user', async () => {
      const mockUser = {
        email: 'a@b.com',
        passwordResetToken: null,
        passwordResetExpires: null,
        save: jest.fn().mockResolvedValue(undefined),
      };
      usersService.findByEmail.mockResolvedValue(mockUser);

      const result = await service.requestPasswordReset('a@b.com');

      expect(result.message).toBe('Password reset email sent if the account exists.');
      expect(mockUser.passwordResetToken).toBeDefined();
      expect(mockUser.save).toHaveBeenCalled();
    });

    it('should return same message for non-existent user', async () => {
      usersService.findByEmail.mockResolvedValue(null);

      const result = await service.requestPasswordReset('nonexistent@b.com');

      expect(result.message).toBe('Password reset email sent if the account exists.');
    });
  });

  // -----------------------------------------
  // RESET PASSWORD
  // -----------------------------------------
  describe('resetPassword', () => {
    it('should reset password with valid token', async () => {
      const mockUser = {
        password: 'old-hash',
        passwordResetToken: 'valid-token',
        passwordResetExpires: new Date(Date.now() + 10000),
        save: jest.fn().mockResolvedValue(undefined),
      };
      usersService.findOne.mockResolvedValue(mockUser);
      (bcrypt.hash as jest.Mock).mockResolvedValue('new-hash');

      const result = await service.resetPassword('valid-token', 'NewPass123!');

      expect(result.message).toBe('Password has been reset successfully.');
      expect(mockUser.password).toBe('new-hash');
      expect(mockUser.passwordResetToken).toBeNull();
      expect(mockUser.save).toHaveBeenCalled();
    });

    it('should throw BadRequestException for invalid token', async () => {
      usersService.findOne.mockResolvedValue(null);

      await expect(service.resetPassword('invalid', 'NewPass123!')).rejects.toThrow(BadRequestException);
    });

    it('should throw BadRequestException for expired token', async () => {
      const mockUser = {
        passwordResetToken: 'valid-token',
        passwordResetExpires: new Date(Date.now() - 10000), // Expired
      };
      usersService.findOne.mockResolvedValue(mockUser);

      await expect(service.resetPassword('valid-token', 'NewPass123!')).rejects.toThrow(BadRequestException);
    });
  });

  // -----------------------------------------
  // SEND TAILOR ACCOUNT EMAIL
  // -----------------------------------------
  describe('sendTailorAccountEmail', () => {
    it('should delegate to email service', async () => {
      emailService.sendTailorAccountEmail.mockResolvedValue(true);

      const result = await service.sendTailorAccountEmail('t@b.com', 'pass123', 'Admin');

      expect(emailService.sendTailorAccountEmail).toHaveBeenCalledWith('t@b.com', 'pass123', 'Admin');
      expect(result).toBe(true);
    });
  });

  // -----------------------------------------
  // CHANGE PASSWORD
  // -----------------------------------------
  describe('changePassword', () => {
    it('should change password successfully', async () => {
      const mockUser = {
        _id: '1',
        password: 'old-hash',
        save: jest.fn().mockResolvedValue(undefined),
      };
      usersService.findById.mockResolvedValue(mockUser);
      (bcrypt.compare as jest.Mock).mockResolvedValue(true);
      (bcrypt.hash as jest.Mock).mockResolvedValue('new-hash');

      const result = await service.changePassword('1', 'oldPass', 'newPass');

      expect(result.message).toBe('Password has been changed successfully.');
      expect(mockUser.password).toBe('new-hash');
      expect(mockUser.save).toHaveBeenCalled();
    });

    it('should throw UnauthorizedException if user not found', async () => {
      usersService.findById.mockResolvedValue(null);

      await expect(service.changePassword('1', 'old', 'new')).rejects.toThrow(UnauthorizedException);
    });

    it('should throw BadRequestException if user has no password (OAuth user)', async () => {
      usersService.findById.mockResolvedValue({ _id: '1', password: null });

      await expect(service.changePassword('1', 'old', 'new')).rejects.toThrow(BadRequestException);
    });

    it('should throw UnauthorizedException if old password is incorrect', async () => {
      usersService.findById.mockResolvedValue({ _id: '1', password: 'hash' });
      (bcrypt.compare as jest.Mock).mockResolvedValue(false);

      await expect(service.changePassword('1', 'wrong', 'new')).rejects.toThrow(UnauthorizedException);
    });
  });

  // -----------------------------------------
  // GOOGLE LOGIN ERROR HANDLING
  // -----------------------------------------
  describe('loginWithGoogle() error handling', () => {
    it('should throw UnauthorizedException on Google error', async () => {
      mockVerifyIdToken.mockRejectedValue(new Error('Network error'));

      await expect(service.loginWithGoogle('bad-token')).rejects.toThrow(UnauthorizedException);
    });

    it('should throw UnauthorizedException if Google payload has no email', async () => {
      mockVerifyIdToken.mockResolvedValue({ getPayload: () => ({ sub: 'id', email: null }) });

      await expect(service.loginWithGoogle('token')).rejects.toThrow(UnauthorizedException);
    });
  });
});
