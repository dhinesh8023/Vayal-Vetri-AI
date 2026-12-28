import { Platform } from 'react-native';
import { tokenStorage } from './tokenStorage';

export const API_BASE_URL =
  process.env.EXPO_PUBLIC_API_URL || 'https://vayal-vetri-ai.vercel.app';

export class MobileApiError extends Error {
  status: number;
  code: string;

  constructor(message: string, status: number, code = 'API_ERROR') {
    super(message);
    this.name = 'MobileApiError';
    this.status = status;
    this.code = code;
  }
}

let unauthorizedListener: (() => void) | null = null;

export function setUnauthorizedListener(cb: (() => void) | null) {
  unauthorizedListener = cb;
}

/**
 * Shared mobile REST client targeting /api/v1/* (with legacy /api/* helpers preserved)
 * using SecureStore JWT tokens and automatic refresh-token rotation.
 */
export async function apiRequest<T = any>(
  path: string,
  options: {
    method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
    body?: unknown;
    skipAuth?: boolean;
    isFormData?: boolean;
  } = {},
  _retried = false
): Promise<T> {
  const { method = 'GET', body, skipAuth = false, isFormData = false } = options;
  const token = skipAuth ? null : await tokenStorage.getAccessToken();

  const headers: Record<string, string> = {
    'X-Client-Platform': `mobile-${Platform.OS}`,
    'X-App-Version': '1.0.0',
  };

  if (!isFormData && body !== undefined) {
    headers['Content-Type'] = 'application/json';
  }
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const url = `${API_BASE_URL.replace(/\/$/, '')}${path.startsWith('/') ? path : `/${path}`}`;
  const response = await fetch(url, {
    method,
    headers,
    body: isFormData
      ? (body as FormData)
      : body !== undefined
      ? JSON.stringify(body)
      : undefined,
  });

  let json: any = null;
  try {
    json = await response.json();
  } catch {
    json = null;
  }

  if (response.status === 401 && !_retried && !skipAuth) {
    const refreshToken = await tokenStorage.getRefreshToken();
    if (refreshToken) {
      try {
        const refreshed = await apiRequest<{
          data: { token: string; refreshToken: string };
        }>(
          '/api/v1/auth/refresh',
          { method: 'POST', body: { refreshToken }, skipAuth: true },
          true
        );
        if (refreshed?.data?.token) {
          await tokenStorage.saveTokens(refreshed.data.token, refreshed.data.refreshToken);
          return apiRequest<T>(path, options, true);
        }
      } catch {
        await tokenStorage.clearTokens();
        if (unauthorizedListener) unauthorizedListener();
      }
    }
  }

  if (!response.ok) {
    if (response.status === 401 && !skipAuth) {
      await tokenStorage.clearTokens();
      if (unauthorizedListener) unauthorizedListener();
    }
    const msg = json?.error?.message || json?.error || `Request failed (${response.status})`;
    const code = json?.error?.code || 'API_ERROR';
    throw new MobileApiError(msg, response.status, code);
  }

  return json as T;
}

