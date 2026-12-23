import { Platform } from 'react-native';
import * as SecureStore from 'expo-secure-store';
import AsyncStorage from '@react-native-async-storage/async-storage';

const ACCESS_KEY = 'vv_access_token';
const REFRESH_KEY = 'vv_refresh_token';
const ONBOARDED_KEY = 'vv_onboarded';
const LANG_KEY = 'vv_language';

async function setSecureItem(key: string, value: string): Promise<void> {
  if (Platform.OS === 'web') {
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(key, value);
    }
    return;
  }
  await SecureStore.setItemAsync(key, value);
}

async function getSecureItem(key: string): Promise<string | null> {
  if (Platform.OS === 'web') {
    if (typeof localStorage !== 'undefined') {
      return localStorage.getItem(key);
    }
    return null;
  }
  return SecureStore.getItemAsync(key);
}

async function deleteSecureItem(key: string): Promise<void> {
  if (Platform.OS === 'web') {
    if (typeof localStorage !== 'undefined') {
      localStorage.removeItem(key);
    }
    return;
  }
  await SecureStore.deleteItemAsync(key);
}

export const tokenStorage = {
  async saveTokens(accessToken: string, refreshToken?: string): Promise<void> {
    await setSecureItem(ACCESS_KEY, accessToken);
    if (refreshToken) {
      await setSecureItem(REFRESH_KEY, refreshToken);
    }
  },
  async getAccessToken(): Promise<string | null> {
    return getSecureItem(ACCESS_KEY);
  },
  async getRefreshToken(): Promise<string | null> {
    return getSecureItem(REFRESH_KEY);
  },
  async clearTokens(): Promise<void> {
    await deleteSecureItem(ACCESS_KEY);
    await deleteSecureItem(REFRESH_KEY);
  },
  async setOnboarded(value: boolean): Promise<void> {
    await AsyncStorage.setItem(ONBOARDED_KEY, value ? 'true' : 'false');
  },
  async isOnboarded(): Promise<boolean> {
    const val = await AsyncStorage.getItem(ONBOARDED_KEY);
    return val === 'true';
  },
  async setLanguage(lang: 'en' | 'ta'): Promise<void> {
    await AsyncStorage.setItem(LANG_KEY, lang);
  },
  async getLanguage(): Promise<'en' | 'ta'> {
    const val = await AsyncStorage.getItem(LANG_KEY);
    return val === 'ta' ? 'ta' : 'en';
  },
};
