import {
  sendOrderCreatedEmailToTailor,
  sendOrderCreatedEmailToCustomer,
  sendOrderStatusUpdateEmail,
} from './email-order.util';

// Mock nodemailer
jest.mock('nodemailer', () => ({
  createTransport: jest.fn().mockReturnValue({
    sendMail: jest.fn().mockResolvedValue({ messageId: 'test-msg-id' }),
  }),
}));

describe('email-order.util', () => {
  beforeEach(() => {
    process.env.EMAIL_USER = 'test@gmail.com';
    process.env.EMAIL_PASS = 'test-pass';
    process.env.FRONTEND_URL = 'http://localhost:8081';
    jest.clearAllMocks();
  });

  describe('sendOrderCreatedEmailToTailor', () => {
    it('should send order notification email to tailor', async () => {
      await expect(
        sendOrderCreatedEmailToTailor(
          'tailor@test.com',
          'John Tailor',
          'Jane Customer',
          'Classic Business Suit',
          'order-123',
          550,
        ),
      ).resolves.not.toThrow();
    });

    it('should use default FRONTEND_URL when not set', async () => {
      delete process.env.FRONTEND_URL;

      await expect(
        sendOrderCreatedEmailToTailor(
          'tailor@test.com',
          'Tailor',
          'Customer',
          'Suit',
          'order-1',
          100,
        ),
      ).resolves.not.toThrow();
    });
  });

  describe('sendOrderCreatedEmailToCustomer', () => {
    it('should send order confirmation email to customer', async () => {
      await expect(
        sendOrderCreatedEmailToCustomer(
          'customer@test.com',
          'Jane Customer',
          'John Tailor',
          'Classic Business Suit',
          'order-123',
          550,
        ),
      ).resolves.not.toThrow();
    });
  });

  describe('sendOrderStatusUpdateEmail', () => {
    it('should send status update email - confirmed', async () => {
      await expect(
        sendOrderStatusUpdateEmail(
          'customer@test.com',
          'Jane Customer',
          'order-123',
          'confirmed',
        ),
      ).resolves.not.toThrow();
    });

    it('should send status update email - in-progress', async () => {
      await expect(
        sendOrderStatusUpdateEmail(
          'customer@test.com',
          'Jane',
          'order-123',
          'in-progress',
        ),
      ).resolves.not.toThrow();
    });

    it('should send status update email - completed', async () => {
      await expect(
        sendOrderStatusUpdateEmail(
          'customer@test.com',
          'Jane',
          'order-123',
          'completed',
        ),
      ).resolves.not.toThrow();
    });

    it('should send status update with tailor notes', async () => {
      await expect(
        sendOrderStatusUpdateEmail(
          'customer@test.com',
          'Jane',
          'order-123',
          'confirmed',
          'Your measurements look great!',
        ),
      ).resolves.not.toThrow();
    });

    it('should send status update with estimated delivery', async () => {
      await expect(
        sendOrderStatusUpdateEmail(
          'customer@test.com',
          'Jane',
          'order-123',
          'in-progress',
          undefined,
          new Date('2026-04-15'),
        ),
      ).resolves.not.toThrow();
    });

    it('should send status update with both notes and delivery date', async () => {
      await expect(
        sendOrderStatusUpdateEmail(
          'customer@test.com',
          'Jane',
          'order-123',
          'ready',
          'Your suit is ready for pickup!',
          new Date('2026-04-01'),
        ),
      ).resolves.not.toThrow();
    });
  });
});
