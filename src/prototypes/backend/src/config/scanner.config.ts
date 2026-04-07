import { registerAs } from '@nestjs/config';

export default registerAs('scanner', () => ({
  baseUrl: process.env.SCANNER_BASE_URL || 'http://3.132.165.76:8000',
  webhookSecret:
    process.env.SCANNER_WEBHOOK_SECRET || 'dev-webhook-secret-change-me',
  // Backend's own URL so the scanner can call back
  callbackBaseUrl: process.env.BACKEND_URL || 'http://3.151.178.116',
  // Timeout for the initial POST to scanner /process endpoint (not processing itself)
  requestTimeoutMs: parseInt(
    process.env.SCANNER_REQUEST_TIMEOUT_MS || '10000',
    10,
  ),
}));
