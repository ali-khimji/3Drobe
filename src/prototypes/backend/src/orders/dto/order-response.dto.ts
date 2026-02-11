import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

class SelectedFabricResponseDto {
  @ApiProperty({ example: 'italian-wool-001' })
  fabricId: string;

  @ApiProperty({ example: 'Italian Wool' })
  name: string;

  @ApiProperty({ example: 150.00 })
  priceModifier: number;
}

class SelectedStyleResponseDto {
  @ApiProperty({ example: 'slim-fit-001' })
  styleId: string;

  @ApiProperty({ example: 'Slim Fit' })
  name: string;

  @ApiProperty({ example: 50.00 })
  priceModifier: number;
}

class OrderCustomizationsResponseDto {
  @ApiPropertyOptional({ example: 'Notch' })
  lapelType?: string;

  @ApiPropertyOptional({ example: 'Double Button' })
  buttonStyle?: string;

  @ApiPropertyOptional({ example: 'Flap' })
  pocketStyle?: string;

  @ApiPropertyOptional({ example: 'Double Vent' })
  ventType?: string;

  @ApiPropertyOptional({ example: 'Silk' })
  liningOption?: string;

  @ApiPropertyOptional({ example: 'Special instructions here' })
  specialInstructions?: string;
}

class MeasurementsResponseDto {
  @ApiPropertyOptional({ example: 38 })
  chest?: number;

  @ApiPropertyOptional({ example: 32 })
  waist?: number;

  @ApiPropertyOptional({ example: 36 })
  hips?: number;

  @ApiPropertyOptional({ example: 17 })
  shoulders?: number;

  @ApiPropertyOptional({ example: 32 })
  inseam?: number;

  @ApiPropertyOptional({ example: 15.5 })
  neck?: number;

  @ApiPropertyOptional({ example: 32 })
  sleeveLength?: number;

  @ApiPropertyOptional({ example: 21 })
  armLength?: number;
}

class StatusHistoryEntryResponseDto {
  @ApiProperty({ example: 'confirmed' })
  status: string;

  @ApiProperty({ example: '2025-12-01T03:00:00.000Z' })
  changedAt: Date;

  @ApiProperty({ example: '692cfddc5f483f3df76c0ceb' })
  changedBy: string;

  @ApiPropertyOptional({ example: 'Order confirmed and assigned' })
  notes?: string;
}

class DeliveryAddressResponseDto {
  @ApiProperty({ example: '123 Fashion Street' })
  street: string;

  @ApiProperty({ example: 'Toronto' })
  city: string;

  @ApiProperty({ example: 'Ontario' })
  state: string;

  @ApiProperty({ example: 'M5V 3A8' })
  postalCode: string;

  @ApiProperty({ example: 'Canada' })
  country: string;
}

class PaymentInfoResponseDto {
  @ApiProperty({ example: 'pending', enum: ['pending', 'paid', 'refunded', 'failed'] })
  paymentStatus: string;

  @ApiProperty({ example: 'pending', enum: ['credit_card', 'debit_card', 'paypal', 'stripe', 'cash', 'pending'] })
  paymentMethod: string;

  @ApiPropertyOptional({ example: 'txn_1234567890' })
  transactionId?: string;

  @ApiPropertyOptional({ example: '2025-12-01T02:43:31.102Z' })
  paidAt?: Date;

  @ApiPropertyOptional({ example: '2025-12-01T02:43:31.102Z' })
  refundedAt?: Date;
}

class CustomerBasicInfo {
  @ApiProperty({ example: '692cfddc5f483f3df76c0ceb' })
  _id: string;

  @ApiProperty({ example: 'John Doe' })
  name: string;

  @ApiProperty({ example: 'john@example.com' })
  email: string;
}

class TailorBasicInfo {
  @ApiProperty({ example: '692cfddc5f483f3df76c0ceb' })
  _id: string;

  @ApiProperty({ example: 'Master Tailors' })
  name: string;

  @ApiPropertyOptional({ example: 'tailor@example.com' })
  email?: string;
}

