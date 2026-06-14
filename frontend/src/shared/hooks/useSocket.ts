'use client';

import { useEffect, useRef } from 'react';
import { io, Socket } from 'socket.io-client';
import { getAccessToken } from '@/core/http/client';

let socket: Socket | null = null;

export function useSocket(namespace = '/notifications') {
  const socketRef = useRef<Socket | null>(null);

  useEffect(() => {
    const token = getAccessToken();
    if (!token) return;

    if (!socket || !socket.connected) {
      socket = io(`${process.env.NEXT_PUBLIC_API_URL}${namespace}`, {
        auth: { token },
        transports: ['websocket'],
        reconnection: true,
        reconnectionDelay: 1000,
        reconnectionAttempts: 5,
      });
    }

    socketRef.current = socket;

    return () => {
      // Keep connection alive across components; only disconnect on full app unmount
    };
  }, [namespace]);

  return socketRef.current;
}

export function disconnectSocket() {
  socket?.disconnect();
  socket = null;
}
