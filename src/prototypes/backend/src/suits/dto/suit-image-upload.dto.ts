import { Type } from 'class-transformer';
import {
  IsArray,
  IsOptional,
  IsString,
  ValidateNested,
  ArrayMaxSize,
  ArrayMinSize,
} from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class SuitImageUploadFileDto {
  @ApiProperty({ example: 'navy-suit-front.jpg' })
  @IsString()
  fileName: string;

  @ApiPropertyOptional({ example: 'image/jpeg' })
  @IsOptional()
  @IsString()
  contentType?: string;
}

export class InitiateSuitImageUploadDto {
  @ApiProperty({ type: [SuitImageUploadFileDto] })
  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(8)
  @ValidateNested({ each: true })
  @Type(() => SuitImageUploadFileDto)
  files: SuitImageUploadFileDto[];
}

export class SuitImageUploadTargetDto {
  @ApiProperty({ example: 'assets/suits/123/1710461245000-front.jpg' })
  key: string;

  @ApiProperty({ example: 'https://s3-presigned-upload-url' })
  uploadUrl: string;

  @ApiProperty({ example: 'https://3drobe-images.s3.us-east-2.amazonaws.com/assets/suits/123/1710461245000-front.jpg' })
  publicUrl: string;
}

export class InitiateSuitImageUploadResponseDto {
  @ApiProperty({ type: [SuitImageUploadTargetDto] })
  uploads: SuitImageUploadTargetDto[];

  @ApiProperty({ example: 3600 })
  expiresIn: number;
}
