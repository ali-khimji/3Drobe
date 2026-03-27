import { OptionalJwtAuthGuard } from './optional-jwt-auth.guard';

describe('OptionalJwtAuthGuard', () => {
  let guard: OptionalJwtAuthGuard;

  beforeEach(() => {
    guard = new OptionalJwtAuthGuard();
  });

  it('should be defined', () => {
    expect(guard).toBeDefined();
  });

  describe('handleRequest', () => {
    it('should return user when user exists', () => {
      const user = { _id: 'user1', email: 'test@test.com', role: 'customer' };
      const result = guard.handleRequest(null, user);
      expect(result).toEqual(user);
    });

    it('should return null when no user (anonymous)', () => {
      const result = guard.handleRequest(null, null);
      expect(result).toBeNull();
    });

    it('should return null when user is undefined', () => {
      const result = guard.handleRequest(null, undefined);
      expect(result).toBeNull();
    });

    it('should return null when there is an error', () => {
      const error = new Error('Token expired');
      const result = guard.handleRequest(error, { _id: 'user1' });
      expect(result).toBeNull();
    });

    it('should return null when both error and no user', () => {
      const error = new Error('No token');
      const result = guard.handleRequest(error, null);
      expect(result).toBeNull();
    });
  });
});
