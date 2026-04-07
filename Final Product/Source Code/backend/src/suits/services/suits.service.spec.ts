import { Test, TestingModule } from '@nestjs/testing';
import { getModelToken } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { SuitsService } from './suits.service';
import { Suit, SuitDocument } from '../schemas/suit.schema';
import { NotFoundException, ForbiddenException } from '@nestjs/common';
import { CreateSuitDto } from '../dto/create-suit.dto';
import { UpdateSuitDto } from '../dto/update-suit.dto';
import { S3Service } from '../../common/services/s3.service';

describe('SuitsService', () => {
  let service: SuitsService;
  let model: Model<SuitDocument>;

  const mockTailorId = new Types.ObjectId().toHexString();
  const mockSuitId = new Types.ObjectId().toHexString();

  const mockSuit = {
    _id: mockSuitId,
    tailorId: new Types.ObjectId(mockTailorId),
    name: 'Classic Business Suit',
    description: 'A timeless business suit',
    basePrice: 500,
    category: 'business',
    images: ['image1.jpg'],
    availableFabrics: [{ name: 'Wool', priceModifier: 0 }],
    availableStyles: [{ name: 'Slim Fit', priceModifier: 50 }],
    availableColors: [{ name: 'Navy', hexCode: '#000080', priceModifier: 0 }],
    customizationOptions: { hasLining: true, hasMonogram: true },
    isActive: true,
    orderCount: 0,
    createdAt: new Date(),
    updatedAt: new Date(),
    save: jest.fn().mockResolvedValue(this),
    toObject: jest.fn().mockReturnValue(this),
  };

  const mockS3Service = {
    generateSuitAssetKey: jest
      .fn()
      .mockImplementation((suitId: string, fileName: string) => `suits/${suitId}/${fileName}`),
    getSignedUploadUrl: jest.fn().mockResolvedValue('https://s3.example.com/upload'),
    getPublicUrl: jest.fn().mockImplementation((key: string) => `https://cdn.example.com/${key}`),
  };

  // Create a mock constructor function
  const mockSuitModelConstructor = jest.fn().mockImplementation((data) => ({
    ...data,
    save: jest.fn().mockResolvedValue({ ...mockSuit, ...data }),
  }));

  // Add static methods to the constructor
  Object.assign(mockSuitModelConstructor, {
    find: jest.fn(),
    findById: jest.fn(),
    findByIdAndUpdate: jest.fn(),
    findByIdAndDelete: jest.fn(),
    countDocuments: jest.fn(),
  });

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        SuitsService,
        {
          provide: getModelToken(Suit.name),
          useValue: mockSuitModelConstructor,
        },
        {
          provide: S3Service,
          useValue: mockS3Service,
        },
      ],
    }).compile();

    service = module.get<SuitsService>(SuitsService);
    model = module.get<Model<SuitDocument>>(getModelToken(Suit.name));

    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('create', () => {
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

      const result = await service.create(mockTailorId, createSuitDto);

      expect(mockSuitModelConstructor).toHaveBeenCalled();
      expect(result).toBeDefined();
    });
  });

  describe('findAll', () => {
    it('should return paginated suits list', async () => {
      const suits = [mockSuit];
      mockSuitModelConstructor.find.mockReturnValue({
        populate: jest.fn().mockReturnValue({
          skip: jest.fn().mockReturnValue({
            limit: jest.fn().mockReturnValue({
              sort: jest.fn().mockReturnValue({
                exec: jest.fn().mockResolvedValue(suits),
              }),
            }),
          }),
        }),
      });

      const result = await service.findAll({}, 0, 10);

      expect(mockSuitModelConstructor.find).toHaveBeenCalledWith({});
      expect(result).toEqual(suits);
    });

    it('should filter by category if provided', async () => {
      const suits = [mockSuit];
      mockSuitModelConstructor.find.mockReturnValue({
        populate: jest.fn().mockReturnValue({
          skip: jest.fn().mockReturnValue({
            limit: jest.fn().mockReturnValue({
              sort: jest.fn().mockReturnValue({
                exec: jest.fn().mockResolvedValue(suits),
              }),
            }),
          }),
        }),
      });

      await service.findAll({ category: 'business' }, 0, 10);

      expect(mockSuitModelConstructor.find).toHaveBeenCalledWith({ category: 'business' });
    });
  });

  describe('findById', () => {
    it('should return a suit by id', async () => {
      mockSuitModelConstructor.findById.mockReturnValue({
        populate: jest.fn().mockReturnValue({
          exec: jest.fn().mockResolvedValue(mockSuit),
        }),
      });

      const result = await service.findById(mockSuitId);

      expect(mockSuitModelConstructor.findById).toHaveBeenCalledWith(mockSuitId);
      expect(result).toEqual(mockSuit);
    });

    it('should return null if suit not found', async () => {
      mockSuitModelConstructor.findById.mockReturnValue({
        populate: jest.fn().mockReturnValue({
          exec: jest.fn().mockResolvedValue(null),
        }),
      });

      const result = await service.findById(mockSuitId);

      expect(result).toBeNull();
    });
  });

  describe('findByTailor', () => {
    it('should return suits by tailor id', async () => {
      const suits = [mockSuit];
      mockSuitModelConstructor.find.mockReturnValue({
        sort: jest.fn().mockReturnValue({
          exec: jest.fn().mockResolvedValue(suits),
        }),
      });

      const result = await service.findByTailor(mockTailorId);

      expect(result).toEqual(suits);
    });
  });

  describe('update', () => {
    it('should update a suit', async () => {
      const updateSuitDto: UpdateSuitDto = { name: 'Updated Suit Name' };
      
      mockSuitModelConstructor.findById.mockReturnValue({
        exec: jest.fn().mockResolvedValue(mockSuit),
      });
      mockSuitModelConstructor.findByIdAndUpdate.mockReturnValue({
        populate: jest.fn().mockReturnValue({
          exec: jest.fn().mockResolvedValue({ ...mockSuit, ...updateSuitDto }),
        }),
      });

      const result = await service.update(mockSuitId, mockTailorId, updateSuitDto);

      expect(mockSuitModelConstructor.findByIdAndUpdate).toHaveBeenCalledWith(
        mockSuitId,
        updateSuitDto,
        { new: true },
      );
      expect(result.name).toBe('Updated Suit Name');
    });

    it('should throw NotFoundException if suit not found', async () => {
      mockSuitModelConstructor.findById.mockReturnValue({
        exec: jest.fn().mockResolvedValue(null),
      });

      await expect(
        service.update(mockSuitId, mockTailorId, { name: 'New Name' }),
      ).rejects.toThrow(NotFoundException);
    });

    it('should throw ForbiddenException if tailor does not own suit', async () => {
      const differentTailorId = new Types.ObjectId().toHexString();
      
      mockSuitModelConstructor.findById.mockReturnValue({
        exec: jest.fn().mockResolvedValue(mockSuit),
      });

      await expect(
        service.update(mockSuitId, differentTailorId, { name: 'New Name' }),
      ).rejects.toThrow(ForbiddenException);
    });
  });

  describe('delete', () => {
    it('should delete a suit', async () => {
      mockSuitModelConstructor.findById.mockReturnValue({
        exec: jest.fn().mockResolvedValue(mockSuit),
      });
      mockSuitModelConstructor.findByIdAndDelete.mockReturnValue({
        exec: jest.fn().mockResolvedValue(mockSuit),
      });

      await service.delete(mockSuitId, mockTailorId);

      expect(mockSuitModelConstructor.findByIdAndDelete).toHaveBeenCalledWith(mockSuitId);
    });

    it('should throw NotFoundException if suit not found', async () => {
      mockSuitModelConstructor.findById.mockReturnValue({
        exec: jest.fn().mockResolvedValue(null),
      });

      await expect(
        service.delete(mockSuitId, mockTailorId),
      ).rejects.toThrow(NotFoundException);
    });

    it('should throw ForbiddenException if tailor does not own suit', async () => {
      const differentTailorId = new Types.ObjectId().toHexString();
      
      mockSuitModelConstructor.findById.mockReturnValue({
        exec: jest.fn().mockResolvedValue(mockSuit),
      });

      await expect(
        service.delete(mockSuitId, differentTailorId),
      ).rejects.toThrow(ForbiddenException);
    });
  });

  describe('toggleActive', () => {
    it('should toggle active status', async () => {
      const saveMock = jest.fn().mockResolvedValue({ ...mockSuit, isActive: false });
      mockSuitModelConstructor.findById.mockReturnValue({
        exec: jest.fn().mockResolvedValue({ ...mockSuit, save: saveMock }),
      });

      const result = await service.toggleActive(mockSuitId, mockTailorId);

      expect(saveMock).toHaveBeenCalled();
    });

    it('should throw NotFoundException if suit not found', async () => {
      mockSuitModelConstructor.findById.mockReturnValue({
        exec: jest.fn().mockResolvedValue(null),
      });

      await expect(
        service.toggleActive(mockSuitId, mockTailorId),
      ).rejects.toThrow(NotFoundException);
    });

    it('should throw ForbiddenException if tailor does not own suit', async () => {
      const differentTailorId = new Types.ObjectId().toHexString();
      
      mockSuitModelConstructor.findById.mockReturnValue({
        exec: jest.fn().mockResolvedValue(mockSuit),
      });

      await expect(
        service.toggleActive(mockSuitId, differentTailorId),
      ).rejects.toThrow(ForbiddenException);
    });
  });

  describe('count', () => {
    it('should return count of suits', async () => {
      mockSuitModelConstructor.countDocuments.mockReturnValue({
        exec: jest.fn().mockResolvedValue(5),
      });

      const result = await service.count({ isActive: true });

      expect(mockSuitModelConstructor.countDocuments).toHaveBeenCalledWith({ isActive: true });
      expect(result).toBe(5);
    });
  });

  describe('createImageUploadUrls', () => {
    it('should create signed upload URLs for suit images', async () => {
      mockSuitModelConstructor.findById.mockReturnValue({
        exec: jest.fn().mockResolvedValue(mockSuit),
      });

      const result = await service.createImageUploadUrls(mockSuitId, mockTailorId, [
        {
          fileName: 'lookbook.png',
          contentType: 'image/png',
        },
      ]);

      expect(mockS3Service.generateSuitAssetKey).toHaveBeenCalledWith(
        mockSuitId,
        expect.stringMatching(/\.png$/),
      );
      expect(mockS3Service.getSignedUploadUrl).toHaveBeenCalledWith({
        key: expect.stringMatching(/^suits\/.+\.png$/),
        contentType: 'image/png',
      });
      expect(result).toEqual({
        uploads: [
          {
            key: expect.stringMatching(/^suits\/.+\.png$/),
            uploadUrl: 'https://s3.example.com/upload',
            publicUrl: expect.stringMatching(/^https:\/\/cdn\.example\.com\/suits\/.+\.png$/),
          },
        ],
        expiresIn: 3600,
      });
    });

    it('should default to jpeg when content type is missing or invalid', async () => {
      mockSuitModelConstructor.findById.mockReturnValue({
        exec: jest.fn().mockResolvedValue(mockSuit),
      });

      await service.createImageUploadUrls(mockSuitId, mockTailorId, [
        {
          fileName: 'legacy-image',
          contentType: undefined,
        },
      ]);

      expect(mockS3Service.generateSuitAssetKey).toHaveBeenCalledWith(
        mockSuitId,
        expect.stringMatching(/\.jpg$/),
      );
      expect(mockS3Service.getSignedUploadUrl).toHaveBeenCalledWith({
        key: expect.stringMatching(/^suits\/.+\.jpg$/),
        contentType: 'image/jpeg',
      });
    });
  });

  describe('incrementOrderCount', () => {
    it('should increment the order count', async () => {
      mockSuitModelConstructor.findByIdAndUpdate.mockReturnValue({
        exec: jest.fn().mockResolvedValue({ ...mockSuit, orderCount: 1 }),
      });

      await service.incrementOrderCount(mockSuitId);

      expect(mockSuitModelConstructor.findByIdAndUpdate).toHaveBeenCalledWith(
        mockSuitId,
        { $inc: { orderCount: 1 } },
      );
    });
  });
});
