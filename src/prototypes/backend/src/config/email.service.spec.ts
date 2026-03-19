import { Test, TestingModule } from '@nestjs/testing';
import { EmailService } from './email.service';

// Mock nodemailer
jest.mock('nodemailer', () => ({
  createTransport: jest.fn().mockReturnValue({
    sendMail: jest.fn().mockResolvedValue({ messageId: 'test-id' }),
  }),
}));

describe('EmailService', () => {
  let service: EmailService;

  beforeEach(async () => {
    process.env.EMAIL_USER = 'test@gmail.com';
    process.env.EMAIL_PASS = 'test-pass';
    process.env.BACKEND_URL = 'http://localhost:3000';
    process.env.FRONTEND_URL = 'http://localhost:8081';

    const module: TestingModule = await Test.createTestingModule({
      providers: [EmailService],
    }).compile();

    service = module.get<EmailService>(EmailService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('sendVerificationEmail', () => {
    it('should send verification email successfully', async () => {
      const result = await service.sendVerificationEmail('user@test.com', 'verify-token-123');
      expect(result).toBe(true);
    });

    it('should return false when credentials not configured', async () => {
      delete process.env.EMAIL_USER;
      delete process.env.EMAIL_PASS;

      // Recreate service without credentials
      const module = await Test.createTestingModule({
        providers: [EmailService],
      }).compile();
      const svc = module.get<EmailService>(EmailService);

      const result = await svc.sendVerificationEmail('user@test.com', 'token');
      expect(result).toBe(false);
    });
  });

  describe('sendPasswordResetEmail', () => {
    it('should send password reset email successfully', async () => {
      const result = await service.sendPasswordResetEmail('user@test.com', 'reset-token-456');
      expect(result).toBe(true);
    });
  });

  describe('sendTailorAccountEmail', () => {
    it('should send tailor account creation email', async () => {
      const result = await service.sendTailorAccountEmail(
        'tailor@test.com', 'TempPass123!', 'Admin User',
      );
      expect(result).toBe(true);
    });
  });

  describe('sendTailorApprovalEmail', () => {
    it('should send tailor approval email', async () => {
      const result = await service.sendTailorApprovalEmail('tailor@test.com', 'John Tailor');
      expect(result).toBe(true);
    });
  });

  describe('sendTailorRejectionEmail', () => {
    it('should send tailor rejection email', async () => {
      const result = await service.sendTailorRejectionEmail('tailor@test.com', 'John Tailor');
      expect(result).toBe(true);
    });
  });
});
