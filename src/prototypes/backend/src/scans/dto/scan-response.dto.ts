import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsNumber, Min } from 'class-validator';

export class ScanQualityDto {
  @ApiProperty({ enum: ['good', 'borderline', 'bad'] })
  grade: string;

  @ApiProperty({ type: [String] })
  notes: string[];

  @ApiPropertyOptional()
  numFrames?: number;

  @ApiPropertyOptional()
  fracWithBbox?: number;

  @ApiPropertyOptional()
  meanMaskCoverage?: number;
}

export class BodyMeasurementsDto {
  @ApiPropertyOptional({ description: 'Height in cm' })
  height?: number;

  @ApiPropertyOptional({ description: 'Chest circumference in cm' })
  chest?: number;

  @ApiPropertyOptional({ description: 'Waist circumference in cm' })
  waist?: number;

  @ApiPropertyOptional({ description: 'Hip circumference in cm' })
  hips?: number;

  @ApiPropertyOptional({ description: 'Shoulder width in cm' })
  shoulders?: number;

  @ApiPropertyOptional({ description: 'Sleeve length in cm' })
  sleeveLength?: number;

  @ApiPropertyOptional({ description: 'Inseam length in cm' })
  inseam?: number;

  @ApiPropertyOptional({ description: 'Neck circumference in cm' })
  neck?: number;

  @ApiPropertyOptional({ description: 'Arm length in cm' })
  armLength?: number;
}

export class ScanResponseDto {
  @ApiProperty({ description: 'Scan ID' })
  id: string;

  @ApiProperty({ description: 'User ID who owns this scan' })
  userId: string;

  @ApiProperty({
    description: 'Scan status',
    enum: ['pending_upload', 'uploading', 'uploaded', 'processing', 'completed', 'failed'],
  })
  status: string;

  @ApiProperty({ description: 'User reported height in cm' })
  userHeightCm: number;

  @ApiProperty({ description: 'Expected number of images' })
  expectedImageCount: number;

  @ApiProperty({ description: 'Number of images uploaded so far' })
  uploadedImageCount: number;

  @ApiPropertyOptional({ type: ScanQualityDto })
  scanQuality?: ScanQualityDto;

  @ApiPropertyOptional({ type: BodyMeasurementsDto })
  measurements?: BodyMeasurementsDto;

  @ApiPropertyOptional({ description: 'Legacy URL to download the 3D mesh/body artifact' })
  meshUrl?: string;

  @ApiPropertyOptional({ description: 'URL to download the user body mesh artifact' })
  bodyMeshUrl?: string;

  @ApiPropertyOptional({ description: 'URL to download the fitted suit artifact' })
  fittedSuitUrl?: string;

  @ApiPropertyOptional({ description: 'Suit fitting metadata' })
  fitMeta?: Record<string, any>;

  @ApiPropertyOptional({ description: 'Error message if scan failed' })
  errorMessage?: string;

  @ApiProperty({ description: 'Scan creation timestamp' })
  createdAt: Date;

  @ApiPropertyOptional({ description: 'Processing completion timestamp' })
  completedAt?: Date;
}

export class ScanListResponseDto {
  @ApiProperty({ type: [ScanResponseDto] })
  scans: ScanResponseDto[];

  @ApiProperty()
  total: number;
}

export class CompleteScanUploadDto {
  @ApiProperty({
    description: 'Number of images successfully uploaded',
    example: 150,
  })
  @IsNumber()
  @Min(1)
  uploadedCount: number;
}

export class CompleteScanUploadResponseDto {
  @ApiProperty({ description: 'Scan ID' })
  scanId: string;

  @ApiProperty({ description: 'Updated scan status' })
  status: string;

  @ApiProperty({ description: 'Message about what happens next' })
  message: string;
}
