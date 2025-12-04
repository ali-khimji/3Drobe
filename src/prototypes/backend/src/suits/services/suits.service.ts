import { Injectable, NotFoundException, ForbiddenException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { Suit, SuitDocument } from '../schemas/suit.schema';
import { CreateSuitDto } from '../dto/create-suit.dto';
import { UpdateSuitDto } from '../dto/update-suit.dto';

@Injectable()
export class SuitsService {
  constructor(
    @InjectModel(Suit.name)
    private readonly suitModel: Model<SuitDocument>,
  ) {}

  async create(tailorId: string, createSuitDto: CreateSuitDto): Promise<SuitDocument> {
    const suit = new this.suitModel({
      ...createSuitDto,
      tailorId: new Types.ObjectId(tailorId),
    });
    return suit.save();
  }

  async findAll(
    filter: any = {},
    skip: number = 0,
    limit: number = 20,
  ): Promise<SuitDocument[]> {
    return this.suitModel
      .find(filter)
      .populate('tailorId', 'name email avatarUrl profile')
      .skip(skip)
      .limit(limit)
      .sort({ createdAt: -1 })
      .exec();
  }

  async findById(id: string): Promise<SuitDocument | null> {
    return this.suitModel
      .findById(id)
      .populate('tailorId', 'name email avatarUrl profile')
      .exec();
  }

  async findByTailor(tailorId: string): Promise<SuitDocument[]> {
    return this.suitModel
      .find({ tailorId: new Types.ObjectId(tailorId) })
      .sort({ createdAt: -1 })
      .exec();
  }

  async update(
    id: string,
    tailorId: string,
    updateSuitDto: UpdateSuitDto,
  ): Promise<SuitDocument | null> {
    const suit = await this.suitModel.findById(id).exec();

    if (!suit) {
      throw new NotFoundException('Suit not found');
    }

    // Verify ownership - ensure both are strings for comparison
    if (suit.tailorId.toString() !== tailorId.toString()) {
      throw new ForbiddenException('You can only update your own suits');
    }

    return this.suitModel
      .findByIdAndUpdate(id, updateSuitDto, { new: true })
      .populate('tailorId', 'name email avatarUrl')
      .exec();
  }

  async toggleActive(id: string, tailorId: string): Promise<SuitDocument | null> {
    const suit = await this.suitModel.findById(id).exec();

    if (!suit) {
      throw new NotFoundException('Suit not found');
    }

    // Verify ownership - ensure both are strings for comparison
    if (suit.tailorId.toString() !== tailorId.toString()) {
      throw new ForbiddenException('You can only modify your own suits');
    }

    suit.isActive = !suit.isActive;
    return suit.save();
  }

  async delete(id: string, tailorId: string): Promise<void> {
    const suit = await this.suitModel.findById(id).exec();

    if (!suit) {
      throw new NotFoundException('Suit not found');
    }

    // Verify ownership - ensure both are strings for comparison
    if (suit.tailorId.toString() !== tailorId.toString()) {
      throw new ForbiddenException('You can only delete your own suits');
    }

    await this.suitModel.findByIdAndDelete(id).exec();
  }

  async count(filter: any = {}): Promise<number> {
    return this.suitModel.countDocuments(filter).exec();
  }

  async incrementOrderCount(suitId: string): Promise<void> {
    await this.suitModel
      .findByIdAndUpdate(suitId, { $inc: { orderCount: 1 } })
      .exec();
  }
}
