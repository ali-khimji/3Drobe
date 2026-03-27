import { Test, TestingModule } from '@nestjs/testing';
import { UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtStrategy } from './jwt.strategy';
import { UsersService } from '../../users/services/users.service';

const mockUsersService = {
  findById: jest.fn(),
};

const mockConfigService = {
  get: jest.fn((key: string) => {
    if (key === 'JWT_SECRET') return 'test-secret';
    return null;
  }),
};

describe('JwtStrategy', () => {
  let strategy: JwtStrategy;
  let usersService: typeof mockUsersService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        JwtStrategy,
        { provide: UsersService, useValue: mockUsersService },
        { provide: ConfigService, useValue: mockConfigService },
      ],
    }).compile();

    strategy = module.get(JwtStrategy);
    usersService = module.get(UsersService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(strategy).toBeDefined();
  });

  it('should return user object if found and account is active', async () => {
    usersService.findById.mockResolvedValue({
      _id: '1',
      email: 'a@b.com',
      name: 'Ash',
      role: 'customer',
      accountStatus: 'active',
    });
    const payload = { sub: '1', email: 'a@b.com', role: 'customer' };
    const result = await strategy.validate(payload);
    expect(result).toEqual({
      _id: '1',
      email: 'a@b.com',
      name: 'Ash',
      role: 'customer',
    });
  });

  it('should throw UnauthorizedException if user not found', async () => {
    usersService.findById.mockResolvedValue(null);
    const payload = { sub: '2', email: 'b@b.com', role: 'customer' };
    await expect(strategy.validate(payload)).rejects.toThrow(UnauthorizedException);
    await expect(strategy.validate(payload)).rejects.toThrow('User not found');
  });

  it('should throw UnauthorizedException if payload is invalid', async () => {
    const payload = { email: 'b@b.com' }; // missing 'sub'
    await expect(strategy.validate(payload)).rejects.toThrow(UnauthorizedException);
    await expect(strategy.validate(payload)).rejects.toThrow('Invalid token payload');
  });

  it('should throw UnauthorizedException if account is suspended', async () => {
    usersService.findById.mockResolvedValue({
      _id: '1',
      email: 'a@b.com',
      name: 'Ash',
      role: 'customer',
      accountStatus: 'suspended',
    });
    const payload = { sub: '1', email: 'a@b.com', role: 'customer' };
    await expect(strategy.validate(payload)).rejects.toThrow(UnauthorizedException);
    await expect(strategy.validate(payload)).rejects.toThrow('Account is suspended or deleted');
  });
});
