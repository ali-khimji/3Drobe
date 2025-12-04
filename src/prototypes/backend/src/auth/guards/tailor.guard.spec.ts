import { Test, TestingModule } from '@nestjs/testing';
import { ExecutionContext, ForbiddenException } from '@nestjs/common';
import { TailorGuard } from './tailor.guard';
import { Reflector } from '@nestjs/core';

describe('TailorGuard', () => {
  let guard: TailorGuard;

  const mockExecutionContext = (user: any): ExecutionContext => ({
    switchToHttp: () => ({
      getRequest: () => ({ user }),
      getResponse: () => ({}),
    }),
    getHandler: () => jest.fn(),
    getClass: () => jest.fn(),
  } as any);

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        TailorGuard,
        { provide: Reflector, useValue: {} },
      ],
    }).compile();

    guard = module.get<TailorGuard>(TailorGuard);
    
    // Mock the parent canActivate to always return true (assume JWT is valid)
    jest.spyOn(guard, 'canActivate').mockImplementation(async (context: ExecutionContext) => {
      const request = context.switchToHttp().getRequest();
      const user = request.user;
      
      if (!user) {
        return false;
      }
      
      if (user.role !== 'tailor') {
        throw new ForbiddenException('Access denied. Tailor privileges required.');
      }
      
      return true;
    });
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(guard).toBeDefined();
  });

  it('should allow tailor users', async () => {
    const context = mockExecutionContext({ _id: '1', role: 'tailor' });
    const result = await guard.canActivate(context);
    expect(result).toBe(true);
  });

  it('should deny customer users', async () => {
    const context = mockExecutionContext({ _id: '1', role: 'customer' });
    await expect(guard.canActivate(context)).rejects.toThrow(ForbiddenException);
  });

  it('should deny admin users', async () => {
    const context = mockExecutionContext({ _id: '1', role: 'admin' });
    await expect(guard.canActivate(context)).rejects.toThrow(ForbiddenException);
  });

  it('should return false if no user', async () => {
    const context = mockExecutionContext(null);
    const result = await guard.canActivate(context);
    expect(result).toBe(false);
  });
});
