import { Test, TestingModule } from '@nestjs/testing';
import { OrdersController } from './orders.controller';
import { OrdersService } from '../services/orders.service';
import { SuitsService } from '../../suits/services/suits.service';
import { JwtAuthGuard } from '../../auth/guards/jwt-auth.guard';
import { TailorGuard } from '../../auth/guards/tailor.guard';
import { AdminGuard } from '../../auth/guards/admin.guard';
import { Types } from 'mongoose';
import { CreateOrderDto } from '../dto/create-order.dto';
import { NotFoundException, BadRequestException } from '@nestjs/common';

// Mock email utilities
jest.mock('../utils/email-order.util', () => ({
  sendOrderCreatedEmailToTailor: jest.fn().mockResolvedValue(undefined),
  sendOrderCreatedEmailToCustomer: jest.fn().mockResolvedValue(undefined),
  sendOrderStatusUpdateEmail: jest.fn().mockResolvedValue(undefined),
}));

describe('OrdersController', () => {
  let controller: OrdersController;
  let ordersService: any;
  let suitsService: any;

  const mockCustomerId = new Types.ObjectId().toHexString();
  const mockTailorId = new Types.ObjectId().toHexString();
  const mockSuitId = '674a1b2c3d4e5f6a7b8c9d0e';
  const mockOrderId = '674a1b2c3d4e5f6a7b8c9d0f';

  const mockSuit = {
    _id: mockSuitId,
    tailorId: mockTailorId,
    name: 'Classic Suit',
    basePrice: 500,
    isActive: true,
  };

  const mockOrder = {
    _id: mockOrderId,
    customerId: { _id: mockCustomerId, name: 'John Customer', email: 'customer@test.com' },
    tailorId: { _id: mockTailorId, name: 'John Tailor', email: 'tailor@test.com' },
    suitTemplateId: { _id: mockSuitId, name: 'Classic Suit', category: 'two-piece' },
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
    toObject: function() { return this; },
  };

  const mockCustomerRequest = {
    user: {
      _id: mockCustomerId,
      name: 'John Customer',
      email: 'customer@test.com',
      role: 'customer',
    },
  };

  const mockTailorRequest = {
    user: {
      _id: mockTailorId,
      name: 'John Tailor',
      email: 'tailor@test.com',
      role: 'tailor',
    },
  };

  const mockAdminRequest = {
    user: {
      _id: new Types.ObjectId().toHexString(),
      email: 'admin@test.com',
      role: 'admin',
    },
  };

  beforeEach(async () => {
    ordersService = {
      create: jest.fn(),
      findAll: jest.fn(),
      findById: jest.fn(),
      findByCustomer: jest.fn(),
      findByTailor: jest.fn(),
      updateStatus: jest.fn(),
      cancelOrder: jest.fn(),
      count: jest.fn(),
    };

    suitsService = {
      findById: jest.fn(),
      incrementOrderCount: jest.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      controllers: [OrdersController],
      providers: [
        { provide: OrdersService, useValue: ordersService },
        { provide: SuitsService, useValue: suitsService },
      ],
    })
      .overrideGuard(JwtAuthGuard)
      .useValue({ canActivate: () => true })
      .overrideGuard(TailorGuard)
      .useValue({ canActivate: () => true })
      .overrideGuard(AdminGuard)
      .useValue({ canActivate: () => true })
      .compile();

    controller = module.get<OrdersController>(OrdersController);

    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });

  describe('createOrder', () => {
    it('should create a new order', async () => {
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

      suitsService.findById.mockResolvedValue(mockSuit);
      ordersService.create.mockResolvedValue(mockOrder);
      ordersService.findById.mockResolvedValue(mockOrder);
      suitsService.incrementOrderCount.mockResolvedValue(undefined);

      const result = await controller.createOrder(mockCustomerRequest, createOrderDto);

      expect(suitsService.findById).toHaveBeenCalledWith(mockSuitId);
      expect(ordersService.create).toHaveBeenCalledWith(
        mockCustomerId,
        createOrderDto,
        mockSuit,
      );
      expect(suitsService.incrementOrderCount).toHaveBeenCalled();
      expect(result.totalPrice).toBe(550);
    });

    it('should throw BadRequestException if suit not found', async () => {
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

      suitsService.findById.mockResolvedValue(null);

      await expect(controller.createOrder(mockCustomerRequest, createOrderDto))
        .rejects.toThrow(BadRequestException);
    });

    it('should throw BadRequestException if suit is inactive', async () => {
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

      suitsService.findById.mockResolvedValue({ ...mockSuit, isActive: false });

      await expect(controller.createOrder(mockCustomerRequest, createOrderDto))
        .rejects.toThrow(BadRequestException);
    });
  });

  describe('getMyOrders', () => {
    it('should return customer orders', async () => {
      ordersService.findByCustomer.mockResolvedValue([mockOrder]);

      const result = await controller.getMyOrders(mockCustomerRequest);

      expect(ordersService.findByCustomer).toHaveBeenCalledWith(mockCustomerId);
      expect(result).toHaveLength(1);
    });
  });

  describe('getTailorOrders', () => {
    it('should return tailor orders', async () => {
      ordersService.findAll.mockResolvedValue([mockOrder]);
      ordersService.count.mockResolvedValue(1);

      const result = await controller.getTailorOrders(mockTailorRequest);

      expect(ordersService.findAll).toHaveBeenCalled();
      expect(result.orders).toHaveLength(1);
      expect(result.pagination).toBeDefined();
    });

    it('should filter by status if provided', async () => {
      ordersService.findAll.mockResolvedValue([mockOrder]);
      ordersService.count.mockResolvedValue(1);

      const result = await controller.getTailorOrders(mockTailorRequest, 'pending');

      expect(result.orders).toHaveLength(1);
    });

    it('should return empty if no orders match status', async () => {
      ordersService.findAll.mockResolvedValue([]);
      ordersService.count.mockResolvedValue(0);

      const result = await controller.getTailorOrders(mockTailorRequest, 'completed');

      expect(result.orders).toHaveLength(0);
    });

    it('should filter by date range', async () => {
      ordersService.findAll.mockResolvedValue([mockOrder]);
      ordersService.count.mockResolvedValue(1);

      const result = await controller.getTailorOrders(
        mockTailorRequest,
        undefined,
        undefined,
        undefined,
        undefined,
        '2024-01-01',
        '2024-12-31',
      );

      expect(result.orders).toHaveLength(1);
    });

    it('should filter by customerName', async () => {
      const orderWithCustomerName = {
        ...mockOrder,
        customerId: { _id: mockCustomerId, name: 'John Customer', email: 'c@t.com' },
      };
      ordersService.findAll.mockResolvedValue([orderWithCustomerName]);
      ordersService.count.mockResolvedValue(1);

      const result = await controller.getTailorOrders(
        mockTailorRequest,
        undefined,
        undefined,
        undefined,
        'John',
      );

      expect(result.orders).toHaveLength(1);
    });

    it('should filter out non-matching customerName', async () => {
      const orderWithCustomerName = {
        ...mockOrder,
        customerId: { _id: mockCustomerId, name: 'John Customer', email: 'c@t.com' },
      };
      ordersService.findAll.mockResolvedValue([orderWithCustomerName]);
      ordersService.count.mockResolvedValue(1);

      const result = await controller.getTailorOrders(
        mockTailorRequest,
        undefined,
        undefined,
        undefined,
        'NonExisting',
      );

      expect(result.orders).toHaveLength(0);
    });
  });

  describe('getOrderById', () => {
    it('should return order for customer', async () => {
      ordersService.findById.mockResolvedValue(mockOrder);

      const result = await controller.getOrderById(mockCustomerRequest, mockOrderId);

      expect(ordersService.findById).toHaveBeenCalledWith(mockOrderId);
      expect(result._id).toBe(mockOrderId);
    });

    it('should return order for tailor', async () => {
      ordersService.findById.mockResolvedValue(mockOrder);

      const result = await controller.getOrderById(mockTailorRequest, mockOrderId);

      expect(result._id).toBe(mockOrderId);
    });

    it('should return order for admin', async () => {
      ordersService.findById.mockResolvedValue(mockOrder);

      const result = await controller.getOrderById(mockAdminRequest, mockOrderId);

      expect(result._id).toBe(mockOrderId);
    });

    it('should throw NotFoundException if order not found', async () => {
      ordersService.findById.mockResolvedValue(null);

      await expect(controller.getOrderById(mockCustomerRequest, mockOrderId))
        .rejects.toThrow(NotFoundException);
    });

    it('should throw BadRequestException for invalid ID format', async () => {
      await expect(controller.getOrderById(mockCustomerRequest, 'invalid-id'))
        .rejects.toThrow(BadRequestException);
    });

    it('should throw BadRequestException if user has no access', async () => {
      const differentUser = {
        user: {
          _id: new Types.ObjectId().toHexString(),
          role: 'customer',
        },
      };
      ordersService.findById.mockResolvedValue(mockOrder);

      await expect(controller.getOrderById(differentUser, mockOrderId))
        .rejects.toThrow(BadRequestException);
    });
  });

  describe('updateOrderStatus', () => {
    it('should update order status', async () => {
      const updatedOrder = { ...mockOrder, status: 'confirmed' };
      ordersService.updateStatus.mockResolvedValue(updatedOrder);

      const result = await controller.updateOrderStatus(
        mockTailorRequest,
        mockOrderId,
        { status: 'confirmed' },
      );

      expect(ordersService.updateStatus).toHaveBeenCalledWith(
        mockOrderId,
        mockTailorId,
        { status: 'confirmed' },
      );
      expect(result.status).toBe('confirmed');
    });

    it('should throw NotFoundException if order not found', async () => {
      ordersService.updateStatus.mockResolvedValue(null);

      await expect(
        controller.updateOrderStatus(mockTailorRequest, mockOrderId, { status: 'confirmed' }),
      ).rejects.toThrow(NotFoundException);
    });

    it('should throw BadRequestException for invalid ID format', async () => {
      await expect(
        controller.updateOrderStatus(mockTailorRequest, 'invalid-id', { status: 'confirmed' }),
      ).rejects.toThrow(BadRequestException);
    });
  });

  describe('cancelOrder', () => {
    it('should cancel an order', async () => {
      const cancelledOrder = {
        ...mockOrder,
        status: 'cancelled',
        cancelledAt: new Date(),
        cancellationReason: 'Changed my mind',
      };
      ordersService.cancelOrder.mockResolvedValue(cancelledOrder);

      const result = await controller.cancelOrder(
        mockCustomerRequest,
        mockOrderId,
        { cancellationReason: 'Changed my mind' },
      );

      expect(ordersService.cancelOrder).toHaveBeenCalledWith(
        mockOrderId,
        mockCustomerId,
        'Changed my mind',
      );
      expect(result.status).toBe('cancelled');
    });

    it('should throw NotFoundException if order not found', async () => {
      ordersService.cancelOrder.mockResolvedValue(null);

      await expect(
        controller.cancelOrder(mockCustomerRequest, mockOrderId, {}),
      ).rejects.toThrow(NotFoundException);
    });

    it('should throw BadRequestException for invalid ID format', async () => {
      await expect(
        controller.cancelOrder(mockCustomerRequest, 'invalid-id', {}),
      ).rejects.toThrow(BadRequestException);
    });
  });

  describe('updateTailorNotes', () => {
    it('should update tailor notes successfully', async () => {
      const orderForTailor = {
        ...mockOrder,
        tailorId: { _id: mockTailorId, toString: () => mockTailorId },
        tailorNotes: '',
        save: jest.fn().mockResolvedValue(undefined),
        toObject: function() { return this; },
      };
      ordersService.findById.mockResolvedValue(orderForTailor);

      const result = await controller.updateTailorNotes(
        mockTailorRequest,
        mockOrderId,
        { tailorNotes: 'Custom fabric ordered' },
      );

      expect(orderForTailor.tailorNotes).toBe('Custom fabric ordered');
      expect(orderForTailor.save).toHaveBeenCalled();
    });

    it('should throw NotFoundException if order not found', async () => {
      ordersService.findById.mockResolvedValue(null);

      await expect(
        controller.updateTailorNotes(mockTailorRequest, mockOrderId, { tailorNotes: 'note' }),
      ).rejects.toThrow(NotFoundException);
    });

    it('should throw BadRequestException if not owner', async () => {
      const orderForOtherTailor = {
        ...mockOrder,
        tailorId: { _id: 'other-tailor', toString: () => 'other-tailor' },
        save: jest.fn(),
        toObject: function() { return this; },
      };
      ordersService.findById.mockResolvedValue(orderForOtherTailor);

      await expect(
        controller.updateTailorNotes(mockTailorRequest, mockOrderId, { tailorNotes: 'note' }),
      ).rejects.toThrow(BadRequestException);
    });

    it('should throw BadRequestException for invalid ID format', async () => {
      await expect(
        controller.updateTailorNotes(mockTailorRequest, 'invalid-id', { tailorNotes: 'note' }),
      ).rejects.toThrow(BadRequestException);
    });
  });

  describe('getAllOrders', () => {
    it('should return all orders for admin', async () => {
      ordersService.findAll.mockResolvedValue([mockOrder]);
      ordersService.count.mockResolvedValue(1);

      const result = await controller.getAllOrders();

      expect(result.orders).toHaveLength(1);
      expect(result.pagination.total).toBe(1);
    });

    it('should filter by status', async () => {
      ordersService.findAll.mockResolvedValue([mockOrder]);
      ordersService.count.mockResolvedValue(1);

      await controller.getAllOrders('pending');

      expect(ordersService.findAll).toHaveBeenCalledWith(
        { status: 'pending' },
        0,
        20,
      );
    });

    it('should handle pagination', async () => {
      ordersService.findAll.mockResolvedValue([mockOrder]);
      ordersService.count.mockResolvedValue(50);

      const result = await controller.getAllOrders(undefined, '3', '10');

      expect(ordersService.findAll).toHaveBeenCalledWith(
        {},
        20, // skip = (3-1) * 10
        10,
      );
      expect(result.pagination.page).toBe(3);
      expect(result.pagination.limit).toBe(10);
      expect(result.pagination.totalPages).toBe(5);
    });
  });
});
