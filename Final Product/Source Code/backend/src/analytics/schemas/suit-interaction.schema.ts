import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';

export type SuitInteractionDocument = Document & SuitInteraction & { _id: Types.ObjectId };

@Schema({ timestamps: true })
export class SuitInteraction {
  @Prop({ type: Types.ObjectId, ref: 'Suit', required: true })
  suitId: Types.ObjectId;

  @Prop({ type: Types.ObjectId, ref: 'User' })
  userId?: Types.ObjectId;

  @Prop({
    type: String,
    enum: ['view', 'try_on', 'add_to_cart', 'order'],
    required: true,
  })
  action: 'view' | 'try_on' | 'add_to_cart' | 'order';

  @Prop()
  sessionId: string;

  @Prop({ type: String })
  userAgent?: string;

  @Prop({ type: String })
  ipAddress?: string;
}

export const SuitInteractionSchema = SchemaFactory.createForClass(SuitInteraction);

// Add indexes for better query performance
SuitInteractionSchema.index({ suitId: 1 });
SuitInteractionSchema.index({ userId: 1 });
SuitInteractionSchema.index({ action: 1 });
SuitInteractionSchema.index({ sessionId: 1 });
SuitInteractionSchema.index({ createdAt: -1 });
SuitInteractionSchema.index({ suitId: 1, action: 1 });
