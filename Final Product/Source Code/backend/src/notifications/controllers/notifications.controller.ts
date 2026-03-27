import {
  Controller,
  Get,
  Patch,
  Delete,
  Param,
  Query,
  UseGuards,
  Req,
  BadRequestException,
  NotFoundException,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiParam,
  ApiQuery,
  ApiBearerAuth,
} from '@nestjs/swagger';
import { NotificationsService } from '../services/notifications.service';
import { JwtAuthGuard } from '../../auth/guards/jwt-auth.guard';
import { Types } from 'mongoose';

@ApiTags('Notifications')
@Controller('notifications')
@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
export class NotificationsController {
  constructor(private readonly notificationsService: NotificationsService) {}

  private validateObjectId(id: string): void {
    if (!Types.ObjectId.isValid(id)) {
      throw new BadRequestException('Invalid ID format');
    }
  }

  private formatNotificationResponse(notification: any) {
    const notifObj = notification.toObject ? notification.toObject() : notification;
    return {
      _id: notifObj._id,
      type: notifObj.type,
      title: notifObj.title,
      message: notifObj.message,
      data: notifObj.data || {},
      read: notifObj.read,
      readAt: notifObj.readAt,
      sent: notifObj.sent,
      sentAt: notifObj.sentAt,
      createdAt: notifObj.createdAt,
      updatedAt: notifObj.updatedAt,
    };
  }

  @Get()
  @ApiOperation({ summary: 'Get user notifications' })
  @ApiQuery({ name: 'unreadOnly', required: false, type: Boolean, description: 'Filter unread only' })
  @ApiQuery({ name: 'page', required: false, type: Number, description: 'Page number (default: 1)' })
  @ApiQuery({ name: 'limit', required: false, type: Number, description: 'Results per page (default: 50)' })
  @ApiResponse({ status: 200, description: 'List of notifications' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  async getNotifications(
    @Req() req: any,
    @Query('unreadOnly') unreadOnly?: string,
    @Query('page') page?: string,
    @Query('limit') limit?: string,
  ) {
    const unreadOnlyBool = unreadOnly === 'true';
    const pageNum = page ? parseInt(page, 10) : 1;
    const limitNum = limit ? parseInt(limit, 10) : 50;
    const skip = (pageNum - 1) * limitNum;

    const notifications = await this.notificationsService.getUserNotifications(
      req.user._id,
      unreadOnlyBool,
      skip,
      limitNum,
    );

    const total = unreadOnlyBool
      ? await this.notificationsService.getUnreadCount(req.user._id)
      : await this.notificationsService.getTotalCount(req.user._id);

    return {
      notifications: notifications.map((n) => this.formatNotificationResponse(n)),
      pagination: {
        page: pageNum,
        limit: limitNum,
        total,
        totalPages: Math.ceil(total / limitNum),
      },
    };
  }

  @Get('unread-count')
  @ApiOperation({ summary: 'Get count of unread notifications' })
  @ApiResponse({ status: 200, description: 'Unread count' })
  async getUnreadCount(@Req() req: any) {
    const count = await this.notificationsService.getUnreadCount(req.user._id);
    return { unreadCount: count };
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get single notification details' })
  @ApiParam({ name: 'id', description: 'Notification ID' })
  @ApiResponse({ status: 200, description: 'Notification details' })
  @ApiResponse({ status: 404, description: 'Notification not found' })
  async getNotification(
    @Req() req: any,
    @Param('id') id: string,
  ) {
    this.validateObjectId(id);
    const notification = await this.notificationsService.getNotificationById(id, req.user._id);
    if (!notification) throw new NotFoundException('Notification not found');
    return this.formatNotificationResponse(notification);
  }

  @Patch(':id/read')
  @ApiOperation({ summary: 'Mark notification as read' })
  @ApiParam({ name: 'id', description: 'Notification ID' })
  @ApiResponse({ status: 200, description: 'Notification marked as read' })
  @ApiResponse({ status: 404, description: 'Notification not found' })
  async markAsRead(
    @Req() req: any,
    @Param('id') id: string,
  ) {
    this.validateObjectId(id);
    const notification = await this.notificationsService.markAsRead(id, req.user._id);
    if (!notification) throw new NotFoundException('Notification not found');
    return this.formatNotificationResponse(notification);
  }

  @Patch('read-all')
  @ApiOperation({ summary: 'Mark all notifications as read' })
  @ApiResponse({ status: 200, description: 'All notifications marked as read' })
  async markAllAsRead(@Req() req: any) {
    const result = await this.notificationsService.markAllAsRead(req.user._id);
    return {
      message: 'All notifications marked as read',
      modifiedCount: result.modifiedCount,
    };
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Delete notification' })
  @ApiParam({ name: 'id', description: 'Notification ID' })
  @ApiResponse({ status: 200, description: 'Notification deleted' })
  @ApiResponse({ status: 404, description: 'Notification not found' })
  async deleteNotification(
    @Req() req: any,
    @Param('id') id: string,
  ) {
    this.validateObjectId(id);
    await this.notificationsService.deleteNotification(id, req.user._id);
    return { message: 'Notification deleted successfully' };
  }
}
