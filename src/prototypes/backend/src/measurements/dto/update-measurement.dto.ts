import { PartialType } from '@nestjs/swagger';
import { CreateMeasurementDto } from './create-measurement.dto';
import { IsEnum, IsOptional } from 'class-validator';
import { ApiPropertyOptional } from '@nestjs/swagger';

export class UpdateMeasurementDto extends PartialType(CreateMeasurementDto) {
  @ApiPropertyOptional({ example: 'active', enum: ['active', 'archived'] })
  @IsOptional()
  @IsEnum(['active', 'archived'])
  status?: 'active' | 'archived';
}