export const mobileApi = {
  health: () => apiRequest('/api/v1/health', { skipAuth: true }),
  auth: {
    register: (payload: Record<string, unknown>) =>
      apiRequest('/api/v1/auth/register', { method: 'POST', body: payload, skipAuth: true }),
    login: (identifier: string, password: string) =>
      apiRequest('/api/v1/auth/login', {
        method: 'POST',
        body: { identifier, password },
        skipAuth: true,
      }),
    logout: async () => {
      const refreshToken = await tokenStorage.getRefreshToken();
      return apiRequest('/api/v1/auth/logout', { method: 'POST', body: { refreshToken } });
    },
    me: () => apiRequest('/api/v1/auth/me'),
  },
  farmer: {
    dashboard: () => apiRequest('/api/farmer/dashboard'),
  },
  profiles: {
    getMe: () => apiRequest('/api/v1/profiles/me'),
    updateFarmer: (payload: Record<string, unknown>) =>
      apiRequest('/api/v1/profiles/farmer', { method: 'PUT', body: payload }),
    updateBuyer: (payload: Record<string, unknown>) =>
      apiRequest('/api/v1/profiles/buyer', { method: 'PUT', body: payload }),
  },
  farms: {
    list: () => apiRequest('/api/v1/farms'),
    create: (payload: Record<string, unknown>) =>
      apiRequest('/api/v1/farms', { method: 'POST', body: payload }),
    remove: (id: number) => apiRequest(`/api/v1/farms/${id}`, { method: 'DELETE' }),
  },
  mandi: {
    crops: () => apiRequest('/api/mandi/crops', { skipAuth: true }),
    markets: () => apiRequest('/api/mandi/markets', { skipAuth: true }),
    prices: (query = '') =>
      apiRequest(`/api/mandi/prices${query ? `?${query}` : ''}`, { skipAuth: true }),
  },
  netReturn: {
    calculate: (payload: Record<string, unknown>) =>
      apiRequest('/api/v1/net-return/calculate', {
        method: 'POST',
        body: payload,
        skipAuth: true,
      }),
    transportEstimate: (payload: Record<string, unknown>) =>
      apiRequest('/api/v1/market-intelligence/transport-estimate', {
        method: 'POST',
        body: payload,
        skipAuth: true,
      }),
    demand: (cropId: number, marketId: number, horizonDays = 7) =>
      apiRequest(
        `/api/v1/market-intelligence/demand?cropId=${cropId}&marketId=${marketId}&horizonDays=${horizonDays}`,
        { skipAuth: true }
      ),
  },
  marketplace: {
    listings: (query = '') =>
      apiRequest(`/api/v1/marketplace/listings${query ? `?${query}` : ''}`),
    createListing: (payload: Record<string, unknown>) =>
      apiRequest('/api/v1/marketplace/listings', { method: 'POST', body: payload }),
    enquiries: () => apiRequest('/api/v1/marketplace/enquiries'),
    sendEnquiry: (listingId: number, payload: Record<string, unknown>) =>
      apiRequest(`/api/v1/marketplace/listings/${listingId}/enquiries`, {
        method: 'POST',
        body: payload,
      }),
  },
  orders: {
    list: () => apiRequest('/api/v1/orders'),
    create: (payload: Record<string, unknown>) =>
      apiRequest('/api/v1/orders', { method: 'POST', body: payload }),
    updateStatus: (orderId: number, status: string, note?: string) =>
      apiRequest(`/api/v1/orders/${orderId}/status`, {
        method: 'PATCH',
        body: { status, note },
      }),
    earnings: () => apiRequest('/api/v1/orders/earnings/me'),
    review: (orderId: number, rating: number, comment: string) =>
      apiRequest(`/api/v1/orders/${orderId}/review`, {
        method: 'POST',
        body: { rating, comment },
      }),
  },
  notifications: {
    list: () => apiRequest('/api/v1/notifications'),
    markAllRead: () => apiRequest('/api/v1/notifications/read-all', { method: 'PATCH' }),
    markRead: (id: number) => apiRequest(`/api/v1/notifications/${id}/read`, { method: 'PATCH' }),
  },
  assistant: {
    ask: (message: string, language: 'en' | 'ta') =>
      apiRequest('/api/assistant/ask', {
        method: 'POST',
        body: { message, language },
        skipAuth: true,
      }),
  },
  smartFarming: {
    detectDisease: (formData: FormData) =>
      apiRequest('/api/v1/smart-farming/disease-detect', {
        method: 'POST',
        body: formData,
        isFormData: true,
      }),
    recommendCrop: (payload: Record<string, unknown>) =>
      apiRequest('/api/v1/smart-farming/crop-recommend', {
        method: 'POST',
        body: payload,
      }),
  },
};
