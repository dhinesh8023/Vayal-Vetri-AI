import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { mobileApi, setUnauthorizedListener } from '../services/apiClient';
import { tokenStorage } from '../services/tokenStorage';

export interface MobileUser {
  id: number;
  role: 'farmer' | 'buyer' | 'admin';
  mobileNumber: string;
  email: string | null;
  preferredLanguage: 'en' | 'ta';
  farmerProfile?: {
    fullName: string;
    district: string;
    village: string;
    preferredCrops: string;
  } | null;
  buyerProfile?: {
    businessName: string;
    contactPerson: string;
    businessLocation: string;
    cropsPurchased: string;
  } | null;
}

interface AuthContextValue {
  user: MobileUser | null;
  loading: boolean;
  onboarded: boolean;
  completeOnboarding: () => Promise<void>;
  login: (identifier: string, password: string) => Promise<void>;
  register: (payload: Record<string, unknown>) => Promise<void>;
  logout: () => Promise<void>;
  refreshProfile: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<MobileUser | null>(null);
  const [loading, setLoading] = useState(true);
  const [onboarded, setOnboarded] = useState(false);

  const clearSession = useCallback(async () => {
    await tokenStorage.clearTokens();
    setUser(null);
  }, []);

  useEffect(() => {
    setUnauthorizedListener(() => {
      clearSession();
    });
    return () => setUnauthorizedListener(null);
  }, [clearSession]);

  const refreshProfile = useCallback(async () => {
    try {
      const res = await mobileApi.auth.me();
      if (res?.data?.user) {
        setUser(res.data.user);
      }
    } catch {
      await clearSession();
    }
  }, [clearSession]);

  useEffect(() => {
    (async () => {
      const [doneOnboarding, token] = await Promise.all([
        tokenStorage.isOnboarded(),
        tokenStorage.getAccessToken(),
      ]);
      setOnboarded(doneOnboarding);
      if (token) {
        await refreshProfile();
      }
      setLoading(false);
    })();
  }, [refreshProfile]);

  const completeOnboarding = async () => {
    await tokenStorage.setOnboarded(true);
    setOnboarded(true);
  };

  const login = async (identifier: string, password: string) => {
    const res = await mobileApi.auth.login(identifier, password);
    const { token, refreshToken, user: u } = res.data;
    await tokenStorage.saveTokens(token, refreshToken);
    setUser(u);
    await refreshProfile();
  };

  const register = async (payload: Record<string, unknown>) => {
    const res = await mobileApi.auth.register(payload);
    const { token, refreshToken, user: u } = res.data;
    await tokenStorage.saveTokens(token, refreshToken);
    setUser(u);
    await refreshProfile();
  };

  const logout = async () => {
    try {
      await mobileApi.auth.logout();
    } catch {
      // Proceed even if offline
    }
    await clearSession();
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        onboarded,
        completeOnboarding,
        login,
        register,
        logout,
        refreshProfile,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
