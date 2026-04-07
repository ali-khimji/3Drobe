import { IsString, IsNumber, IsOptional, ValidateNested, IsMongoId, IsDateString } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';

export class SelectedFabricDto {
  @ApiProperty({ example: 'italian-wool-001' })
  @IsString()
  fabricId: string;

  @ApiProperty({ example: 'Italian Wool' })
  @IsString()
  name: string;

  @ApiProperty({ example: 150.00 })
  @IsNumber()
  priceModifier: number;
}

export class SelectedStyleDto {
  @ApiProperty({ example: 'slim-fit-001' })
  @IsString()
  styleId: string;

  @ApiProperty({ example: 'Slim Fit' })
  @IsString()
  name: string;

  @ApiProperty({ example: 50.00 })
  @IsNumber()
  priceModifier: number;
}

export class OrderCustomizationsDto {
  @ApiPropertyOptional({ example: 'Notch' })
  @IsOptional()
  @IsString()
  lapelType?: string;

  @ApiPropertyOptional({ example: 'Double Button' })
  @IsOptional()
  @IsString()
  buttonStyle?: string;

  @ApiPropertyOptional({ example: 'Flap' })
  @IsOptional()
  @IsString()
  pocketStyle?: string;

  @ApiPropertyOptional({ example: 'Double Vent' })
  @IsOptional()
  @IsString()
  ventType?: string;

  @ApiPropertyOptional({ example: 'Silk' })
  @IsOptional()
  @IsString()
  liningOption?: string;

  @ApiPropertyOptional({ example: 'Please ensure extra attention to shoulder fit' })
  @IsOptional()
  @IsString()
  specialInstructions?: string;
}

export class MeasurementsDto {
  @ApiPropertyOptional({ example: 38 })
  @IsOptional()
  @IsNumber()
  chest?: number;

  @ApiPropertyOptional({ example: 32 })
  @IsOptional()
  @IsNumber()
  waist?: number;

  @ApiPropertyOptional({ example: 36 })
  @IsOptional()
  @IsNumber()
  hips?: number;

  @ApiPropertyOptional({ example: 17 })
  @IsOptional()
  @IsNumber()
  shoulders?: number;

  @ApiPropertyOptional({ example: 32 })
  @IsOptional()
  @IsNumber()
  inseam?: number;

  @ApiPropertyOptional({ example: 15.5 })
  @IsOptional()
  @IsNumber()
  neck?: number;

  @ApiPropertyOptional({ example: 32 })
  @IsOptional()
  @IsNumber()
  sleeveLength?: number;

  @ApiPropertyOptional({ example: 21 })
  @IsOptional()
  @IsNumber()
  armLength?: number;
}

export class DeliveryAddressDto {
  @ApiProperty({ example: '123 Fashion Street' })
  @IsString()
  street: string;

  @ApiProperty({ example: 'Toronto' })
  @IsString()
  city: string;

  @ApiProperty({ example: 'Ontario' })
  @IsString()
  state: string;

  @ApiProperty({ example: 'M5V 3A8' })
  @IsString()
  postalCode: string;

  @ApiProperty({ example: 'Canada' })
  @IsString()
  country: string;
}

export class CreateOrderDto {
  @ApiProperty({ example: '692cfddc5f483f3df76c0ceb' })
  @IsMongoId()
  suitTemplateId: string;

  @ApiProperty({ type: SelectedFabricDto })
  @ValidateNested()
  @Type(() => SelectedFabricDto)
  selectedFabric: SelectedFabricDto;

  @ApiProperty({ type: SelectedStyleDto })
  @ValidateNested()
  @Type(() => SelectedStyleDto)
  selectedStyle: SelectedStyleDto;

  @ApiProperty({ example: 'Navy' })
  @IsString()
  selectedColor: string;

  @ApiPropertyOptional({ type: OrderCustomizationsDto })
  @IsOptional()
  @ValidateNested()
  @Type(() => OrderCustomizationsDto)
  customizations?: OrderCustomizationsDto;

  @ApiPropertyOptional({ type: MeasurementsDto })
  @IsOptional()
  @ValidateNested()
  @Type(() => MeasurementsDto)
  measurements?: MeasurementsDto;

  @ApiPropertyOptional({ example: '692cfddc5f483f3df76c0ceb', description: 'Reference to customer measurements' })
  @IsOptional()
  @IsMongoId()
  measurementId?: string;

  @ApiProperty({ type: DeliveryAddressDto })
  @ValidateNested()
  @Type(() => DeliveryAddressDto)
  deliveryAddress: DeliveryAddressDto;

  @ApiPropertyOptional({ example: 'Please deliver before Christmas' })
  @IsOptional()
  @IsString()
  customerNotes?: string;
}
