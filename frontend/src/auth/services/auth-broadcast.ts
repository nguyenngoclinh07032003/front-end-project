/**
 * Cross-tab auth coordination.
 *
 * Tabs share one HttpOnly refresh cookie, so only one tab at a time may call
 * POST /auth/refresh (Web Locks), and the tab that refreshed shares the new
 * access token with other tabs through a BroadcastChannel. The access token
 * still lives only in each tab's memory (see token-store.ts); nothing is
 * written to localStorage/sessionStorage.
 */

export const AUTH_REFRESH_LOCK = 'hrmss-auth-refresh';
const AUTH_CHANNEL_NAME = 'hrmss-auth';

export type AuthBroadcastMessage =
  | {
      type: 'refreshed';
      accessToken: string;
      /** Lifetime in seconds at `issuedAt`. */
      expiresIn: number | undefined;
      /** Epoch ms when the token was obtained. */
      issuedAt: number;
    }
  | { type: 'logout' };

export interface SharedToken {
  accessToken: string;
  expiresIn: number | undefined;
  issuedAt: number;
}

type Listener = (message: AuthBroadcastMessage) => void;

let channel: BroadcastChannel | null = null;
const listeners = new Set<Listener>();
let lastSharedToken: SharedToken | null = null;

function getChannel(): BroadcastChannel | null {
  if (channel) return channel;
  if (typeof window === 'undefined' || typeof BroadcastChannel === 'undefined') {
    return null;
  }
  try {
    channel = new BroadcastChannel(AUTH_CHANNEL_NAME);
    channel.onmessage = (event: MessageEvent<AuthBroadcastMessage>) => {
      const message = event.data;
      if (!message || typeof message !== 'object') return;
      if (message.type === 'refreshed') {
        if (typeof message.accessToken !== 'string') return;
        lastSharedToken = {
          accessToken: message.accessToken,
          expiresIn: message.expiresIn,
          issuedAt: message.issuedAt,
        };
      } else if (message.type === 'logout') {
        lastSharedToken = null;
      }
      listeners.forEach((listener) => listener(message));
    };
  } catch {
    channel = null;
  }
  return channel;
}

export const authBroadcast = {
  /** Start listening (idempotent). */
  init(): void {
    getChannel();
  },

  subscribe(listener: Listener): () => void {
    getChannel();
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  },

  publishRefreshed(token: SharedToken): void {
    lastSharedToken = token;
    try {
      getChannel()?.postMessage({ type: 'refreshed', ...token });
    } catch {
      // Ignore: other tabs will refresh on their own.
    }
  },

  publishLogout(): void {
    lastSharedToken = null;
    try {
      getChannel()?.postMessage({ type: 'logout' });
    } catch {
      // Ignore
    }
  },

  /** Most recent token refreshed by any tab (including this one). */
  getLastSharedToken(): SharedToken | null {
    return lastSharedToken;
  },
};

/** Remaining lifetime (seconds) of a shared token, accounting for elapsed time. */
export function remainingExpiresIn(token: SharedToken): number | undefined {
  if (token.expiresIn === undefined) return undefined;
  const elapsed = (Date.now() - token.issuedAt) / 1000;
  return Math.max(0, Math.floor(token.expiresIn - elapsed));
}

/**
 * Run `fn` holding the cross-tab refresh lock. Falls back to running directly
 * when the Web Locks API is unavailable (callers keep their in-tab single-flight).
 */
export async function withRefreshLock<T>(fn: () => Promise<T>): Promise<T> {
  const locks =
    typeof navigator !== 'undefined'
      ? (navigator as Navigator & { locks?: LockManager }).locks
      : undefined;
  if (!locks || typeof locks.request !== 'function') {
    return fn();
  }
  return locks.request(AUTH_REFRESH_LOCK, { mode: 'exclusive' }, async () => {
    // Let any queued BroadcastChannel message from the previous lock holder
    // be delivered before deciding whether a refresh is still needed.
    await new Promise((resolve) => setTimeout(resolve, 0));
    return fn();
  }) as Promise<T>;
}
