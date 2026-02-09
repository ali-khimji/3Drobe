import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { SuitInteraction, SuitInteractionDocument } from '../schemas/suit-interaction.schema';
import { Suit, SuitDocument } from '../../suits/schemas/suit.schema';

export interface SuitPopularityMetrics {
  views: number;
  tryOns: number;
  addToCarts: number;
  orders: number;
  totalInteractions: number;
  lastInteraction: Date | null;
}

@Injectable()
export class AnalyticsService {
  constructor(
    @InjectModel(SuitInteraction.name)
    private readonly interactionModel: Model<SuitInteractionDocument>,
    @InjectModel(Suit.name)
    private readonly suitModel: Model<SuitDocument>,
  ) {}

  // Track an interaction (view, try-on, add to cart, order)
  async trackInteraction(
    suitId: string,
    action: 'view' | 'try_on' | 'add_to_cart' | 'order',
    userId?: string,
    sessionId?: string,
    userAgent?: string,
    ipAddress?: string,
  ): Promise<SuitInteractionDocument> {
    const interaction = new this.interactionModel({
      suitId: new Types.ObjectId(suitId),
      userId: userId ? new Types.ObjectId(userId) : undefined,
      action,
      sessionId: sessionId || `anonymous-${Date.now()}`,
      userAgent,
      ipAddress,
    });

    await interaction.save();

    // Update suit popularity score
    const popularityPoints = this.getPopularityPoints(action);
    await this.suitModel
      .findByIdAndUpdate(suitId, { $inc: { popularity: popularityPoints } })
      .exec();

    return interaction;
  }

  // Get popularity metrics for a suit
  async getSuitPopularity(suitId: string): Promise<SuitPopularityMetrics> {
    const suitIdObj = new Types.ObjectId(suitId);

    const stats = await this.interactionModel.aggregate([
      { $match: { suitId: suitIdObj } },
      {
        $group: {
          _id: '$action',
          count: { $sum: 1 },
          lastInteraction: { $max: '$createdAt' },
        },
      },
    ]).exec();

    const result: SuitPopularityMetrics = {
      views: 0,
      tryOns: 0,
      addToCarts: 0,
      orders: 0,
      totalInteractions: 0,
      lastInteraction: null,
    };

    stats.forEach((stat) => {
      if (stat._id === 'view') result.views = stat.count;
      if (stat._id === 'try_on') result.tryOns = stat.count;
      if (stat._id === 'add_to_cart') result.addToCarts = stat.count;
      if (stat._id === 'order') result.orders = stat.count;
      
      result.lastInteraction = stat.lastInteraction || result.lastInteraction;
    });

    result.totalInteractions = result.views + result.tryOns + result.addToCarts + result.orders;

    return result;
  }

  // Cron job to recalculate popularity scores for all suits
  async updatePopularityScores(): Promise<{ updated: number }> {
    const allSuits = await this.suitModel.find().exec();
    let updatedCount = 0;

    for (const suit of allSuits) {
      const metrics = await this.getSuitPopularity(suit._id.toString());
      
      // Calculate new popularity score
      const score =
        metrics.views * 1 +        // 1 point per view
        metrics.tryOns * 3 +       // 3 points per try-on
        metrics.addToCarts * 5 +   // 5 points per add to cart
        metrics.orders * 10;       // 10 points per order

      // Update suit with recalculated popularity
      await this.suitModel
        .findByIdAndUpdate(suit._id, { popularity: score })
        .exec();

      updatedCount++;
    }

    return { updated: updatedCount };
  }

  // Get trending suits (most interacted with recently)
  async getTrendingSuits(
    days: number = 7,
    limit: number = 10,
  ): Promise<Array<{ suitId: string; interactions: number; lastInteractionDate: Date }>> {
    const dateThreshold = new Date(Date.now() - days * 24 * 60 * 60 * 1000);

    const trending = await this.interactionModel.aggregate([
      { $match: { createdAt: { $gte: dateThreshold } } },
      {
        $group: {
          _id: '$suitId',
          interactions: { $sum: 1 },
          lastInteractionDate: { $max: '$createdAt' },
        },
      },
      { $sort: { interactions: -1 } },
      { $limit: limit },
      {
        $project: {
          suitId: { $toString: '$_id' },
          interactions: 1,
          lastInteractionDate: 1,
          _id: 0,
        },
      },
    ]).exec();

    return trending;
  }

  // Get user interaction history
  async getUserInteractionHistory(
    userId: string,
    limit: number = 50,
  ): Promise<SuitInteractionDocument[]> {
    return this.interactionModel
      .find({ userId: new Types.ObjectId(userId) })
      .populate('suitId', 'name category basePrice')
      .sort({ createdAt: -1 })
      .limit(limit)
      .exec();
  }

  // Private helper to assign popularity points based on action
  private getPopularityPoints(action: string): number {
    const pointMap: { [key: string]: number } = {
      'view': 1,
      'try_on': 3,
      'add_to_cart': 5,
      'order': 10,
    };
    return pointMap[action] || 1;
  }
}
