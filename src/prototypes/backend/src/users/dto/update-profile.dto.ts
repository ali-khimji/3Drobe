import { IsOptional, IsString, IsArray, IsEnum, ValidateNested } from 'class-validator';
import { ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';

class AddressDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  street?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  city?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  state?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  zipCode?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  country?: string;
}

class StylePreferencesDto {
  @ApiPropertyOptional({ example: ['navy', 'charcoal', 'black'] })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  preferredColors?: string[];

  @ApiPropertyOptional({ example: ['slim-fit', 'classic', 'modern'] })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  preferredStyles?: string[];

  @ApiPropertyOptional({ example: 'formal', enum: ['formal', 'casual', 'mixed'] })
  @IsOptional()
  @IsEnum(['formal', 'casual', 'mixed'])
  formalVsCasual?: 'formal' | 'casual' | 'mixed';
}

export class UpdateProfileDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  phone?: string;

  @ApiPropertyOptional({ type: AddressDto })
  @IsOptional()
  @ValidateNested()
  @Type(() => AddressDto)
  address?: AddressDto;

  @ApiPropertyOptional({ type: StylePreferencesDto })
  @IsOptional()
  @ValidateNested()
  @Type(() => StylePreferencesDto)
  stylePreferences?: StylePreferencesDto;
}
