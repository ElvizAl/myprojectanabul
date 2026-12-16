export type AuthSession = {
  accessToken: string;
  tokenType: "Bearer";
  expiresIn: number;
};

const LEGACY_TOKENS_KEY = "anabulcare.auth.tokens";
const authClearedListeners = new Set<() => void>();

let accessToken: string | null = null;

try {
  if (typeof window !== "undefined") {
    window.localStorage.removeItem(LEGACY_TOKENS_KEY);
  }
} catch {
  // Ignore storage access restrictions.
}

export function getAccessToken(): string | null {
  return accessToken;
}

export function setAccessToken(nextToken: string | null) {
  accessToken = nextToken;
}

export function clearAccessToken() {
  accessToken = null;
}

export function onAuthCleared(listener: () => void) {
  authClearedListeners.add(listener);
  return () => {
    authClearedListeners.delete(listener);
  };
}

export function emitAuthCleared() {
  for (const listener of authClearedListeners) {
    listener();
  }
}
