'use client';

import { useEffect } from 'react';
import { useSession } from 'next-auth/react';
import { setAccessToken } from '@/core/http/client';

export function AuthTokensBridge() {
  const { data: session } = useSession();

  useEffect(() => {
    const token = (session as any)?.accessToken ?? null;
    setAccessToken(token);
  }, [session]);

  return null;
}
