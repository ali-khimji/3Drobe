import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

export interface TriggerProcessingParams {
  scanId: string;
  userId: string;
  imageKeys: string[];
  userHeightCm: number;
  s3Bucket: string;
  callbackUrl: string;
}

export interface TriggerResult {
  accepted: boolean;
  error?: string;
}

@Injectable()
export class ScannerClientService {
  private readonly logger = new Logger(ScannerClientService.name);
  private readonly scannerBaseUrl: string;
  private readonly webhookSecret: string;
  private readonly requestTimeoutMs: number;

  constructor(private readonly configService: ConfigService) {
    this.scannerBaseUrl = this.configService.get<string>('scanner.baseUrl') || 'http://localhost:8000';
    this.webhookSecret = this.configService.get<string>('scanner.webhookSecret') || 'dev-webhook-secret-change-me';
    this.requestTimeoutMs = this.configService.get<number>('scanner.requestTimeoutMs') || 10000;

    this.logger.log(`Scanner client configured for: ${this.scannerBaseUrl}`);
  }

  /**
   * Trigger the scanner pipeline for a scan.
   * Returns immediately — the scanner processes in the background and calls back via webhook.
   */
  async triggerProcessing(
    params: TriggerProcessingParams,
  ): Promise<TriggerResult> {
    const url = `${this.scannerBaseUrl}/process`;

    const body = {
      scan_id: params.scanId,
      user_id: params.userId,
      image_keys: params.imageKeys,
      user_height_cm: params.userHeightCm,
      s3_bucket: params.s3Bucket,
      callback_url: params.callbackUrl,
      webhook_secret: this.webhookSecret,
    };

    try {
      const controller = new AbortController();
      const timeout = setTimeout(
        () => controller.abort(),
        this.requestTimeoutMs,
      );

      const response = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
        signal: controller.signal,
      });

      clearTimeout(timeout);

      if (response.status === 202) {
        this.logger.log(
          `Scanner accepted processing job for scan ${params.scanId}`,
        );
        return { accepted: true };
      }

      const errorText = await response.text();
      this.logger.error(
        `Scanner rejected job: ${response.status} - ${errorText}`,
      );
      return {
        accepted: false,
        error: `Scanner returned ${response.status}: ${errorText}`,
      };
    } catch (error) {
      this.logger.error(
        `Failed to reach scanner service: ${error.message}`,
      );
      return {
        accepted: false,
        error: `Scanner unreachable: ${error.message}`,
      };
    }
  }

  /**
   * Check if the scanner service is healthy.
   */
  async healthCheck(): Promise<boolean> {
    try {
      const response = await fetch(`${this.scannerBaseUrl}/health`, {
        signal: AbortSignal.timeout(3000),
      });
      return response.ok;
    } catch {
      return false;
    }
  }
}
