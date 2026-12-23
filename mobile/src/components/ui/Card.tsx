import React from 'react';
import { View, Text, StyleSheet, ViewStyle } from 'react-native';
import { COLORS } from '../../theme/colors';

export function Card({
  children,
  style,
}: {
  children: React.ReactNode;
  style?: ViewStyle;
}) {
  return <View style={[styles.card, style]}>{children}</View>;
}

export function Badge({
  label,
  tone = 'green',
}: {
  label: string;
  tone?: 'green' | 'amber' | 'neutral';
}) {
  const bg =
    tone === 'amber'
      ? COLORS.harvestTint
      : tone === 'neutral'
      ? '#f5f5f4'
      : COLORS.primaryTint;
  const textColor =
    tone === 'amber'
      ? COLORS.harvest
      : tone === 'neutral'
      ? COLORS.textSecondary
      : COLORS.primaryDark;

  return (
    <View style={[styles.badge, { backgroundColor: bg }]}>
      <Text style={[styles.badgeText, { color: textColor }]}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: COLORS.surface,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 16,
    marginBottom: 12,
  },
  badge: {
    alignSelf: 'flex-start',
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  badgeText: {
    fontSize: 12,
    fontWeight: '600',
  },
});
