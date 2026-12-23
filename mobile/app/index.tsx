import React from 'react';
import { Redirect } from 'expo-router';
import { useAuth } from '../src/context/AuthContext';
import { LoadingView } from '../src/components/ui/StateViews';

export default function EntryIndex() {
  const { loading, onboarded, user } = useAuth();

  if (loading) {
    return <LoadingView message="Starting VayalVetri AI..." />;
  }

  if (!onboarded && !user) {
    return <Redirect href="/(auth)/onboarding" />;
  }

  return <Redirect href="/(tabs)" />;
}
