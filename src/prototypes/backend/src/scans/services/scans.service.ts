import {
  Injectable,
  NotFoundException,
  BadRequestException,
  ForbiddenException,
  Logger,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { Scan, ScanDocument } from '../schemas/scan.schema';
import { S3Service } from '../../common/services/s3.service';
import { ScannerClientService } from './scanner-client.service';
import { NotificationsService } from '../../notifications/services/notifications.service';
import { MeasurementsService } from '../../measurements/services/measurements.service';
import {
  InitiateScanDto,
  InitiateScanResponseDto,
} from '../dto/create-scan.dto';
import {
  ScanResponseDto,
  CompleteScanUploadResponseDto,
} from '../dto/scan-response.dto';
import { ScannerWebhookDto } from '../dto/scanner-webhook.dto';

@Injectable()
export class ScansService {
  private readonly logger = new Logger(ScansService.name);

  constructor(
    @InjectModel(Scan.name) private scanModel: Model<ScanDocument>,
    private readonly s3Service: S3Service,
    private readonly scannerClient: ScannerClientService,
    private readonly configService: ConfigService,
    private readonly notificationsService: NotificationsService,
    private readonly measurementsService: MeasurementsService,
  ) {}

  /**
   * Initiate a new scan and return pre-signed URLs for uploading images
   */
  async initiateScan(
    userId: string,
    dto: InitiateScanDto,
  ): Promise<InitiateScanResponseDto> {
    const expectedImageCount = dto.expectedImageCount || 150;

    // Create the scan record
    const scan = new this.scanModel({
      userId: new Types.ObjectId(userId),
      status: 'pending_upload',
      userHeightCm: dto.userHeightCm,
      expectedImageCount,
      uploadedImageCount: 0,
      imageKeys: [],
    });

    await scan.save();
    const scanId = scan._id.toString();

    this.logger.log(
      `Initiated scan ${scanId} for user ${userId} with ${expectedImageCount} expected images`,
    );

    // Generate pre-signed upload URLs for all expected images
    const uploadUrls: Array<{ index: number; key: string; uploadUrl: string }> =
      [];

    for (let i = 0; i < expectedImageCount; i++) {
      const key = this.s3Service.generateScanImageKey(userId, scanId, i);
      const uploadUrl = await this.s3Service.getSignedUploadUrl({
        key,
        contentType: 'image/jpeg',
      });

      uploadUrls.push({
        index: i,
        key,
        uploadUrl,
      });
    }

    // Store the expected image keys
    scan.imageKeys = uploadUrls.map((u) => u.key);
    scan.status = 'uploading';
    await scan.save();

    return {
      scanId,
      status: scan.status,
      uploadUrls,
      expiresIn: 3600, // 1 hour
    };
  }

  /**
   * Mark scan upload as complete and trigger processing
   */
  async completeScanUpload(
    userId: string,
    scanId: string,
    uploadedCount: number,
  ): Promise<CompleteScanUploadResponseDto> {
    const scan = await this.findScanByIdAndUser(scanId, userId);

    if (scan.status !== 'uploading' && scan.status !== 'pending_upload') {
      throw new BadRequestException(
        `Scan is not in uploading state. Current status: ${scan.status}`,
      );
    }

    // Verify minimum images uploaded
    const minRequired = Math.floor(scan.expectedImageCount * 0.8); // Allow 80% minimum
    if (uploadedCount < minRequired) {
      throw new BadRequestException(
        `Not enough images uploaded. Expected at least ${minRequired}, got ${uploadedCount}`,
      );
    }

    scan.uploadedImageCount = uploadedCount;
    scan.status = 'processing';
    scan.processingStartedAt = new Date();
    await scan.save();

    this.logger.log(
      `Scan ${scanId} upload completed with ${uploadedCount} images. Triggering scanner.`,
    );

    // Build callback URL for the scanner to POST results back
    const callbackBaseUrl =
      this.configService.get<string>('scanner.callbackBaseUrl') ||
      'http://localhost:3000';
    const callbackUrl = `${callbackBaseUrl}/scans/webhook/results`;

    // Fire-and-forget: trigger scanner, handle failure gracefully
    this.scannerClient
      .triggerProcessing({
        scanId,
        userId,
        imageKeys: scan.imageKeys,
        userHeightCm: scan.userHeightCm,
        s3Bucket:
          this.configService.get<string>('aws.s3.bucket') || '3drobe-images',
        callbackUrl,
      })
      .then(({ accepted, error }) => {
        if (!accepted) {
          this.logger.error(
            `Scanner did not accept scan ${scanId}: ${error}`,
          );
          this.scanModel
            .findByIdAndUpdate(scanId, {
              status: 'failed',
              errorMessage: `Scanner service unavailable: ${error}`,
              processingCompletedAt: new Date(),
            })
            .exec();
        }
      })
      .catch((err) => {
        this.logger.error(
          `Unexpected error triggering scanner for ${scanId}`,
          err,
        );
        this.scanModel
          .findByIdAndUpdate(scanId, {
            status: 'failed',
            errorMessage: 'Failed to connect to scanner service',
            processingCompletedAt: new Date(),
          })
          .exec();
      });

    return {
      scanId,
      status: scan.status,
      message: `Upload complete with ${uploadedCount} images. Processing has been triggered.`,
    };
  }

  /**
   * Get a specific scan by ID (must belong to user)
   */
  async getScanById(userId: string, scanId: string): Promise<ScanResponseDto> {
    const scan = await this.findScanByIdAndUser(scanId, userId);
    return this.toResponseDto(scan);
  }

  /**
   * Get all scans for a user
   */
  async getUserScans(userId: string): Promise<ScanResponseDto[]> {
    const scans = await this.scanModel
      .find({ userId: new Types.ObjectId(userId) })
      .sort({ createdAt: -1 })
      .exec();

    return Promise.all(scans.map((scan) => this.toResponseDto(scan)));
  }

  /**
   * Get the active (most recent completed) scan for a user
   */
  async getActiveScan(userId: string): Promise<ScanResponseDto | null> {
    const scan = await this.scanModel
      .findOne({
        userId: new Types.ObjectId(userId),
        status: 'completed',
      })
      .sort({ createdAt: -1 })
      .exec();

    if (!scan) {
      return null;
    }

    return this.toResponseDto(scan);
  }

  /**
   * Delete a scan and its associated S3 objects
   */
  async deleteScan(userId: string, scanId: string): Promise<void> {
    const scan = await this.findScanByIdAndUser(scanId, userId);

    // Delete S3 objects
    if (scan.imageKeys && scan.imageKeys.length > 0) {
      try {
        await this.s3Service.deleteObjects(scan.imageKeys);
        this.logger.log(`Deleted ${scan.imageKeys.length} scan images from S3`);
      } catch (error) {
        this.logger.error(`Failed to delete scan images from S3`, error);
      }
    }

    if (scan.meshKey) {
      try {
        await this.s3Service.deleteObject(scan.meshKey);
      } catch (error) {
        this.logger.error(`Failed to delete mesh from S3`, error);
      }
    }

    if (scan.bodyMeshKey && scan.bodyMeshKey !== scan.meshKey) {
      try {
        await this.s3Service.deleteObject(scan.bodyMeshKey);
      } catch (error) {
        this.logger.error(`Failed to delete body mesh from S3`, error);
      }
    }

    if (scan.fittedSuitKey) {
      try {
        await this.s3Service.deleteObject(scan.fittedSuitKey);
      } catch (error) {
        this.logger.error(`Failed to delete fitted suit from S3`, error);
      }
    }

    if (scan.resultsKey) {
      try {
        await this.s3Service.deleteObject(scan.resultsKey);
      } catch (error) {
        this.logger.error(`Failed to delete results from S3`, error);
      }
    }

    await this.scanModel.deleteOne({ _id: scan._id });
    this.logger.log(`Deleted scan ${scanId}`);
  }

  /**
   * Handle the webhook callback from the scanner pipeline.
   * Maps scanner output to backend schemas, updates the scan, creates measurements and notifications.
   */
  async handleScannerCallback(dto: ScannerWebhookDto): Promise<void> {
    const scanId = dto.scan_id;
    this.logger.log(
      `Received scanner callback for scan ${scanId} with status: ${dto.status}`,
    );

    const scan = await this.scanModel.findById(scanId);
    if (!scan) {
      this.logger.error(`Scanner callback for unknown scan: ${scanId}`);
      return;
    }

    const userId = scan.userId.toString();

    // FAILURE path
    if (dto.status === 'failed') {
      await this.updateScanResults(scanId, {
        status: 'failed',
        errorMessage: dto.error_message || 'Scanner processing failed',
      });

      await this.notificationsService.createNotification(
        userId,
        'scan_complete',
        'Scan Failed',
        dto.error_message ||
          'Your body scan could not be processed. Please try again.',
        { scanId },
      );
      return;
    }

    // SUCCESS path — map measurements from mm to cm
    let measurements: any = undefined;
    if (dto.measurements_mm) {
      const mm = dto.measurements_mm;
      const mmToCm = (v?: number) =>
        v != null ? Math.round((v / 10) * 10) / 10 : undefined;

      measurements = {
        height: mmToCm(mm.height_mm),
        chest: mmToCm(mm.chest_mm),
        waist: mmToCm(mm.waist_mm),
        hips: mmToCm(mm.hips_mm),
        shoulders: mmToCm(mm.shoulder_mm),
        sleeveLength: mmToCm(mm.sleeve_length_mm),
        inseam: mmToCm(mm.inseam_length_mm),
        neck: mmToCm(mm.collar_mm),
      };
    }

    // Map processing results from snake_case to camelCase
    let processingResults: any = undefined;
    if (dto.processing_results) {
      const pr = dto.processing_results;
      processingResults = {
        status: pr.status,
        segBackend: pr.seg_backend,
        numFrames: pr.num_frames,
        segmentedFrames: pr.segmented_frames,
        framesWithBbox: pr.frames_with_bbox,
        scanQuality: pr.scan_quality
          ? {
              grade: pr.scan_quality.grade,
              notes: pr.scan_quality.notes || [],
              numFrames: pr.scan_quality.num_frames,
              numWithBbox: pr.scan_quality.num_with_bbox,
              fracWithBbox: pr.scan_quality.frac_with_bbox,
              meanMaskCoverage: pr.scan_quality.mean_mask_coverage,
              stdMaskCoverage: pr.scan_quality.std_mask_coverage,
              meanBboxAreaFrac: pr.scan_quality.mean_bbox_area_frac,
              minBboxAreaFrac: pr.scan_quality.min_bbox_area_frac,
              maxBboxAreaFrac: pr.scan_quality.max_bbox_area_frac,
              numMasksTouchingEdges:
                pr.scan_quality.num_masks_touching_edges,
              fracMasksTouchingEdges:
                pr.scan_quality.frac_masks_touching_edges,
            }
          : undefined,
        scaleEstimation: pr.scale_estimation
          ? {
              userHeightMm: pr.scale_estimation.user_height_mm,
              markerHeightMmMean: pr.scale_estimation.marker_height_mm_mean,
              markerHeightMmStd: pr.scale_estimation.marker_height_mm_std,
              mmPerPixelFloorMean:
                pr.scale_estimation.mm_per_pixel_floor_mean,
              usedFrames: pr.scale_estimation.used_frames,
            }
          : undefined,
        viewSelection: pr.view_selection
          ? {
              selectedIndices: pr.view_selection.selected_indices,
              numSelected: pr.view_selection.num_selected,
            }
          : undefined,
      };
    }

    // Update scan record with results
    await this.updateScanResults(scanId, {
      status: 'completed',
      meshKey: dto.mesh_s3_key,
      bodyMeshKey: dto.body_mesh_s3_key || dto.mesh_s3_key,
      fittedSuitKey: dto.fitted_suit_s3_key,
      resultsKey: dto.results_s3_key,
      processingResults,
      measurements,
      fitMeta: dto.fit_meta,
    });

    // If scanner deleted source images, clear the references
    if (dto.images_deleted) {
      await this.scanModel
        .findByIdAndUpdate(scanId, {
          imageKeys: [],
          uploadedImageCount: 0,
        })
        .exec();
      this.logger.log(
        `Cleared image keys for scan ${scanId} (images deleted by scanner)`,
      );
    }

    // Auto-create measurement record from scan data
    if (measurements) {
      try {
        await this.measurementsService.create(userId, {
          height: measurements.height,
          chest: measurements.chest,
          waist: measurements.waist,
          hips: measurements.hips,
          shoulders: measurements.shoulders,
          sleeveLength: measurements.sleeveLength,
          inseam: measurements.inseam,
          neck: measurements.neck,
          source: 'scan',
          notes: `Auto-generated from scan ${scanId}`,
        });
        this.logger.log(`Created measurement record from scan ${scanId}`);
      } catch (error) {
        this.logger.error(
          `Failed to create measurement from scan ${scanId}`,
          error,
        );
      }
    }

    // Send success notification
    await this.notificationsService.createNotification(
      userId,
      'scan_complete',
      'Scan Complete!',
      'Your body scan has been processed. View your measurements and 3D model now.',
      { scanId },
    );
  }

  /**
   * Update scan with processing results (called by scanner pipeline)
   */
  async updateScanResults(
    scanId: string,
    results: {
      status: 'completed' | 'failed';
      meshKey?: string;
      bodyMeshKey?: string;
      fittedSuitKey?: string;
      resultsKey?: string;
      processingResults?: any;
      measurements?: any;
      fitMeta?: any;
      errorMessage?: string;
    },
  ): Promise<void> {
    const scan = await this.scanModel.findById(scanId);
    if (!scan) {
      throw new NotFoundException(`Scan ${scanId} not found`);
    }

    scan.status = results.status;
    scan.processingCompletedAt = new Date();

    if (results.meshKey) {
      scan.meshKey = results.meshKey;
    }
    if (results.bodyMeshKey) {
      scan.bodyMeshKey = results.bodyMeshKey;
    }
    if (results.fittedSuitKey) {
      scan.fittedSuitKey = results.fittedSuitKey;
    }
    if (results.resultsKey) {
      scan.resultsKey = results.resultsKey;
    }
    if (results.processingResults) {
      scan.processingResults = results.processingResults;
    }
    if (results.measurements) {
      scan.measurements = results.measurements;
    }
    if (results.fitMeta) {
      scan.fitMeta = results.fitMeta;
    }
    if (results.errorMessage) {
      scan.errorMessage = results.errorMessage;
    }

    await scan.save();
    this.logger.log(`Updated scan ${scanId} with processing results`);
  }

  /**
   * Helper: Find scan by ID and verify ownership
   */
  private async findScanByIdAndUser(
    scanId: string,
    userId: string,
  ): Promise<ScanDocument> {
    if (!Types.ObjectId.isValid(scanId)) {
      throw new BadRequestException('Invalid scan ID');
    }

    const scan = await this.scanModel.findById(scanId);
    if (!scan) {
      throw new NotFoundException(`Scan ${scanId} not found`);
    }

    if (scan.userId.toString() !== userId.toString()) {
      throw new ForbiddenException('You do not have access to this scan');
    }

    return scan;
  }

  /**
   * Helper: Convert scan document to response DTO
   */
  private async toResponseDto(scan: ScanDocument): Promise<ScanResponseDto> {
    const response: ScanResponseDto = {
      id: scan._id.toString(),
      userId: scan.userId.toString(),
      status: scan.status,
      userHeightCm: scan.userHeightCm,
      expectedImageCount: scan.expectedImageCount,
      uploadedImageCount: scan.uploadedImageCount,
      createdAt: scan.createdAt,
    };

    if (scan.processingResults?.scanQuality) {
      response.scanQuality = {
        grade: scan.processingResults.scanQuality.grade,
        notes: scan.processingResults.scanQuality.notes,
        numFrames: scan.processingResults.scanQuality.numFrames,
        fracWithBbox: scan.processingResults.scanQuality.fracWithBbox,
        meanMaskCoverage: scan.processingResults.scanQuality.meanMaskCoverage,
      };
    }

    if (scan.measurements) {
      response.measurements = {
        height: scan.measurements.height,
        chest: scan.measurements.chest,
        waist: scan.measurements.waist,
        hips: scan.measurements.hips,
        shoulders: scan.measurements.shoulders,
        sleeveLength: scan.measurements.sleeveLength,
        inseam: scan.measurements.inseam,
        neck: scan.measurements.neck,
        armLength: scan.measurements.armLength,
      };
    }

    if (scan.status === 'completed') {
      // bodyMeshUrl is the canonical body artifact used by the new fitting architecture.
      const bodyMeshKey = scan.bodyMeshKey || scan.meshKey;
      if (bodyMeshKey) {
        response.bodyMeshUrl = await this.s3Service.getSignedDownloadUrl({
          key: bodyMeshKey,
        });
      }

      if (scan.fittedSuitKey) {
        response.fittedSuitUrl = await this.s3Service.getSignedDownloadUrl({
          key: scan.fittedSuitKey,
        });
      }

      // Legacy compatibility for existing clients expecting `meshUrl`.
      if (scan.meshKey) {
        response.meshUrl = await this.s3Service.getSignedDownloadUrl({
          key: scan.meshKey,
        });
      } else if (response.bodyMeshUrl) {
        response.meshUrl = response.bodyMeshUrl;
      }
    }

    if (scan.fitMeta) {
      response.fitMeta = scan.fitMeta;
    }

    if (scan.errorMessage) {
      response.errorMessage = scan.errorMessage;
    }

    if (scan.processingCompletedAt) {
      response.completedAt = scan.processingCompletedAt;
    }

    return response;
  }
}
