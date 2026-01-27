import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';

export type SuitDocument = Document & Suit & { _id: Types.ObjectId };

@Schema({ _id: false })
export class Fabric {
  @Prop({ required: true })
  fabricId: string;

  @Prop({ required: true })
  name: string;

  @Prop({ required: true })
  priceModifier: number;

  @Prop()
  imageUrl: string;

  @Prop()
  description: string;
}

@Schema({ _id: false })
export class Style {
  @Prop({ required: true })
  styleId: string;

  @Prop({ required: true })
  name: string;

  @Prop()
  description: string;

  @Prop({ required: true, default: 0 })
  priceModifier: number;
}

@Schema({ _id: false })
export class CustomizationOptions {
  @Prop({ type: [String], default: [] })
  lapelTypes: string[];

  @Prop({ type: [String], default: [] })
  buttonStyles: string[];

  @Prop({ type: [String], default: [] })
  pocketStyles: string[];

  @Prop({ type: [String], default: [] })
  ventTypes: string[];

  @Prop({ type: [String], default: [] })
  liningOptions: string[];
}

@Schema({ timestamps: true })
export class Suit {
  @Prop({ type: Types.ObjectId, ref: 'User', required: true })
  tailorId: Types.ObjectId;

  @Prop({ required: true })
  name: string;

  @Prop({ required: true })
  description: string;

  @Prop({ required: true })
  basePrice: number;

  @Prop({
    type: String,
    enum: ['two-piece', 'three-piece', 'tuxedo', 'blazer', 'custom'],
    required: true,
  })
  category: 'two-piece' | 'three-piece' | 'tuxedo' | 'blazer' | 'custom';

  @Prop({ type: [String], default: [] })
  images: string[];

  @Prop({ type: [Fabric], default: [] })
  availableFabrics: Fabric[];

  @Prop({ type: [Style], default: [] })
  availableStyles: Style[];

  @Prop({ type: [String], default: [] })
  availableColors: string[];

  @Prop({ type: CustomizationOptions, default: {} })
  customizationOptions: CustomizationOptions;

  @Prop({ default: true })
  isActive: boolean;

  @Prop({ default: 0 })
  orderCount: number;

  @Prop({ type: [String], default: [] })
  tags: string[];

  @Prop({
    type: [String],
    enum: ['wedding', 'business', 'casual', 'formal', 'evening', 'interview'],
    default: [],
  })
  occasions: string[];

  @Prop({ default: 0 })
  popularity: number;
}

export const SuitSchema = SchemaFactory.createForClass(Suit);

// Add indexes for better query performance
SuitSchema.index({ tailorId: 1 });
SuitSchema.index({ category: 1 });
SuitSchema.index({ isActive: 1 });
SuitSchema.index({ basePrice: 1 });
SuitSchema.index({ occasions: 1 });
SuitSchema.index({ popularity: -1 });
SuitSchema.index({ orderCount: -1 });
