import React, { useState, useEffect, useCallback } from 'react';
import {
  ScrollView,
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  RefreshControl,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../../src/context/AuthContext';
import { useLanguage } from '../../src/context/LanguageContext';
import { mobileApi } from '../../src/services/apiClient';
import { Card, Badge } from '../../src/components/ui/Card';
import { Button } from '../../src/components/ui/Button';
import { LoadingView, ErrorView } from '../../src/components/ui/StateViews';
import { COLORS } from '../../src/theme/colors';

export default function HomeDashboardScreen() {
  const { user } = useAuth();
  const { t, lang, toggleLanguage } = useLanguage();
  const router = useRouter();

  const [prices, setPrices] = useState<any[]>([]);
  const [listings, setListings] = useState<any[]>([]);
  const [enquiries, setEnquiries] = useState<any[]>([]);
  const [netSummary, setNetSummary] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadHome = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      if (user?.role === 'buyer') {
        const [lRes, eRes] = await Promise.all([
          mobileApi.marketplace.listings('limit=10'),
          mobileApi.marketplace.enquiries(),
        ]);
        setListings(lRes?.data?.listings || []);
        setEnquiries(eRes?.data?.enquiries || []);
      } else if (user?.role === 'farmer') {
        const fRes = await mobileApi.farmer.dashboard();
        setPrices(fRes.marketPrices || []);
        setNetSummary(fRes.netReturnSummary || null);
      } else {
        const pRes = await mobileApi.mandi.prices('limit=5');
        setPrices(pRes.prices || []);
      }
    } catch (err: any) {
      setError(err.message || 'Unable to load dashboard.');
    } finally {
      setLoading(false);
    }
  }, [user?.role]);

  useEffect(() => {
    loadHome();
  }, [loadHome]);

  const shortcuts = [
    { label: t.assistant, icon: 'chatbubbles-outline', route: '/assistant' },
    { label: t.scanner, icon: 'camera-outline', route: '/scanner' },
    { label: t.weather, icon: 'partly-sunny-outline', route: '/weather' },
    { label: t.farms, icon: 'map-outline', route: '/farms' },
    { label: t.notifications, icon: 'notifications-outline', route: '/notifications' },
    { label: t.orders, icon: 'receipt-outline', route: '/orders' },
  ] as const;

  return (
    <ScrollView
      contentContainerStyle={styles.container}
      refreshControl={<RefreshControl refreshing={loading} onRefresh={loadHome} />}
    >
      {/* Top Greeting Banner */}
      <Card style={styles.heroCard}>
        <View style={styles.heroHeader}>
          <View style={{ flex: 1 }}>
            <Text style={styles.brandSub}>{t.brand}</Text>
            <Text style={styles.heroName}>
              {user?.farmerProfile?.fullName ||
                user?.buyerProfile?.businessName ||
                (lang === 'ta' ? 'வரவேற்கிறோம்' : 'Welcome to VayalVetri AI')}
            </Text>
            <Text style={styles.heroMeta}>
              {user
                ? `${user.role.toUpperCase()} • ${
                    user.farmerProfile?.district || user.buyerProfile?.businessLocation || 'Tamil Nadu'
                  }`
                : t.tagline}
            </Text>
          </View>
          <TouchableOpacity onPress={toggleLanguage} style={styles.langBtn}>
            <Text style={styles.langBtnText}>{t.languageLabel}</Text>
          </TouchableOpacity>
        </View>

        {!user && (
          <View style={{ marginTop: 12, flexDirection: 'row', gap: 10 }}>
            <Button
              title={t.signIn}
              onPress={() => router.push('/(auth)/login')}
              style={{ flex: 1 }}
            />
            <Button
              title={t.createAccount}
              variant="outline"
              onPress={() => router.push('/(auth)/register')}
              style={{ flex: 1 }}
            />
          </View>
        )}
      </Card>

      {error ? <ErrorView message={error} onRetry={loadHome} retryLabel={t.retry} /> : null}

      {/* Quick Module Shortcuts Grid */}
      <Text style={styles.sectionTitle}>
        {lang === 'ta' ? 'விரைவு சேவைகள்' : 'Quick Access'}
      </Text>
      <View style={styles.grid}>
        {shortcuts.map((item) => (
          <TouchableOpacity
            key={item.route}
            onPress={() => router.push(item.route)}
            style={styles.gridCard}
            activeOpacity={0.75}
          >
            <View style={styles.gridIconWrap}>
              <Ionicons name={item.icon as any} size={22} color={COLORS.primary} />
            </View>
            <Text style={styles.gridLabel}>{item.label}</Text>
          </TouchableOpacity>
        ))}
      </View>

      {loading ? (
        <LoadingView message={t.loading} />
      ) : user?.role === 'buyer' ? (
        /* Buyer Dashboard Foundation */
        <>
          <Text style={styles.sectionTitle}>
            {lang === 'ta' ? 'வாங்குபவர் சுருக்கம்' : 'Buyer Procurement Overview'}
          </Text>
          <View style={styles.statRow}>
            <Card style={{ flex: 1 }}>
              <Text style={styles.statNum}>{listings.length}</Text>
              <Text style={styles.statLabel}>Open Produce Lots</Text>
            </Card>
            <Card style={{ flex: 1 }}>
              <Text style={styles.statNum}>{enquiries.length}</Text>
              <Text style={styles.statLabel}>Sent Enquiries</Text>
            </Card>
          </View>
          <Button
            title={lang === 'ta' ? 'சந்தையைப் பார்க்கவும்' : 'Browse Marketplace Lots'}
            onPress={() => router.push('/(tabs)/marketplace')}
          />
        </>
      ) : (
        /* Farmer / Guest Dashboard */
        <>
          {netSummary?.recommended ? (
            <Card style={styles.netCard}>
              <Badge label={`NetReturn AI • ${netSummary.cropName || 'Crop'}`} />
              <Text style={styles.netMarket}>{netSummary.recommended.marketName}</Text>
              <Text style={styles.netAmount}>
                ₹{Number(netSummary.recommended.estimatedNetReturn).toLocaleString()} est. net
              </Text>
            </Card>
          ) : null}

          <View style={styles.sectionHeaderRow}>
            <Text style={styles.sectionTitle}>
              {lang === 'ta' ? 'சமீபத்திய மண்டி விலைகள்' : 'Latest Mandi Snapshot'}
            </Text>
            <TouchableOpacity onPress={() => router.push('/(tabs)/markets')}>
              <Text style={styles.linkText}>
                {lang === 'ta' ? 'அனைத்தையும் பார் →' : 'See all →'}
              </Text>
            </TouchableOpacity>
          </View>

          {prices.slice(0, 4).map((p) => (
            <Card key={p.id}>
              <View style={styles.priceRow}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.cropName}>
                    {lang === 'ta' ? p.name_ta : p.name_en}
                  </Text>
                  <Text style={styles.marketMeta}>
                    {p.market_name} • {p.district}
                  </Text>
                </View>
                <View style={{ alignItems: 'flex-end' }}>
                  <Text style={styles.priceVal}>
                    ₹{Number(p.modal_price).toLocaleString()} / {p.unit}
                  </Text>
                  {p.is_demo ? <Badge label="Demo" tone="amber" /> : null}
                </View>
              </View>
            </Card>
          ))}
        </>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { padding: 16, paddingBottom: 32 },
  heroCard: {
    backgroundColor: COLORS.primaryTint,
    borderColor: COLORS.primaryBorder,
  },
  heroHeader: { flexDirection: 'row', alignItems: 'flex-start', gap: 10 },
  brandSub: { fontSize: 12, fontWeight: '800', color: COLORS.primary, textTransform: 'uppercase' },
  heroName: { fontSize: 20, fontWeight: '800', color: COLORS.textPrimary, marginTop: 2 },
  heroMeta: { fontSize: 13, color: COLORS.textSecondary, marginTop: 2 },
  langBtn: {
    borderWidth: 1,
    borderColor: COLORS.primaryBorder,
    backgroundColor: COLORS.surface,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
  },
  langBtnText: { fontSize: 12, fontWeight: '700', color: COLORS.primaryDark },
  sectionHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 8,
    marginBottom: 8,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: COLORS.textPrimary,
    marginTop: 8,
    marginBottom: 8,
  },
  linkText: { fontSize: 13, fontWeight: '700', color: COLORS.primary },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
    marginBottom: 12,
  },
  gridCard: {
    width: '31%',
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 14,
    padding: 12,
    alignItems: 'center',
    minHeight: 88,
    justifyContent: 'center',
  },
  gridIconWrap: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: COLORS.primaryTint,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 6,
  },
  gridLabel: { fontSize: 12, fontWeight: '700', color: COLORS.textPrimary, textAlign: 'center' },
  statRow: { flexDirection: 'row', gap: 10, marginBottom: 8 },
  statNum: { fontSize: 24, fontWeight: '800', color: COLORS.primaryDark },
  statLabel: { fontSize: 12, color: COLORS.textSecondary, marginTop: 2 },
  netCard: { backgroundColor: COLORS.primaryTint, borderColor: COLORS.primaryBorder },
  netMarket: { fontSize: 17, fontWeight: '800', color: COLORS.primaryDark, marginTop: 6 },
  netAmount: { fontSize: 22, fontWeight: '800', color: COLORS.primary, marginTop: 2 },
  priceRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  cropName: { fontSize: 15, fontWeight: '700', color: COLORS.textPrimary },
  marketMeta: { fontSize: 12, color: COLORS.textSecondary, marginTop: 2 },
  priceVal: { fontSize: 15, fontWeight: '800', color: COLORS.primaryDark, marginBottom: 4 },
});
