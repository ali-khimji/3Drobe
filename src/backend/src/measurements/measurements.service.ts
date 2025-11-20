import { Injectable } from '@nestjs/common';
import { S3 } from 'aws-sdk';
import { ConfigService } from '@nestjs/config';
import type { File as MulterFile } from 'multer';
import { detectPose, normalizeLandmarks, computeMeasurements, KeypointMap } from './utils/pose.utils';

@Injectable()
export class MeasurementsService {
  private s3: S3;

  constructor(private readonly configService: ConfigService) {
    this.s3 = new S3({
      region: configService.get('aws.region'),
      accessKeyId: configService.get('aws.accessKeyId'),
      secretAccessKey: configService.get('aws.secretAccessKey'),
    });
  }

  async processImages(files: MulterFile[], userHeightCm: number) {
    const front = files.find(f => f.fieldname === 'front');
    const side = files.find(f => f.fieldname === 'left_side');

    if (!front || !side) throw new Error('Front + Side images required');

    // Upload to S3
    const [frontUrl, sideUrl] = await Promise.all([
      this.uploadToS3(front),
      this.uploadToS3(side),
    ]);

    // Pose detection (MoveNet)
    const frontPose = await detectPose(front.buffer);
    const sidePose = await detectPose(side.buffer);

    if (!frontPose?.keypoints) throw new Error('No keypoints detected (front)');

    // Normalize landmarks
    const frontLM: KeypointMap = normalizeLandmarks(frontPose.keypoints);

    // Compute measurements
    const measurements = computeMeasurements(frontLM, userHeightCm);

    return {
      debug_info: {
        landmarks_detected: Object.keys(frontLM),
        height_px: frontLM.left_ankle.y - frontLM.nose.y,
        scale_factor: userHeightCm / (frontLM.left_ankle.y - frontLM.nose.y),
        frontUrl,
        sideUrl,
      },
      measurements,
    };
  }

  private async uploadToS3(file: MulterFile) {
    const bucket = this.configService.get<string>('aws.bucket');
    if (!bucket) throw new Error('AWS S3 bucket not configured');

    const key = `measurements/${Date.now()}_${file.originalname}`;
    const result = await this.s3.upload({
      Bucket: bucket,
      Key: key,
      Body: file.buffer,
      ContentType: file.mimetype,
    }).promise();

    return result.Location;
  }
}
