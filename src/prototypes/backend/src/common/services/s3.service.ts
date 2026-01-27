import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as AWS from 'aws-sdk';

export interface SignedUrlOptions {
  /** The S3 key (path) for the object */
  key: string;
  /** Content type for uploads (e.g., 'image/jpeg') */
  contentType?: string;
  /** Custom expiration in seconds (overrides default) */
  expiresIn?: number;
}

export interface UploadResult {
  /** The S3 key where the file was uploaded */
  key: string;
  /** The bucket name */
  bucket: string;
  /** Public URL (if bucket allows public access) */
  url: string;
  /** ETag of the uploaded object */
  etag?: string;
}

@Injectable()
export class S3Service {
  private readonly s3: AWS.S3;
  private readonly bucket: string;
  private readonly uploadUrlExpiration: number;
  private readonly downloadUrlExpiration: number;
  private readonly logger = new Logger(S3Service.name);

  constructor(private readonly configService: ConfigService) {
    const accessKeyId = this.configService.get<string>('aws.accessKeyId');
    const secretAccessKey = this.configService.get<string>('aws.secretAccessKey');
    const region = this.configService.get<string>('aws.region');

    // Validate AWS credentials are configured
    if (!accessKeyId || !secretAccessKey) {
      this.logger.error('AWS credentials not configured! Check AWS_ACCESS_KEY_ID and AWS_SECRET_ACCESS_KEY in .env');
    } else {
      this.logger.log(`AWS credentials loaded (key: ${accessKeyId.substring(0, 8)}...)`);
    }

    this.s3 = new AWS.S3({
      accessKeyId,
      secretAccessKey,
      region,
      signatureVersion: 'v4',
    });

    this.bucket = this.configService.get<string>('aws.s3.bucket') || '3drobe-images';
    this.uploadUrlExpiration = this.configService.get<number>('aws.s3.uploadUrlExpiration') || 3600;
    this.downloadUrlExpiration = this.configService.get<number>('aws.s3.downloadUrlExpiration') || 86400;

    this.logger.log(`S3 Service initialized for bucket: ${this.bucket}, region: ${region}`);
  }

  /**
   * Generate a pre-signed URL for uploading a file directly to S3
   * The client can use this URL to PUT the file directly to S3
   */
  async getSignedUploadUrl(options: SignedUrlOptions): Promise<string> {
    const { key, contentType = 'application/octet-stream', expiresIn } = options;

    const params = {
      Bucket: this.bucket,
      Key: key,
      Expires: expiresIn || this.uploadUrlExpiration,
      ContentType: contentType,
    };

    try {
      const url = await this.s3.getSignedUrlPromise('putObject', params);
      this.logger.debug(`Generated upload URL for key: ${key}`);
      return url;
    } catch (error) {
      this.logger.error(`Failed to generate upload URL for key: ${key}`, error);
      throw error;
    }
  }

  /**
   * Generate a pre-signed URL for downloading/viewing a file from S3
   * The client can use this URL to GET the file directly from S3
   */
  async getSignedDownloadUrl(options: SignedUrlOptions): Promise<string> {
    const { key, expiresIn } = options;

    const params = {
      Bucket: this.bucket,
      Key: key,
      Expires: expiresIn || this.downloadUrlExpiration,
    };

    try {
      const url = await this.s3.getSignedUrlPromise('getObject', params);
      this.logger.debug(`Generated download URL for key: ${key}`);
      return url;
    } catch (error) {
      this.logger.error(`Failed to generate download URL for key: ${key}`, error);
      throw error;
    }
  }

  /**
   * Generate multiple pre-signed upload URLs for batch uploads (e.g., scan images)
   * Returns an array of { key, uploadUrl } objects
   */
  async getBatchSignedUploadUrls(
    keys: string[],
    contentType: string = 'image/jpeg',
  ): Promise<Array<{ key: string; uploadUrl: string }>> {
    const results = await Promise.all(
      keys.map(async (key) => ({
        key,
        uploadUrl: await this.getSignedUploadUrl({ key, contentType }),
      })),
    );
    this.logger.debug(`Generated ${results.length} batch upload URLs`);
    return results;
  }

  /**
   * Delete an object from S3
   */
  async deleteObject(key: string): Promise<void> {
    const params = {
      Bucket: this.bucket,
      Key: key,
    };

    try {
      await this.s3.deleteObject(params).promise();
      this.logger.debug(`Deleted object: ${key}`);
    } catch (error) {
      this.logger.error(`Failed to delete object: ${key}`, error);
      throw error;
    }
  }

  /**
   * Delete multiple objects from S3 (e.g., all images for a scan)
   */
  async deleteObjects(keys: string[]): Promise<void> {
    if (keys.length === 0) return;

    const params = {
      Bucket: this.bucket,
      Delete: {
        Objects: keys.map((key) => ({ Key: key })),
        Quiet: true,
      },
    };

    try {
      await this.s3.deleteObjects(params).promise();
      this.logger.debug(`Deleted ${keys.length} objects`);
    } catch (error) {
      this.logger.error(`Failed to delete objects`, error);
      throw error;
    }
  }

  /**
   * Check if an object exists in S3
   */
  async objectExists(key: string): Promise<boolean> {
    const params = {
      Bucket: this.bucket,
      Key: key,
    };

    try {
      await this.s3.headObject(params).promise();
      return true;
    } catch (error) {
      if (error.code === 'NotFound') {
        return false;
      }
      throw error;
    }
  }

  /**
   * List objects with a given prefix (e.g., all images for a scan)
   */
  async listObjects(prefix: string): Promise<string[]> {
    const params = {
      Bucket: this.bucket,
      Prefix: prefix,
    };

    try {
      const result = await this.s3.listObjectsV2(params).promise();
      return (result.Contents || []).map((obj) => obj.Key).filter(Boolean) as string[];
    } catch (error) {
      this.logger.error(`Failed to list objects with prefix: ${prefix}`, error);
      throw error;
    }
  }

  /**
   * Get the public URL for an object (only works if bucket/object is public)
   */
  getPublicUrl(key: string): string {
    const region = this.configService.get<string>('aws.region');
    return `https://${this.bucket}.s3.${region}.amazonaws.com/${key}`;
  }

  /**
   * Generate the S3 key for a scan image
   * Format: scans/{userId}/{scanId}/{imageIndex}.jpg
   */
  generateScanImageKey(userId: string, scanId: string, imageIndex: number): string {
    return `scans/${userId}/${scanId}/${imageIndex.toString().padStart(4, '0')}.jpg`;
  }

  /**
   * Generate the S3 key for a suit asset image
   * Format: assets/suits/{suitId}/{imageName}
   */
  generateSuitAssetKey(suitId: string, imageName: string): string {
    return `assets/suits/${suitId}/${imageName}`;
  }

  /**
   * Generate the S3 key for a user avatar
   * Format: assets/avatars/{userId}.jpg
   */
  generateAvatarKey(userId: string): string {
    return `assets/avatars/${userId}.jpg`;
  }
}
