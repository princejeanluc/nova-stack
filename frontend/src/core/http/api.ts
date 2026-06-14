import client from './client';

export const api = {
  get<T>(url: string, params?: Record<string, any>) {
    return client.get<T>(url, { params }).then((r) => r.data);
  },
  post<T>(url: string, data?: unknown) {
    return client.post<T>(url, data).then((r) => r.data);
  },
  put<T>(url: string, data?: unknown) {
    return client.put<T>(url, data).then((r) => r.data);
  },
  patch<T>(url: string, data?: unknown) {
    return client.patch<T>(url, data).then((r) => r.data);
  },
  delete<T>(url: string) {
    return client.delete<T>(url).then((r) => r.data);
  },
  upload<T>(url: string, formData: FormData) {
    return client.post<T>(url, formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    }).then((r) => r.data);
  },
};
