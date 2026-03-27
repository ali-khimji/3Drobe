import { Test, TestingModule } from '@nestjs/testing';
import { NotificationsController } from './notifications.controller';
import { NotificationsService } from '../services/notifications.service';
import { BadRequestException, NotFoundException } from '@nestjs/common';
import { Types } from 'mongoose';

describe('NotificationsController', () => {
  let controller: NotificationsController;
  let notificationsService: any;

  const mockUserId = new Types.ObjectId().toHexString();
  const mockNotifId = new Types.ObjectId().toHexString();
  const mockReq = { user: { _id: mockUserId } };

  const mockNotification = {
    _id: mockNotifId,
    type: 'new_order',
    title: 'New Order',
    message: 'You have a new order',
    data: {},
    read: false,
    readAt: null,
    sent: false,
    sentAt: null,
    createdAt: new Date(),
    updatedAt: new Date(),
    toObject: function () { return this; },
  };

  beforeEach(async () => {
    notificationsService = {
      getUserNotifications: jest.fn(),
      getUnreadCount: jest.fn(),
      getTotalCount: jest.fn(),
      getNotificationById: jest.fn(),
      markAsRead: jest.fn(),
      markAllAsRead: jest.fn(),
      deleteNotification: jest.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      controllers: [NotificationsController],
      providers: [
        { provide: NotificationsService, useValue: notificationsService },
      ],
    }).compile();

    controller = module.get<NotificationsController>(NotificationsController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });

  describe('getNotifications', () => {
    it('should return paginated notifications', async () => {
      notificationsService.getUserNotifications.mockResolvedValue([mockNotification]);
      notificationsService.getTotalCount.mockResolvedValue(1);

      const result = await controller.getNotifications(mockReq);

      expect(result.notifications).toHaveLength(1);
      expect(result.pagination).toBeDefined();
      expect(result.pagination.page).toBe(1);
    });

    it('should filter unread only', async () => {
      notificationsService.getUserNotifications.mockResolvedValue([]);
      notificationsService.getUnreadCount.mockResolvedValue(0);

      const result = await controller.getNotifications(mockReq, 'true');

      expect(notificationsService.getUserNotifications).toHaveBeenCalledWith(
        mockUserId, true, 0, 50,
      );
    });

    it('should apply custom pagination', async () => {
      notificationsService.getUserNotifications.mockResolvedValue([]);
      notificationsService.getTotalCount.mockResolvedValue(0);

      const result = await controller.getNotifications(mockReq, undefined, '2', '10');

      expect(result.pagination.page).toBe(2);
      expect(result.pagination.limit).toBe(10);
    });
  });

  describe('getUnreadCount', () => {
    it('should return unread count', async () => {
      notificationsService.getUnreadCount.mockResolvedValue(5);

      const result = await controller.getUnreadCount(mockReq);

      expect(result.unreadCount).toBe(5);
    });
  });

  describe('getNotification', () => {
    it('should return a single notification', async () => {
      notificationsService.getNotificationById.mockResolvedValue(mockNotification);

      const result = await controller.getNotification(mockReq, mockNotifId);

      expect(result._id).toBe(mockNotifId);
    });

    it('should throw BadRequestException for invalid ID', async () => {
      await expect(
        controller.getNotification(mockReq, 'invalid-id'),
      ).rejects.toThrow(BadRequestException);
    });

    it('should throw NotFoundException when notification not found', async () => {
      notificationsService.getNotificationById.mockResolvedValue(null);

      await expect(
        controller.getNotification(mockReq, mockNotifId),
      ).rejects.toThrow(NotFoundException);
    });
  });

  describe('markAsRead', () => {
    it('should mark notification as read', async () => {
      const readNotif = { ...mockNotification, read: true, readAt: new Date() };
      notificationsService.markAsRead.mockResolvedValue(readNotif);

      const result = await controller.markAsRead(mockReq, mockNotifId);

      expect(result.read).toBe(true);
    });

    it('should throw BadRequestException for invalid ID', async () => {
      await expect(
        controller.markAsRead(mockReq, 'invalid'),
      ).rejects.toThrow(BadRequestException);
    });

    it('should throw NotFoundException when notification not found', async () => {
      notificationsService.markAsRead.mockResolvedValue(null);

      await expect(
        controller.markAsRead(mockReq, mockNotifId),
      ).rejects.toThrow(NotFoundException);
    });
  });

  describe('markAllAsRead', () => {
    it('should mark all notifications as read', async () => {
      notificationsService.markAllAsRead.mockResolvedValue({ modifiedCount: 3 });

      const result = await controller.markAllAsRead(mockReq);

      expect(result.message).toBe('All notifications marked as read');
      expect(result.modifiedCount).toBe(3);
    });
  });

  describe('deleteNotification', () => {
    it('should delete a notification', async () => {
      notificationsService.deleteNotification.mockResolvedValue(undefined);

      const result = await controller.deleteNotification(mockReq, mockNotifId);

      expect(result.message).toBe('Notification deleted successfully');
    });

    it('should throw BadRequestException for invalid ID', async () => {
      await expect(
        controller.deleteNotification(mockReq, 'invalid'),
      ).rejects.toThrow(BadRequestException);
    });
  });
});