class SuitBasicInfo {
  @ApiProperty({ example: '692cfddc5f483f3df76c0ceb' })
  _id: string;

  @ApiProperty({ example: 'Classic Three-Piece Suit' })
  name: string;

  @ApiProperty({ example: 'three-piece' })
  category: string;
}

class StatusHistoryItemResponseDto {
  @ApiProperty({ example: 'confirmed', enum: ['pending', 'confirmed', 'in-progress', 'ready', 'completed', 'cancelled'] })
  status: string;

  @ApiProperty({ example: '2025-12-01T02:43:31.102Z' })
  changedAt: Date;

  @ApiPropertyOptional({ example: '692cfddc5f483f3df76c0ceb' })
  changedBy?: string;

  @ApiPropertyOptional({ example: 'Order confirmed and will start tomorrow' })
  notes?: string;
}

export class OrderResponseDto {
  @ApiProperty({ example: '692cfddc5f483f3df76c0ceb' })
  _id: string;

  @ApiProperty({ example: '692cfddc5f483f3df76c0ceb' })
  customerId: string;

  @ApiPropertyOptional({ type: CustomerBasicInfo })
  customer?: CustomerBasicInfo;

  @ApiProperty({ example: '692cfddc5f483f3df76c0ceb' })
  tailorId: string;

  @ApiPropertyOptional({ type: TailorBasicInfo })
  tailor?: TailorBasicInfo;

  @ApiProperty({ example: '692cfddc5f483f3df76c0ceb' })
  suitTemplateId: string;

  @ApiPropertyOptional({ type: SuitBasicInfo })
  suit?: SuitBasicInfo;

  @ApiProperty({ type: SelectedFabricResponseDto })
  selectedFabric: SelectedFabricResponseDto;

  @ApiProperty({ type: SelectedStyleResponseDto })
  selectedStyle: SelectedStyleResponseDto;

  @ApiProperty({ example: 'Navy' })
  selectedColor: string;

  @ApiProperty({ type: OrderCustomizationsResponseDto })
  customizations: OrderCustomizationsResponseDto;

  @ApiPropertyOptional({ type: MeasurementsResponseDto })
  measurements?: MeasurementsResponseDto;

  @ApiPropertyOptional({ example: '692cfddc5f483f3df76c0ceb' })
  measurementId?: string;

  @ApiProperty({ example: 599.99 })
  basePrice: number;

  @ApiProperty({ example: 799.99 })
  totalPrice: number;

  @ApiProperty({ example: 'pending', enum: ['pending', 'confirmed', 'in-progress', 'ready', 'completed', 'cancelled'] })
  status: string;

  @ApiPropertyOptional({ type: [StatusHistoryEntryResponseDto] })
  statusHistory?: StatusHistoryEntryResponseDto[];

  @ApiProperty({ type: DeliveryAddressResponseDto })
  deliveryAddress: DeliveryAddressResponseDto;

  @ApiPropertyOptional({ example: '2025-12-25T00:00:00.000Z' })
  estimatedDelivery?: Date;

  @ApiPropertyOptional({ example: '2025-12-20T00:00:00.000Z' })
  estimatedCompletionDate?: Date;

  @ApiProperty({ type: PaymentInfoResponseDto })
  paymentInfo: PaymentInfoResponseDto;

  @ApiPropertyOptional({ example: 'Order in progress' })
  tailorNotes?: string;

  @ApiPropertyOptional({ example: 'Please deliver before Christmas' })
  customerNotes?: string;

  @ApiPropertyOptional({ example: '2025-12-01T02:43:31.102Z' })
  cancelledAt?: Date;

  @ApiPropertyOptional({ example: 'Customer changed their mind' })
  cancellationReason?: string;

  @ApiProperty({ example: '2025-12-01T02:30:52.205Z' })
  createdAt: Date;

  @ApiProperty({ example: '2025-12-01T02:43:53.435Z' })
  updatedAt: Date;

  @ApiPropertyOptional({ type: [StatusHistoryItemResponseDto], isArray: true })
  statusHistory?: StatusHistoryItemResponseDto[];
}
