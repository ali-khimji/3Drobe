import { IsString, IsOptional, IsEmail, ValidateNested, IsArray, IsEnum } from 'class-validator';
import { ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';

class AddressDto {
  @ApiPropertyOptional({ example: '123 Fashion Street' })
  @IsOptional()
  @IsString()
  street?: string;

  @ApiPropertyOptional({ example: 'Toronto' })
  @IsOptional()
  @IsString()
  city?: string;

  @ApiPropertyOptional({ example: 'Ontario' })
  @IsOptional()
  @IsString()
  state?: string;

  @ApiPropertyOptional({ example: 'M5V 3A8' })
  @IsOptional()
  @IsString()
  postalCode?: string;

  @ApiPropertyOptional({ example: 'Canada' })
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

class ProfileDto {
  @ApiPropertyOptional({ example: '+1-555-123-4567' })
  @IsOptional()
  @IsString()
  phone?: string;

  @ApiPropertyOptional({ 
    type: AddressDto,
    example: {
      street: '123 Fashion Street',
      city: 'Toronto',
      state: 'Ontario',
      postalCode: 'M5V 3A8',
      country: 'Canada'
    }
  })
  @IsOptional()
  @ValidateNested()
  @Type(() => AddressDto)
  address?: AddressDto;

  @ApiPropertyOptional({ 
    type: StylePreferencesDto,
    example: {
      preferredColors: ['navy', 'charcoal', 'black'],
      preferredStyles: ['slim-fit', 'classic', 'modern'],
      formalVsCasual: 'formal'
    }
  })
  @IsOptional()
  @ValidateNested()
  @Type(() => StylePreferencesDto)
  stylePreferences?: StylePreferencesDto;
}

export class UpdateUserDto {
  @ApiPropertyOptional({ example: 'John Doe' })
  @IsOptional()
  @IsString()
  name?: string;

  @ApiPropertyOptional({ example: 'john@example.com' })
  @IsOptional()
  @IsEmail()
  email?: string;

  @ApiPropertyOptional({ example: 'https://example.com/avatar.png' })
  @IsOptional()
  @IsString()
  avatarUrl?: string;

  @ApiPropertyOptional({ 
    type: ProfileDto,
    example: {
      phone: '+1-555-123-4567',
      address: {
        street: '123 Fashion Street',
        city: 'Toronto',
        state: 'Ontario',
        postalCode: 'M5V 3A8',
        country: 'Canada'
      },
      stylePreferences: {
        preferredColors: ['navy', 'charcoal', 'black'],
        preferredStyles: ['slim-fit', 'classic', 'modern'],
        formalVsCasual: 'formal'
      }
    }
  })
  @IsOptional()
  @ValidateNested()
  @Type(() => ProfileDto)
  profile?: ProfileDto;
}
