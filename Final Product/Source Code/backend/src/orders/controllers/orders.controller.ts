import {
  Controller,
  Get,
  Post,
  Patch,
  Body,
  Param,
  Query,
  UseGuards,
  Req,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import {
  ApiTags,
  ApiBearerAuth,
  ApiOperation,
  ApiResponse,
  ApiParam,
  ApiQuery,
  ApiBody,
} from '@nestjs/swagger';
import { OrdersService } from '../services/orders.service';
import { SuitsService } from '../../suits/services/suits.service';
import { JwtAuthGuard } from '../../auth/guards/jwt-auth.guard';
import { TailorGuard } from '../../auth/guards/tailor.guard';
import { AdminGuard } from '../../auth/guards/admin.guard';
import { CreateOrderDto } from '../dto/create-order.dto';
import { UpdateOrderStatusDto, CancelOrderDto } from '../dto/update-order.dto';
import { OrderResponseDto } from '../dto/order-response.dto';
import { OrdersListResponseDto } from '../dto/orders-list-response.dto';
import { OrderStatsDto } from '../dto/order-stats.dto';
import { Types } from 'mongoose';
import { sendOrderCreatedEmailToTailor, sendOrderCreatedEmailToCustomer, sendOrderStatusUpdateEmail } from '../utils/email-order.util';

@ApiTags('Orders')
@Controller('orders')
export class OrdersController {
  constructor(
    private readonly ordersService: OrdersService,
    private readonly suitsService: SuitsService,
  ) {}

  private validateObjectId(id: string): void {
    if (!Types.ObjectId.isValid(id)) {
      throw new BadRequestException('Invalid ID format');
    }
  }

  private formatOrderResponse(order: any): OrderResponseDto {
    const orderObj = order.toObject ? order.toObject() : order;
    return {
      _id: orderObj._id,
      customerId: orderObj.customerId?._id || orderObj.customerId,
      customer: orderObj.customerId?.name ? {
        _id: orderObj.customerId._id,
        name: orderObj.customerId.name,
        email: orderObj.customerId.email,
      } : undefined,
      tailorId: orderObj.tailorId?._id || orderObj.tailorId,
      tailor: orderObj.tailorId?.name ? {
        _id: orderObj.tailorId._id,
        name: orderObj.tailorId.name,
        email: orderObj.tailorId.email,
      } : undefined,
      suitTemplateId: orderObj.suitTemplateId?._id || orderObj.suitTemplateId,
      suit: orderObj.suitTemplateId?.name ? {
        _id: orderObj.suitTemplateId._id,
        name: orderObj.suitTemplateId.name,
        category: orderObj.suitTemplateId.category,
      } : undefined,
      selectedFabric: orderObj.selectedFabric,
      selectedStyle: orderObj.selectedStyle,
      selectedColor: orderObj.selectedColor,
      customizations: orderObj.customizations || {},
      measurements: orderObj.measurements || undefined,
      measurementId: orderObj.measurementId,
      basePrice: orderObj.basePrice,
      totalPrice: orderObj.totalPrice,
      status: orderObj.status,
      statusHistory: orderObj.statusHistory || [],
      deliveryAddress: orderObj.deliveryAddress,
      estimatedDelivery: orderObj.estimatedDelivery,
      estimatedCompletionDate: orderObj.estimatedCompletionDate,
      paymentInfo: orderObj.paymentInfo || {
        paymentStatus: 'pending',
        paymentMethod: 'pending',
      },
      tailorNotes: orderObj.tailorNotes,
      customerNotes: orderObj.customerNotes,
      cancelledAt: orderObj.cancelledAt,
      cancellationReason: orderObj.cancellationReason,
      createdAt: orderObj.createdAt,
      updatedAt: orderObj.updatedAt,
    };
  }

  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @Post()
  @ApiOperation({ summary: 'Create new order (Customer)' })
  @ApiBody({ type: CreateOrderDto })
  @ApiResponse({ status: 201, description: 'Order created', type: OrderResponseDto })
  @ApiResponse({ status: 400, description: 'Invalid input or suit not found' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  async createOrder(
    @Req() req: any,
    @Body() createOrderDto: CreateOrderDto,
  ): Promise<OrderResponseDto> {
    // Verify suit exists and is active
    const suit = await this.suitsService.findById(createOrderDto.suitTemplateId);
    if (!suit) {
      throw new BadRequestException('Suit template not found');
    }
    if (!suit.isActive) {
      throw new BadRequestException('This suit is no longer available');
    }

    // Create the order
    const order = await this.ordersService.create(req.user._id, createOrderDto, suit);

    // Increment suit order count
    await this.suitsService.incrementOrderCount(suit._id.toString());

    // Send email notifications
    try {
      // Get populated order for email details
      const populatedOrder = await this.ordersService.findById(order._id.toString());
      if (populatedOrder) {
        // Email to tailor - safely access populated fields
        const tailorData: any = populatedOrder.tailorId;
        const suitData: any = populatedOrder.suitTemplateId;
        
        const tailorEmail = tailorData?.email || '';
        const tailorName = tailorData?.name || 'Tailor';
        const suitName = suitData?.name || suit.name;
        
        await sendOrderCreatedEmailToTailor(
          tailorEmail,
          tailorName,
          req.user.name,
          suitName,
          order._id.toString(),
          order.totalPrice,
        );

        // Email to customer
        await sendOrderCreatedEmailToCustomer(
          req.user.email,
          req.user.name,
          tailorName,
          suitName,
          order._id.toString(),
          order.totalPrice,
        );
      }
    } catch (error) {
      console.error('Failed to send order confirmation emails:', error);
    }

    return this.formatOrderResponse(order);
  }

  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @Get('my-orders')
  @ApiOperation({ summary: 'Get all orders by authenticated customer' })
  @ApiResponse({ status: 200, description: 'Customer orders', type: [OrderResponseDto] })
  async getMyOrders(@Req() req: any) {
    const orders = await this.ordersService.findByCustomer(req.user._id);
    return orders.map(order => this.formatOrderResponse(order));
  }

  @UseGuards(TailorGuard)
  @ApiBearerAuth()
  @Get('tailor/incoming')
  @ApiOperation({ summary: 'Get all orders for authenticated tailor with filtering and pagination' })
  @ApiQuery({ name: 'status', required: false, enum: ['pending', 'confirmed', 'in-progress', 'ready', 'completed', 'cancelled'] })
  @ApiQuery({ name: 'page', required: false, type: Number, description: 'Page number (default: 1)' })
  @ApiQuery({ name: 'limit', required: false, type: Number, description: 'Results per page (default: 20)' })
  @ApiQuery({ name: 'customerName', required: false, type: String, description: 'Search by customer name' })
  @ApiQuery({ name: 'startDate', required: false, type: String, description: 'Filter orders from this date (ISO format)' })
  @ApiQuery({ name: 'endDate', required: false, type: String, description: 'Filter orders until this date (ISO format)' })
  @ApiResponse({ status: 200, description: 'Tailor orders' })
  async getTailorOrders(
    @Req() req: any,
    @Query('status') status?: string,
    @Query('page') page?: string,
    @Query('limit') limit?: string,
    @Query('customerName') customerName?: string,
    @Query('startDate') startDate?: string,
    @Query('endDate') endDate?: string,
  ) {
    const pageNum = parseInt(page || '1', 10);
    const limitNum = parseInt(limit || '20', 10);
    const skip = (pageNum - 1) * limitNum;

    const filter: any = { tailorId: new Types.ObjectId(req.user._id) };
    
    if (status) filter.status = status;
    
    // Add date range filter if provided
    if (startDate || endDate) {
      filter.createdAt = {};
      if (startDate) {
        filter.createdAt.$gte = new Date(startDate);
      }
      if (endDate) {
        filter.createdAt.$lte = new Date(endDate);
      }
    }

    let orders = await this.ordersService.findAll(filter, skip, limitNum);
    
    // Filter by customer name if provided (client-side after fetching due to population)
    if (customerName) {
      orders = orders.filter(order => {
        const customerData: any = order.customerId;
        const name = customerData?.name || '';
        return name.toLowerCase().includes(customerName.toLowerCase());
      });
    }

    const total = await this.ordersService.count(filter);

    return {
      orders: orders.map(order => this.formatOrderResponse(order)),
      pagination: {
        page: pageNum,
        limit: limitNum,
        total,
        totalPages: Math.ceil(total / limitNum),
      },
    };
  }

  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @Get(':id')
  @ApiOperation({ summary: 'Get single order details (Customer or Tailor who owns it)' })
  @ApiParam({ name: 'id', description: 'Order ID' })
  @ApiResponse({ status: 200, description: 'Order details', type: OrderResponseDto })
  @ApiResponse({ status: 403, description: 'Access denied' })
  @ApiResponse({ status: 404, description: 'Order not found' })
  async getOrderById(@Req() req: any, @Param('id') id: string): Promise<OrderResponseDto> {
    this.validateObjectId(id);
    const order = await this.ordersService.findById(id);
    
    if (!order) throw new NotFoundException('Order not found');

    // Verify user has access (customer or tailor)
    const userId = req.user._id.toString();
    const customerId = order.customerId._id ? order.customerId._id.toString() : order.customerId.toString();
    const tailorId = order.tailorId._id ? order.tailorId._id.toString() : order.tailorId.toString();

    if (userId !== customerId && userId !== tailorId && req.user.role !== 'admin') {
      throw new BadRequestException('Access denied');
    }

    return this.formatOrderResponse(order);
  }

  @UseGuards(TailorGuard)
  @ApiBearerAuth()
  @Patch(':id/status')
  @ApiOperation({ summary: 'Update order status (Tailor only)' })
  @ApiParam({ name: 'id', description: 'Order ID' })
  @ApiBody({ type: UpdateOrderStatusDto })
  @ApiResponse({ status: 200, description: 'Order updated', type: OrderResponseDto })
  @ApiResponse({ status: 403, description: 'Access denied or not order owner' })
  @ApiResponse({ status: 404, description: 'Order not found' })
  async updateOrderStatus(
    @Req() req: any,
    @Param('id') id: string,
    @Body() updateStatusDto: UpdateOrderStatusDto,
  ): Promise<OrderResponseDto> {
    this.validateObjectId(id);
    const order = await this.ordersService.updateStatus(id, req.user._id, updateStatusDto);
    if (!order) throw new NotFoundException('Order not found');

    // Send status update email to customer
    if (updateStatusDto.status && order.customerId) {
      try {
        const customerData: any = order.customerId;
        const customerEmail = customerData?.email || '';
        const customerName = customerData?.name || 'Customer';
        
        await sendOrderStatusUpdateEmail(
          customerEmail,
          customerName,
          order._id.toString(),
          updateStatusDto.status,
          updateStatusDto.tailorNotes,
          updateStatusDto.estimatedDelivery ? new Date(updateStatusDto.estimatedDelivery) : undefined,
        );
      } catch (error) {
        console.error('Failed to send order status update email:', error);
      }
    }

    return this.formatOrderResponse(order);
  }

  @UseGuards(TailorGuard)
  @ApiBearerAuth()
  @Patch(':id/tailor-notes')
  @ApiOperation({ summary: 'Update tailor internal notes (Tailor only)' })
  @ApiParam({ name: 'id', description: 'Order ID' })
  @ApiBody({ schema: { type: 'object', properties: { tailorNotes: { type: 'string', example: 'Internal notes about the order' } } } })
  @ApiResponse({ status: 200, description: 'Notes updated', type: OrderResponseDto })
  @ApiResponse({ status: 403, description: 'Access denied or not order owner' })
  @ApiResponse({ status: 404, description: 'Order not found' })
  async updateTailorNotes(
    @Req() req: any,
    @Param('id') id: string,
    @Body() body: { tailorNotes: string },
  ): Promise<OrderResponseDto> {
    this.validateObjectId(id);
    const order = await this.ordersService.findById(id);

    if (!order) throw new NotFoundException('Order not found');

    // Verify ownership
    if (order.tailorId.toString() !== req.user._id.toString()) {
      throw new BadRequestException('Access denied');
    }

    order.tailorNotes = body.tailorNotes;
    await order.save();

    return this.formatOrderResponse(order);
  }

  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @Patch(':id/cancel')
  @ApiOperation({ summary: 'Cancel order (Customer only, if status=pending)' })
  @ApiParam({ name: 'id', description: 'Order ID' })
  @ApiBody({ type: CancelOrderDto })
  @ApiResponse({ status: 200, description: 'Order cancelled', type: OrderResponseDto })
  @ApiResponse({ status: 400, description: 'Cannot cancel order in current status' })
  @ApiResponse({ status: 403, description: 'Access denied' })
  @ApiResponse({ status: 404, description: 'Order not found' })
  async cancelOrder(
    @Req() req: any,
    @Param('id') id: string,
    @Body() cancelDto: CancelOrderDto,
  ): Promise<OrderResponseDto> {
    this.validateObjectId(id);
    const order = await this.ordersService.cancelOrder(
      id,
      req.user._id,
      cancelDto.cancellationReason,
    );
    if (!order) throw new NotFoundException('Order not found');
    return this.formatOrderResponse(order);
  }

  @UseGuards(AdminGuard)
  @ApiBearerAuth()
  @Get('admin/all')
  @ApiOperation({ summary: 'Get all orders (Admin only)' })
  @ApiQuery({ name: 'status', required: false, enum: ['pending', 'confirmed', 'in-progress', 'ready', 'completed', 'cancelled'] })
  @ApiQuery({ name: 'page', required: false, type: Number, description: 'Page number (default: 1)' })
  @ApiQuery({ name: 'limit', required: false, type: Number, description: 'Results per page (default: 20)' })
  @ApiResponse({ status: 200, description: 'List of orders', type: OrdersListResponseDto })
  @ApiResponse({ status: 403, description: 'Access denied' })
  async getAllOrders(
    @Query('status') status?: string,
    @Query('page') page?: string,
    @Query('limit') limit?: string,
  ) {
    const pageNum = parseInt(page || '1', 10);
    const limitNum = parseInt(limit || '20', 10);
    const skip = (pageNum - 1) * limitNum;

    const filter: any = {};
    if (status) filter.status = status;

    const orders = await this.ordersService.findAll(filter, skip, limitNum);
    const total = await this.ordersService.count(filter);

    return {
      orders: orders.map(order => this.formatOrderResponse(order)),
      pagination: {
        page: pageNum,
        limit: limitNum,
        total,
        totalPages: Math.ceil(total / limitNum),
      },
    };
  }
}
