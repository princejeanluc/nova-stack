'use client';

import { useQuery } from '@tanstack/react-query';
import { useSession } from 'next-auth/react';
import { authApi } from '../api';

export function useCurrentUser() {
  const { data: session, status } = useSession();

  const { data: user, isLoading } = useQuery({
    queryKey: ['auth', 'me'],
    queryFn: () => authApi.me(),
    enabled: status === 'authenticated',
  });

  return {
    user,
    session,
    isLoading: status === 'loading' || isLoading,
    isAuthenticated: status === 'authenticated',
  };
}
