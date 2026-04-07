import {
  Injectable,
  NotFoundException,
  ForbiddenException,
  BadRequestException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { randomUUID } from 'crypto';
import { extname } from 'path';
import { Suit, SuitDocument } from '../schemas/suit.schema';
import { CreateSuitDto } from '../dto/create-suit.dto';
import { UpdateSuitDto } from '../dto/update-suit.dto';
import {
  InitiateSuitImageUploadResponseDto,
  SuitImageUploadFileDto,
} from '../dto/suit-image-upload.dto';
import { S3Service } from '../../common/services/s3.service';

@Injectable()
export class SuitsService {
  constructor(
    @InjectModel(Suit.name)
    private readonly suitModel: Model<SuitDocument>,
    private readonly s3Service: S3Service,
  ) {}

  private async getOwnedSuitOrThrow(
    suitId: string,
    tailorId: string,
  ): Promise<SuitDocument> {
    const suit = await this.suitModel.findById(suitId).exec();

    if (!suit) {
      throw new NotFoundException('Suit not found');
    }

    if (suit.tailorId.toString() !== tailorId.toString()) {
      throw new ForbiddenException('You can only modify your own suits');
    }

    return suit;
  }

  private resolveImageContentType(file: SuitImageUploadFileDto): string {
    const contentType = file.contentType?.trim().toLowerCase();
    if (
      contentType &&
      ['image/jpeg', 'image/png', 'image/webp', 'image/heic', 'image/heif'].includes(contentType)
    ) {
      return contentType;
    }

    const extension = extname(file.fileName || '').toLowerCase();
    if (extension === '.png') return 'image/png';
    if (extension === '.webp') return 'image/webp';
    if (extension === '.heic') return 'image/heic';
    if (extension === '.heif') return 'image/heif';
    return 'image/jpeg';
  }

  private resolveImageExtension(fileName: string, contentType: string): string {
    const extension = extname(fileName || '').toLowerCase();
    if (['.jpg', '.jpeg', '.png', '.webp', '.heic', '.heif'].includes(extension)) {
      return extension === '.jpeg' ? '.jpg' : extension;
    }

    if (contentType === 'image/png') return '.png';
    if (contentType === 'image/webp') return '.webp';
    if (contentType === 'image/heic') return '.heic';
    if (contentType === 'image/heif') return '.heif';
    return '.jpg';
  }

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
    await this.getOwnedSuitOrThrow(id, tailorId);

    return this.suitModel
      .findByIdAndUpdate(id, updateSuitDto, { new: true })
      .populate('tailorId', 'name email avatarUrl')
      .exec();
  }

  async toggleActive(id: string, tailorId: string): Promise<SuitDocument | null> {
    const suit = await this.getOwnedSuitOrThrow(id, tailorId);

    suit.isActive = !suit.isActive;
    return suit.save();
  }

  async delete(id: string, tailorId: string): Promise<void> {
    await this.getOwnedSuitOrThrow(id, tailorId);

    await this.suitModel.findByIdAndDelete(id).exec();
  }

  async createImageUploadUrls(
    suitId: string,
    tailorId: string,
    files: SuitImageUploadFileDto[],
  ): Promise<InitiateSuitImageUploadResponseDto> {
    if (files.length === 0) {
      throw new BadRequestException('At least one image file is required');
    }

    await this.getOwnedSuitOrThrow(suitId, tailorId);

    const uploads = await Promise.all(
      files.map(async (file, index) => {
        const contentType = this.resolveImageContentType(file);
        const extension = this.resolveImageExtension(file.fileName, contentType);
        const objectKey = this.s3Service.generateSuitAssetKey(
          suitId,
          `${Date.now()}-${index}-${randomUUID()}${extension}`,
        );

        const uploadUrl = await this.s3Service.getSignedUploadUrl({
          key: objectKey,
          contentType,
        });

        return {
          key: objectKey,
          uploadUrl,
          publicUrl: this.s3Service.getPublicUrl(objectKey),
        };
      }),
    );

    return {
      uploads,
      expiresIn: 3600,
    };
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
