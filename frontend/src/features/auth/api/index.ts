import { api } from '@/core/http/api';
import type { User, AuthTokens, LoginPayload, RegisterPayload } from '../types';

export const authApi = {
  register: (data: RegisterPayload) =>
    api.post<AuthTokens & { user: User }>('/api/v1/auth/register', data),

  me: () => api.get<User>('/api/v1/auth/me'),

  changePassword: (data: { currentPassword: string; newPassword: string }) =>
    api.post<{ message: string }>('/api/v1/auth/change-password', data),

  logout: () => api.post('/api/v1/auth/logout'),
};
