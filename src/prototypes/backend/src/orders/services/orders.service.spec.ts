import { Test, TestingModule } from '@nestjs/testing';
import { getModelToken } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { OrdersService } from './orders.service';
import { Order, OrderDocument } from '../schemas/order.schema';
import { NotFoundException, BadRequestException, ForbiddenException } from '@nestjs/common';
import { CreateOrderDto } from '../dto/create-order.dto';

describe('OrdersService', () => {
  let service: OrdersService;
  let model: Model<OrderDocument>;

  const mockCustomerId = new Types.ObjectId().toHexString();
  const mockTailorId = new Types.ObjectId().toHexString();
  const mockSuitId = new Types.ObjectId().toHexString();
  const mockOrderId = new Types.ObjectId().toHexString();

  const mockOrder = {
    _id: mockOrderId,
    customerId: new Types.ObjectId(mockCustomerId),
    tailorId: new Types.ObjectId(mockTailorId),
    suitTemplateId: new Types.ObjectId(mockSuitId),
    selectedFabric: { name: 'Wool', priceModifier: 0 },
    selectedStyle: { name: 'Slim Fit', priceModifier: 50 },
    selectedColor: { name: 'Navy', hexCode: '#000080', priceModifier: 0 },
    customizations: {},
    basePrice: 500,
    totalPrice: 550,
    status: 'pending',
    deliveryAddress: {
      street: '123 Main St',
      city: 'New York',
      state: 'NY',
      postalCode: '10001',
      country: 'USA',
    },
    paymentInfo: { paymentStatus: 'pending', paymentMethod: 'pending' },
    createdAt: new Date(),
    updatedAt: new Date(),
    save: jest.fn().mockResolvedValue(this),
  };

  const mockSuitDetails = {
    _id: mockSuitId,
    tailorId: mockTailorId,
    name: 'Classic Suit',
    basePrice: 500,
  };

  // Create a mock constructor function
  const mockOrderModelConstructor = jest.fn().mockImplementation((data) => ({
    ...data,
    save: jest.fn().mockResolvedValue({ ...mockOrder, ...data }),
  }));

  // Add static methods to the constructor
  Object.assign(mockOrderModelConstructor, {
    find: jest.fn(),
    findById: jest.fn(),
    findByIdAndUpdate: jest.fn(),
    countDocuments: jest.fn(),
    aggregate: jest.fn(),
  });

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        OrdersService,
        {
          provide: getModelToken(Order.name),
          useValue: mockOrderModelConstructor,
        },
      ],
    }).compile();

    service = module.get<OrdersService>(OrdersService);
    model = module.get<Model<OrderDocument>>(getModelToken(Order.name));

    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('create', () => {
    it('should create a new order with calculated total price', async () => {
      const createOrderDto: CreateOrderDto = {
        suitTemplateId: mockSuitId,
        selectedFabric: { name: 'Wool', priceModifier: 0 },
        selectedStyle: { name: 'Slim Fit', priceModifier: 50 },
        selectedColor: { name: 'Navy', hexCode: '#000080', priceModifier: 0 },
        deliveryAddress: {
          street: '123 Main St',
          city: 'New York',
          state: 'NY',
          postalCode: '10001',
          country: 'USA',
        },
      };

      const result = await service.create(mockCustomerId, createOrderDto, mockSuitDetails);

      expect(mockOrderModelConstructor).toHaveBeenCalled();
      expect(result).toBeDefined();
      expect(result.totalPrice).toBe(550); // 500 + 0 + 50
    });
  });

  describe('findAll', () => {
    it('should return paginated orders list', async () => {
      const orders = [mockOrder];
      mockOrderModelConstructor.find.mockReturnValue({
        populate: jest.fn().mockReturnValue({
          populate: jest.fn().mockReturnValue({
            populate: jest.fn().mockReturnValue({
              skip: jest.fn().mockReturnValue({
                limit: jest.fn().mockReturnValue({
                  sort: jest.fn().mockReturnValue({
                    exec: jest.fn().mockResolvedValue(orders),
                  }),
                }),
              }),
            }),
          }),
        }),
      });

      const result = await service.findAll({}, 0, 10);

      expect(mockOrderModelConstructor.find).toHaveBeenCalledWith({});
      expect(result).toEqual(orders);
    });
  });

  describe('findById', () => {
    it('should return an order by id', async () => {
      mockOrderModelConstructor.findById.mockReturnValue({
        populate: jest.fn().mockReturnValue({
          populate: jest.fn().mockReturnValue({
            populate: jest.fn().mockReturnValue({
              exec: jest.fn().mockResolvedValue(mockOrder),
            }),
          }),
        }),
      });

      const result = await service.findById(mockOrderId);

      expect(mockOrderModelConstructor.findById).toHaveBeenCalledWith(mockOrderId);
      expect(result).toEqual(mockOrder);
    });

    it('should return null if order not found', async () => {
      mockOrderModelConstructor.findById.mockReturnValue({
        populate: jest.fn().mockReturnValue({
          populate: jest.fn().mockReturnValue({
            populate: jest.fn().mockReturnValue({
              exec: jest.fn().mockResolvedValue(null),
            }),
          }),
        }),
      });

      const result = await service.findById(mockOrderId);

      expect(result).toBeNull();
    });
  });

  describe('findByCustomer', () => {
    it('should return orders by customer id', async () => {
      const orders = [mockOrder];
      mockOrderModelConstructor.find.mockReturnValue({
        populate: jest.fn().mockReturnValue({
          populate: jest.fn().mockReturnValue({
            sort: jest.fn().mockReturnValue({
              exec: jest.fn().mockResolvedValue(orders),
            }),
          }),
        }),
      });

      const result = await service.findByCustomer(mockCustomerId);

      expect(result).toEqual(orders);
    });
  });

  describe('findByTailor', () => {
    it('should return orders by tailor id', async () => {
      const orders = [mockOrder];
      mockOrderModelConstructor.find.mockReturnValue({
        populate: jest.fn().mockReturnValue({
          populate: jest.fn().mockReturnValue({
            sort: jest.fn().mockReturnValue({
              exec: jest.fn().mockResolvedValue(orders),
            }),
          }),
        }),
      });

      const result = await service.findByTailor(mockTailorId);

      expect(result).toEqual(orders);
    });
  });

  describe('updateStatus', () => {
    it('should update order status', async () => {
      const saveMock = jest.fn().mockResolvedValue({ ...mockOrder, status: 'confirmed' });
      mockOrderModelConstructor.findById.mockReturnValue({
        exec: jest.fn().mockResolvedValue({ ...mockOrder, save: saveMock }),
      });

      const result = await service.updateStatus(mockOrderId, mockTailorId, { status: 'confirmed' });

      expect(saveMock).toHaveBeenCalled();
    });

    it('should throw NotFoundException if order not found', async () => {
      mockOrderModelConstructor.findById.mockReturnValue({
        exec: jest.fn().mockResolvedValue(null),
      });

      await expect(
        service.updateStatus(mockOrderId, mockTailorId, { status: 'confirmed' }),
      ).rejects.toThrow(NotFoundException);
    });

    it('should throw ForbiddenException if tailor does not own order', async () => {
      const differentTailorId = new Types.ObjectId().toHexString();
      mockOrderModelConstructor.findById.mockReturnValue({
        exec: jest.fn().mockResolvedValue(mockOrder),
      });

      await expect(
        service.updateStatus(mockOrderId, differentTailorId, { status: 'confirmed' }),
      ).rejects.toThrow(ForbiddenException);
    });

    it('should throw BadRequestException when updating cancelled order', async () => {
      const cancelledOrder = { ...mockOrder, status: 'cancelled' };
      mockOrderModelConstructor.findById.mockReturnValue({
        exec: jest.fn().mockResolvedValue(cancelledOrder),
      });

      await expect(
        service.updateStatus(mockOrderId, mockTailorId, { status: 'confirmed' }),
      ).rejects.toThrow(BadRequestException);
    });

    it('should update tailor notes and estimated delivery', async () => {
      const saveMock = jest.fn().mockResolvedValue({
        ...mockOrder,
        status: 'in-progress',
        tailorNotes: 'Working on it',
        estimatedDelivery: new Date('2025-01-15'),
      });
      mockOrderModelConstructor.findById.mockReturnValue({
        exec: jest.fn().mockResolvedValue({ ...mockOrder, save: saveMock }),
      });

      await service.updateStatus(mockOrderId, mockTailorId, {
        status: 'in-progress',
        tailorNotes: 'Working on it',
        estimatedDelivery: '2025-01-15',
      });

      expect(saveMock).toHaveBeenCalled();
    });
  });

  describe('cancelOrder', () => {
    it('should cancel a pending order', async () => {
      const saveMock = jest.fn().mockResolvedValue({
        ...mockOrder,
        status: 'cancelled',
        cancelledAt: new Date(),
        cancellationReason: 'Changed my mind',
      });
      mockOrderModelConstructor.findById.mockReturnValue({
        exec: jest.fn().mockResolvedValue({ ...mockOrder, save: saveMock }),
      });

      const result = await service.cancelOrder(mockOrderId, mockCustomerId, 'Changed my mind');

      expect(saveMock).toHaveBeenCalled();
    });

    it('should throw NotFoundException if order not found', async () => {
      mockOrderModelConstructor.findById.mockReturnValue({
        exec: jest.fn().mockResolvedValue(null),
      });

      await expect(
        service.cancelOrder(mockOrderId, mockCustomerId),
      ).rejects.toThrow(NotFoundException);
    });

    it('should throw ForbiddenException if customer does not own order', async () => {
      const differentCustomerId = new Types.ObjectId().toHexString();
      mockOrderModelConstructor.findById.mockReturnValue({
        exec: jest.fn().mockResolvedValue(mockOrder),
      });

      await expect(
        service.cancelOrder(mockOrderId, differentCustomerId),
      ).rejects.toThrow(ForbiddenException);
    });

    it('should throw BadRequestException when cancelling non-pending order', async () => {
      const confirmedOrder = { ...mockOrder, status: 'confirmed' };
      mockOrderModelConstructor.findById.mockReturnValue({
        exec: jest.fn().mockResolvedValue(confirmedOrder),
      });

      await expect(
        service.cancelOrder(mockOrderId, mockCustomerId),
      ).rejects.toThrow(BadRequestException);
    });
  });

  describe('count', () => {
    it('should return count of orders', async () => {
      mockOrderModelConstructor.countDocuments.mockReturnValue({
        exec: jest.fn().mockResolvedValue(10),
      });

      const result = await service.count({ status: 'pending' });

      expect(mockOrderModelConstructor.countDocuments).toHaveBeenCalledWith({ status: 'pending' });
      expect(result).toBe(10);
    });
  });

  describe('getOrderStats', () => {
    it('should return order stats for a tailor', async () => {
      mockOrderModelConstructor.aggregate.mockReturnValue({
        exec: jest.fn().mockResolvedValue([
          { _id: 'pending', count: 5 },
          { _id: 'confirmed', count: 3 },
          { _id: 'in-progress', count: 2 },
          { _id: 'completed', count: 10 },
          { _id: 'cancelled', count: 1 },
        ]),
      });

      const result = await service.getOrderStats(mockTailorId);

      expect(result.pending).toBe(5);
      expect(result.confirmed).toBe(3);
      expect(result.inProgress).toBe(2);
      expect(result.completed).toBe(10);
      expect(result.cancelled).toBe(1);
      expect(result.total).toBe(21);
    });

    it('should return all zeros when no orders exist', async () => {
      mockOrderModelConstructor.aggregate.mockReturnValue({
        exec: jest.fn().mockResolvedValue([]),
      });

      const result = await service.getOrderStats(mockTailorId);

      expect(result.pending).toBe(0);
      expect(result.confirmed).toBe(0);
      expect(result.total).toBe(0);
    });
  });
});
