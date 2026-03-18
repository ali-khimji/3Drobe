import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';

export type UserDocument = Document & User & { _id: Types.ObjectId };

@Schema({ timestamps: true })
export class User {
  @Prop({ required: true })
  name: string;

  @Prop({ unique: true, sparse: true })
  email: string;

  @Prop()
  password: string;

  @Prop({ 
  type: String, 
  enum: ['admin', 'customer', 'tailor'], 
  default: 'customer' 
  })
  role: 'admin' | 'customer' | 'tailor';

  @Prop()
  googleId: string;

  @Prop()
  appleId: string;

  @Prop()
  avatarUrl: string;

  @Prop({ default: false })
  isEmailVerified: boolean;

  @Prop({ type: String, default: null })
  emailVerificationToken: string | null;

  @Prop({ type: Date, default: null })
  emailVerificationTokenExpires: Date | null;

  @Prop({ type: String, default: null })
  passwordResetToken: string | null;

  @Prop({ type: Date, default: null })
  passwordResetExpires: Date | null;

  // Refresh token for "Remember Me" functionality
  @Prop({ type: String, default: null })
  refreshToken: string | null;

  @Prop({ type: Date, default: null })
  refreshTokenExpires: Date | null;

  // User profile data (optional, not required for registration)
  // Note: Measurements are stored in a separate Measurement collection
  @Prop({ type: Object, default: {} })
  profile: {
    phone?: string;
    address?: {
      street?: string;
      city?: string;
      state?: string;
      postalCode?: string;
      country?: string;
    };
    stylePreferences?: {
      preferredColors?: string[];
      preferredStyles?: string[];
      formalVsCasual?: 'formal' | 'casual' | 'mixed';
    };
  };

  @Prop({ type: Date, default: Date.now })
  lastLogin: Date;

  @Prop({ type: String, enum: ['active', 'suspended', 'deleted', 'pending'], default: 'active' })
  accountStatus: string;

  // Tailor-specific fields (editable by tailor in their dashboard)
  @Prop()
  businessName?: string;

  @Prop()
  businessDescription?: string;
}

export const UserSchema = SchemaFactory.createForClass(User);
