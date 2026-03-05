import { Test, TestingModule } from '@nestjs/testing';
import { ExecutionContext, ForbiddenException } from '@nestjs/common';
import { AdminGuard } from './admin.guard';
import { JwtAuthGuard } from './jwt-auth.guard';
import { Reflector } from '@nestjs/core';

describe('AdminGuard', () => {
  let guard: AdminGuard;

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
        AdminGuard,
        { provide: Reflector, useValue: {} },
      ],
    }).compile();

    guard = module.get<AdminGuard>(AdminGuard);
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('should be defined', () => {
    expect(guard).toBeDefined();
  });

  it('should allow admin users', async () => {
    // Mock only the parent class canActivate, letting AdminGuard's own logic run
    jest.spyOn(JwtAuthGuard.prototype, 'canActivate').mockResolvedValue(true);

    const context = mockExecutionContext({ _id: '1', role: 'admin' });
    const result = await guard.canActivate(context);
    expect(result).toBe(true);
  });

  it('should deny customer users with ForbiddenException', async () => {
    jest.spyOn(JwtAuthGuard.prototype, 'canActivate').mockResolvedValue(true);

    const context = mockExecutionContext({ _id: '1', role: 'customer' });
    await expect(guard.canActivate(context)).rejects.toThrow(ForbiddenException);
    await expect(guard.canActivate(context)).rejects.toThrow('Access denied. Admin privileges required.');
  });

  it('should deny tailor users with ForbiddenException', async () => {
    jest.spyOn(JwtAuthGuard.prototype, 'canActivate').mockResolvedValue(true);

    const context = mockExecutionContext({ _id: '1', role: 'tailor' });
    await expect(guard.canActivate(context)).rejects.toThrow(ForbiddenException);
  });

  it('should return false if parent authentication fails', async () => {
    jest.spyOn(JwtAuthGuard.prototype, 'canActivate').mockResolvedValue(false);

    const context = mockExecutionContext({ _id: '1', role: 'admin' });
    const result = await guard.canActivate(context);
    expect(result).toBe(false);
  });

  it('should deny when user object is null', async () => {
    jest.spyOn(JwtAuthGuard.prototype, 'canActivate').mockResolvedValue(true);

    const context = mockExecutionContext(null);
    await expect(guard.canActivate(context)).rejects.toThrow(ForbiddenException);
  });

  it('should deny when user object is undefined', async () => {
    jest.spyOn(JwtAuthGuard.prototype, 'canActivate').mockResolvedValue(true);

    const context = mockExecutionContext(undefined);
    await expect(guard.canActivate(context)).rejects.toThrow(ForbiddenException);
  });

  it('should deny when user has no role property', async () => {
    jest.spyOn(JwtAuthGuard.prototype, 'canActivate').mockResolvedValue(true);

    const context = mockExecutionContext({ _id: '1' });
    await expect(guard.canActivate(context)).rejects.toThrow(ForbiddenException);
  });
});
