import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  IsBoolean,
  IsIn,
  IsNumber,
  IsObject,
  IsOptional,
  IsString,
  ValidateNested,
} from 'class-validator';

export class ScannerWebhookMeasurementsDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsNumber()
  height_mm?: number;

  @ApiPropertyOptional()
  @IsOptional()
  @IsNumber()
  chest_mm?: number;

  @ApiPropertyOptional()
  @IsOptional()
  @IsNumber()
  waist_mm?: number;

  @ApiPropertyOptional()
  @IsOptional()
  @IsNumber()
  hips_mm?: number;

  @ApiPropertyOptional()
  @IsOptional()
  @IsNumber()
  shoulder_mm?: number;

  @ApiPropertyOptional()
  @IsOptional()
  @IsNumber()
  sleeve_length_mm?: number;

  @ApiPropertyOptional()
  @IsOptional()
  @IsNumber()
  inseam_length_mm?: number;

  @ApiPropertyOptional()
  @IsOptional()
  @IsNumber()
  collar_mm?: number;
}

export class ScannerFitMetaDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  status?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  solver?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  version?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsNumber()
  quality_score?: number | null;

  @ApiPropertyOptional({ type: Object })
  @IsOptional()
  @IsObject()
  measurement_snapshot_mm?: Record<string, number>;
}

export class ScannerWebhookDto {
  @ApiProperty({ description: 'Scan ID' })
  @IsString()
  scan_id: string;

  @ApiProperty({
    description: 'Processing result status',
    enum: ['completed', 'failed'],
  })
  @IsString()
  @IsIn(['completed', 'failed'])
  status: 'completed' | 'failed';

  @ApiPropertyOptional({ description: 'S3 key for the generated mesh' })
  @IsOptional()
  @IsString()
  mesh_s3_key?: string;

  @ApiPropertyOptional({ description: 'S3 key for the generated body mesh artifact' })
  @IsOptional()
  @IsString()
  body_mesh_s3_key?: string;

  @ApiPropertyOptional({ description: 'S3 key for the generated fitted suit artifact' })
  @IsOptional()
  @IsString()
  fitted_suit_s3_key?: string;

  @ApiPropertyOptional({ description: 'S3 key for the results JSON' })
  @IsOptional()
  @IsString()
  results_s3_key?: string;

  @ApiPropertyOptional({ description: 'Error message if processing failed' })
  @IsOptional()
  @IsString()
  error_message?: string;

  @ApiPropertyOptional({
    description:
      'Whether source images were deleted from S3 after successful processing',
  })
  @IsOptional()
  @IsBoolean()
  images_deleted?: boolean;

  @ApiPropertyOptional({
    description: 'Body measurements in mm from scanner pipeline',
    type: ScannerWebhookMeasurementsDto,
  })
  @IsOptional()
  @ValidateNested()
  @Type(() => ScannerWebhookMeasurementsDto)
  measurements_mm?: ScannerWebhookMeasurementsDto;

  @ApiPropertyOptional({
    description: 'Full processing results for archival',
  })
  @IsOptional()
  @IsObject()
  processing_results?: {
    status: string;
    seg_backend: string;
    num_frames: number;
    segmented_frames: number;
    frames_with_bbox: number;
    scan_quality: any;
    scale_estimation: any;
    view_selection: any;
  };

  @ApiPropertyOptional({
    description: 'Suit fitting metadata',
    type: ScannerFitMetaDto,
  })
  @IsOptional()
  @ValidateNested()
  @Type(() => ScannerFitMetaDto)
  fit_meta?: ScannerFitMetaDto;
}
