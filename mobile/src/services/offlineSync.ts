import AsyncStorage from '@react-native-async-storage/async-storage';

const CACHE_KEY = 'vv_mobile_farmer_cache_v1';
const QUEUE_KEY = 'vv_mobile_farmer_queue_v1';

export interface OfflineQueue {
  expenses: Array<Record<string, unknown>>;
  harvests: Array<Record<string, unknown>>;
  incomes: Array<Record<string, unknown>>;
}

export async function loadMobileOfflineCache(): Promise<Record<string, unknown>> {
  const raw = await AsyncStorage.getItem(CACHE_KEY);
  return raw ? JSON.parse(raw) : { expenses: [], harvests: [], incomes: [], schemes: [] };
}

export async function saveMobileOfflineCache(partial: Record<string, unknown>): Promise<void> {
  const prev = await loadMobileOfflineCache();
  await AsyncStorage.setItem(
    CACHE_KEY,
    JSON.stringify({ ...prev, ...partial, updatedAt: new Date().toISOString() })
  );
}

export async function loadMobileSyncQueue(): Promise<OfflineQueue> {
  const raw = await AsyncStorage.getItem(QUEUE_KEY);
  return raw ? JSON.parse(raw) : { expenses: [], harvests: [], incomes: [] };
}

export async function queueMobileMutation(
  bucket: keyof OfflineQueue,
  record: Record<string, unknown>
): Promise<OfflineQueue> {
  const queue = await loadMobileSyncQueue();
  queue[bucket] = [
    ...queue[bucket],
    {
      ...record,
      clientId: record.clientId || `${bucket}-${Date.now()}`,
      clientUpdatedAt: record.clientUpdatedAt || new Date().toISOString(),
    },
  ];
  await AsyncStorage.setItem(QUEUE_KEY, JSON.stringify(queue));
  return queue;
}

export async function clearMobileSyncQueue(): Promise<void> {
  await AsyncStorage.setItem(
    QUEUE_KEY,
    JSON.stringify({ expenses: [], harvests: [], incomes: [] })
  );
}
