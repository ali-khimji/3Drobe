import { Test, TestingModule } from '@nestjs/testing';
import { SuitsController } from './suits.controller';
import { SuitsService } from '../services/suits.service';
import { JwtAuthGuard } from '../../auth/guards/jwt-auth.guard';
import { TailorGuard } from '../../auth/guards/tailor.guard';
import { Types } from 'mongoose';
import { CreateSuitDto } from '../dto/create-suit.dto';
import { UpdateSuitDto } from '../dto/update-suit.dto';
import { NotFoundException, BadRequestException } from '@nestjs/common';

describe('SuitsController', () => {
  let controller: SuitsController;
  let suitsService: any;

  const mockTailorId = new Types.ObjectId().toHexString();
  const mockSuitId = '674a1b2c3d4e5f6a7b8c9d0e';

  const mockSuit = {
    _id: mockSuitId,
    tailorId: { _id: mockTailorId, name: 'John Tailor', avatarUrl: null },
    name: 'Classic Business Suit',
    description: 'A timeless business suit',
    basePrice: 500,
    category: 'two-piece',
    images: ['image1.jpg'],
    availableFabrics: [{ name: 'Wool', priceModifier: 0 }],
    availableStyles: [{ name: 'Slim Fit', priceModifier: 50 }],
    availableColors: [{ name: 'Navy', hexCode: '#000080', priceModifier: 0 }],
    customizationOptions: {},
    isActive: true,
    orderCount: 0,
    occasions: [],
    createdAt: new Date(),
    updatedAt: new Date(),
    toObject: function() { return this; },
  };

  const mockRequest = {
    user: {
      _id: mockTailorId,
      email: 'tailor@test.com',
      role: 'tailor',
    },
  };

  beforeEach(async () => {
    suitsService = {
      create: jest.fn(),
      findAll: jest.fn(),
      findById: jest.fn(),
      findByTailor: jest.fn(),
      update: jest.fn(),
      delete: jest.fn(),
      toggleActive: jest.fn(),
      count: jest.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      controllers: [SuitsController],
      providers: [
        { provide: SuitsService, useValue: suitsService },
      ],
    })
      .overrideGuard(JwtAuthGuard)
      .useValue({ canActivate: () => true })
      .overrideGuard(TailorGuard)
      .useValue({ canActivate: () => true })
      .compile();

    controller = module.get<SuitsController>(SuitsController);

    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });

  describe('getAllSuits', () => {
    it('should return paginated suits list', async () => {
      suitsService.findAll.mockResolvedValue([mockSuit]);
      suitsService.count.mockResolvedValue(1);

      const result = await controller.getAllSuits();

      expect(result.suits).toHaveLength(1);
      expect(result.pagination.total).toBe(1);
      expect(result.pagination.page).toBe(1);
    });

    it('should filter by category if provided', async () => {
      suitsService.findAll.mockResolvedValue([mockSuit]);
      suitsService.count.mockResolvedValue(1);

      const result = await controller.getAllSuits('two-piece');

      expect(suitsService.findAll).toHaveBeenCalledWith(
        expect.objectContaining({ category: 'two-piece', isActive: true }),
        0,
        20,
      );
    });

    it('should filter by price range', async () => {
      suitsService.findAll.mockResolvedValue([mockSuit]);
      suitsService.count.mockResolvedValue(1);

      const result = await controller.getAllSuits(undefined, undefined, '100', '1000');

      expect(suitsService.findAll).toHaveBeenCalledWith(
        expect.objectContaining({
          isActive: true,
          basePrice: { $gte: 100, $lte: 1000 },
        }),
        0,
        20,
      );
    });

    it('should handle pagination', async () => {
      suitsService.findAll.mockResolvedValue([mockSuit]);
      suitsService.count.mockResolvedValue(50);

      const result = await controller.getAllSuits(undefined, undefined, undefined, undefined, '3', '10');

      expect(suitsService.findAll).toHaveBeenCalledWith(
        expect.any(Object),
        20, // skip = (3-1) * 10
        10,
      );
      expect(result.pagination.page).toBe(3);
      expect(result.pagination.limit).toBe(10);
      expect(result.pagination.totalPages).toBe(5);
    });
  });

  describe('getSuitById', () => {
    it('should return a suit by id', async () => {
      suitsService.findById.mockResolvedValue(mockSuit);

      const result = await controller.getSuitById(mockSuitId);

      expect(suitsService.findById).toHaveBeenCalledWith(mockSuitId);
      expect(result.name).toBe('Classic Business Suit');
    });

    it('should throw NotFoundException if suit not found', async () => {
      suitsService.findById.mockResolvedValue(null);

      await expect(controller.getSuitById(mockSuitId)).rejects.toThrow(NotFoundException);
    });

    it('should throw BadRequestException for invalid ID format', async () => {
      await expect(controller.getSuitById('invalid-id')).rejects.toThrow(BadRequestException);
    });
  });

  describe('getSuitsByTailor', () => {
    it('should return suits by tailor id', async () => {
      suitsService.findByTailor.mockResolvedValue([mockSuit]);

      const result = await controller.getSuitsByTailor(mockTailorId);

      expect(suitsService.findByTailor).toHaveBeenCalledWith(mockTailorId);
      expect(result).toHaveLength(1);
    });

    it('should throw BadRequestException for invalid tailor ID', async () => {
      await expect(controller.getSuitsByTailor('invalid-id')).rejects.toThrow(BadRequestException);
    });
  });

  describe('createSuit', () => {
    it('should create a new suit', async () => {
      const createSuitDto: CreateSuitDto = {
        name: 'Classic Business Suit',
        description: 'A timeless business suit',
        basePrice: 500,
        category: 'two-piece',
        availableFabrics: [{ name: 'Wool', priceModifier: 0 }],
        availableStyles: [{ name: 'Slim Fit', priceModifier: 50 }],
        availableColors: [{ name: 'Navy', hexCode: '#000080', priceModifier: 0 }],
      };

      suitsService.create.mockResolvedValue(mockSuit);

      const result = await controller.createSuit(mockRequest, createSuitDto);

      expect(suitsService.create).toHaveBeenCalledWith(mockTailorId, createSuitDto);
      expect(result.name).toBe('Classic Business Suit');
    });
  });

  describe('getMySuits', () => {
    it('should return tailor own suits', async () => {
      suitsService.findByTailor.mockResolvedValue([mockSuit]);

      const result = await controller.getMySuits(mockRequest);

      expect(suitsService.findByTailor).toHaveBeenCalledWith(mockTailorId);
      expect(result).toHaveLength(1);
    });
  });

  describe('updateSuit', () => {
    it('should update a suit', async () => {
      const updateSuitDto: UpdateSuitDto = { name: 'Updated Suit Name' };
      const updatedSuit = { ...mockSuit, name: 'Updated Suit Name' };

      suitsService.update.mockResolvedValue(updatedSuit);

      const result = await controller.updateSuit(mockRequest, mockSuitId, updateSuitDto);

      expect(suitsService.update).toHaveBeenCalledWith(mockSuitId, mockTailorId, updateSuitDto);
      expect(result.name).toBe('Updated Suit Name');
    });

    it('should throw NotFoundException if suit not found', async () => {
      suitsService.update.mockResolvedValue(null);

      await expect(
        controller.updateSuit(mockRequest, mockSuitId, { name: 'New Name' }),
      ).rejects.toThrow(NotFoundException);
    });

    it('should throw BadRequestException for invalid ID', async () => {
      await expect(
        controller.updateSuit(mockRequest, 'invalid-id', { name: 'New Name' }),
      ).rejects.toThrow(BadRequestException);
    });
  });

  describe('toggleSuit', () => {
    it('should toggle active status', async () => {
      const toggledSuit = { ...mockSuit, isActive: false };

      suitsService.toggleActive.mockResolvedValue(toggledSuit);

      const result = await controller.toggleSuit(mockRequest, mockSuitId);

      expect(suitsService.toggleActive).toHaveBeenCalledWith(mockSuitId, mockTailorId);
      expect(result.isActive).toBe(false);
    });

    it('should throw NotFoundException if suit not found', async () => {
      suitsService.toggleActive.mockResolvedValue(null);

      await expect(controller.toggleSuit(mockRequest, mockSuitId)).rejects.toThrow(NotFoundException);
    });
  });

  describe('deleteSuit', () => {
    it('should delete a suit', async () => {
      suitsService.delete.mockResolvedValue(undefined);

      const result = await controller.deleteSuit(mockRequest, mockSuitId);

      expect(suitsService.delete).toHaveBeenCalledWith(mockSuitId, mockTailorId);
      expect(result).toEqual({ message: 'Suit deleted successfully' });
    });

    it('should throw BadRequestException for invalid ID', async () => {
      await expect(controller.deleteSuit(mockRequest, 'invalid-id')).rejects.toThrow(BadRequestException);
    });
  });
});
