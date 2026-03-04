import { Test, TestingModule } from '@nestjs/testing';
import { getModelToken } from '@nestjs/mongoose';
import { Types } from 'mongoose';
import { NotFoundException, BadRequestException, ForbiddenException } from '@nestjs/common';
import { ScansService } from './scans.service';
import { S3Service } from '../../common/services/s3.service';

describe('ScansService', () => {
  let service: ScansService;

  const mockUserId = new Types.ObjectId().toHexString();
  const mockScanId = new Types.ObjectId().toHexString();

  const mockScan = {
    _id: new Types.ObjectId(mockScanId),
    userId: new Types.ObjectId(mockUserId),
    status: 'uploading',
    userHeightCm: 180,
    expectedImageCount: 150,
    uploadedImageCount: 0,
    imageKeys: [],
    meshKey: 'mesh-key',
    resultsKey: 'results-key',
    createdAt: new Date(),
    save: jest.fn(),
  };

  const mockS3Service = {
    generateScanImageKey: jest.fn().mockReturnValue('scans/user/scan/0000.jpg'),
    getSignedUploadUrl: jest.fn().mockResolvedValue('https://s3.example.com/upload'),
    getSignedDownloadUrl: jest.fn().mockResolvedValue('https://s3.example.com/download'),
    deleteObjects: jest.fn().mockResolvedValue(undefined),
    deleteObject: jest.fn().mockResolvedValue(undefined),
  };

  const mockScanModel: any = jest.fn().mockImplementation((data) => ({
    ...data,
    _id: new Types.ObjectId(),
    imageKeys: [],
    save: jest.fn().mockResolvedValue({ ...data, _id: new Types.ObjectId() }),
  }));

  Object.assign(mockScanModel, {
    find: jest.fn(),
    findById: jest.fn(),
    findOne: jest.fn(),
    deleteOne: jest.fn(),
  });

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ScansService,
        { provide: getModelToken('Scan'), useValue: mockScanModel },
        { provide: S3Service, useValue: mockS3Service },
      ],
    }).compile();

    service = module.get<ScansService>(ScansService);
    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('initiateScan', () => {
    it('should create a scan and return upload URLs', async () => {
      const dto = { userHeightCm: 180, expectedImageCount: 3 };
      const scanInstance = {
        _id: new Types.ObjectId(),
        imageKeys: [],
        status: 'pending_upload',
        save: jest.fn().mockResolvedValue(undefined),
      };
      mockScanModel.mockImplementationOnce(() => scanInstance);

      const result = await service.initiateScan(mockUserId, dto);

      expect(result.scanId).toBeDefined();
      expect(result.uploadUrls).toHaveLength(3);
      expect(result.status).toBe('uploading');
      expect(scanInstance.save).toHaveBeenCalled();
    });

    it('should default to 150 images when not specified', async () => {
      const dto = { userHeightCm: 175 };
      const scanInstance = {
        _id: new Types.ObjectId(),
        imageKeys: [],
        status: 'pending_upload',
        save: jest.fn().mockResolvedValue(undefined),
      };
      mockScanModel.mockImplementationOnce(() => scanInstance);

      const result = await service.initiateScan(mockUserId, dto as any);

      expect(result.uploadUrls).toHaveLength(150);
    });
  });

  describe('completeScanUpload', () => {
    it('should mark scan upload as complete', async () => {
      const scan = {
        ...mockScan,
        userId: { toString: () => mockUserId },
        status: 'uploading',
        expectedImageCount: 150,
        save: jest.fn().mockResolvedValue(undefined),
      };
      mockScanModel.findById.mockResolvedValue(scan);

      const result = await service.completeScanUpload(mockUserId, mockScanId, 140);

      expect(result.status).toBe('uploaded');
      expect(scan.save).toHaveBeenCalled();
    });

    it('should throw BadRequestException if not in uploading state', async () => {
      const scan = {
        ...mockScan,
        userId: { toString: () => mockUserId },
        status: 'completed',
      };
      mockScanModel.findById.mockResolvedValue(scan);

      await expect(
        service.completeScanUpload(mockUserId, mockScanId, 140),
      ).rejects.toThrow(BadRequestException);
    });

    it('should throw BadRequestException if not enough images uploaded', async () => {
      const scan = {
        ...mockScan,
        userId: { toString: () => mockUserId },
        status: 'uploading',
        expectedImageCount: 150,
      };
      mockScanModel.findById.mockResolvedValue(scan);

      await expect(
        service.completeScanUpload(mockUserId, mockScanId, 50),
      ).rejects.toThrow(BadRequestException);
    });

    it('should throw NotFoundException if scan not found', async () => {
      mockScanModel.findById.mockResolvedValue(null);

      await expect(
        service.completeScanUpload(mockUserId, mockScanId, 140),
      ).rejects.toThrow(NotFoundException);
    });

    it('should throw ForbiddenException if not the scan owner', async () => {
      const otherUserId = new Types.ObjectId().toHexString();
      const scan = {
        ...mockScan,
        userId: { toString: () => otherUserId },
        status: 'uploading',
      };
      mockScanModel.findById.mockResolvedValue(scan);

      await expect(
        service.completeScanUpload(mockUserId, mockScanId, 140),
      ).rejects.toThrow(ForbiddenException);
    });
  });

  describe('getScanById', () => {
    it('should return scan by ID', async () => {
      const scan = {
        ...mockScan,
        _id: { toString: () => mockScanId },
        userId: { toString: () => mockUserId },
        status: 'uploaded',
        toObject: function () { return this; },
      };
      mockScanModel.findById.mockResolvedValue(scan);

      const result = await service.getScanById(mockUserId, mockScanId);
      expect(result).toBeDefined();
      expect(result.id).toBeDefined();
    });

    it('should throw NotFoundException if scan not found', async () => {
      mockScanModel.findById.mockResolvedValue(null);

      await expect(
        service.getScanById(mockUserId, mockScanId),
      ).rejects.toThrow(NotFoundException);
    });

    it('should throw ForbiddenException if not owner', async () => {
      const otherUserId = new Types.ObjectId().toHexString();
      const scan = {
        ...mockScan,
        userId: { toString: () => otherUserId },
      };
      mockScanModel.findById.mockResolvedValue(scan);

      await expect(
        service.getScanById(mockUserId, mockScanId),
      ).rejects.toThrow(ForbiddenException);
    });

    it('should throw BadRequestException for invalid scan ID', async () => {
      await expect(
        service.getScanById(mockUserId, 'invalid-id'),
      ).rejects.toThrow(BadRequestException);
    });
  });

  describe('getUserScans', () => {
    it('should return all scans for a user', async () => {
      const scans = [
        {
          ...mockScan,
          _id: { toString: () => mockScanId },
          userId: { toString: () => mockUserId },
          status: 'completed',
        },
      ];
      mockScanModel.find.mockReturnValue({
        sort: jest.fn().mockReturnValue({
          exec: jest.fn().mockResolvedValue(scans),
        }),
      });

      const result = await service.getUserScans(mockUserId);
      expect(result).toHaveLength(1);
    });
  });

  describe('getActiveScan', () => {
    it('should return the most recent completed scan', async () => {
      const scan = {
        ...mockScan,
        _id: { toString: () => mockScanId },
        userId: { toString: () => mockUserId },
        status: 'completed',
      };
      mockScanModel.findOne.mockReturnValue({
        sort: jest.fn().mockReturnValue({
          exec: jest.fn().mockResolvedValue(scan),
        }),
      });

      const result = await service.getActiveScan(mockUserId);
      expect(result).toBeDefined();
    });

    it('should return null when no completed scan exists', async () => {
      mockScanModel.findOne.mockReturnValue({
        sort: jest.fn().mockReturnValue({
          exec: jest.fn().mockResolvedValue(null),
        }),
      });

      const result = await service.getActiveScan(mockUserId);
      expect(result).toBeNull();
    });
  });

  describe('deleteScan', () => {
    it('should delete scan and S3 objects', async () => {
      const scan = {
        ...mockScan,
        _id: new Types.ObjectId(mockScanId),
        userId: { toString: () => mockUserId },
        imageKeys: ['key1', 'key2'],
        meshKey: 'mesh-key',
        resultsKey: 'results-key',
      };
      mockScanModel.findById.mockResolvedValue(scan);
      mockScanModel.deleteOne.mockResolvedValue({ deletedCount: 1 });

      await service.deleteScan(mockUserId, mockScanId);

      expect(mockS3Service.deleteObjects).toHaveBeenCalledWith(['key1', 'key2']);
      expect(mockS3Service.deleteObject).toHaveBeenCalledWith('mesh-key');
      expect(mockS3Service.deleteObject).toHaveBeenCalledWith('results-key');
      expect(mockScanModel.deleteOne).toHaveBeenCalled();
    });

    it('should still delete scan if S3 deletion fails', async () => {
      const scan = {
        ...mockScan,
        _id: new Types.ObjectId(mockScanId),
        userId: { toString: () => mockUserId },
        imageKeys: ['key1'],
        meshKey: null,
        resultsKey: null,
      };
      mockScanModel.findById.mockResolvedValue(scan);
      mockS3Service.deleteObjects.mockRejectedValueOnce(new Error('S3 error'));
      mockScanModel.deleteOne.mockResolvedValue({ deletedCount: 1 });

      await service.deleteScan(mockUserId, mockScanId);

      expect(mockScanModel.deleteOne).toHaveBeenCalled();
    });
  });

  describe('updateScanResults', () => {
    it('should update scan with processing results', async () => {
      const scan = {
        ...mockScan,
        save: jest.fn().mockResolvedValue(undefined),
      };
      mockScanModel.findById.mockResolvedValue(scan);

      await service.updateScanResults(mockScanId, {
        status: 'completed',
        meshKey: 'new-mesh',
        resultsKey: 'new-results',
        measurements: { height: 180, chest: 100 },
      });

      expect(scan.status).toBe('completed');
      expect(scan.meshKey).toBe('new-mesh');
      expect(scan.save).toHaveBeenCalled();
    });

    it('should throw NotFoundException if scan not found', async () => {
      mockScanModel.findById.mockResolvedValue(null);

      await expect(
        service.updateScanResults(mockScanId, { status: 'completed' }),
      ).rejects.toThrow(NotFoundException);
    });

    it('should update scan with error status', async () => {
      const scan = {
        ...mockScan,
        save: jest.fn().mockResolvedValue(undefined),
      };
      mockScanModel.findById.mockResolvedValue(scan);

      await service.updateScanResults(mockScanId, {
        status: 'failed',
        errorMessage: 'Processing failed',
      });

      expect(scan.status).toBe('failed');
      expect(scan.errorMessage).toBe('Processing failed');
    });
  });
});
