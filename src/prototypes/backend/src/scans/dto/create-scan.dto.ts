import { ApiProperty } from '@nestjs/swagger';
import { IsNumber, IsOptional, Min, Max } from 'class-validator';

export class InitiateScanDto {
  @ApiProperty({
    description: 'User reported height in centimeters',
    example: 175,
    minimum: 100,
    maximum: 250,
  })
  @IsNumber()
  @Min(100)
  @Max(250)
  userHeightCm: number;

  @ApiProperty({
    description: 'Expected number of images to upload (default: 150)',
    example: 150,
    required: false,
  })
  @IsOptional()
  @IsNumber()
  @Min(1) // Allow any count for testing (change to 50 for production)
  @Max(300)
  expectedImageCount?: number;
}

export class InitiateScanResponseDto {
  @ApiProperty({ description: 'Scan ID' })
  scanId: string;

  @ApiProperty({ description: 'Current scan status' })
  status: string;

  @ApiProperty({
    description: 'Pre-signed URLs for uploading images',
    type: [Object],
  })
  uploadUrls: Array<{
    index: number;
    key: string;
    uploadUrl: string;
  }>;

  @ApiProperty({ description: 'URL expiration time in seconds' })
  expiresIn: number;
}
