import { Injectable, NotFoundException, ForbiddenException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { Notification, NotificationDocument, NotificationData } from '../schemas/notification.schema';

@Injectable()
export class NotificationsService {
  constructor(
    @InjectModel(Notification.name)
    private readonly notificationModel: Model<NotificationDocument>,
  ) {}

  // Create a new notification
  async createNotification(
    userId: string,
    type: 'new_order' | 'order_update' | 'scan_complete' | 'reminder' | 'system',
    title: string,
    message: string,
    data?: Partial<NotificationData>,
  ): Promise<NotificationDocument> {
    const notification = new this.notificationModel({
      userId: new Types.ObjectId(userId),
      type,
      title,
      message,
      data,
    });

    return notification.save();
  }

  // Get user notifications with optional filter for unread only
  async getUserNotifications(
    userId: string,
    unreadOnly: boolean = false,
    skip: number = 0,
    limit: number = 50,
  ): Promise<NotificationDocument[]> {
    const filter: any = { userId: new Types.ObjectId(userId) };
    
    if (unreadOnly) {
      filter.read = false;
    }

    return this.notificationModel
      .find(filter)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .exec();
  }

  // Get count of unread notifications
  async getUnreadCount(userId: string): Promise<number> {
    return this.notificationModel.countDocuments({
      userId: new Types.ObjectId(userId),
      read: false,
    }).exec();
  }

  // Mark single notification as read
  async markAsRead(notificationId: string, userId: string): Promise<NotificationDocument | null> {
    const notification = await this.notificationModel.findById(notificationId).exec();

    if (!notification) {
      throw new NotFoundException('Notification not found');
    }

    // Verify ownership
    if (notification.userId.toString() !== userId.toString()) {
      throw new ForbiddenException('Access denied');
    }

    notification.read = true;
    notification.readAt = new Date();
    return notification.save();
  }

  // Mark all notifications as read for a user
  async markAllAsRead(userId: string): Promise<{ modifiedCount: number }> {
    const result = await this.notificationModel.updateMany(
      { userId: new Types.ObjectId(userId), read: false },
      { read: true, readAt: new Date() },
    ).exec();

    return { modifiedCount: result.modifiedCount };
  }

  // Delete a notification
  async deleteNotification(notificationId: string, userId: string): Promise<void> {
    const notification = await this.notificationModel.findById(notificationId).exec();

    if (!notification) {
      throw new NotFoundException('Notification not found');
    }

    // Verify ownership
    if (notification.userId.toString() !== userId.toString()) {
      throw new ForbiddenException('Access denied');
    }

    await this.notificationModel.findByIdAndDelete(notificationId).exec();
  }

  // Get notification by ID (with ownership check)
  async getNotificationById(
    notificationId: string,
    userId: string,
  ): Promise<NotificationDocument | null> {
    const notification = await this.notificationModel.findById(notificationId).exec();

    if (!notification) {
      throw new NotFoundException('Notification not found');
    }

    // Verify ownership
    if (notification.userId.toString() !== userId.toString()) {
      throw new ForbiddenException('Access denied');
    }

    return notification;
  }

  // Get total notification count
  async getTotalCount(userId: string): Promise<number> {
    return this.notificationModel.countDocuments({
      userId: new Types.ObjectId(userId),
    }).exec();
  }

  // Clean up old read notifications (admin/cron task)
  async cleanupOldNotifications(daysOld: number = 30): Promise<{ deletedCount: number }> {
    const cutoffDate = new Date(Date.now() - daysOld * 24 * 60 * 60 * 1000);

    const result = await this.notificationModel.deleteMany({
      read: true,
      readAt: { $lt: cutoffDate },
    }).exec();

    return { deletedCount: result.deletedCount };
  }
}
