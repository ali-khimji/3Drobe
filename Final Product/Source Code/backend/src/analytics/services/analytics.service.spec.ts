import { Test, TestingModule } from '@nestjs/testing';
import { getModelToken } from '@nestjs/mongoose';
import { Types } from 'mongoose';
import { AnalyticsService } from './analytics.service';

describe('AnalyticsService', () => {
  let service: AnalyticsService;

  const mockInteractionModel = {
    aggregate: jest.fn(),
    find: jest.fn(),
    countDocuments: jest.fn(),
  };

  const mockSuitModel = {
    find: jest.fn(),
    findByIdAndUpdate: jest.fn(),
  };

  // Constructor mock for creating new interactions
  const MockInteractionModelConstructor: any = jest.fn().mockImplementation((data) => ({
    ...data,
    _id: new Types.ObjectId(),
    save: jest.fn().mockResolvedValue({ ...data, _id: new Types.ObjectId() }),
  }));
  Object.assign(MockInteractionModelConstructor, mockInteractionModel);

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AnalyticsService,
        {
          provide: getModelToken('SuitInteraction'),
          useValue: MockInteractionModelConstructor,
        },
        {
          provide: getModelToken('Suit'),
          useValue: mockSuitModel,
        },
      ],
    }).compile();

    service = module.get<AnalyticsService>(AnalyticsService);
    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('trackInteraction', () => {
    it('should track a view interaction and update popularity', async () => {
      const suitId = new Types.ObjectId().toHexString();
      const userId = new Types.ObjectId().toHexString();
      const savedInteraction = { _id: new Types.ObjectId(), suitId, action: 'view' };

      MockInteractionModelConstructor.mockImplementationOnce((data: any) => ({
        ...data,
        _id: savedInteraction._id,
        save: jest.fn().mockResolvedValue(savedInteraction),
      }));

      mockSuitModel.findByIdAndUpdate.mockReturnValue({ exec: jest.fn().mockResolvedValue({}) });

      const result = await service.trackInteraction(suitId, 'view', userId);

      expect(result).toBeDefined();
      expect(mockSuitModel.findByIdAndUpdate).toHaveBeenCalledWith(
        suitId,
        { $inc: { popularity: 1 } },
      );
    });

    it('should track a try_on interaction with 3 popularity points', async () => {
      const suitId = new Types.ObjectId().toHexString();
      const savedInteraction = { _id: new Types.ObjectId(), suitId, action: 'try_on' };

      MockInteractionModelConstructor.mockImplementationOnce((data: any) => ({
        ...data,
        _id: savedInteraction._id,
        save: jest.fn().mockResolvedValue(savedInteraction),
      }));

      mockSuitModel.findByIdAndUpdate.mockReturnValue({ exec: jest.fn().mockResolvedValue({}) });

      await service.trackInteraction(suitId, 'try_on');

      expect(mockSuitModel.findByIdAndUpdate).toHaveBeenCalledWith(
        suitId,
        { $inc: { popularity: 3 } },
      );
    });

    it('should track an add_to_cart interaction with 5 popularity points', async () => {
      const suitId = new Types.ObjectId().toHexString();
      const savedInteraction = { _id: new Types.ObjectId(), suitId, action: 'add_to_cart' };

      MockInteractionModelConstructor.mockImplementationOnce((data: any) => ({
        ...data,
        _id: savedInteraction._id,
        save: jest.fn().mockResolvedValue(savedInteraction),
      }));

      mockSuitModel.findByIdAndUpdate.mockReturnValue({ exec: jest.fn().mockResolvedValue({}) });

      await service.trackInteraction(suitId, 'add_to_cart');

      expect(mockSuitModel.findByIdAndUpdate).toHaveBeenCalledWith(
        suitId,
        { $inc: { popularity: 5 } },
      );
    });

    it('should track an order interaction with 10 popularity points', async () => {
      const suitId = new Types.ObjectId().toHexString();
      const savedInteraction = { _id: new Types.ObjectId(), suitId, action: 'order' };

      MockInteractionModelConstructor.mockImplementationOnce((data: any) => ({
        ...data,
        _id: savedInteraction._id,
        save: jest.fn().mockResolvedValue(savedInteraction),
      }));

      mockSuitModel.findByIdAndUpdate.mockReturnValue({ exec: jest.fn().mockResolvedValue({}) });

      await service.trackInteraction(suitId, 'order');

      expect(mockSuitModel.findByIdAndUpdate).toHaveBeenCalledWith(
        suitId,
        { $inc: { popularity: 10 } },
      );
    });

    it('should track interaction without userId (anonymous)', async () => {
      const suitId = new Types.ObjectId().toHexString();
      const savedInteraction = { _id: new Types.ObjectId(), suitId, action: 'view' };

      MockInteractionModelConstructor.mockImplementationOnce((data: any) => ({
        ...data,
        _id: savedInteraction._id,
        save: jest.fn().mockResolvedValue(savedInteraction),
      }));

      mockSuitModel.findByIdAndUpdate.mockReturnValue({ exec: jest.fn().mockResolvedValue({}) });

      const result = await service.trackInteraction(suitId, 'view', undefined, 'session-123');

      expect(result).toBeDefined();
    });
  });

  describe('getSuitPopularity', () => {
    it('should return popularity metrics for a suit', async () => {
      const suitId = new Types.ObjectId().toHexString();

      mockInteractionModel.aggregate.mockReturnValue({
        exec: jest.fn().mockResolvedValue([
          { _id: 'view', count: 100, lastInteraction: new Date() },
          { _id: 'try_on', count: 20, lastInteraction: new Date() },
          { _id: 'add_to_cart', count: 10, lastInteraction: new Date() },
          { _id: 'order', count: 5, lastInteraction: new Date() },
        ]),
      });

      const result = await service.getSuitPopularity(suitId);

      expect(result.views).toBe(100);
      expect(result.tryOns).toBe(20);
      expect(result.addToCarts).toBe(10);
      expect(result.orders).toBe(5);
      expect(result.totalInteractions).toBe(135);
    });

    it('should return zero metrics when no interactions exist', async () => {
      const suitId = new Types.ObjectId().toHexString();

      mockInteractionModel.aggregate.mockReturnValue({
        exec: jest.fn().mockResolvedValue([]),
      });

      const result = await service.getSuitPopularity(suitId);

      expect(result.views).toBe(0);
      expect(result.tryOns).toBe(0);
      expect(result.addToCarts).toBe(0);
      expect(result.orders).toBe(0);
      expect(result.totalInteractions).toBe(0);
    });
  });

  describe('updatePopularityScores', () => {
    it('should recalculate popularity for all suits', async () => {
      const suits = [
        { _id: new Types.ObjectId() },
        { _id: new Types.ObjectId() },
      ];

      mockSuitModel.find.mockReturnValue({ exec: jest.fn().mockResolvedValue(suits) });

      mockInteractionModel.aggregate.mockReturnValue({
        exec: jest.fn().mockResolvedValue([
          { _id: 'view', count: 10, lastInteraction: new Date() },
          { _id: 'order', count: 2, lastInteraction: new Date() },
        ]),
      });

      mockSuitModel.findByIdAndUpdate.mockReturnValue({ exec: jest.fn().mockResolvedValue({}) });

      const result = await service.updatePopularityScores();

      expect(result.updated).toBe(2);
      expect(mockSuitModel.findByIdAndUpdate).toHaveBeenCalledTimes(2);
    });
  });

  describe('getTrendingSuits', () => {
    it('should return trending suits within time period', async () => {
      const trendingData = [
        { suitId: new Types.ObjectId().toHexString(), interactions: 50, lastInteractionDate: new Date() },
        { suitId: new Types.ObjectId().toHexString(), interactions: 30, lastInteractionDate: new Date() },
      ];

      mockInteractionModel.aggregate.mockReturnValue({
        exec: jest.fn().mockResolvedValue(trendingData),
      });

      const result = await service.getTrendingSuits(7, 10);

      expect(result).toEqual(trendingData);
      expect(mockInteractionModel.aggregate).toHaveBeenCalled();
    });

    it('should return empty array when no trending data', async () => {
      mockInteractionModel.aggregate.mockReturnValue({
        exec: jest.fn().mockResolvedValue([]),
      });

      const result = await service.getTrendingSuits(7, 10);

      expect(result).toEqual([]);
    });
  });

  describe('getUserInteractionHistory', () => {
    it('should return user interaction history', async () => {
      const userId = new Types.ObjectId().toHexString();
      const interactions = [
        { _id: new Types.ObjectId(), suitId: 'suit1', action: 'view', createdAt: new Date() },
        { _id: new Types.ObjectId(), suitId: 'suit2', action: 'try_on', createdAt: new Date() },
      ];

      mockInteractionModel.find.mockReturnValue({
        populate: jest.fn().mockReturnValue({
          sort: jest.fn().mockReturnValue({
            limit: jest.fn().mockReturnValue({
              exec: jest.fn().mockResolvedValue(interactions),
            }),
          }),
        }),
      });

      const result = await service.getUserInteractionHistory(userId, 50);

      expect(result).toEqual(interactions);
      expect(result).toHaveLength(2);
    });
  });
});
