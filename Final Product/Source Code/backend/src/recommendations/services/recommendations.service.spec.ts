import { Test, TestingModule } from '@nestjs/testing';
import { getModelToken } from '@nestjs/mongoose';
import { Types } from 'mongoose';
import { NotFoundException } from '@nestjs/common';
import { RecommendationsService } from './recommendations.service';

describe('RecommendationsService', () => {
  let service: RecommendationsService;

  const mockSuitModel = {
    find: jest.fn(),
    findById: jest.fn(),
    findByIdAndUpdate: jest.fn(),
  };

  const mockUserModel = {
    findById: jest.fn(),
  };

  const mockPreferencesModel = {
    findOne: jest.fn(),
  };

  const mockMeasurementModel = {
    findOne: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        RecommendationsService,
        { provide: getModelToken('Suit'), useValue: mockSuitModel },
        { provide: getModelToken('User'), useValue: mockUserModel },
        { provide: getModelToken('UserPreferences'), useValue: mockPreferencesModel },
        { provide: getModelToken('Measurement'), useValue: mockMeasurementModel },
      ],
    }).compile();

    service = module.get<RecommendationsService>(RecommendationsService);
    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('getByOccasion', () => {
    it('should return suits filtered by occasion', async () => {
      const suits = [{ _id: 'suit1', name: 'Wedding Suit', occasions: ['wedding'] }];
      mockSuitModel.find.mockReturnValue({
        populate: jest.fn().mockReturnValue({
          sort: jest.fn().mockReturnValue({
            limit: jest.fn().mockReturnValue({
              exec: jest.fn().mockResolvedValue(suits),
            }),
          }),
        }),
      });

      const result = await service.getByOccasion('wedding', 10);
      expect(result).toEqual(suits);
    });

    it('should return empty array when no suits match', async () => {
      mockSuitModel.find.mockReturnValue({
        populate: jest.fn().mockReturnValue({
          sort: jest.fn().mockReturnValue({
            limit: jest.fn().mockReturnValue({
              exec: jest.fn().mockResolvedValue([]),
            }),
          }),
        }),
      });

      const result = await service.getByOccasion('wedding');
      expect(result).toEqual([]);
    });
  });

  describe('getPopular', () => {
    it('should return popular suits sorted by order count', async () => {
      const suits = [{ _id: 'suit1', name: 'Popular Suit', orderCount: 50 }];
      mockSuitModel.find.mockReturnValue({
        populate: jest.fn().mockReturnValue({
          sort: jest.fn().mockReturnValue({
            limit: jest.fn().mockReturnValue({
              exec: jest.fn().mockResolvedValue(suits),
            }),
          }),
        }),
      });

      const result = await service.getPopular(10);
      expect(result).toEqual(suits);
    });
  });

  describe('getSimilar', () => {
    it('should return similar suits based on category and price', async () => {
      const referenceSuit = {
        _id: new Types.ObjectId(),
        category: 'business',
        basePrice: 500,
        availableStyles: [{ name: 'Slim' }],
        availableFabrics: [{ name: 'Wool' }],
      };
      const similarSuits = [{ _id: 'similar1', name: 'Similar Suit' }];

      mockSuitModel.findById.mockReturnValue({
        exec: jest.fn().mockResolvedValue(referenceSuit),
      });

      mockSuitModel.find.mockReturnValue({
        populate: jest.fn().mockReturnValue({
          sort: jest.fn().mockReturnValue({
            limit: jest.fn().mockReturnValue({
              exec: jest.fn().mockResolvedValue(similarSuits),
            }),
          }),
        }),
      });

      const result = await service.getSimilar(referenceSuit._id.toHexString(), 5);
      expect(result).toEqual(similarSuits);
    });

    it('should throw NotFoundException if reference suit not found', async () => {
      mockSuitModel.findById.mockReturnValue({
        exec: jest.fn().mockResolvedValue(null),
      });

      await expect(
        service.getSimilar(new Types.ObjectId().toHexString()),
      ).rejects.toThrow(NotFoundException);
    });

    it('should handle suit with no styles or fabrics', async () => {
      const referenceSuit = {
        _id: new Types.ObjectId(),
        category: 'casual',
        basePrice: 200,
        availableStyles: [],
        availableFabrics: [],
      };

      mockSuitModel.findById.mockReturnValue({
        exec: jest.fn().mockResolvedValue(referenceSuit),
      });

      mockSuitModel.find.mockReturnValue({
        populate: jest.fn().mockReturnValue({
          sort: jest.fn().mockReturnValue({
            limit: jest.fn().mockReturnValue({
              exec: jest.fn().mockResolvedValue([]),
            }),
          }),
        }),
      });

      const result = await service.getSimilar(referenceSuit._id.toHexString());
      expect(result).toEqual([]);
    });
  });

  describe('getBestFit', () => {
    it('should return scored recommendations based on user preferences', async () => {
      const userId = new Types.ObjectId().toHexString();
      const preferences = {
        preferredStyles: ['Slim Fit'],
        preferredColors: ['navy'],
        preferredFabrics: ['wool'],
        priceRange: { min: 300, max: 700 },
        occasions: ['business'],
      };

      mockPreferencesModel.findOne.mockReturnValue({
        exec: jest.fn().mockResolvedValue(preferences),
      });
      mockMeasurementModel.findOne.mockReturnValue({
        sort: jest.fn().mockReturnValue({
          exec: jest.fn().mockResolvedValue(null),
        }),
      });

      const suits = [
        {
          _id: new Types.ObjectId(),
          name: 'Business Suit',
          category: 'business',
          basePrice: 500,
          availableStyles: [{ name: 'Slim Fit' }],
          availableFabrics: [{ name: 'Wool Blend' }],
          availableColors: ['navy'],
          occasions: ['business'],
          orderCount: 25,
          toObject: function () { return this; },
        },
      ];

      mockSuitModel.find.mockReturnValue({
        populate: jest.fn().mockReturnValue({
          exec: jest.fn().mockResolvedValue(suits),
        }),
      });

      const result = await service.getBestFit(userId, 10);
      expect(result).toHaveLength(1);
      expect(result[0].score).toBeGreaterThan(0);
      expect(result[0].reasons).toBeDefined();
    });

    it('should return results with base score when no preferences', async () => {
      const userId = new Types.ObjectId().toHexString();

      mockPreferencesModel.findOne.mockReturnValue({
        exec: jest.fn().mockResolvedValue(null),
      });
      mockMeasurementModel.findOne.mockReturnValue({
        sort: jest.fn().mockReturnValue({
          exec: jest.fn().mockResolvedValue(null),
        }),
      });

      const suits = [
        {
          _id: new Types.ObjectId(),
          name: 'Any Suit',
          category: 'casual',
          basePrice: 300,
          availableStyles: [],
          availableFabrics: [],
          availableColors: [],
          occasions: [],
          orderCount: 0,
          toObject: function () { return this; },
        },
      ];

      mockSuitModel.find.mockReturnValue({
        populate: jest.fn().mockReturnValue({
          exec: jest.fn().mockResolvedValue(suits),
        }),
      });

      const result = await service.getBestFit(userId, 10);
      expect(result).toHaveLength(1);
      expect(result[0].score).toBeGreaterThanOrEqual(1);
    });

    it('should return empty array when no suits exist', async () => {
      const userId = new Types.ObjectId().toHexString();

      mockPreferencesModel.findOne.mockReturnValue({
        exec: jest.fn().mockResolvedValue(null),
      });
      mockMeasurementModel.findOne.mockReturnValue({
        sort: jest.fn().mockReturnValue({
          exec: jest.fn().mockResolvedValue(null),
        }),
      });

      mockSuitModel.find.mockReturnValue({
        populate: jest.fn().mockReturnValue({
          exec: jest.fn().mockResolvedValue([]),
        }),
      });

      const result = await service.getBestFit(userId, 10);
      expect(result).toEqual([]);
    });
  });

  describe('incrementPopularity', () => {
    it('should increment suit popularity', async () => {
      const suitId = new Types.ObjectId().toHexString();
      mockSuitModel.findByIdAndUpdate.mockReturnValue({
        exec: jest.fn().mockResolvedValue({}),
      });

      await service.incrementPopularity(suitId);

      expect(mockSuitModel.findByIdAndUpdate).toHaveBeenCalledWith(
        suitId,
        { $inc: { popularity: 1 } },
      );
    });
  });
});
