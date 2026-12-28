/**
 * Offline-first cache and mutation queue for VayalVetri AI farmer records.
 * Stores snapshots and pending offline writes in localStorage and syncs them
 * safely via POST /api/v1/farmer-services/sync when connectivity returns.
 */
const CACHE_KEY = 'vv_farmer_services_cache_v1';
const QUEUE_KEY = 'vv_farmer_services_queue_v1';

export function makeClientId(prefix = 'rec') {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

export function loadOfflineCache() {
  try {
    const raw = localStorage.getItem(CACHE_KEY);
    return raw ? JSON.parse(raw) : { farms: [], expenses: [], harvests: [], incomes: [], schemes: [], updatedAt: null };
  } catch {
    return { farms: [], expenses: [], harvests: [], incomes: [], schemes: [], updatedAt: null };
  }
}

export function saveOfflineCache(partial) {
  try {
    const current = loadOfflineCache();
    const next = { ...current, ...partial, updatedAt: new Date().toISOString() };
    localStorage.setItem(CACHE_KEY, JSON.stringify(next));
    return next;
  } catch {
    return null;
  }
}

export function loadSyncQueue() {
  try {
    const raw = localStorage.getItem(QUEUE_KEY);
    return raw ? JSON.parse(raw) : { expenses: [], harvests: [], incomes: [] };
  } catch {
    return { expenses: [], harvests: [], incomes: [] };
  }
}

export function saveSyncQueue(queue) {
  try {
    localStorage.setItem(QUEUE_KEY, JSON.stringify(queue));
  } catch {
    // Ignore storage quota errors
  }
}

export function queueOfflineMutation(bucket, record) {
  const queue = loadSyncQueue();
  const list = Array.isArray(queue[bucket]) ? queue[bucket] : [];
  const stamped = {
    ...record,
    clientId: record.clientId || makeClientId(bucket.slice(0, 3)),
    clientUpdatedAt: record.clientUpdatedAt || new Date().toISOString(),
  };
  queue[bucket] = [...list, stamped];
  saveSyncQueue(queue);
  return { queue, record: stamped };
}

export function getPendingCount(queue = loadSyncQueue()) {
  return (queue.expenses?.length || 0) + (queue.harvests?.length || 0) + (queue.incomes?.length || 0);
}

export function clearSyncQueue() {
  saveSyncQueue({ expenses: [], harvests: [], incomes: [] });
}
