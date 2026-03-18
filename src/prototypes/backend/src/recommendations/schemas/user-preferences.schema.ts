import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';

export type UserPreferencesDocument = Document & UserPreferences & { _id: Types.ObjectId };

@Schema({ _id: false })
export class PriceRange {
  @Prop({ required: true })
  min: number;

  @Prop({ required: true })
  max: number;
}

@Schema({ timestamps: true })
export class UserPreferences {
  @Prop({ type: Types.ObjectId, ref: 'User', required: true, unique: true })
  userId: Types.ObjectId;

  @Prop({ type: [String], default: [] })
  preferredStyles: string[];

  @Prop({ type: [String], default: [] })
  preferredColors: string[];

  @Prop({ type: [String], default: [] })
  preferredFabrics: string[];

  @Prop({ type: PriceRange })
  priceRange: PriceRange;

  @Prop({
    type: [String],
    enum: ['wedding', 'business', 'casual', 'formal', 'evening', 'interview'],
    default: [],
  })
  occasions: string[];
}

export const UserPreferencesSchema = SchemaFactory.createForClass(UserPreferences);

// Add indexes for better query performance
UserPreferencesSchema.index({ userId: 1 });
