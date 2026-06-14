export interface User {
  id: string;
  email: string;
  name: string | null;
  avatarUrl: string | null;
  role: 'SUPER_ADMIN' | 'ADMIN' | 'USER';
  accountType: 'FREE' | 'PRO' | 'ENTERPRISE';
  emailVerified: boolean;
  createdAt: string;
}

export interface AuthTokens {
  access_token: string;
  refresh_token?: string;
}

export interface LoginPayload {
  email: string;
  password: string;
}

export interface RegisterPayload {
  email: string;
  password: string;
  name?: string;
}
