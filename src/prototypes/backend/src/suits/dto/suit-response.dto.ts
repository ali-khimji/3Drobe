import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

class FabricResponseDto {
  @ApiProperty({ example: 'italian-wool-001' })
  fabricId: string;

  @ApiProperty({ example: 'Italian Wool' })
  name: string;

  @ApiProperty({ example: 150.00 })
  priceModifier: number;

  @ApiPropertyOptional({ example: 'https://example.com/fabric.jpg' })
  imageUrl?: string;

  @ApiPropertyOptional({ example: 'Premium Italian wool blend' })
  description?: string;
}

class StyleResponseDto {
  @ApiProperty({ example: 'slim-fit-001' })
  styleId: string;

  @ApiProperty({ example: 'Slim Fit' })
  name: string;

  @ApiPropertyOptional({ example: 'Modern tailored fit' })
  description?: string;

  @ApiProperty({ example: 50.00 })
  priceModifier: number;
}

class CustomizationOptionsResponseDto {
  @ApiProperty({ example: ['Notch', 'Peak', 'Shawl'] })
  lapelTypes: string[];

  @ApiProperty({ example: ['Single Button', 'Double Button'] })
  buttonStyles: string[];

  @ApiProperty({ example: ['Flap', 'Patch', 'Welt'] })
  pocketStyles: string[];

  @ApiProperty({ example: ['Single Vent', 'Double Vent'] })
  ventTypes: string[];

  @ApiProperty({ example: ['Silk', 'Polyester'] })
  liningOptions: string[];
}

class TailorAddressDto {
  @ApiPropertyOptional({ example: '123 Tailor Street' })
  street?: string;

  @ApiPropertyOptional({ example: 'London' })
  city?: string;

  @ApiPropertyOptional({ example: 'Greater London' })
  state?: string;

  @ApiPropertyOptional({ example: 'SW1A 1AA' })
  postalCode?: string;

  @ApiPropertyOptional({ example: 'United Kingdom' })
  country?: string;
}

class TailorBasicInfo {
  @ApiProperty({ example: '692cfddc5f483f3df76c0ceb' })
  _id: string;

  @ApiProperty({ example: 'John Smith Tailors' })
  name: string;

  @ApiPropertyOptional({ example: 'tailor@example.com' })
  email?: string;

  @ApiPropertyOptional({ example: 'https://example.com/avatar.png' })
  avatarUrl?: string;

  @ApiPropertyOptional({ example: '+1-555-123-4567' })
  phone?: string;

  @ApiPropertyOptional({ type: TailorAddressDto })
  address?: TailorAddressDto;
}

export class SuitResponseDto {
  @ApiProperty({ example: '692cfddc5f483f3df76c0ceb' })
  _id: string;

  @ApiProperty({ example: '692cfddc5f483f3df76c0ceb' })
  tailorId: string;

  @ApiPropertyOptional({ type: TailorBasicInfo })
  tailor?: TailorBasicInfo;

  @ApiProperty({ example: 'Classic Three-Piece Suit' })
  name: string;

  @ApiProperty({ example: 'Elegant three-piece suit perfect for formal occasions' })
  description: string;

  @ApiProperty({ example: 599.99 })
  basePrice: number;

  @ApiProperty({ example: 'three-piece', enum: ['two-piece', 'three-piece', 'tuxedo', 'blazer', 'custom'] })
  category: string;

  @ApiProperty({ example: ['https://example.com/suit1.jpg'] })
  images: string[];

  @ApiProperty({ type: [FabricResponseDto] })
  availableFabrics: FabricResponseDto[];

  @ApiProperty({ type: [StyleResponseDto] })
  availableStyles: StyleResponseDto[];

  @ApiProperty({ example: ['Navy', 'Charcoal', 'Black'] })
  availableColors: string[];

  @ApiProperty({ type: CustomizationOptionsResponseDto })
  customizationOptions: CustomizationOptionsResponseDto;

  @ApiProperty({ example: true })
  isActive: boolean;

  @ApiProperty({ example: 42 })
  orderCount: number;

  @ApiProperty({ example: ['wedding', 'business', 'formal'], enum: ['wedding', 'business', 'casual', 'formal', 'evening', 'interview'] })
  occasions: string[];

  @ApiProperty({ example: '2025-12-01T02:30:52.205Z' })
  createdAt: Date;

  @ApiProperty({ example: '2025-12-01T02:43:53.435Z' })
  updatedAt: Date;
}
