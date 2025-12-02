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
  enum: ['admin', 'normal', 'tailor'], 
  default: 'normal' 
  })
  role: 'admin' | 'normal' | 'tailor';


  @Prop()
  googleId: string;

  @Prop()
  avatarUrl: string;

  /** NEW FIELDS **/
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


}

export const UserSchema = SchemaFactory.createForClass(User);
