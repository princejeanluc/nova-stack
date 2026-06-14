'use client';

import { useEffect } from 'react';
import { useSession } from 'next-auth/react';
import { toast } from 'sonner';
import { useSocket } from '@/shared/hooks/useSocket';

export function RealtimeSocketBridge() {
  const { status } = useSession();
  const socket = useSocket('/notifications');

  useEffect(() => {
    if (status !== 'authenticated' || !socket) return;

    socket.on('notification', (data: { title: string; message: string; type?: string }) => {
      const toastFn = data.type === 'ERROR' ? toast.error
        : data.type === 'WARNING' ? toast.warning
        : data.type === 'SUCCESS' ? toast.success
        : toast.info;
      toastFn(data.title, { description: data.message });
    });

    return () => {
      socket.off('notification');
    };
  }, [status, socket]);

  return null;
}
