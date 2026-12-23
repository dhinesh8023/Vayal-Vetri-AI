import React from 'react';
import { Stack } from 'expo-router';
import { COLORS } from '../../src/theme/colors';

export default function AuthGroupLayout() {
  return (
    <Stack
      screenOptions={{
        headerStyle: { backgroundColor: COLORS.surface },
        headerTintColor: COLORS.primaryDark,
        headerTitleStyle: { fontWeight: '700' },
      }}
    >
      <Stack.Screen name="onboarding" options={{ headerShown: false }} />
      <Stack.Screen name="login" options={{ title: 'Sign In' }} />
      <Stack.Screen name="register" options={{ title: 'Register' }} />
    </Stack>
  );
}
