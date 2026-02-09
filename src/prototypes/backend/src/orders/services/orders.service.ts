import { Injectable, NotFoundException, BadRequestException, ForbiddenException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { Order, OrderDocument } from '../schemas/order.schema';
import { CreateOrderDto } from '../dto/create-order.dto';
import { UpdateOrderStatusDto } from '../dto/update-order.dto';

@Injectable()
export class OrdersService {
  constructor(
    @InjectModel(Order.name)
    private readonly orderModel: Model<OrderDocument>,
  ) {}

  async create(customerId: string, createOrderDto: CreateOrderDto, suitDetails: any): Promise<OrderDocument> {
    // Calculate total price
    const basePrice = suitDetails.basePrice;
    const fabricModifier = createOrderDto.selectedFabric.priceModifier;
    const styleModifier = createOrderDto.selectedStyle.priceModifier;
    const totalPrice = basePrice + fabricModifier + styleModifier;

    const order = new this.orderModel({
      customerId: new Types.ObjectId(customerId),
      tailorId: suitDetails.tailorId,
      suitTemplateId: new Types.ObjectId(createOrderDto.suitTemplateId),
      selectedFabric: createOrderDto.selectedFabric,
      selectedStyle: createOrderDto.selectedStyle,
      selectedColor: createOrderDto.selectedColor,
      customizations: createOrderDto.customizations || {},
      measurementId: createOrderDto.measurementId ? new Types.ObjectId(createOrderDto.measurementId) : undefined,
      basePrice,
      totalPrice,
      deliveryAddress: createOrderDto.deliveryAddress,
      customerNotes: createOrderDto.customerNotes,
      paymentInfo: {
        paymentStatus: 'pending',
        paymentMethod: 'pending',
      },
      estimatedDelivery: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000), // 30 days default
    });

    return order.save();
  }

  async findAll(
    filter: any = {},
    skip: number = 0,
    limit: number = 20,
  ): Promise<OrderDocument[]> {
    return this.orderModel
      .find(filter)
      .populate('customerId', 'name email')
      .populate('tailorId', 'name email avatarUrl')
      .populate('suitTemplateId', 'name category')
      .skip(skip)
      .limit(limit)
      .sort({ createdAt: -1 })
      .exec();
  }

  async findById(id: string): Promise<OrderDocument | null> {
    return this.orderModel
      .findById(id)
      .populate('customerId', 'name email')
      .populate('tailorId', 'name email avatarUrl')
      .populate('suitTemplateId', 'name category images')
      .exec();
  }

  async findByCustomer(customerId: string): Promise<OrderDocument[]> {
    return this.orderModel
      .find({ customerId: new Types.ObjectId(customerId) })
      .populate('tailorId', 'name email avatarUrl')
      .populate('suitTemplateId', 'name category images')
      .sort({ createdAt: -1 })
      .exec();
  }

  async findByTailor(tailorId: string): Promise<OrderDocument[]> {
    return this.orderModel
      .find({ tailorId: new Types.ObjectId(tailorId) })
      .populate('customerId', 'name email')
      .populate('suitTemplateId', 'name category images')
      .sort({ createdAt: -1 })
      .exec();
  }

  async updateStatus(
    id: string,
    tailorId: string,
    updateStatusDto: UpdateOrderStatusDto,
  ): Promise<OrderDocument | null> {
    const order = await this.orderModel.findById(id).exec();

    if (!order) {
      throw new NotFoundException('Order not found');
    }

    // Verify the tailor owns this order
    if (order.tailorId.toString() !== tailorId) {
      throw new ForbiddenException('You can only update your own orders');
    }

    // Prevent updating cancelled orders
    if (order.status === 'cancelled') {
      throw new BadRequestException('Cannot update a cancelled order');
    }

    // Update status and add to status history
    if (updateStatusDto.status && updateStatusDto.status !== order.status) {
      order.status = updateStatusDto.status;
      
      // Initialize statusHistory array if it doesn't exist
      if (!order.statusHistory) {
        order.statusHistory = [];
      }
      
      // Add entry to status history
      order.statusHistory.push({
        status: updateStatusDto.status,
        changedAt: new Date(),
        changedBy: new Types.ObjectId(tailorId),
        notes: updateStatusDto.tailorNotes,
      });
    }

    if (updateStatusDto.tailorNotes) order.tailorNotes = updateStatusDto.tailorNotes;
    if (updateStatusDto.estimatedDelivery) order.estimatedDelivery = new Date(updateStatusDto.estimatedDelivery);

    return order.save();
  }

  async cancelOrder(
    id: string,
    customerId: string,
    cancellationReason?: string,
  ): Promise<OrderDocument | null> {
    const order = await this.orderModel.findById(id).exec();

    if (!order) {
      throw new NotFoundException('Order not found');
    }

    // Verify the customer owns this order
    if (order.customerId.toString() !== customerId) {
      throw new ForbiddenException('You can only cancel your own orders');
    }

    // Only allow cancellation if order is pending
    if (order.status !== 'pending') {
      throw new BadRequestException('Only pending orders can be cancelled');
    }

    order.status = 'cancelled';
    order.cancelledAt = new Date();
    order.cancellationReason = cancellationReason || 'Customer cancelled';

    return order.save();
  }

  async count(filter: any = {}): Promise<number> {
    return this.orderModel.countDocuments(filter).exec();
  }
}
