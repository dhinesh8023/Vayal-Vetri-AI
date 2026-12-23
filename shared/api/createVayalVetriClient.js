/**
 * Shared API SDK factory for both VayalVetri Web (React) and Mobile (React Native / Expo).
 * Targets the standardized /api/v1 REST endpoints while handling bearer injection,
 * platform telemetry headers, refresh-token rotation, and normalized error handling.
 */
export class VayalVetriApiError extends Error {
  constructor(message, status, code = 'API_ERROR', details = null) {
    super(message);
    this.name = 'VayalVetriApiError';
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

export function createVayalVetriClient({
  baseUrl,
  getAccessToken,
  getRefreshToken,
  onTokensUpdated,
  onUnauthorized,
  clientPlatform = 'web',
  appVersion = '2.0.0',
  fetchImpl = fetch,
}) {
  const cleanBase = String(baseUrl || '').replace(/\/$/, '');

  async function request(path, options = {}, _retried = false) {
    const { method = 'GET', body, isFormData = false, skipAuth = false, headers = {} } = options;
    const token = !skipAuth && getAccessToken ? await getAccessToken() : null;

    const finalHeaders = {
      'X-Client-Platform': clientPlatform,
      'X-App-Version': appVersion,
      ...(!isFormData && body !== undefined ? { 'Content-Type': 'application/json' } : {}),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...headers,
    };

    const url = `${cleanBase}${path.startsWith('/') ? path : `/${path}`}`;
    const response = await fetchImpl(url, {
      method,
      headers: finalHeaders,
      body: isFormData ? body : body !== undefined ? JSON.stringify(body) : undefined,
    });

    let json = null;
    try {
      json = await response.json();
    } catch {
      json = null;
    }

    if (response.status === 401 && !_retried && !skipAuth && getRefreshToken) {
      const refreshToken = await getRefreshToken();
      if (refreshToken) {
        try {
          const refreshRes = await request(
            '/api/v1/auth/refresh',
            { method: 'POST', body: { refreshToken }, skipAuth: true },
            true
          );
          if (onTokensUpdated && refreshRes?.data) {
            await onTokensUpdated(refreshRes.data);
          }
          return request(path, options, true);
        } catch {
          if (onUnauthorized) await onUnauthorized();
        }
      }
    }

    if (!response.ok) {
      if (response.status === 401 && onUnauthorized && !skipAuth) {
        await onUnauthorized();
      }
      const errMsg = json?.error?.message || json?.error || `Request failed (${response.status})`;
      const errCode = json?.error?.code || 'API_ERROR';
      throw new VayalVetriApiError(errMsg, response.status, errCode, json?.error?.details || null);
    }

    return json;
  }

  return {
    request,
    health: () => request('/api/v1/health', { skipAuth: true }),
    auth: {
      register: (payload) =>
        request('/api/v1/auth/register', { method: 'POST', body: payload, skipAuth: true }),
      login: (identifier, password) =>
        request('/api/v1/auth/login', {
          method: 'POST',
          body: { identifier, password },
          skipAuth: true,
        }),
      refresh: (refreshToken) =>
        request('/api/v1/auth/refresh', {
          method: 'POST',
          body: { refreshToken },
          skipAuth: true,
        }),
      logout: (refreshToken) =>
        request('/api/v1/auth/logout', { method: 'POST', body: { refreshToken } }),
      me: () => request('/api/v1/auth/me'),
    },
    profiles: {
      getMe: () => request('/api/v1/profiles/me'),
      updateFarmer: (payload) =>
        request('/api/v1/profiles/farmer', { method: 'PUT', body: payload }),
      updateBuyer: (payload) =>
        request('/api/v1/profiles/buyer', { method: 'PUT', body: payload }),
    },
    farms: {
      list: () => request('/api/v1/farms'),
      get: (id) => request(`/api/v1/farms/${id}`),
      create: (payload) => request('/api/v1/farms', { method: 'POST', body: payload }),
      update: (id, payload) => request(`/api/v1/farms/${id}`, { method: 'PUT', body: payload }),
      remove: (id) => request(`/api/v1/farms/${id}`, { method: 'DELETE' }),
      listCrops: (farmId) => request(`/api/v1/farms/${farmId}/crops`),
      addCrop: (farmId, payload) =>
        request(`/api/v1/farms/${farmId}/crops`, { method: 'POST', body: payload }),
      updateCrop: (cropCycleId, payload) =>
        request(`/api/v1/farms/crops/${cropCycleId}`, { method: 'PATCH', body: payload }),
      removeCrop: (cropCycleId) =>
        request(`/api/v1/farms/crops/${cropCycleId}`, { method: 'DELETE' }),
    },
    crops: {
      list: (category) =>
        request(`/api/v1/crops${category ? `?category=${encodeURIComponent(category)}` : ''}`, {
          skipAuth: true,
        }),
      get: (id) => request(`/api/v1/crops/${id}`, { skipAuth: true }),
    },
    marketplace: {
      listListings: (query = '') =>
        request(`/api/v1/marketplace/listings${query ? `?${query}` : ''}`),
      getListing: (id) => request(`/api/v1/marketplace/listings/${id}`),
      createListing: (payload) =>
        request('/api/v1/marketplace/listings', { method: 'POST', body: payload }),
      updateListing: (id, payload) =>
        request(`/api/v1/marketplace/listings/${id}`, { method: 'PUT', body: payload }),
      deleteListing: (id) =>
        request(`/api/v1/marketplace/listings/${id}`, { method: 'DELETE' }),
      sendEnquiry: (listingId, payload) =>
        request(`/api/v1/marketplace/listings/${listingId}/enquiries`, {
          method: 'POST',
          body: payload,
        }),
      listEnquiries: () => request('/api/v1/marketplace/enquiries'),
      updateEnquiryStatus: (id, status) =>
        request(`/api/v1/marketplace/enquiries/${id}/status`, {
          method: 'PATCH',
          body: { status },
        }),
    },
    notifications: {
      list: (unreadOnly = false) =>
        request(`/api/v1/notifications${unreadOnly ? '?unreadOnly=true' : ''}`),
      markRead: (id) => request(`/api/v1/notifications/${id}/read`, { method: 'PATCH' }),
      markAllRead: () => request('/api/v1/notifications/read-all', { method: 'PATCH' }),
      remove: (id) => request(`/api/v1/notifications/${id}`, { method: 'DELETE' }),
    },
    uploads: {
      uploadFile: (formData) =>
        request('/api/v1/uploads', { method: 'POST', body: formData, isFormData: true }),
      getRecord: (id) => request(`/api/v1/uploads/${id}`),
    },
    intelligence: {
      markets: () => request('/api/v1/markets', { skipAuth: true }),
      forecast: (cropId, marketId, horizonDays = 7) =>
        request(
          `/api/v1/forecast?cropId=${cropId}&marketId=${marketId}&horizonDays=${horizonDays}`,
          { skipAuth: true }
        ),
      calculateNetReturn: (payload) =>
        request('/api/v1/net-return/calculate', {
          method: 'POST',
          body: payload,
          skipAuth: true,
        }),
    },
  };
}
