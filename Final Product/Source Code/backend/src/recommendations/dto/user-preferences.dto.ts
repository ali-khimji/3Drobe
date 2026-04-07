import { IsString, IsOptional, IsArray, IsNumber, Min, Max } from 'class-validator';
import { ApiPropertyOptional } from '@nestjs/swagger';

class PriceRangeDto {
  @ApiPropertyOptional({ example: 300, description: 'Minimum price' })
  @IsOptional()
  @IsNumber()
  @Min(0)
  min?: number;

  @ApiPropertyOptional({ example: 1500, description: 'Maximum price' })
  @IsOptional()
  @IsNumber()
  @Min(0)
  max?: number;
}

export class UpdateUserPreferencesDto {
  @ApiPropertyOptional({ example: ['slim', 'regular'] })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  preferredStyles?: string[];

  @ApiPropertyOptional({ example: ['navy', 'charcoal', 'black'] })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  preferredColors?: string[];

  @ApiPropertyOptional({ example: ['wool', 'cotton', 'linen'] })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  preferredFabrics?: string[];

  @ApiPropertyOptional({ type: PriceRangeDto })
  @IsOptional()
  priceRange?: PriceRangeDto;

  @ApiPropertyOptional({ example: ['business', 'casual'] })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  occasions?: string[];
}

export class UserPreferencesResponseDto {
  @ApiPropertyOptional({ example: ['slim', 'regular'] })
  preferredStyles: string[];

  @ApiPropertyOptional({ example: ['navy', 'charcoal', 'black'] })
  preferredColors: string[];

  @ApiPropertyOptional({ example: ['wool', 'cotton', 'linen'] })
  preferredFabrics: string[];

  @ApiPropertyOptional({ example: { min: 300, max: 1500 } })
  priceRange: { min: number; max: number };

  @ApiPropertyOptional({ example: ['business', 'casual'] })
  occasions: string[];
}
