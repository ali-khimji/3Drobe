import { InjectModel } from "@nestjs/mongoose";
import { User, UserDocument } from "../schemas/user.schema";
import { Injectable, NotFoundException } from "@nestjs/common";
import { Model, Types } from "mongoose";
import { UserPreferences, UserPreferencesDocument } from "../../recommendations/schemas/user-preferences.schema";

@Injectable()
export class UsersService {
  constructor(
    @InjectModel(User.name)
    private readonly userModel: Model<UserDocument>,
    @InjectModel(UserPreferences.name)
    private readonly preferencesModel: Model<UserPreferencesDocument>,
  ) {}

  async create(data: Partial<User>): Promise<UserDocument> {
    const created = new this.userModel(data);
    return created.save();
  }

  async findByGoogleId(googleId: string): Promise<UserDocument | null> {
    return this.userModel.findOne({ googleId }).exec();
  }

  async findByAppleId(appleId: string): Promise<UserDocument | null> {
    return this.userModel.findOne({ appleId }).exec();
  }

  async findById(id: string): Promise<UserDocument | null> {
    return this.userModel.findById(id).exec();
  }

  async findByEmail(email: string): Promise<UserDocument | null> {
    return this.userModel.findOne({ email }).exec();
  }

  async findByVerificationToken(token: string): Promise<UserDocument | null> {
    return this.userModel.findOne({
      emailVerificationToken: token,
      emailVerificationTokenExpires: { $gt: new Date() }, // still valid
    }).exec();
  }

  async update(id: string, data: Partial<User>): Promise<UserDocument | null> {
    if (data.profile) {
      const existingUser = await this.userModel.findById(id).exec();
      if (existingUser) {
        const existingProfile = existingUser.profile || {};
        
        data.profile = {
          phone: data.profile.phone !== undefined ? data.profile.phone : existingProfile.phone,
          address: data.profile.address ? {
            street: data.profile.address.street !== undefined ? data.profile.address.street : existingProfile.address?.street,
            city: data.profile.address.city !== undefined ? data.profile.address.city : existingProfile.address?.city,
            state: data.profile.address.state !== undefined ? data.profile.address.state : existingProfile.address?.state,
            postalCode: data.profile.address.postalCode !== undefined ? data.profile.address.postalCode : existingProfile.address?.postalCode,
            country: data.profile.address.country !== undefined ? data.profile.address.country : existingProfile.address?.country,
          } : existingProfile.address,
          stylePreferences: data.profile.stylePreferences ? {
            preferredColors: data.profile.stylePreferences.preferredColors !== undefined ? data.profile.stylePreferences.preferredColors : existingProfile.stylePreferences?.preferredColors,
            preferredStyles: data.profile.stylePreferences.preferredStyles !== undefined ? data.profile.stylePreferences.preferredStyles : existingProfile.stylePreferences?.preferredStyles,
            formalVsCasual: data.profile.stylePreferences.formalVsCasual !== undefined ? data.profile.stylePreferences.formalVsCasual : existingProfile.stylePreferences?.formalVsCasual,
          } : existingProfile.stylePreferences,
        };
      }
    }
    
    return this.userModel.findByIdAndUpdate(id, data, { new: true }).exec();
  }

  async findOne(query: any): Promise<UserDocument | null> {
  return this.userModel.findOne(query).exec();
  }

  async findMany(filter: any = {}): Promise<UserDocument[]> {
    return this.userModel.find(filter).sort({ createdAt: -1 }).exec();
  }

  async findAll(filter: any = {}, skip: number = 0, limit: number = 20): Promise<UserDocument[]> {
    return this.userModel.find(filter).skip(skip).limit(limit).sort({ createdAt: -1 }).exec();
  }

  async count(filter: any = {}): Promise<number> {
    return this.userModel.countDocuments(filter).exec();
  }

  async delete(id: string): Promise<void> {
    await this.userModel.findByIdAndDelete(id).exec();
  }

  // User Preferences Methods
  async getPreferences(userId: string): Promise<UserPreferencesDocument | null> {
    return this.preferencesModel.findOne({ userId: new Types.ObjectId(userId) }).exec();
  }

  async updatePreferences(userId: string, preferences: Partial<UserPreferences>): Promise<UserPreferencesDocument> {
    const updated = await this.preferencesModel
      .findOneAndUpdate(
        { userId: new Types.ObjectId(userId) },
        { ...preferences, userId: new Types.ObjectId(userId) },
        { new: true, upsert: true },
      )
      .exec();

    if (!updated) {
      throw new NotFoundException('Failed to update preferences');
    }

    return updated;
  }
}
