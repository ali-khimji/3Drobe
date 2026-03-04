import { Test, TestingModule } from '@nestjs/testing';
import { RecommendationsController } from './recommendations.controller';
import { RecommendationsService } from '../services/recommendations.service';
import { BadRequestException } from '@nestjs/common';
import { Types } from 'mongoose';

describe('RecommendationsController', () => {
  let controller: RecommendationsController;
  let recommendationsService: any;

  beforeEach(async () => {
    recommendationsService = {
      getByOccasion: jest.fn(),
      getPopular: jest.fn(),
      getSimilar: jest.fn(),
      getBestFit: jest.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      controllers: [RecommendationsController],
      providers: [
        { provide: RecommendationsService, useValue: recommendationsService },
      ],
    }).compile();

    controller = module.get<RecommendationsController>(RecommendationsController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });

  describe('getSuitsByOccasion', () => {
    it('should return suits for a valid occasion', async () => {
      const suits = [
        { _id: 'suit1', name: 'Wedding Suit', category: 'formal', basePrice: 800, occasions: ['wedding'] },
      ];
      recommendationsService.getByOccasion.mockResolvedValue(suits);

      const result = await controller.getSuitsByOccasion('wedding');

      expect(result.suits).toHaveLength(1);
      expect(result.sortedBy).toBe('Popularity & Order Count');
    });

    it('should return empty array when no suits match', async () => {
      recommendationsService.getByOccasion.mockResolvedValue([]);

      const result = await controller.getSuitsByOccasion('wedding');

      expect(result.suits).toEqual([]);
    });

    it('should throw BadRequestException for invalid occasion', async () => {
      await expect(
        controller.getSuitsByOccasion('invalid-occasion'),
      ).rejects.toThrow(BadRequestException);
    });

    it('should throw BadRequestException for invalid limit', async () => {
      await expect(
        controller.getSuitsByOccasion('wedding', '0'),
      ).rejects.toThrow(BadRequestException);
    });

    it('should throw BadRequestException for limit > 50', async () => {
      await expect(
        controller.getSuitsByOccasion('wedding', '100'),
      ).rejects.toThrow(BadRequestException);
    });
  });

  describe('getPopularSuits', () => {
    it('should return popular suits', async () => {
      const suits = [
        { _id: 'suit1', name: 'Popular Suit', category: 'business', basePrice: 500, occasions: [] },
      ];
      recommendationsService.getPopular.mockResolvedValue(suits);

      const result = await controller.getPopularSuits();

      expect(result.suits).toHaveLength(1);
      expect(result.sortedBy).toBe('Order Count & Popularity');
    });

    it('should return empty array when no suits', async () => {
      recommendationsService.getPopular.mockResolvedValue([]);

      const result = await controller.getPopularSuits();

      expect(result.suits).toEqual([]);
    });

    it('should throw BadRequestException for invalid limit', async () => {
      await expect(controller.getPopularSuits('0')).rejects.toThrow(BadRequestException);
    });
  });

  describe('getSimilarSuits', () => {
    it('should return similar suits', async () => {
      const suitId = new Types.ObjectId().toHexString();
      const suits = [
        { _id: 'similar1', name: 'Similar Suit', category: 'business', basePrice: 550, occasions: [] },
      ];
      recommendationsService.getSimilar.mockResolvedValue(suits);

      const result = await controller.getSimilarSuits(suitId);

      expect(result.suits).toHaveLength(1);
      expect(result.sortedBy).toBe('Similar Category & Price Range');
    });

    it('should throw BadRequestException for invalid suitId', async () => {
      await expect(
        controller.getSimilarSuits('invalid-id'),
      ).rejects.toThrow(BadRequestException);
    });

    it('should throw BadRequestException for invalid limit', async () => {
      const suitId = new Types.ObjectId().toHexString();
      await expect(
        controller.getSimilarSuits(suitId, '0'),
      ).rejects.toThrow(BadRequestException);
    });

    it('should return empty when no similar suits', async () => {
      const suitId = new Types.ObjectId().toHexString();
      recommendationsService.getSimilar.mockResolvedValue(null);

      const result = await controller.getSimilarSuits(suitId);

      expect(result.suits).toEqual([]);
    });
  });

  describe('getBestFitRecommendations', () => {
    it('should return personalized recommendations', async () => {
      const results = [
        {
          suit: { _id: 'suit1', name: 'Best Suit', category: 'business', basePrice: 500, occasions: ['business'] },
          score: 25,
          reasons: ['Matches your style preference', 'Within your price range'],
        },
      ];
      recommendationsService.getBestFit.mockResolvedValue(results);

      const result = await controller.getBestFitRecommendations(
        { user: { _id: 'user1' } },
      );

      expect(result.recommendations).toHaveLength(1);
      expect(result.basis).toContain('Personalized');
    });

    it('should return empty when no recommendations', async () => {
      recommendationsService.getBestFit.mockResolvedValue([]);

      const result = await controller.getBestFitRecommendations(
        { user: { _id: 'user1' } },
      );

      expect(result.recommendations).toEqual([]);
    });

    it('should throw BadRequestException for invalid limit', async () => {
      await expect(
        controller.getBestFitRecommendations(
          { user: { _id: 'user1' } },
          '0',
        ),
      ).rejects.toThrow(BadRequestException);
    });

    it('should throw BadRequestException if user not authenticated', async () => {
      await expect(
        controller.getBestFitRecommendations({ user: null }),
      ).rejects.toThrow(BadRequestException);
    });
  });
});
