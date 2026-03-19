import { Test, TestingModule } from '@nestjs/testing';
import { ConfigService } from '@nestjs/config';
import { getModelToken } from '@nestjs/mongoose';
import { Types } from 'mongoose';
import { NotFoundException, BadRequestException, ForbiddenException } from '@nestjs/common';
import { ScansService } from './scans.service';
import { S3Service } from '../../common/services/s3.service';
import { ScannerClientService } from './scanner-client.service';
import { NotificationsService } from '../../notifications/services/notifications.service';
import { MeasurementsService } from '../../measurements/services/measurements.service';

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

  const mockScannerClient = {
    triggerProcessing: jest.fn().mockResolvedValue({ accepted: true }),
  };

  const mockConfigService = {
    get: jest.fn((key: string) => {
      if (key === 'scanner.callbackBaseUrl') return 'http://localhost:3000';
      if (key === 'aws.s3.bucket') return '3drobe-images';
      return undefined;
    }),
  };

  const mockNotificationsService = {
    createNotification: jest.fn().mockResolvedValue(undefined),
  };

  const mockMeasurementsService = {
    create: jest.fn().mockResolvedValue(undefined),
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
    findByIdAndUpdate: jest.fn().mockReturnValue({
      exec: jest.fn().mockResolvedValue(undefined),
    }),
  });

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ScansService,
        { provide: getModelToken('Scan'), useValue: mockScanModel },
        { provide: S3Service, useValue: mockS3Service },
        { provide: ScannerClientService, useValue: mockScannerClient },
        { provide: ConfigService, useValue: mockConfigService },
        { provide: NotificationsService, useValue: mockNotificationsService },
        { provide: MeasurementsService, useValue: mockMeasurementsService },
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

      expect(result.status).toBe('processing');
      expect(scan.save).toHaveBeenCalled();
      expect(mockScannerClient.triggerProcessing).toHaveBeenCalledWith({
        scanId: mockScanId,
        userId: mockUserId,
        imageKeys: scan.imageKeys,
        userHeightCm: scan.userHeightCm,
        s3Bucket: '3drobe-images',
        callbackUrl: 'http://localhost:3000/scans/webhook/results',
      });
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

    it('should update scan with processingResults and resultsKey', async () => {
      const scan = {
        ...mockScan,
        save: jest.fn().mockResolvedValue(undefined),
      };
      mockScanModel.findById.mockResolvedValue(scan);

      const processingResults = {
        scanQuality: { grade: 'good', notes: [], numFrames: 120, fracWithBbox: 0.95, meanMaskCoverage: 0.88 },
      };

      await service.updateScanResults(mockScanId, {
        status: 'completed',
        meshKey: 'mesh.obj',
        resultsKey: 'results.json',
        processingResults,
        measurements: { height: 180, chest: 100, waist: 80 },
      });

      expect(scan.status).toBe('completed');
      expect(scan.meshKey).toBe('mesh.obj');
      expect(scan.resultsKey).toBe('results.json');
      expect(scan.processingResults).toEqual(processingResults);
      expect(scan.measurements).toEqual({ height: 180, chest: 100, waist: 80 });
      expect(scan.processingCompletedAt).toBeInstanceOf(Date);
    });
  });

  describe('handleScannerCallback', () => {
    it('should create measurements and a success notification for completed scans', async () => {
      const callbackScan = {
        ...mockScan,
        _id: new Types.ObjectId(mockScanId),
        userId: { toString: () => mockUserId },
        save: jest.fn().mockResolvedValue(undefined),
      };

      mockScanModel.findById
        .mockResolvedValueOnce(callbackScan)
        .mockResolvedValueOnce(callbackScan);

      await service.handleScannerCallback({
        scan_id: mockScanId,
        status: 'completed',
        mesh_s3_key: 'mesh-key',
        results_s3_key: 'results-key',
        measurements_mm: {
          height_mm: 1800,
          chest_mm: 1000,
          waist_mm: 800,
          hips_mm: 950,
          shoulder_mm: 450,
          sleeve_length_mm: 650,
          inseam_length_mm: 800,
          collar_mm: 380,
        },
        images_deleted: false,
      } as any);

      expect(mockMeasurementsService.create).toHaveBeenCalledWith(
        mockUserId,
        expect.objectContaining({
          height: 180,
          chest: 100,
          waist: 80,
          hips: 95,
          shoulders: 45,
          sleeveLength: 65,
          inseam: 80,
          neck: 38,
          source: 'scan',
        }),
      );
      expect(mockNotificationsService.createNotification).toHaveBeenCalledWith(
        mockUserId,
        'scan_complete',
        'Scan Complete!',
        'Your body scan has been processed. View your measurements and 3D model now.',
        { scanId: mockScanId },
      );
    });

    it('should create a failure notification for failed scans', async () => {
      const callbackScan = {
        ...mockScan,
        _id: new Types.ObjectId(mockScanId),
        userId: { toString: () => mockUserId },
        save: jest.fn().mockResolvedValue(undefined),
      };

      mockScanModel.findById
        .mockResolvedValueOnce(callbackScan)
        .mockResolvedValueOnce(callbackScan);

      await service.handleScannerCallback({
        scan_id: mockScanId,
        status: 'failed',
        error_message: 'Pipeline failed',
      } as any);

      expect(mockNotificationsService.createNotification).toHaveBeenCalledWith(
        mockUserId,
        'scan_complete',
        'Scan Failed',
        'Pipeline failed',
        { scanId: mockScanId },
      );
    });
  });

  describe('toResponseDto (via getScanById)', () => {
    it('should include scanQuality when processingResults has it', async () => {
      const scan = {
        ...mockScan,
        _id: { toString: () => mockScanId },
        userId: { toString: () => mockUserId },
        status: 'completed',
        processingResults: {
          scanQuality: {
            grade: 'good',
            notes: ['High quality scan'],
            numFrames: 120,
            fracWithBbox: 0.95,
            meanMaskCoverage: 0.88,
          },
        },
        measurements: null,
        meshKey: null,
        errorMessage: null,
        processingCompletedAt: null,
        toObject: function () { return this; },
      };
      mockScanModel.findById.mockResolvedValue(scan);

      const result = await service.getScanById(mockUserId, mockScanId);

      expect(result.scanQuality).toEqual({
        grade: 'good',
        notes: ['High quality scan'],
        numFrames: 120,
        fracWithBbox: 0.95,
        meanMaskCoverage: 0.88,
      });
    });

    it('should include measurements when present', async () => {
      const scan = {
        ...mockScan,
        _id: { toString: () => mockScanId },
        userId: { toString: () => mockUserId },
        status: 'completed',
        processingResults: null,
        measurements: {
          height: 180,
          chest: 100,
          waist: 80,
          hips: 95,
          shoulders: 45,
          sleeveLength: 65,
          inseam: 80,
          neck: 38,
          armLength: 60,
        },
        meshKey: null,
        errorMessage: null,
        processingCompletedAt: null,
        toObject: function () { return this; },
      };
      mockScanModel.findById.mockResolvedValue(scan);

      const result = await service.getScanById(mockUserId, mockScanId);

      expect(result.measurements).toEqual({
        height: 180,
        chest: 100,
        waist: 80,
        hips: 95,
        shoulders: 45,
        sleeveLength: 65,
        inseam: 80,
        neck: 38,
        armLength: 60,
      });
    });

    it('should generate signed meshUrl for completed scan with meshKey', async () => {
      const scan = {
        ...mockScan,
        _id: { toString: () => mockScanId },
        userId: { toString: () => mockUserId },
        status: 'completed',
        meshKey: 'scans/user/scan/mesh.obj',
        processingResults: null,
        measurements: null,
        errorMessage: null,
        processingCompletedAt: null,
        toObject: function () { return this; },
      };
      mockScanModel.findById.mockResolvedValue(scan);

      const result = await service.getScanById(mockUserId, mockScanId);

      expect(result.meshUrl).toBe('https://s3.example.com/download');
      expect(mockS3Service.getSignedDownloadUrl).toHaveBeenCalledWith({
        key: 'scans/user/scan/mesh.obj',
      });
    });

    it('should not generate meshUrl for non-completed scan even with meshKey', async () => {
      const scan = {
        ...mockScan,
        _id: { toString: () => mockScanId },
        userId: { toString: () => mockUserId },
        status: 'processing',
        meshKey: 'scans/user/scan/mesh.obj',
        processingResults: null,
        measurements: null,
        errorMessage: null,
        processingCompletedAt: null,
        toObject: function () { return this; },
      };
      mockScanModel.findById.mockResolvedValue(scan);

      const result = await service.getScanById(mockUserId, mockScanId);

      expect(result.meshUrl).toBeUndefined();
      expect(mockS3Service.getSignedDownloadUrl).not.toHaveBeenCalled();
    });

    it('should include errorMessage when present', async () => {
      const scan = {
        ...mockScan,
        _id: { toString: () => mockScanId },
        userId: { toString: () => mockUserId },
        status: 'failed',
        processingResults: null,
        measurements: null,
        meshKey: null,
        errorMessage: 'Pipeline crashed',
        processingCompletedAt: null,
        toObject: function () { return this; },
      };
      mockScanModel.findById.mockResolvedValue(scan);

      const result = await service.getScanById(mockUserId, mockScanId);

      expect(result.errorMessage).toBe('Pipeline crashed');
    });

    it('should include completedAt when processingCompletedAt is set', async () => {
      const completedDate = new Date('2026-03-01');
      const scan = {
        ...mockScan,
        _id: { toString: () => mockScanId },
        userId: { toString: () => mockUserId },
        status: 'completed',
        processingResults: null,
        measurements: null,
        meshKey: null,
        errorMessage: null,
        processingCompletedAt: completedDate,
        toObject: function () { return this; },
      };
      mockScanModel.findById.mockResolvedValue(scan);

      const result = await service.getScanById(mockUserId, mockScanId);

      expect(result.completedAt).toEqual(completedDate);
    });

    it('should not include optional fields when not present', async () => {
      const scan = {
        ...mockScan,
        _id: { toString: () => mockScanId },
        userId: { toString: () => mockUserId },
        status: 'uploading',
        processingResults: null,
        measurements: null,
        meshKey: null,
        errorMessage: null,
        processingCompletedAt: null,
        toObject: function () { return this; },
      };
      mockScanModel.findById.mockResolvedValue(scan);

      const result = await service.getScanById(mockUserId, mockScanId);

      expect(result.scanQuality).toBeUndefined();
      expect(result.measurements).toBeUndefined();
      expect(result.meshUrl).toBeUndefined();
      expect(result.errorMessage).toBeUndefined();
      expect(result.completedAt).toBeUndefined();
    });
  });

  describe('deleteScan - additional coverage', () => {
    it('should skip S3 deletion when no imageKeys', async () => {
      const scan = {
        ...mockScan,
        _id: new Types.ObjectId(mockScanId),
        userId: { toString: () => mockUserId },
        imageKeys: [],
        meshKey: null,
        resultsKey: null,
      };
      mockScanModel.findById.mockResolvedValue(scan);
      mockScanModel.deleteOne.mockResolvedValue({ deletedCount: 1 });

      await service.deleteScan(mockUserId, mockScanId);

      expect(mockS3Service.deleteObjects).not.toHaveBeenCalled();
      expect(mockS3Service.deleteObject).not.toHaveBeenCalled();
      expect(mockScanModel.deleteOne).toHaveBeenCalled();
    });

    it('should continue deleting even when mesh S3 deletion fails', async () => {
      const scan = {
        ...mockScan,
        _id: new Types.ObjectId(mockScanId),
        userId: { toString: () => mockUserId },
        imageKeys: [],
        meshKey: 'mesh-key',
        resultsKey: 'results-key',
      };
      mockScanModel.findById.mockResolvedValue(scan);
      mockS3Service.deleteObject
        .mockRejectedValueOnce(new Error('Mesh delete failed'))
        .mockResolvedValueOnce(undefined);
      mockScanModel.deleteOne.mockResolvedValue({ deletedCount: 1 });

      await service.deleteScan(mockUserId, mockScanId);

      expect(mockS3Service.deleteObject).toHaveBeenCalledTimes(2);
      expect(mockScanModel.deleteOne).toHaveBeenCalled();
    });
  });
});
