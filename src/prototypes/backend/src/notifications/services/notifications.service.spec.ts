import { Test, TestingModule } from '@nestjs/testing';
import { getModelToken } from '@nestjs/mongoose';
import { Types } from 'mongoose';
import { NotificationsService } from './notifications.service';
import { NotFoundException, ForbiddenException } from '@nestjs/common';

describe('NotificationsService', () => {
  let service: NotificationsService;

  const mockUserId = new Types.ObjectId().toHexString();
  const mockNotifId = new Types.ObjectId().toHexString();

  const mockNotification = {
    _id: mockNotifId,
    userId: new Types.ObjectId(mockUserId),
    type: 'new_order',
    title: 'New Order',
    message: 'You have a new order',
    read: false,
    readAt: null,
    save: jest.fn(),
    toObject: jest.fn().mockReturnThis(),
  };

  const mockNotificationModel: any = jest.fn().mockImplementation((data) => ({
    ...data,
    _id: new Types.ObjectId(),
    save: jest.fn().mockResolvedValue({ ...data, _id: new Types.ObjectId() }),
  }));

  Object.assign(mockNotificationModel, {
    find: jest.fn(),
    findById: jest.fn(),
    findByIdAndDelete: jest.fn(),
    countDocuments: jest.fn(),
    updateMany: jest.fn(),
    deleteMany: jest.fn(),
  });

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        NotificationsService,
        {
          provide: getModelToken('Notification'),
          useValue: mockNotificationModel,
        },
      ],
    }).compile();

    service = module.get<NotificationsService>(NotificationsService);
    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('createNotification', () => {
    it('should create a notification', async () => {
      const saved = { _id: new Types.ObjectId(), userId: mockUserId, type: 'new_order', title: 'Test', message: 'msg' };
      mockNotificationModel.mockImplementationOnce((data: any) => ({
        ...data,
        save: jest.fn().mockResolvedValue(saved),
      }));

      const result = await service.createNotification(mockUserId, 'new_order', 'Test', 'msg');
      expect(result).toBeDefined();
    });

    it('should create notification with optional data', async () => {
      const saved = { _id: new Types.ObjectId(), type: 'order_update' };
      mockNotificationModel.mockImplementationOnce((data: any) => ({
        ...data,
        save: jest.fn().mockResolvedValue(saved),
      }));

      const result = await service.createNotification(
        mockUserId, 'order_update', 'Update', 'Your order was updated', { orderId: 'order1' },
      );
      expect(result).toBeDefined();
    });
  });

  describe('getUserNotifications', () => {
    it('should return all user notifications', async () => {
      const notifications = [mockNotification];
      mockNotificationModel.find.mockReturnValue({
        sort: jest.fn().mockReturnValue({
          skip: jest.fn().mockReturnValue({
            limit: jest.fn().mockReturnValue({
              exec: jest.fn().mockResolvedValue(notifications),
            }),
          }),
        }),
      });

      const result = await service.getUserNotifications(mockUserId);
      expect(result).toEqual(notifications);
    });

    it('should filter unread only when specified', async () => {
      mockNotificationModel.find.mockReturnValue({
        sort: jest.fn().mockReturnValue({
          skip: jest.fn().mockReturnValue({
            limit: jest.fn().mockReturnValue({
              exec: jest.fn().mockResolvedValue([]),
            }),
          }),
        }),
      });

      await service.getUserNotifications(mockUserId, true, 0, 50);
      expect(mockNotificationModel.find).toHaveBeenCalledWith(
        expect.objectContaining({ read: false }),
      );
    });

    it('should apply skip and limit', async () => {
      const mockSort = jest.fn().mockReturnValue({
        skip: jest.fn().mockReturnValue({
          limit: jest.fn().mockReturnValue({
            exec: jest.fn().mockResolvedValue([]),
          }),
        }),
      });
      mockNotificationModel.find.mockReturnValue({ sort: mockSort });

      await service.getUserNotifications(mockUserId, false, 10, 20);
      expect(mockNotificationModel.find).toHaveBeenCalled();
    });
  });

  describe('getUnreadCount', () => {
    it('should return unread notification count', async () => {
      mockNotificationModel.countDocuments.mockReturnValue({
        exec: jest.fn().mockResolvedValue(5),
      });

      const result = await service.getUnreadCount(mockUserId);
      expect(result).toBe(5);
    });
  });

  describe('markAsRead', () => {
    it('should mark notification as read', async () => {
      const notification = {
        ...mockNotification,
        userId: { toString: () => mockUserId },
        save: jest.fn().mockResolvedValue({ ...mockNotification, read: true, readAt: new Date() }),
      };
      mockNotificationModel.findById.mockReturnValue({
        exec: jest.fn().mockResolvedValue(notification),
      });

      const result = await service.markAsRead(mockNotifId, mockUserId);
      expect(notification.read).toBe(true);
      expect(notification.save).toHaveBeenCalled();
    });

    it('should throw NotFoundException if notification not found', async () => {
      mockNotificationModel.findById.mockReturnValue({
        exec: jest.fn().mockResolvedValue(null),
      });

      await expect(service.markAsRead(mockNotifId, mockUserId)).rejects.toThrow(NotFoundException);
    });

    it('should throw ForbiddenException if not owner', async () => {
      const otherUserId = new Types.ObjectId().toHexString();
      const notification = {
        ...mockNotification,
        userId: { toString: () => otherUserId },
      };
      mockNotificationModel.findById.mockReturnValue({
        exec: jest.fn().mockResolvedValue(notification),
      });

      await expect(service.markAsRead(mockNotifId, mockUserId)).rejects.toThrow(ForbiddenException);
    });
  });

  describe('markAllAsRead', () => {
    it('should mark all notifications as read', async () => {
      mockNotificationModel.updateMany.mockReturnValue({
        exec: jest.fn().mockResolvedValue({ modifiedCount: 3 }),
      });

      const result = await service.markAllAsRead(mockUserId);
      expect(result.modifiedCount).toBe(3);
    });
  });

  describe('deleteNotification', () => {
    it('should delete a notification', async () => {
      const notification = {
        ...mockNotification,
        userId: { toString: () => mockUserId },
      };
      mockNotificationModel.findById.mockReturnValue({
        exec: jest.fn().mockResolvedValue(notification),
      });
      mockNotificationModel.findByIdAndDelete.mockReturnValue({
        exec: jest.fn().mockResolvedValue({}),
      });

      await service.deleteNotification(mockNotifId, mockUserId);
      expect(mockNotificationModel.findByIdAndDelete).toHaveBeenCalledWith(mockNotifId);
    });

    it('should throw NotFoundException if notification not found', async () => {
      mockNotificationModel.findById.mockReturnValue({
        exec: jest.fn().mockResolvedValue(null),
      });

      await expect(service.deleteNotification(mockNotifId, mockUserId)).rejects.toThrow(NotFoundException);
    });

    it('should throw ForbiddenException if not owner', async () => {
      const otherUserId = new Types.ObjectId().toHexString();
      const notification = {
        ...mockNotification,
        userId: { toString: () => otherUserId },
      };
      mockNotificationModel.findById.mockReturnValue({
        exec: jest.fn().mockResolvedValue(notification),
      });

      await expect(service.deleteNotification(mockNotifId, mockUserId)).rejects.toThrow(ForbiddenException);
    });
  });

  describe('getNotificationById', () => {
    it('should return notification by ID', async () => {
      const notification = {
        ...mockNotification,
        userId: { toString: () => mockUserId },
      };
      mockNotificationModel.findById.mockReturnValue({
        exec: jest.fn().mockResolvedValue(notification),
      });

      const result = await service.getNotificationById(mockNotifId, mockUserId);
      expect(result).toBeDefined();
    });

    it('should throw NotFoundException if not found', async () => {
      mockNotificationModel.findById.mockReturnValue({
        exec: jest.fn().mockResolvedValue(null),
      });

      await expect(service.getNotificationById(mockNotifId, mockUserId)).rejects.toThrow(NotFoundException);
    });

    it('should throw ForbiddenException if not owner', async () => {
      const otherUserId = new Types.ObjectId().toHexString();
      const notification = {
        ...mockNotification,
        userId: { toString: () => otherUserId },
      };
      mockNotificationModel.findById.mockReturnValue({
        exec: jest.fn().mockResolvedValue(notification),
      });

      await expect(service.getNotificationById(mockNotifId, mockUserId)).rejects.toThrow(ForbiddenException);
    });
  });

  describe('getTotalCount', () => {
    it('should return total notification count', async () => {
      mockNotificationModel.countDocuments.mockReturnValue({
        exec: jest.fn().mockResolvedValue(15),
      });

      const result = await service.getTotalCount(mockUserId);
      expect(result).toBe(15);
    });
  });

  describe('cleanupOldNotifications', () => {
    it('should delete old read notifications', async () => {
      mockNotificationModel.deleteMany.mockReturnValue({
        exec: jest.fn().mockResolvedValue({ deletedCount: 10 }),
      });

      const result = await service.cleanupOldNotifications(30);
      expect(result.deletedCount).toBe(10);
    });

    it('should use default 30 days', async () => {
      mockNotificationModel.deleteMany.mockReturnValue({
        exec: jest.fn().mockResolvedValue({ deletedCount: 0 }),
      });

      const result = await service.cleanupOldNotifications();
      expect(result.deletedCount).toBe(0);
    });
  });
});
