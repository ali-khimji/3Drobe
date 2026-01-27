import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { Suit, SuitDocument } from '../../suits/schemas/suit.schema';
import { User, UserDocument } from '../../users/schemas/user.schema';
import { UserPreferences, UserPreferencesDocument } from '../schemas/user-preferences.schema';
import { Measurement, MeasurementDocument } from '../../measurements/schemas/measurement.schema';

export interface BestFitResult {
  suit: Suit;
  score: number;
  reasons: string[];
}

@Injectable()
export class RecommendationsService {
  constructor(
    @InjectModel(Suit.name)
    private readonly suitModel: Model<SuitDocument>,
    @InjectModel(User.name)
    private readonly userModel: Model<UserDocument>,
    @InjectModel(UserPreferences.name)
    private readonly preferencesModel: Model<UserPreferencesDocument>,
    @InjectModel(Measurement.name)
    private readonly measurementModel: Model<MeasurementDocument>,
  ) {}

  // Get suits by occasion, sorted by popularity
  async getByOccasion(
    occasion: string,
    limit: number = 10,
  ): Promise<SuitDocument[]> {
    return this.suitModel
      .find({
        occasions: { $in: [occasion] },
        isActive: true,
      })
      .populate('tailorId', 'name email avatarUrl')
      .sort({ popularity: -1, orderCount: -1, createdAt: -1 })
      .limit(limit)
      .exec();
  }

  // Get popular suits by order count / views
  async getPopular(limit: number = 10): Promise<SuitDocument[]> {
    return this.suitModel
      .find({ isActive: true })
      .populate('tailorId', 'name email avatarUrl')
      .sort({ orderCount: -1, popularity: -1, createdAt: -1 })
      .limit(limit)
      .exec();
  }

  // Get similar suits based on style, fabric, price range
  async getSimilar(
    suitId: string,
    limit: number = 5,
  ): Promise<SuitDocument[]> {
    const suit = await this.suitModel.findById(suitId).exec();
    if (!suit) {
      throw new NotFoundException('Suit not found');
    }

    // Get similar suits with same category, similar price, overlapping fabrics/styles
    const priceTolerance = suit.basePrice * 0.2; // 20% price tolerance
    const minPrice = suit.basePrice - priceTolerance;
    const maxPrice = suit.basePrice + priceTolerance;

    return this.suitModel
      .find({
        _id: { $ne: suit._id },
        isActive: true,
        category: suit.category,
        basePrice: { $gte: minPrice, $lte: maxPrice },
      })
      .populate('tailorId', 'name email avatarUrl')
      .sort({ popularity: -1, orderCount: -1 })
      .limit(limit)
      .exec();
  }

  // Get best fit recommendations based on user preferences and measurements
  async getBestFit(
    userId: string,
    limit: number = 10,
  ): Promise<BestFitResult[]> {
    // Get user preferences
    const preferences = await this.preferencesModel
      .findOne({ userId: new Types.ObjectId(userId) })
      .exec();

    // Get user's latest measurements
    const measurement = await this.measurementModel
      .findOne({ userId: new Types.ObjectId(userId) })
      .sort({ createdAt: -1 })
      .exec();

    // Get all active suits
    const suits = await this.suitModel
      .find({ isActive: true })
      .populate('tailorId', 'name email avatarUrl')
      .exec();

    // Score each suit
    const results: BestFitResult[] = suits
      .map((suit) => {
        const reasons: string[] = [];
        let score = 0;

        // Style match
        if (preferences?.preferredStyles?.length) {
          const styleMatch = suit.availableStyles.some((s) =>
            preferences.preferredStyles.includes(s.name.toLowerCase()),
          );
          if (styleMatch) {
            score += 10;
            reasons.push('Matches your style preference');
          }
        }

        // Color match
        if (preferences?.preferredColors?.length) {
          const colorMatch = suit.availableColors.some((color) =>
            preferences.preferredColors.includes(color.toLowerCase()),
          );
          if (colorMatch) {
            score += 5;
            reasons.push('Available in your preferred color');
          }
        }

        // Fabric match
        if (preferences?.preferredFabrics?.length) {
          const fabricMatch = suit.availableFabrics.some((f) =>
            preferences.preferredFabrics.some((pf) =>
              f.name.toLowerCase().includes(pf.toLowerCase()),
            ),
          );
          if (fabricMatch) {
            score += 5;
            reasons.push('Features your preferred fabric');
          }
        }

        // Price match
        if (preferences?.priceRange?.min && preferences?.priceRange?.max) {
          if (
            suit.basePrice >= preferences.priceRange.min &&
            suit.basePrice <= preferences.priceRange.max
          ) {
            score += 10;
            reasons.push('Within your price range');
          }
        }

        // Occasion match
        if (preferences?.occasions?.length) {
          const occasionMatch = suit.occasions.some((occ) =>
            preferences.occasions.includes(occ),
          );
          if (occasionMatch) {
            score += 5;
            reasons.push('Perfect for your occasions');
          }
        }

        // Popularity bonus
        score += Math.min(Math.floor(suit.orderCount / 10), 10);

        // If no specific criteria, give base score
        if (score === 0) {
          score = 1;
          reasons.push('Popular choice');
        }

        return {
          suit: suit.toObject ? suit.toObject() : suit,
          score,
          reasons,
        };
      })
      .sort((a, b) => b.score - a.score)
      .slice(0, limit);

    return results;
  }

  // Increment popularity/view count
  async incrementPopularity(suitId: string): Promise<void> {
    await this.suitModel
      .findByIdAndUpdate(suitId, { $inc: { popularity: 1 } })
      .exec();
  }
}
