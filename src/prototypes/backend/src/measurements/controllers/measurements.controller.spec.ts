import { Test, TestingModule } from '@nestjs/testing';
import { MeasurementsController } from './measurements.controller';
import { MeasurementsService } from '../services/measurements.service';
import { JwtAuthGuard } from '../../auth/guards/jwt-auth.guard';
import { NotFoundException } from '@nestjs/common';
import { Types } from 'mongoose';

describe('MeasurementsController', () => {
  let controller: MeasurementsController;
  let measurementsService: any;

  beforeEach(async () => {
    measurementsService = {
      create: jest.fn(),
      findAllByUser: jest.fn(),
      findActive: jest.fn(),
      findById: jest.fn(),
      update: jest.fn(),
      delete: jest.fn(),
      archiveAll: jest.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      controllers: [MeasurementsController],
      providers: [
        { provide: MeasurementsService, useValue: measurementsService },
      ],
    })
      .overrideGuard(JwtAuthGuard)
      .useValue({ canActivate: () => true })
      .compile();

    controller = module.get<MeasurementsController>(MeasurementsController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });

  describe('create', () => {
    it('should create new measurement', async () => {
      const userId = new Types.ObjectId().toString();
      const createDto = { chest: 100, waist: 85, height: 175 };
      const mockMeasurement = { _id: '1', userId, ...createDto };

      measurementsService.create.mockResolvedValue(mockMeasurement);

      const req = { user: { _id: userId } };
      const result = await controller.create(req, createDto);

      expect(result).toEqual(mockMeasurement);
      expect(measurementsService.create).toHaveBeenCalledWith(userId, createDto);
    });
  });

  describe('findAll', () => {
    it('should return all measurements including archived when specified', async () => {
      const userId = new Types.ObjectId().toString();
      const mockMeasurements = [
        { _id: '1', userId, chest: 100, status: 'active' },
        { _id: '2', userId, chest: 98, status: 'archived' },
      ];

      measurementsService.findAllByUser.mockResolvedValue(mockMeasurements);

      const req = { user: { _id: userId } };
      const result = await controller.findAll(req, 'true');

      expect(result).toEqual(mockMeasurements);
      expect(measurementsService.findAllByUser).toHaveBeenCalledWith(userId, true);
    });

    it('should return only active measurements by default', async () => {
      const userId = new Types.ObjectId().toString();
      const mockMeasurements = [{ _id: '1', userId, chest: 100, status: 'active' }];

      measurementsService.findAllByUser.mockResolvedValue(mockMeasurements);

      const req = { user: { _id: userId } };
      const result = await controller.findAll(req, undefined);

      expect(result).toEqual(mockMeasurements);
      expect(measurementsService.findAllByUser).toHaveBeenCalledWith(userId, false);
    });
  });

  describe('findActive', () => {
    it('should return active measurement', async () => {
      const userId = new Types.ObjectId().toString();
      const mockMeasurement = { _id: '1', userId, chest: 100, status: 'active' };

      measurementsService.findActive.mockResolvedValue(mockMeasurement);

      const req = { user: { _id: userId } };
      const result = await controller.findActive(req);

      expect(result).toEqual(mockMeasurement);
      expect(measurementsService.findActive).toHaveBeenCalledWith(userId);
    });
  });

  describe('findOne', () => {
    it('should return measurement if found', async () => {
      const userId = new Types.ObjectId().toString();
      const measurementId = '123';
      const mockMeasurement = { _id: measurementId, userId, chest: 100 };

      measurementsService.findById.mockResolvedValue(mockMeasurement);

      const req = { user: { _id: userId } };
      const result = await controller.findOne(req, measurementId);

      expect(result).toEqual(mockMeasurement);
      expect(measurementsService.findById).toHaveBeenCalledWith(measurementId, userId);
    });

    it('should throw NotFoundException if measurement not found', async () => {
      const userId = new Types.ObjectId().toString();
      const measurementId = '123';

      measurementsService.findById.mockResolvedValue(null);

      const req = { user: { _id: userId } };

      await expect(controller.findOne(req, measurementId)).rejects.toThrow(NotFoundException);
    });
  });

  describe('update', () => {
    it('should update measurement if found', async () => {
      const userId = new Types.ObjectId().toString();
      const measurementId = '123';
      const updateDto = { chest: 102 };
      const mockUpdated = { _id: measurementId, userId, chest: 102 };

      measurementsService.update.mockResolvedValue(mockUpdated);

      const req = { user: { _id: userId } };
      const result = await controller.update(req, measurementId, updateDto);

      expect(result).toEqual(mockUpdated);
      expect(measurementsService.update).toHaveBeenCalledWith(measurementId, userId, updateDto);
    });

    it('should throw NotFoundException if measurement not found', async () => {
      const userId = new Types.ObjectId().toString();
      const measurementId = '123';
      const updateDto = { chest: 102 };

      measurementsService.update.mockResolvedValue(null);

      const req = { user: { _id: userId } };

      await expect(controller.update(req, measurementId, updateDto)).rejects.toThrow(NotFoundException);
    });
  });

  describe('delete', () => {
    it('should delete measurement if found', async () => {
      const userId = new Types.ObjectId().toString();
      const measurementId = '123';
      const mockMeasurement = { _id: measurementId, userId };

      measurementsService.findById.mockResolvedValue(mockMeasurement);
      measurementsService.delete.mockResolvedValue(undefined);

      const req = { user: { _id: userId } };
      const result = await controller.delete(req, measurementId);

      expect(result).toEqual({ message: 'Measurement deleted successfully' });
      expect(measurementsService.delete).toHaveBeenCalledWith(measurementId, userId);
    });

    it('should throw NotFoundException if measurement not found', async () => {
      const userId = new Types.ObjectId().toString();
      const measurementId = '123';

      measurementsService.findById.mockResolvedValue(null);

      const req = { user: { _id: userId } };

      await expect(controller.delete(req, measurementId)).rejects.toThrow(NotFoundException);
    });
  });

  describe('archiveAll', () => {
    it('should archive all measurements for user', async () => {
      const userId = new Types.ObjectId().toString();

      measurementsService.archiveAll.mockResolvedValue(undefined);

      const req = { user: { _id: userId } };
      const result = await controller.archiveAll(req);

      expect(result).toEqual({ message: 'All measurements archived' });
      expect(measurementsService.archiveAll).toHaveBeenCalledWith(userId);
    });
  });
});
