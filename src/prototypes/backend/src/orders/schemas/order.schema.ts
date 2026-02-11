import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';

export type OrderDocument = Document & Order & { _id: Types.ObjectId };

@Schema({ _id: false })
export class SelectedFabric {
  @Prop({ required: true })
  fabricId: string;

  @Prop({ required: true })
  name: string;

  @Prop({ required: true })
  priceModifier: number;
}

@Schema({ _id: false })
export class SelectedStyle {
  @Prop({ required: true })
  styleId: string;

  @Prop({ required: true })
  name: string;

  @Prop({ required: true })
  priceModifier: number;
}

@Schema({ _id: false })
export class OrderCustomizations {
  @Prop()
  lapelType: string;

  @Prop()
  buttonStyle: string;

  @Prop()
  pocketStyle: string;

  @Prop()
  ventType: string;

  @Prop()
  liningOption: string;

  @Prop()
  specialInstructions: string;
}

@Schema({ _id: false })
export class DeliveryAddress {
  @Prop({ required: true })
  street: string;

  @Prop({ required: true })
  city: string;

  @Prop({ required: true })
  state: string;

  @Prop({ required: true })
  postalCode: string;

  @Prop({ required: true })
  country: string;
}

@Schema({ _id: false })
export class Measurements {
  @Prop()
  chest: number;

  @Prop()
  waist: number;

  @Prop()
  hips: number;

  @Prop()
  shoulders: number;

  @Prop()
  inseam: number;

  @Prop()
  neck: number;

  @Prop()
  sleeveLength: number;

  @Prop()
  armLength: number;
}

@Schema({ _id: false })
export class StatusHistoryEntry {
  @Prop({ required: true })
  status: string;

  @Prop({ required: true })
  changedAt: Date;

  @Prop({ type: Types.ObjectId, ref: 'User', required: true })
  changedBy: Types.ObjectId;

  @Prop()
  notes?: string;
}

@Schema({ _id: false })
export class PaymentInfo {
  @Prop({ type: String, enum: ['pending', 'paid', 'refunded', 'failed'], default: 'pending' })
  paymentStatus: 'pending' | 'paid' | 'refunded' | 'failed';

  @Prop({ type: String, enum: ['credit_card', 'debit_card', 'paypal', 'stripe', 'cash'], default: 'pending' })
  paymentMethod: 'credit_card' | 'debit_card' | 'paypal' | 'stripe' | 'cash' | 'pending';

  @Prop()
  transactionId: string;

  @Prop()
  paidAt: Date;

  @Prop()
  refundedAt: Date;
}

@Schema({ _id: false })
export class StatusHistory {
  @Prop({ required: true })
  status: 'pending' | 'confirmed' | 'in-progress' | 'ready' | 'completed' | 'cancelled';

  @Prop({ required: true })
  changedAt: Date;

  @Prop({ type: Types.ObjectId, ref: 'User' })
  changedBy: Types.ObjectId;

  @Prop()
  notes: string;
}

@Schema({ timestamps: true })
export class Order {
  @Prop({ type: Types.ObjectId, ref: 'User', required: true })
  customerId: Types.ObjectId;

  @Prop({ type: Types.ObjectId, ref: 'User', required: true })
  tailorId: Types.ObjectId;

  @Prop({ type: Types.ObjectId, ref: 'Suit', required: true })
  suitTemplateId: Types.ObjectId;

  @Prop({ type: SelectedFabric, required: true })
  selectedFabric: SelectedFabric;

  @Prop({ type: SelectedStyle, required: true })
  selectedStyle: SelectedStyle;

  @Prop({ required: true })
  selectedColor: string;

  @Prop({ type: OrderCustomizations })
  customizations: OrderCustomizations;

  @Prop({ type: Measurements })
  measurements: Measurements;

  @Prop({ type: Types.ObjectId, ref: 'Measurement' })
  measurementId: Types.ObjectId;

  @Prop({ required: true })
  basePrice: number;

  @Prop({ required: true })
  totalPrice: number;

  @Prop({
    type: String,
    enum: ['pending', 'confirmed', 'in-progress', 'ready', 'completed', 'cancelled'],
    default: 'pending',
  })
  status: 'pending' | 'confirmed' | 'in-progress' | 'ready' | 'completed' | 'cancelled';

  @Prop({ type: [StatusHistoryEntry], default: [] })
  statusHistory: StatusHistoryEntry[];

  @Prop({ type: DeliveryAddress, required: true })
  deliveryAddress: DeliveryAddress;

  @Prop()
  estimatedDelivery: Date;

  @Prop({ type: Date })
  estimatedCompletionDate: Date;

  @Prop({ type: PaymentInfo })
  paymentInfo: PaymentInfo;

  @Prop()
  tailorNotes: string;

  @Prop()
  customerNotes: string;

  @Prop({ type: Date })
  cancelledAt: Date;

  @Prop()
  cancellationReason: string;

  @Prop({ type: [StatusHistory], default: [] })
  statusHistory: StatusHistory[];
}

export const OrderSchema = SchemaFactory.createForClass(Order);

// Add indexes for better query performance
OrderSchema.index({ customerId: 1 });
OrderSchema.index({ tailorId: 1 });
OrderSchema.index({ status: 1 });
OrderSchema.index({ createdAt: -1 });
