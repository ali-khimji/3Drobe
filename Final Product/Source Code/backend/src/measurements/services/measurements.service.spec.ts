import { Test, TestingModule } from '@nestjs/testing';
import { MeasurementsService } from './measurements.service';
import { getModelToken } from '@nestjs/mongoose';
import { Types } from 'mongoose';

function MockMeasurementModel(this: any, data: any) {
  this.data = data;
  this.save = jest.fn().mockResolvedValue(this.data);
}

MockMeasurementModel.find = jest.fn();
MockMeasurementModel.findOne = jest.fn();
MockMeasurementModel.findOneAndUpdate = jest.fn();
MockMeasurementModel.findOneAndDelete = jest.fn();
MockMeasurementModel.updateMany = jest.fn();

describe('MeasurementsService', () => {
  let service: MeasurementsService;
  let measurementModel: any;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        MeasurementsService,
        { provide: getModelToken('Measurement'), useValue: MockMeasurementModel },
      ],
    }).compile();

    service = module.get<MeasurementsService>(MeasurementsService);
    measurementModel = MockMeasurementModel;

    // Reset all mocks
    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('create', () => {
    it('should archive existing active measurements and create new one', async () => {
      const userId = new Types.ObjectId().toString();
      const createDto = {
        chest: 100,
        waist: 85,
        height: 175,
        source: 'manual' as const,
      };

      MockMeasurementModel.updateMany.mockResolvedValue({ modifiedCount: 1 });

      const result = await service.create(userId, createDto);

      expect(MockMeasurementModel.updateMany).toHaveBeenCalledWith(
        { userId: expect.any(Types.ObjectId), status: 'active' },
        { status: 'archived' }
      );
      expect(result).toMatchObject(createDto);
    });
  });

  describe('findAllByUser', () => {
    it('should return all measurements for user when includeArchived is true', async () => {
      const userId = new Types.ObjectId().toString();
      const mockMeasurements = [
        { _id: '1', userId, chest: 100, status: 'active' },
        { _id: '2', userId, chest: 98, status: 'archived' },
      ];

      MockMeasurementModel.find.mockReturnValue({
        sort: jest.fn().mockReturnValue({
          exec: jest.fn().mockResolvedValue(mockMeasurements),
        }),
      });

      const result = await service.findAllByUser(userId, true);

      expect(result).toEqual(mockMeasurements);
      expect(MockMeasurementModel.find).toHaveBeenCalledWith({
        userId: expect.any(Types.ObjectId),
      });
    });

    it('should return only active measurements when includeArchived is false', async () => {
      const userId = new Types.ObjectId().toString();
      const mockMeasurements = [{ _id: '1', userId, chest: 100, status: 'active' }];

      MockMeasurementModel.find.mockReturnValue({
        sort: jest.fn().mockReturnValue({
          exec: jest.fn().mockResolvedValue(mockMeasurements),
        }),
      });

      const result = await service.findAllByUser(userId, false);

      expect(result).toEqual(mockMeasurements);
      expect(MockMeasurementModel.find).toHaveBeenCalledWith({
        userId: expect.any(Types.ObjectId),
        status: 'active',
      });
    });
  });

  describe('findActive', () => {
    it('should return the most recent active measurement', async () => {
      const userId = new Types.ObjectId().toString();
      const mockMeasurement = { _id: '1', userId, chest: 100, status: 'active' };

      MockMeasurementModel.findOne.mockReturnValue({
        sort: jest.fn().mockReturnValue({
          exec: jest.fn().mockResolvedValue(mockMeasurement),
        }),
      });

      const result = await service.findActive(userId);

      expect(result).toEqual(mockMeasurement);
      expect(MockMeasurementModel.findOne).toHaveBeenCalledWith({
        userId: expect.any(Types.ObjectId),
        status: 'active',
      });
    });

    it('should return null if no active measurement found', async () => {
      const userId = new Types.ObjectId().toString();

      MockMeasurementModel.findOne.mockReturnValue({
        sort: jest.fn().mockReturnValue({
          exec: jest.fn().mockResolvedValue(null),
        }),
      });

      const result = await service.findActive(userId);

      expect(result).toBeNull();
    });
  });

  describe('findById', () => {
    it('should return measurement if found and belongs to user', async () => {
      const userId = new Types.ObjectId().toString();
      const measurementId = new Types.ObjectId().toString();
      const mockMeasurement = { _id: measurementId, userId, chest: 100 };

      MockMeasurementModel.findOne.mockReturnValue({
        exec: jest.fn().mockResolvedValue(mockMeasurement),
      });

      const result = await service.findById(measurementId, userId);

      expect(result).toEqual(mockMeasurement);
      expect(MockMeasurementModel.findOne).toHaveBeenCalledWith({
        _id: expect.any(Types.ObjectId),
        userId: expect.any(Types.ObjectId),
      });
    });
  });

  describe('update', () => {
    it('should update measurement and return updated document', async () => {
      const userId = new Types.ObjectId().toString();
      const measurementId = new Types.ObjectId().toString();
      const updateDto = { chest: 102, waist: 86 };
      const updatedMeasurement = { _id: measurementId, userId, ...updateDto };

      MockMeasurementModel.findOneAndUpdate.mockReturnValue({
        exec: jest.fn().mockResolvedValue(updatedMeasurement),
      });

      const result = await service.update(measurementId, userId, updateDto);

      expect(result).toEqual(updatedMeasurement);
      expect(MockMeasurementModel.findOneAndUpdate).toHaveBeenCalledWith(
        {
          _id: expect.any(Types.ObjectId),
          userId: expect.any(Types.ObjectId),
        },
        updateDto,
        { new: true }
      );
    });
  });

  describe('delete', () => {
    it('should delete measurement', async () => {
      const userId = new Types.ObjectId().toString();
      const measurementId = new Types.ObjectId().toString();

      MockMeasurementModel.findOneAndDelete.mockReturnValue({
        exec: jest.fn().mockResolvedValue({ _id: measurementId }),
      });

      await service.delete(measurementId, userId);

      expect(MockMeasurementModel.findOneAndDelete).toHaveBeenCalledWith({
        _id: expect.any(Types.ObjectId),
        userId: expect.any(Types.ObjectId),
      });
    });
  });

  describe('archiveAll', () => {
    it('should archive all active measurements for user', async () => {
      const userId = new Types.ObjectId().toString();

      MockMeasurementModel.updateMany.mockReturnValue({
        exec: jest.fn().mockResolvedValue({ modifiedCount: 2 }),
      });

      await service.archiveAll(userId);

      expect(MockMeasurementModel.updateMany).toHaveBeenCalledWith(
        { userId: expect.any(Types.ObjectId), status: 'active' },
        { status: 'archived' }
      );
    });
  });
});
