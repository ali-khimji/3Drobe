import { Test, TestingModule } from '@nestjs/testing';
import { ScansController } from './scans.controller';
import { ScansService } from '../services/scans.service';
import { Types } from 'mongoose';

describe('ScansController', () => {
  let controller: ScansController;
  let scansService: any;

  const mockUserId = new Types.ObjectId().toHexString();
  const mockScanId = new Types.ObjectId().toHexString();
  const mockReq = { user: { _id: mockUserId } };

  beforeEach(async () => {
    scansService = {
      initiateScan: jest.fn(),
      completeScanUpload: jest.fn(),
      getUserScans: jest.fn(),
      getActiveScan: jest.fn(),
      getScanById: jest.fn(),
      deleteScan: jest.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      controllers: [ScansController],
      providers: [
        { provide: ScansService, useValue: scansService },
      ],
    }).compile();

    controller = module.get<ScansController>(ScansController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });

  describe('initiateScan', () => {
    it('should initiate a new scan', async () => {
      const dto = { userHeightCm: 180, expectedImageCount: 150 };
      const response = {
        scanId: mockScanId,
        status: 'uploading',
        uploadUrls: [],
        expiresIn: 3600,
      };
      scansService.initiateScan.mockResolvedValue(response);

      const result = await controller.initiateScan(mockReq, dto);

      expect(result.scanId).toBe(mockScanId);
      expect(scansService.initiateScan).toHaveBeenCalledWith(mockUserId, dto);
    });
  });

  describe('completeScanUpload', () => {
    it('should mark scan upload as complete', async () => {
      const response = {
        scanId: mockScanId,
        status: 'uploaded',
        message: 'Upload complete with 140 images. Processing will begin shortly.',
      };
      scansService.completeScanUpload.mockResolvedValue(response);

      const result = await controller.completeScanUpload(
        mockReq, mockScanId, { uploadedCount: 140 },
      );

      expect(result.status).toBe('uploaded');
      expect(scansService.completeScanUpload).toHaveBeenCalledWith(
        mockUserId, mockScanId, 140,
      );
    });
  });

  describe('getMyScans', () => {
    it('should return user scans', async () => {
      const scans = [
        { id: mockScanId, status: 'completed' },
      ];
      scansService.getUserScans.mockResolvedValue(scans);

      const result = await controller.getMyScans(mockReq);

      expect(result.scans).toEqual(scans);
      expect(result.total).toBe(1);
    });

    it('should return empty list when no scans', async () => {
      scansService.getUserScans.mockResolvedValue([]);

      const result = await controller.getMyScans(mockReq);

      expect(result.scans).toEqual([]);
      expect(result.total).toBe(0);
    });
  });

  describe('getActiveScan', () => {
    it('should return active scan', async () => {
      const scan = { id: mockScanId, status: 'completed' };
      scansService.getActiveScan.mockResolvedValue(scan);

      const result = await controller.getActiveScan(mockReq);

      expect(result).toEqual(scan);
    });

    it('should return null when no active scan', async () => {
      scansService.getActiveScan.mockResolvedValue(null);

      const result = await controller.getActiveScan(mockReq);

      expect(result).toBeNull();
    });
  });

  describe('getScanById', () => {
    it('should return scan by ID', async () => {
      const scan = { id: mockScanId, status: 'completed' };
      scansService.getScanById.mockResolvedValue(scan);

      const result = await controller.getScanById(mockReq, mockScanId);

      expect(result).toEqual(scan);
    });
  });

  describe('deleteScan', () => {
    it('should delete a scan', async () => {
      scansService.deleteScan.mockResolvedValue(undefined);

      await controller.deleteScan(mockReq, mockScanId);

      expect(scansService.deleteScan).toHaveBeenCalledWith(mockUserId, mockScanId);
    });
  });
});
