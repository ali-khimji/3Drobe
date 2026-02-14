import { registerAs } from '@nestjs/config';

export default registerAs('aws', () => ({
  accessKeyId: process.env.AWS_ACCESS_KEY_ID,
  secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY,
  region: process.env.AWS_REGION || 'us-east-2',
  s3: {
    bucket: process.env.AWS_S3_BUCKET || '3drobe-images',
    // Signed URL expiration in seconds (default: 1 hour for uploads, 24 hours for downloads)
    uploadUrlExpiration: parseInt(process.env.AWS_S3_UPLOAD_URL_EXPIRATION || '3600', 10),
    downloadUrlExpiration: parseInt(process.env.AWS_S3_DOWNLOAD_URL_EXPIRATION || '86400', 10),
  },
}));
