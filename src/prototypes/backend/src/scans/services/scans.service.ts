import {
  Injectable,
  NotFoundException,
  BadRequestException,
  ForbiddenException,
  Logger,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { Scan, ScanDocument } from '../schemas/scan.schema';
import { S3Service } from '../../common/services/s3.service';
import {
  InitiateScanDto,
  InitiateScanResponseDto,
} from '../dto/create-scan.dto';
import {
  ScanResponseDto,
  CompleteScanUploadResponseDto,
} from '../dto/scan-response.dto';

@Injectable()
export class ScansService {
  private readonly logger = new Logger(ScansService.name);

  constructor(
    @InjectModel(Scan.name) private scanModel: Model<ScanDocument>,
    private readonly s3Service: S3Service,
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
    scan.status = 'uploaded';
    await scan.save();

    this.logger.log(
      `Scan ${scanId} upload completed with ${uploadedCount} images`,
    );

    // TODO: In the future, trigger the Python scanner pipeline here
    // For now, we just mark it as uploaded and the scanner will be triggered manually
    // or via a separate job queue (Bull, etc.)

    return {
      scanId,
      status: scan.status,
      message: `Upload complete with ${uploadedCount} images. Processing will begin shortly.`,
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
   * Update scan with processing results (called by scanner pipeline)
   * This would typically be called via a webhook or job completion handler
   */
  async updateScanResults(
    scanId: string,
    results: {
      status: 'completed' | 'failed';
      meshKey?: string;
      resultsKey?: string;
      processingResults?: any;
      measurements?: any;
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
    if (results.resultsKey) {
      scan.resultsKey = results.resultsKey;
    }
    if (results.processingResults) {
      scan.processingResults = results.processingResults;
    }
    if (results.measurements) {
      scan.measurements = results.measurements;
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

    if (scan.meshKey && scan.status === 'completed') {
      response.meshUrl = await this.s3Service.getSignedDownloadUrl({
        key: scan.meshKey,
      });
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
