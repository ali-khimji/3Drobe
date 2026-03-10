import { Test, TestingModule } from '@nestjs/testing';
import { getModelToken } from '@nestjs/mongoose';
import { Types } from 'mongoose';
import { ScansService } from './scans.service';
import { Scan } from '../schemas/scan.schema';
import { S3Service } from '../../common/services/s3.service';
import { ScannerClientService } from './scanner-client.service';
import { ConfigService } from '@nestjs/config';
import { NotificationsService } from '../../notifications/services/notifications.service';
import { MeasurementsService } from '../../measurements/services/measurements.service';
import { ScannerWebhookDto } from '../dto/scanner-webhook.dto';

const scanModel = {
  findById: jest.fn(),
  findByIdAndUpdate: jest.fn(),
  deleteOne: jest.fn(),
};

describe('ScansService', () => {
  let service: ScansService;

  const s3Service = {
    getSignedDownloadUrl: jest.fn(),
    getSignedUploadUrl: jest.fn(),
    generateScanImageKey: jest.fn(),
    deleteObjects: jest.fn(),
    deleteObject: jest.fn(),
  };

  const scannerClient = {
    triggerProcessing: jest.fn(),
  };

  const configService = {
    get: jest.fn(),
  };

  const notificationsService = {
    createNotification: jest.fn(),
  };

  const measurementsService = {
    create: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ScansService,
        {
          provide: getModelToken(Scan.name),
          useValue: scanModel,
        },
        { provide: S3Service, useValue: s3Service },
        { provide: ScannerClientService, useValue: scannerClient },
        { provide: ConfigService, useValue: configService },
        { provide: NotificationsService, useValue: notificationsService },
        { provide: MeasurementsService, useValue: measurementsService },
      ],
    }).compile();

    service = module.get<ScansService>(ScansService);
    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  it('maps scanner callback fields and persists body/suit fit data', async () => {
    const scanId = new Types.ObjectId().toHexString();
    const userId = new Types.ObjectId();

    const scanDoc: any = {
      _id: new Types.ObjectId(scanId),
      userId,
      status: 'processing',
      save: jest.fn().mockResolvedValue(undefined),
    };

    scanModel.findById.mockImplementation(async (id: string) => {
      if (id === scanId) {
        return scanDoc;
      }
      return null;
    });

    notificationsService.createNotification.mockResolvedValue(undefined);
    measurementsService.create.mockResolvedValue({});

    const dto: ScannerWebhookDto = {
      scan_id: scanId,
      status: 'completed',
      mesh_s3_key: 'scans/u1/s1/mesh_legacy.obj',
      body_mesh_s3_key: 'scans/u1/s1/body_mesh.obj',
      fitted_suit_s3_key: 'scans/u1/s1/suit_fitted.glb',
      results_s3_key: 'scans/u1/s1/results.json',
      measurements_mm: {
        height_mm: 1800,
        chest_mm: 980,
        waist_mm: 810,
      },
      fit_meta: {
        status: 'success',
        solver: 'knn_displacement_transfer',
        version: 'v1',
        quality_score: 3.1,
      },
      processing_results: {
        status: 'success',
        seg_backend: 'sam2',
        num_frames: 120,
        segmented_frames: 118,
        frames_with_bbox: 117,
        scan_quality: {
          grade: 'good',
          notes: [],
          num_frames: 120,
          num_with_bbox: 117,
          frac_with_bbox: 0.975,
          mean_mask_coverage: 0.52,
          std_mask_coverage: 0.08,
          mean_bbox_area_frac: 0.33,
          min_bbox_area_frac: 0.2,
          max_bbox_area_frac: 0.42,
          num_masks_touching_edges: 1,
          frac_masks_touching_edges: 0.01,
        },
        scale_estimation: {
          user_height_mm: 1800,
          marker_height_mm_mean: 100,
          marker_height_mm_std: 1.2,
          mm_per_pixel_floor_mean: 1.9,
          used_frames: 60,
        },
        view_selection: {
          selected_indices: [1, 5, 11],
          num_selected: 3,
        },
      },
      images_deleted: false,
    };

    await service.handleScannerCallback(dto);

    expect(scanDoc.status).toBe('completed');
    expect(scanDoc.meshKey).toBe('scans/u1/s1/mesh_legacy.obj');
    expect(scanDoc.bodyMeshKey).toBe('scans/u1/s1/body_mesh.obj');
    expect(scanDoc.fittedSuitKey).toBe('scans/u1/s1/suit_fitted.glb');
    expect(scanDoc.resultsKey).toBe('scans/u1/s1/results.json');
    expect(scanDoc.fitMeta).toEqual(dto.fit_meta);
    expect(scanDoc.measurements).toMatchObject({
      height: 180,
      chest: 98,
      waist: 81,
    });
    expect(scanDoc.save).toHaveBeenCalled();

    expect(measurementsService.create).toHaveBeenCalledWith(userId.toString(), {
      height: 180,
      chest: 98,
      waist: 81,
      hips: undefined,
      shoulders: undefined,
      sleeveLength: undefined,
      inseam: undefined,
      neck: undefined,
      source: 'scan',
      notes: `Auto-generated from scan ${scanId}`,
    });

    expect(notificationsService.createNotification).toHaveBeenCalledWith(
      userId.toString(),
      'scan_complete',
      'Scan Complete!',
      'Your body scan has been processed. View your measurements and 3D model now.',
      { scanId },
    );
  });

  it('returns canonical body/suit URLs and legacy meshUrl fallback', async () => {
    const scanId = new Types.ObjectId().toHexString();
    const userId = new Types.ObjectId().toHexString();

    const completedScan: any = {
      _id: new Types.ObjectId(scanId),
      userId: new Types.ObjectId(userId),
      status: 'completed',
      userHeightCm: 180,
      expectedImageCount: 150,
      uploadedImageCount: 150,
      createdAt: new Date('2026-03-10T00:00:00.000Z'),
      bodyMeshKey: 'scans/u1/s1/body_mesh.obj',
      fittedSuitKey: 'scans/u1/s1/suit_fitted.glb',
      meshKey: undefined,
      fitMeta: {
        status: 'success',
        solver: 'knn_displacement_transfer',
      },
      processingResults: undefined,
      measurements: undefined,
      errorMessage: undefined,
      processingCompletedAt: new Date('2026-03-10T00:10:00.000Z'),
    };

    scanModel.findById.mockResolvedValue(completedScan);

    s3Service.getSignedDownloadUrl.mockImplementation(async ({ key }: { key: string }) => {
      return `https://signed.example/${key}`;
    });

    const response = await service.getScanById(userId, scanId);

    expect(response.bodyMeshUrl).toBe('https://signed.example/scans/u1/s1/body_mesh.obj');
    expect(response.fittedSuitUrl).toBe('https://signed.example/scans/u1/s1/suit_fitted.glb');
    expect(response.meshUrl).toBe('https://signed.example/scans/u1/s1/body_mesh.obj');
    expect(response.fitMeta).toEqual(completedScan.fitMeta);

    expect(s3Service.getSignedDownloadUrl).toHaveBeenCalledWith({
      key: 'scans/u1/s1/body_mesh.obj',
    });
    expect(s3Service.getSignedDownloadUrl).toHaveBeenCalledWith({
      key: 'scans/u1/s1/suit_fitted.glb',
    });
  });
});
