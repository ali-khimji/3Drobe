import { IsNumber, IsOptional, IsString, IsEnum, Min, Max } from 'class-validator';
import { ApiPropertyOptional } from '@nestjs/swagger';

export class CreateMeasurementDto {
  @ApiPropertyOptional({ example: 175, description: 'Height in cm' })
  @IsOptional()
  @IsNumber()
  @Min(0)
  height?: number;

  @ApiPropertyOptional({ example: 75, description: 'Weight in kg' })
  @IsOptional()
  @IsNumber()
  @Min(0)
  weight?: number;

  @ApiPropertyOptional({ example: 100, description: 'Chest circumference in cm' })
  @IsOptional()
  @IsNumber()
  @Min(0)
  chest?: number;

  @ApiPropertyOptional({ example: 85, description: 'Waist circumference in cm' })
  @IsOptional()
  @IsNumber()
  @Min(0)
  waist?: number;

  @ApiPropertyOptional({ example: 95, description: 'Hips circumference in cm' })
  @IsOptional()
  @IsNumber()
  @Min(0)
  hips?: number;

  @ApiPropertyOptional({ example: 45, description: 'Shoulder width in cm' })
  @IsOptional()
  @IsNumber()
  @Min(0)
  shoulders?: number;

  @ApiPropertyOptional({ example: 60, description: 'Sleeve length in cm' })
  @IsOptional()
  @IsNumber()
  @Min(0)
  sleeveLength?: number;

  @ApiPropertyOptional({ example: 80, description: 'Inseam length in cm' })
  @IsOptional()
  @IsNumber()
  @Min(0)
  inseam?: number;

  @ApiPropertyOptional({ example: 38, description: 'Neck circumference in cm' })
  @IsOptional()
  @IsNumber()
  @Min(0)
  neck?: number;

  @ApiPropertyOptional({ example: 60, description: 'Arm length in cm' })
  @IsOptional()
  @IsNumber()
  @Min(0)
  armLength?: number;

  @ApiPropertyOptional({ example: 'manual', enum: ['manual', 'scan', 'estimated'] })
  @IsOptional()
  @IsEnum(['manual', 'scan', 'estimated'])
  source?: 'manual' | 'scan' | 'estimated';

  @ApiPropertyOptional({ example: 95, description: 'Accuracy score 0-100' })
  @IsOptional()
  @IsNumber()
  @Min(0)
  @Max(100)
  accuracyScore?: number;

  @ApiPropertyOptional({ example: 'Measured at home' })
  @IsOptional()
  @IsString()
  notes?: string;
}
