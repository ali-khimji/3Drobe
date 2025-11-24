import { Test, TestingModule } from '@nestjs/testing';
import { JwtStrategy } from './jwt.strategy';
import { UsersService } from '../users/services/users.service';

const mockUsersService = {
  findById: jest.fn(),
};

describe('JwtStrategy', () => {
  let strategy: JwtStrategy;
  let usersService: typeof mockUsersService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        JwtStrategy,
        { provide: UsersService, useValue: mockUsersService },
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

  it('should return user object if found', async () => {
    usersService.findById.mockResolvedValue({ _id: '1', email: 'a@b.com', name: 'Ash' });
    const payload = { sub: '1', email: 'a@b.com' };
    const result = await strategy.validate(payload);
    expect(result).toEqual({ _id: '1', email: 'a@b.com', name: 'Ash' });
  });

  it('should return null if user not found', async () => {
    usersService.findById.mockResolvedValue(null);
    const payload = { sub: '2', email: 'b@b.com' };
    const result = await strategy.validate(payload);
    expect(result).toBeNull();
  });
});
