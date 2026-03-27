import { Test, TestingModule } from '@nestjs/testing';
import { AnalyticsController } from './analytics.controller';
import { AnalyticsService } from '../services/analytics.service';
import { BadRequestException } from '@nestjs/common';
import { Types } from 'mongoose';

describe('AnalyticsController', () => {
  let controller: AnalyticsController;
  let analyticsService: any;

  beforeEach(async () => {
    analyticsService = {
      trackInteraction: jest.fn(),
      getTrendingSuits: jest.fn(),
      getUserInteractionHistory: jest.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      controllers: [AnalyticsController],
      providers: [
        { provide: AnalyticsService, useValue: analyticsService },
      ],
    }).compile();

    controller = module.get<AnalyticsController>(AnalyticsController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });

  describe('trackInteraction', () => {
    it('should track a valid interaction', async () => {
      const suitId = new Types.ObjectId().toHexString();
      const mockInteraction = { _id: new Types.ObjectId() };
      analyticsService.trackInteraction.mockResolvedValue(mockInteraction);

      const result = await controller.trackInteraction(
        { suitId, action: 'view' },
        { user: { _id: 'user1' } },
      );

      expect(result.message).toBe('Interaction tracked');
      expect(result.interactionId).toBeDefined();
      expect(analyticsService.trackInteraction).toHaveBeenCalledWith(
        suitId, 'view', 'user1', undefined, undefined, undefined,
      );
    });

    it('should track interaction with session ID for anonymous user', async () => {
      const suitId = new Types.ObjectId().toHexString();
      const mockInteraction = { _id: new Types.ObjectId() };
      analyticsService.trackInteraction.mockResolvedValue(mockInteraction);

      const result = await controller.trackInteraction(
        { suitId, action: 'view', sessionId: 'sess-123' },
        {},
      );

      expect(result.message).toBe('Interaction tracked');
    });

    it('should throw BadRequestException for invalid suitId', async () => {
      await expect(
        controller.trackInteraction({ suitId: 'invalid', action: 'view' }, {}),
      ).rejects.toThrow(BadRequestException);
    });

    it('should throw BadRequestException for invalid action', async () => {
      const suitId = new Types.ObjectId().toHexString();

      await expect(
        controller.trackInteraction({ suitId, action: 'invalid' as any }, {}),
      ).rejects.toThrow(BadRequestException);
    });
  });

  describe('getTrendingSuits', () => {
    it('should return trending suits with default params', async () => {
      const trendingData = [
        { suitId: 'suit1', interactions: 50, lastInteractionDate: new Date() },
      ];
      analyticsService.getTrendingSuits.mockResolvedValue(trendingData);

      const result = await controller.getTrendingSuits();

      expect(result.timeframe).toBe('7 days');
      expect(result.trending).toEqual(trendingData);
      expect(analyticsService.getTrendingSuits).toHaveBeenCalledWith(7, 10);
    });

    it('should return trending suits with custom params', async () => {
      analyticsService.getTrendingSuits.mockResolvedValue([]);

      const result = await controller.getTrendingSuits('30', '5');

      expect(result.timeframe).toBe('30 days');
      expect(analyticsService.getTrendingSuits).toHaveBeenCalledWith(30, 5);
    });
  });

  describe('getMyInteractions', () => {
    it('should return user interaction history', async () => {
      const mockInteractions = [
        {
          _id: new Types.ObjectId(),
          suitId: { _id: 'suit1', name: 'Classic Suit', category: 'business', basePrice: 500 },
          action: 'view',
          createdAt: new Date(),
        },
      ];
      analyticsService.getUserInteractionHistory.mockResolvedValue(mockInteractions);

      const result = await controller.getMyInteractions(
        { user: { _id: 'user1' } },
      );

      expect(result.totalInteractions).toBe(1);
      expect(result.interactions).toHaveLength(1);
      expect(result.interactions[0].suit).toBeDefined();
      expect(result.interactions[0].suit.name).toBe('Classic Suit');
    });

    it('should return empty interaction history', async () => {
      analyticsService.getUserInteractionHistory.mockResolvedValue([]);

      const result = await controller.getMyInteractions(
        { user: { _id: 'user1' } },
      );

      expect(result.totalInteractions).toBe(0);
      expect(result.interactions).toHaveLength(0);
    });

    it('should pass custom limit', async () => {
      analyticsService.getUserInteractionHistory.mockResolvedValue([]);

      await controller.getMyInteractions({ user: { _id: 'user1' } }, '25');

      expect(analyticsService.getUserInteractionHistory).toHaveBeenCalledWith('user1', 25);
    });
  });
});
