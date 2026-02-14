import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { Measurement, MeasurementDocument } from '../schemas/measurement.schema';
import { CreateMeasurementDto } from '../dto/create-measurement.dto';
import { UpdateMeasurementDto } from '../dto/update-measurement.dto';

@Injectable()
export class MeasurementsService {
  constructor(
    @InjectModel(Measurement.name)
    private readonly measurementModel: Model<MeasurementDocument>,
  ) {}

  async create(userId: string, createDto: CreateMeasurementDto): Promise<MeasurementDocument> {
    // Archive existing active measurements for this user
    await this.measurementModel.updateMany(
      { userId: new Types.ObjectId(userId), status: 'active' },
      { status: 'archived' }
    );

    const measurement = new this.measurementModel({
      ...createDto,
      userId: new Types.ObjectId(userId),
      status: 'active',
    });
    return measurement.save();
  }

  async findAllByUser(userId: string, includeArchived: boolean = false): Promise<MeasurementDocument[]> {
    const query: any = { userId: new Types.ObjectId(userId) };
    if (!includeArchived) {
      query.status = 'active';
    }
    return this.measurementModel.find(query).sort({ createdAt: -1 }).exec();
  }

  async findActive(userId: string): Promise<MeasurementDocument | null> {
    return this.measurementModel
      .findOne({ userId: new Types.ObjectId(userId), status: 'active' })
      .sort({ createdAt: -1 })
      .exec();
  }

  async findById(id: string, userId: string): Promise<MeasurementDocument | null> {
    return this.measurementModel
      .findOne({ _id: new Types.ObjectId(id), userId: new Types.ObjectId(userId) })
      .exec();
  }

  async update(id: string, userId: string, updateDto: UpdateMeasurementDto): Promise<MeasurementDocument | null> {
    return this.measurementModel
      .findOneAndUpdate(
        { _id: new Types.ObjectId(id), userId: new Types.ObjectId(userId) },
        updateDto,
        { new: true }
      )
      .exec();
  }

  async delete(id: string, userId: string): Promise<void> {
    await this.measurementModel
      .findOneAndDelete({ _id: new Types.ObjectId(id), userId: new Types.ObjectId(userId) })
      .exec();
  }

  async archiveAll(userId: string): Promise<void> {
    await this.measurementModel.updateMany(
      { userId: new Types.ObjectId(userId), status: 'active' },
      { status: 'archived' }
    ).exec();
  }
}
