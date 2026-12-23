import React, { useState } from 'react';
import { View, Text, StyleSheet, SafeAreaView, TouchableOpacity } from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useLanguage } from '../../src/context/LanguageContext';
import { useAuth } from '../../src/context/AuthContext';
import { Button } from '../../src/components/ui/Button';
import { COLORS } from '../../src/theme/colors';

const SLIDE_ICONS = ['bar-chart-outline', 'calculator-outline', 'chatbubbles-outline'] as const;

export default function OnboardingScreen() {
  const { t, toggleLanguage } = useLanguage();
  const { completeOnboarding } = useAuth();
  const router = useRouter();
  const [step, setStep] = useState(0);

  const slide = t.onboarding[step];
  const isLast = step === t.onboarding.length - 1;

  const finishTo = async (path: '/(auth)/login' | '/(tabs)') => {
    await completeOnboarding();
    router.replace(path);
  };

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.topRow}>
        <TouchableOpacity onPress={toggleLanguage} style={styles.langPill}>
          <Ionicons name="globe-outline" size={16} color={COLORS.primaryDark} />
          <Text style={styles.langText}>{t.languageLabel}</Text>
        </TouchableOpacity>
        <TouchableOpacity onPress={() => finishTo('/(tabs)')}>
          <Text style={styles.skipText}>{t.skip}</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.center}>
        <View style={styles.iconCircle}>
          <Ionicons name={SLIDE_ICONS[step]} size={56} color={COLORS.primary} />
        </View>
        <Text style={styles.brand}>{t.brand}</Text>
        <Text style={styles.title}>{slide.title}</Text>
        <Text style={styles.subtitle}>{slide.subtitle}</Text>

        <View style={styles.dots}>
          {t.onboarding.map((_, i) => (
            <View key={i} style={[styles.dot, i === step && styles.dotActive]} />
          ))}
        </View>
      </View>

      <View style={styles.bottom}>
        {isLast ? (
          <>
            <Button title={t.getStarted} onPress={() => finishTo('/(auth)/login')} />
            <Button
              title={t.continueAsGuest}
              variant="outline"
              onPress={() => finishTo('/(tabs)')}
              style={{ marginTop: 10 }}
            />
          </>
        ) : (
          <Button title={t.next} onPress={() => setStep((s) => s + 1)} />
        )}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: COLORS.background,
    paddingHorizontal: 24,
    paddingVertical: 16,
  },
  topRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: 12,
  },
  langPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderWidth: 1,
    borderColor: COLORS.primaryBorder,
    backgroundColor: COLORS.primaryTint,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 999,
  },
  langText: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.primaryDark,
  },
  skipText: {
    fontSize: 15,
    fontWeight: '600',
    color: COLORS.textSecondary,
    padding: 8,
  },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconCircle: {
    width: 112,
    height: 112,
    borderRadius: 56,
    backgroundColor: COLORS.primaryTint,
    borderWidth: 1,
    borderColor: COLORS.primaryBorder,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 24,
  },
  brand: {
    fontSize: 14,
    fontWeight: '800',
    color: COLORS.primary,
    textTransform: 'uppercase',
    letterSpacing: 1,
    marginBottom: 8,
  },
  title: {
    fontSize: 26,
    fontWeight: '800',
    color: COLORS.textPrimary,
    textAlign: 'center',
    marginBottom: 12,
  },
  subtitle: {
    fontSize: 15,
    lineHeight: 22,
    color: COLORS.textSecondary,
    textAlign: 'center',
    maxWidth: 320,
  },
  dots: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 28,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: COLORS.border,
  },
  dotActive: {
    width: 24,
    backgroundColor: COLORS.primary,
  },
  bottom: {
    paddingBottom: 20,
  },
});
