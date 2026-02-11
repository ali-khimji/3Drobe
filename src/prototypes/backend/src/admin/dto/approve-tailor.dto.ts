import { IsString, MinLength, IsOptional } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class ApproveTailorDto {
  @ApiPropertyOptional({ example: 'Notes about approval' })
  @IsOptional()
  @IsString()
  notes?: string;
}

export class RejectTailorDto {
  @ApiProperty({
    example: 'Portfolio does not meet quality standards',
  })
  @IsString()
  @MinLength(10)
  rejectionReason: string;
}

export class RestoreTailorDto {
  @ApiPropertyOptional({ example: 'Reason for restoration' })
  @IsOptional()
  @IsString()
  reason?: string;
}
