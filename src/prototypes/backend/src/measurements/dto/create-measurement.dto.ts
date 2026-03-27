import { IsNumber, IsOptional, IsString, IsEnum, Min, Max } from 'class-validator';
import { ApiPropertyOptional } from '@nestjs/swagger';

export class CreateMeasurementDto {
  @ApiPropertyOptional({ example: 175, description: 'Height in cm (valid: 145-210)' })
  @IsOptional()
  @IsNumber()
  @Min(145)
  @Max(210)
  height?: number;

  @ApiPropertyOptional({ example: 75, description: 'Weight in kg (valid: 30-200)' })
  @IsOptional()
  @IsNumber()
  @Min(30)
  @Max(200)
  weight?: number;

  @ApiPropertyOptional({ example: 100, description: 'Chest circumference in cm (valid: 70-160)' })
  @IsOptional()
  @IsNumber()
  @Min(70)
  @Max(160)
  chest?: number;

  @ApiPropertyOptional({ example: 85, description: 'Waist circumference in cm (valid: 55-170)' })
  @IsOptional()
  @IsNumber()
  @Min(55)
  @Max(170)
  waist?: number;

  @ApiPropertyOptional({ example: 100, description: 'Hips circumference in cm (valid: 75-160)' })
  @IsOptional()
  @IsNumber()
  @Min(75)
  @Max(160)
  hips?: number;

  @ApiPropertyOptional({ example: 45, description: 'Shoulder width in cm (valid: 32-56)' })
  @IsOptional()
  @IsNumber()
  @Min(32)
  @Max(56)
  shoulders?: number;

  @ApiPropertyOptional({ example: 64, description: 'Sleeve length in cm (valid: 44-78)' })
  @IsOptional()
  @IsNumber()
  @Min(44)
  @Max(78)
  sleeveLength?: number;

  @ApiPropertyOptional({ example: 82, description: 'Inseam length in cm (valid: 60-100)' })
  @IsOptional()
  @IsNumber()
  @Min(60)
  @Max(100)
  inseam?: number;

  @ApiPropertyOptional({ example: 38, description: 'Neck circumference in cm (valid: 28-55)' })
  @IsOptional()
  @IsNumber()
  @Min(28)
  @Max(55)
  neck?: number;

  @ApiPropertyOptional({ example: 64, description: 'Arm length in cm (valid: 44-78)' })
  @IsOptional()
  @IsNumber()
  @Min(44)
  @Max(78)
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
