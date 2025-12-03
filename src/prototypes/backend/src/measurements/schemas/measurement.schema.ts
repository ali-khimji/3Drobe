import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';

export type MeasurementDocument = Document & Measurement & { _id: Types.ObjectId };

@Schema({ timestamps: true })
export class Measurement {
  @Prop({ type: Types.ObjectId, ref: 'User', required: true, index: true })
  userId: Types.ObjectId;

  // Basic body measurements (in cm)
  @Prop({ type: Number })
  height?: number;

  @Prop({ type: Number })
  weight?: number;

  @Prop({ type: Number })
  chest?: number;

  @Prop({ type: Number })
  waist?: number;

  @Prop({ type: Number })
  hips?: number;

  @Prop({ type: Number })
  shoulders?: number;

  @Prop({ type: Number })
  sleeveLength?: number;

  @Prop({ type: Number })
  inseam?: number;

  @Prop({ type: Number })
  neck?: number;

  @Prop({ type: Number })
  armLength?: number;

  // Measurement metadata
  @Prop({ type: String, enum: ['manual', 'scan', 'estimated'], default: 'manual' })
  source: 'manual' | 'scan' | 'estimated';

  @Prop({ type: Number, min: 0, max: 100 })
  accuracyScore?: number;

  @Prop({ type: String, enum: ['active', 'archived'], default: 'active' })
  status: 'active' | 'archived';

  @Prop({ type: String })
  notes?: string;
}

export const MeasurementSchema = SchemaFactory.createForClass(Measurement);

// Index to find active measurements for a user quickly
MeasurementSchema.index({ userId: 1, status: 1 });
