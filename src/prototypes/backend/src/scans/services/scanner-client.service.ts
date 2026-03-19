import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { request as httpRequest } from 'node:http';
import { request as httpsRequest } from 'node:https';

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

interface HttpResponseData {
  statusCode: number;
  body: string;
}

@Injectable()
export class ScannerClientService {
  private readonly logger = new Logger(ScannerClientService.name);
  private readonly scannerBaseUrl: string;
  private readonly webhookSecret: string;
  private readonly requestTimeoutMs: number;
  private readonly maxTriggerAttempts = 3;

  constructor(private readonly configService: ConfigService) {
    this.scannerBaseUrl = this.configService.get<string>('scanner.baseUrl') || 'http://3.132.165.76:8000';
    this.webhookSecret = this.configService.get<string>('scanner.webhookSecret') || 'dev-webhook-secret-change-me';
    this.requestTimeoutMs = this.configService.get<number>('scanner.requestTimeoutMs') || 10000;

    this.logger.log(`Scanner client configured for: ${this.scannerBaseUrl}`);
  }

  private postJson(urlString: string, body: unknown): Promise<HttpResponseData> {
    const url = new URL(urlString);
    const payload = JSON.stringify(body);
    const requestImpl = url.protocol === 'https:' ? httpsRequest : httpRequest;

    return new Promise((resolve, reject) => {
      const req = requestImpl(
        url,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Content-Length': Buffer.byteLength(payload),
            Connection: 'close',
          },
        },
        (res) => {
          let responseBody = '';
          res.setEncoding('utf8');
          res.on('data', (chunk) => {
            responseBody += chunk;
          });
          res.on('end', () => {
            resolve({
              statusCode: res.statusCode || 0,
              body: responseBody,
            });
          });
        },
      );

      req.setTimeout(this.requestTimeoutMs, () => {
        req.destroy(new Error(`Request timed out after ${this.requestTimeoutMs}ms`));
      });
      req.on('error', reject);
      req.write(payload);
      req.end();
    });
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

    for (let attempt = 1; attempt <= this.maxTriggerAttempts; attempt += 1) {
      try {
        const response = await this.postJson(url, body);

        if (response.statusCode === 202) {
          this.logger.log(
            `Scanner accepted processing job for scan ${params.scanId} on attempt ${attempt}`,
          );
          return { accepted: true };
        }

        this.logger.error(
          `Scanner rejected job on attempt ${attempt}: ${response.statusCode} - ${response.body}`,
        );
        return {
          accepted: false,
          error: `Scanner returned ${response.statusCode}: ${response.body}`,
        };
      } catch (error) {
        const errorMessage =
          error instanceof Error ? error.message : 'Unknown scanner request failure';
        const isLastAttempt = attempt === this.maxTriggerAttempts;

        this.logger.error(
          `Failed to reach scanner service on attempt ${attempt}: ${errorMessage}`,
        );

        if (isLastAttempt) {
          return {
            accepted: false,
            error: `Scanner unreachable: ${errorMessage}`,
          };
        }

        await new Promise((resolve) => setTimeout(resolve, attempt * 1000));
      }
    }

    return {
      accepted: false,
      error: 'Scanner unreachable after retries',
    };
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
