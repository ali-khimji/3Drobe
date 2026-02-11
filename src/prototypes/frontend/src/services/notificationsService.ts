import { apiRequest, ApiResult, PaginationMeta } from './apiService';

export type NotificationType = 'new_order' | 'order_update' | 'scan_complete' | 'reminder' | 'system';

export interface NotificationData {
  orderId?: string;
  scanId?: string;
  tailorId?: string;
  suitId?: string;
  metadata?: Record<string, any>;
}

export interface NotificationItem {
  _id: string;
  type: NotificationType;
  title: string;
  message: string;
  data?: NotificationData;
  read: boolean;
  readAt?: string;
  sent?: boolean;
  sentAt?: string;
  createdAt: string;
  updatedAt: string;
}

export interface NotificationsResponse {
  notifications: NotificationItem[];
  pagination: PaginationMeta;
}

export const notificationsService = {
  async getNotifications(params?: {
    unreadOnly?: boolean;
    page?: number;
    limit?: number;
  }): Promise<ApiResult<NotificationsResponse>> {
    const query = new URLSearchParams();
    if (params?.unreadOnly) query.append('unreadOnly', 'true');
    if (params?.page) query.append('page', params.page.toString());
    if (params?.limit) query.append('limit', params.limit.toString());
    const qs = query.toString();
    return apiRequest<NotificationsResponse>(`/notifications${qs ? `?${qs}` : ''}`);
  },

  async getUnreadCount(): Promise<ApiResult<{ unreadCount: number }>> {
    return apiRequest<{ unreadCount: number }>(`/notifications/unread-count`);
  },

  async markAllRead(): Promise<ApiResult<{ message: string; modifiedCount: number }>> {
    return apiRequest<{ message: string; modifiedCount: number }>(`/notifications/read-all`, {
      method: 'PATCH',
    });
  },

  async markRead(id: string): Promise<ApiResult<NotificationItem>> {
    return apiRequest<NotificationItem>(`/notifications/${id}/read`, {
      method: 'PATCH',
    });
  },

  async deleteNotification(id: string): Promise<ApiResult<{ message: string }>> {
    return apiRequest<{ message: string }>(`/notifications/${id}`, {
      method: 'DELETE',
    });
  },
};
