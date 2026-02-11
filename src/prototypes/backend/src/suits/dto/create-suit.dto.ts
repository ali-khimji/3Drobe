import { IsString, IsNumber, IsEnum, IsArray, IsOptional, ValidateNested, Min, IsBoolean } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';

export class FabricDto {
  @ApiProperty({ example: 'italian-wool-001' })
  @IsString()
  fabricId: string;

  @ApiProperty({ example: 'Italian Wool' })
  @IsString()
  name: string;

  @ApiProperty({ example: 150.00 })
  @IsNumber()
  @Min(0)
  priceModifier: number;

  @ApiPropertyOptional({ example: 'https://example.com/fabric.jpg' })
  @IsOptional()
  @IsString()
  imageUrl?: string;

  @ApiPropertyOptional({ example: 'Premium Italian wool blend' })
  @IsOptional()
  @IsString()
  description?: string;
}

export class StyleDto {
  @ApiProperty({ example: 'slim-fit-001' })
  @IsString()
  styleId: string;

  @ApiProperty({ example: 'Slim Fit' })
  @IsString()
  name: string;

  @ApiPropertyOptional({ example: 'Modern tailored fit' })
  @IsOptional()
  @IsString()
  description?: string;

  @ApiProperty({ example: 50.00 })
  @IsNumber()
  @Min(0)
  priceModifier: number;
}

export class CustomizationOptionsDto {
  @ApiPropertyOptional({ example: ['Notch', 'Peak', 'Shawl'] })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  lapelTypes?: string[];

  @ApiPropertyOptional({ example: ['Single Button', 'Double Button', 'Three Button'] })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  buttonStyles?: string[];

  @ApiPropertyOptional({ example: ['Flap', 'Patch', 'Welt'] })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  pocketStyles?: string[];

  @ApiPropertyOptional({ example: ['Single Vent', 'Double Vent', 'No Vent'] })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  ventTypes?: string[];

  @ApiPropertyOptional({ example: ['Silk', 'Polyester', 'Bemberg'] })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  liningOptions?: string[];
}

export class CreateSuitDto {
  @ApiProperty({ example: 'Classic Three-Piece Suit' })
  @IsString()
  name: string;

  @ApiProperty({ example: 'Elegant three-piece suit perfect for formal occasions' })
  @IsString()
  description: string;

  @ApiProperty({ example: 599.99 })
  @IsNumber()
  @Min(0)
  basePrice: number;

  @ApiProperty({ example: 'three-piece', enum: ['two-piece', 'three-piece', 'tuxedo', 'blazer', 'custom'] })
  @IsEnum(['two-piece', 'three-piece', 'tuxedo', 'blazer', 'custom'])
  category: 'two-piece' | 'three-piece' | 'tuxedo' | 'blazer' | 'custom';

  @ApiPropertyOptional({ example: ['https://example.com/suit1.jpg', 'https://example.com/suit2.jpg'] })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  images?: string[];

  @ApiPropertyOptional({ type: [FabricDto] })
  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => FabricDto)
  availableFabrics?: FabricDto[];

  @ApiPropertyOptional({ type: [StyleDto] })
  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => StyleDto)
  availableStyles?: StyleDto[];

  @ApiPropertyOptional({ example: ['Navy', 'Charcoal', 'Black', 'Grey'] })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  availableColors?: string[];

  @ApiPropertyOptional({ type: CustomizationOptionsDto })
  @IsOptional()
  @ValidateNested()
  @Type(() => CustomizationOptionsDto)
  customizationOptions?: CustomizationOptionsDto;

  @ApiPropertyOptional({ 
    example: ['wedding', 'business', 'formal'],
    enum: ['wedding', 'business', 'casual', 'formal', 'evening', 'interview']
  })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  occasions?: string[];
}
