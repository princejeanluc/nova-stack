import { api } from '@/core/http/api';
import type { PaginatedNotifications } from '../types';

export const notificationsApi = {
  getAll: (page = 1, limit = 20) =>
    api.get<PaginatedNotifications>('/api/v1/notifications', { page, limit }),

  getUnreadCount: () =>
    api.get<number>('/api/v1/notifications/unread-count'),

  markAsRead: (id: string) =>
    api.patch(`/api/v1/notifications/${id}/read`),

  markAllAsRead: () =>
    api.patch('/api/v1/notifications/read-all'),
};
