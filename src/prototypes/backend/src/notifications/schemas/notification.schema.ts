import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';

export type NotificationDocument = Document & Notification & { _id: Types.ObjectId };

@Schema({ _id: false })
export class NotificationData {
  @Prop()
  orderId?: string;

  @Prop()
  scanId?: string;

  @Prop()
  tailorId?: string;

  @Prop()
  suitId?: string;

  @Prop({ type: Object })
  metadata?: Record<string, any>;
}

@Schema({ timestamps: true })
export class Notification {
  @Prop({ type: Types.ObjectId, ref: 'User', required: true })
  userId: Types.ObjectId;

  @Prop({
    type: String,
    enum: ['new_order', 'order_update', 'scan_complete', 'reminder', 'system'],
    required: true,
  })
  type: 'new_order' | 'order_update' | 'scan_complete' | 'reminder' | 'system';

  @Prop({ required: true })
  title: string;

  @Prop({ required: true })
  message: string;

  @Prop({ type: NotificationData })
  data?: NotificationData;

  @Prop({ default: false })
  read: boolean;

  @Prop({ type: Date })
  readAt?: Date;

  @Prop({ default: false })
  sent: boolean;

  @Prop({ type: Date })
  sentAt?: Date;

  @Prop()
  sendError?: string;
}

export const NotificationSchema = SchemaFactory.createForClass(Notification);

// Add indexes for better query performance
NotificationSchema.index({ userId: 1 });
NotificationSchema.index({ read: 1 });
NotificationSchema.index({ createdAt: -1 });
NotificationSchema.index({ userId: 1, read: 1 });
NotificationSchema.index({ userId: 1, createdAt: -1 });
