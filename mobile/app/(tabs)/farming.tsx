import React, { useState, useEffect } from 'react';
import { ScrollView, View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useLanguage } from '../../src/context/LanguageContext';
import { mobileApi } from '../../src/services/apiClient';
import { Card, Badge } from '../../src/components/ui/Card';
import { COLORS } from '../../src/theme/colors';

const REFERENCE_NOTES: Record<string, string> = {
  Tomato: 'Drip irrigate every 5–7 days. Ideal harvest 65–80 days after transplanting.',
  Paddy: 'Maintain 2–5 cm thin film until grain dough stage. Harvest at 105–135 days.',
  Onion: 'Withhold irrigation 10 days before harvest to improve bulb storage life.',
  Turmeric: 'Mulch with green leaves; harvest at 8–9 months when leaves dry.',
};

export default function FarmingTabScreen() {
  const { t, lang } = useLanguage();
  const router = useRouter();
  const [crops, setCrops] = useState<any[]>([]);

  useEffect(() => {
    mobileApi.mandi
      .crops()
      .then((res) => setCrops(res.crops || []))
      .catch(() => {});
  }, []);

  const tools = [
    { title: t.scanner, desc: 'Capture or pick leaf photos', icon: 'camera-outline', route: '/scanner' },
    { title: t.weather, desc: 'GPS & 7-day district forecast', icon: 'partly-sunny-outline', route: '/weather' },
    { title: t.farms, desc: 'Manage farms & land area', icon: 'map-outline', route: '/farms' },
    { title: t.assistant, desc: 'Ask in Tamil or English', icon: 'chatbubbles-outline', route: '/assistant' },
  ] as const;

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <Text style={styles.title}>{t.tabs.farming}</Text>
      <Text style={styles.subtitle}>
        {lang === 'ta'
          ? 'பயிர் சாகுபடி கருவிகள், வானிலை & பண்ணை மேலாண்மை'
          : 'Smart farming tools, weather advisories & farm plots'}
      </Text>

      <View style={styles.toolGrid}>
        {tools.map((item) => (
          <TouchableOpacity
            key={item.route}
            onPress={() => router.push(item.route)}
            style={styles.toolCard}
          >
            <View style={styles.iconBox}>
              <Ionicons name={item.icon as any} size={24} color={COLORS.primary} />
            </View>
            <Text style={styles.toolTitle}>{item.title}</Text>
            <Text style={styles.toolDesc}>{item.desc}</Text>
          </TouchableOpacity>
        ))}
      </View>

      <Text style={styles.sectionTitle}>
        {lang === 'ta' ? 'பயிர் வழிகாட்டிகள்' : 'Reference Crop Guides'}
      </Text>
      {crops.slice(0, 6).map((c) => {
        const key = Object.keys(REFERENCE_NOTES).find((k) => c.name_en.includes(k));
        return (
          <Card key={c.id}>
            <View style={styles.guideHeader}>
              <Text style={styles.guideCrop}>{lang === 'ta' ? c.name_ta : c.name_en}</Text>
              <Badge label={c.category} />
            </View>
            <Text style={styles.guideText}>
              {key
                ? REFERENCE_NOTES[key]
                : 'Follow soil-test NPK dosage and moisture-based irrigation.'}
            </Text>
          </Card>
        );
      })}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { padding: 16, paddingBottom: 32 },
  title: { fontSize: 22, fontWeight: '800', color: COLORS.textPrimary },
  subtitle: { fontSize: 13, color: COLORS.textSecondary, marginTop: 2, marginBottom: 14 },
  toolGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginBottom: 14 },
  toolCard: {
    width: '48%',
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 16,
    padding: 14,
  },
  iconBox: {
    width: 42,
    height: 42,
    borderRadius: 12,
    backgroundColor: COLORS.primaryTint,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8,
  },
  toolTitle: { fontSize: 15, fontWeight: '700', color: COLORS.textPrimary },
  toolDesc: { fontSize: 12, color: COLORS.textSecondary, marginTop: 3 },
  sectionTitle: { fontSize: 16, fontWeight: '800', color: COLORS.textPrimary, marginBottom: 8 },
  guideHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  guideCrop: { fontSize: 15, fontWeight: '700', color: COLORS.textPrimary },
  guideText: { fontSize: 13, color: COLORS.textSecondary, marginTop: 6, lineHeight: 18 },
});
