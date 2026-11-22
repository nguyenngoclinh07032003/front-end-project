import { io, Socket } from 'socket.io-client';
import { tokenStore } from '@/auth/services/token-store';

export function getApiOrigin(): string {
  const url = import.meta.env.VITE_API_URL || '';
  try {
    const parsed = new URL(url);
    return parsed.origin;
  } catch {
    return window.location.origin;
  }
}

let socketInstance: Socket | null = null;

export const socketService = {
  getSocket(): Socket | null {
    return socketInstance;
  },

  connect(tokenOverride?: string): Socket | null {
    const token = tokenOverride || tokenStore.getAccessToken();
    if (!token) {
      this.disconnect();
      return null;
    }

    if (socketInstance) {
      const currentAuth = socketInstance.auth as { token?: string } | undefined;
      if (socketInstance.connected && currentAuth?.token === token) {
        return socketInstance;
      }
      socketInstance.disconnect();
      socketInstance = null;
    }

    const origin = getApiOrigin();
    socketInstance = io(origin, {
      path: '/api/socket.io',
      auth: { token },
      transports: ['websocket', 'polling'],
      reconnection: true,
      reconnectionAttempts: 10,
      reconnectionDelay: 2000,
    });

    socketInstance.on('connect_error', (err) => {
      console.warn('[Socket.IO] Connection error:', err.message);
    });

    return socketInstance;
  },

  reconnectWithToken(newToken: string) {
    if (socketInstance) {
      socketInstance.auth = { token: newToken };
      socketInstance.disconnect().connect();
    } else {
      this.connect(newToken);
    }
  },

  disconnect() {
    if (socketInstance) {
      socketInstance.disconnect();
      socketInstance = null;
    }
  },
};
