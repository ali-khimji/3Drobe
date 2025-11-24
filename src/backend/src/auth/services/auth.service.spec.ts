import { Test, TestingModule } from '@nestjs/testing';
import { AuthService } from './auth.service';
import { UsersService } from '../../users/services/users.service';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcryptjs';
import { UnauthorizedException } from '@nestjs/common';

// ---- MOCKS ----
jest.mock('bcryptjs', () => ({
  hash: jest.fn(),
  compare: jest.fn(),
}));

const mockUsersService = {
  findByEmail: jest.fn(),
  findByGoogleId: jest.fn(),
  create: jest.fn(),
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
  let jwtService: typeof mockJwtService;

  beforeEach(async () => {
    process.env.GOOGLE_CLIENT_ID = 'test-google-client';

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AuthService,
        { provide: UsersService, useValue: mockUsersService },
        { provide: JwtService, useValue: mockJwtService },
      ],
    }).compile();

    service = module.get(AuthService);
    usersService = module.get(UsersService);
    jwtService = module.get(JwtService);
  });

  afterEach(() => {
    jest.clearAllMocks();
    mockVerifyIdToken.mockReset();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  it('register() should create user and return token', async () => {
    usersService.findByEmail.mockResolvedValue(null);
    (bcrypt.hash as jest.Mock).mockResolvedValue('hashed');
    usersService.create.mockResolvedValue({ _id: '1', name: 'Ash', email: 'a@b.com', password: 'hashed' });
    jwtService.sign.mockReturnValue('jwt');

    const result = await service.register('Ash', 'a@b.com', 'pass');

    expect(result).toEqual({ user_access_token: 'jwt', id: '1', name: 'Ash', email: 'a@b.com' });
  });

  it('register() should throw if email exists', async () => {
    usersService.findByEmail.mockResolvedValue({ _id: '1' });
    await expect(service.register('Ash', 'test@example.com', 'pass')).rejects.toThrow(UnauthorizedException);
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
    usersService.findByEmail.mockResolvedValue({ _id: '123', email: 'a@b.com', password: 'hashed', name: 'Ash' });
    (bcrypt.compare as jest.Mock).mockResolvedValue(true);
    jwtService.sign.mockReturnValue('fake-jwt');

    const result = await service.login('a@b.com', 'pass');
    expect(result).toEqual({ user_access_token: 'fake-jwt', id: '123', name: 'Ash', email: 'a@b.com' });
  });

  it('loginWithGoogle() should throw if payload is missing', async () => {
    mockVerifyIdToken.mockResolvedValue({ getPayload: () => null });
    await expect(service.loginWithGoogle('badtoken')).rejects.toThrow(UnauthorizedException);
  });

  it('loginWithGoogle() should create user if not found', async () => {
    const payload = { sub: 'subid', email: 'a@b.com', name: 'Ash', picture: 'pic' };
    mockVerifyIdToken.mockResolvedValue({ getPayload: () => payload });
    usersService.findByGoogleId.mockResolvedValue(null);
    usersService.create.mockResolvedValue({ _id: '1', name: 'Ash', email: 'a@b.com', googleId: 'subid', avatarUrl: 'pic' });
    jwtService.sign.mockReturnValue('jwt');

    const result = await service.loginWithGoogle('goodtoken');
    expect(result).toEqual({ user_access_token: 'jwt', id: '1', name: 'Ash', email: 'a@b.com' });
  });

  it('loginWithGoogle() should return token if user exists', async () => {
    const payload = { sub: 'subid', email: 'a@b.com', name: 'Ash', picture: 'pic' };
    mockVerifyIdToken.mockResolvedValue({ getPayload: () => payload });
    usersService.findByGoogleId.mockResolvedValue({ _id: '1', name: 'Ash', email: 'a@b.com', googleId: 'subid', avatarUrl: 'pic' });
    jwtService.sign.mockReturnValue('jwt');

    const result = await service.loginWithGoogle('goodtoken');
    expect(result).toEqual({ user_access_token: 'jwt', id: '1', name: 'Ash', email: 'a@b.com' });
  });

  it('generateToken() should return correct structure', () => {
    const user = { _id: '1', name: 'Ash', email: 'a@b.com' };
    jwtService.sign.mockReturnValue('jwt');

    const result = (service as any).generateToken(user);
    expect(result).toEqual({ user_access_token: 'jwt', id: '1', name: 'Ash', email: 'a@b.com' });
  });
});
