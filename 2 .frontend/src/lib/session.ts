import type { AxiosError, AxiosInstance, InternalAxiosRequestConfig } from 'axios';

export const SESSION_EXPIRED_MESSAGE = 'Su sesión ha expirado por inactividad';

const SESSION_KEYS = [
  'auth_token',
  'refresh_token',
  'user_id',
  'user_email',
  'user_rol',
  'user_nombre',
  'user_apellido',
];

const EXPIRATION_EVENT = 'freeflow:session-expired';
const REFRESH_EVENT = 'freeflow:session-refreshed';
const LOGIN_PATH = '/login';

type JwtPayload = {
  exp?: number;
  [key: string]: unknown;
};

let expirationInProgress = false;
let refreshPromise: Promise<string | null> | null = null;

function decodeBase64Url(value: string) {
  const normalized = value.replace(/-/g, '+').replace(/_/g, '/');
  const padded = normalized.padEnd(normalized.length + ((4 - normalized.length % 4) % 4), '=');
  return atob(padded);
}

export function decodeJwtPayload(token: string | null): JwtPayload | null {
  if (!token) return null;
  const [, payload] = token.split('.');
  if (!payload) return null;

  try {
    return JSON.parse(decodeBase64Url(payload)) as JwtPayload;
  } catch {
    return null;
  }
}

export function getTokenExpirationMs(token: string | null) {
  const payload = decodeJwtPayload(token);
  return typeof payload?.exp === 'number' ? payload.exp * 1000 : null;
}

export function isTokenExpired(token: string | null, skewMs = 0) {
  if (!token) return true;
  const expiration = getTokenExpirationMs(token);
  if (!expiration) return false;
  return Date.now() + skewMs >= expiration;
}

export function clearSessionStorage() {
  SESSION_KEYS.forEach((key) => localStorage.removeItem(key));
}

export function markSessionExpired() {
  sessionStorage.setItem('session_expired_message', SESSION_EXPIRED_MESSAGE);
}

export function consumeSessionExpiredMessage() {
  const message = sessionStorage.getItem('session_expired_message');
  if (message) sessionStorage.removeItem('session_expired_message');
  return message;
}

export function getStoredToken() {
  return localStorage.getItem('auth_token');
}

export function getStoredRefreshToken() {
  return localStorage.getItem('refresh_token');
}

export function dispatchSessionExpired(message = SESSION_EXPIRED_MESSAGE) {
  window.dispatchEvent(new CustomEvent(EXPIRATION_EVENT, { detail: { message } }));
}

export function onSessionExpired(handler: (message: string) => void) {
  const listener = (event: Event) => {
    handler((event as CustomEvent<{ message?: string }>).detail?.message ?? SESSION_EXPIRED_MESSAGE);
  };
  window.addEventListener(EXPIRATION_EVENT, listener);
  return () => window.removeEventListener(EXPIRATION_EVENT, listener);
}

export function onSessionRefreshed(handler: () => void) {
  window.addEventListener(REFRESH_EVENT, handler);
  return () => window.removeEventListener(REFRESH_EVENT, handler);
}

export function expireSession(message = SESSION_EXPIRED_MESSAGE, redirect = true) {
  if (expirationInProgress) return;
  expirationInProgress = true;
  markSessionExpired();
  clearSessionStorage();
  dispatchSessionExpired(message);

  if (redirect && window.location.pathname !== LOGIN_PATH) {
    window.location.replace(LOGIN_PATH);
    return;
  }

  window.setTimeout(() => {
    expirationInProgress = false;
  }, 250);
}

async function refreshAccessToken(apiUrl: string) {
  const refreshToken = getStoredRefreshToken();
  if (!refreshToken || isTokenExpired(refreshToken, 5_000)) return null;

  if (!refreshPromise) {
    refreshPromise = fetch(`${apiUrl}/auth/refresh`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ refreshToken }),
    })
      .then(async (response) => {
        if (!response.ok) return null;
        const data = await response.json();
        const token = data?.token ?? data?.accessToken;
        if (!token) return null;

        localStorage.setItem('auth_token', token);
        if (data?.refreshToken) localStorage.setItem('refresh_token', data.refreshToken);
        window.dispatchEvent(new Event(REFRESH_EVENT));
        return token as string;
      })
      .catch(() => null)
      .finally(() => {
        refreshPromise = null;
      });
  }

  return refreshPromise;
}

function isAuthRequest(url?: string) {
  if (!url) return false;
  return url.includes('/auth/login') || url.includes('/auth/register') || url.includes('/auth/oauth') || url.includes('/auth/refresh');
}

export function installAxiosSessionInterceptors(axiosInstance: AxiosInstance, apiUrl: string) {
  axiosInstance.interceptors.request.use(async (config: InternalAxiosRequestConfig) => {
    if (isAuthRequest(config.url)) return config;

    const token = getStoredToken();
    if (!token) return config;

    if (isTokenExpired(token, 10_000)) {
      const refreshedToken = await refreshAccessToken(apiUrl);
      if (!refreshedToken) {
        expireSession();
        return Promise.reject(new Error(SESSION_EXPIRED_MESSAGE));
      }

      config.headers.Authorization = `Bearer ${refreshedToken}`;
      return config;
    }

    config.headers.Authorization = config.headers.Authorization ?? `Bearer ${token}`;
    return config;
  });

  axiosInstance.interceptors.response.use(
    (response) => response,
    async (error: AxiosError) => {
      const status = error.response?.status;
      const url = error.config?.url;

      if ((status === 401 || status === 403) && !isAuthRequest(url)) {
        expireSession();
      }

      return Promise.reject(error);
    }
  );
}
