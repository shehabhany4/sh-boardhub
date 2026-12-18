import { io, type Socket } from 'socket.io-client';
import { useAuthStore } from '@/store/authStore';
import { USE_POLLING } from '@/lib/realtime';

let socket: Socket | null = null;

export const getSocket = (): Socket => {
  if (!socket) {
    const url = import.meta.env.VITE_API_URL.replace(/\/api$/, '');
    socket = io(url, {
      autoConnect: !USE_POLLING, // في وضع Polling مفيش اتصال أصلاً
      auth: (cb) => cb({ token: useAuthStore.getState().token }),
    });
  }
  return socket;
};

export const disconnectSocket = () => {
  socket?.disconnect();
  socket = null;
};