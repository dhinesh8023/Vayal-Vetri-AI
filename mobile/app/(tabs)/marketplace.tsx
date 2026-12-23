import React, { useState, useEffect, useCallback } from 'react';
import { ScrollView, View, Text, StyleSheet } from 'react-native';
import { useRouter } from 'expo-router';
import { useAuth } from '../../src/context/AuthContext';
import { useLanguage } from '../../src/context/LanguageContext';
import { mobileApi } from '../../src/services/apiClient';
import { Card, Badge } from '../../src/components/ui/Card';
import { Input } from '../../src/components/ui/Input';
import { Button } from '../../src/components/ui/Button';
import { LoadingView, ErrorView, EmptyView } from '../../src/components/ui/StateViews';
import { COLORS } from '../../src/theme/colors';

export default function MarketplaceTabScreen() {
  const { user } = useAuth();
  const { lang, t } = useLanguage();
  const router = useRouter();

  const [listings, setListings] = useState<any[]>([]);
  const [searchCrop, setSearchCrop] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadListings = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const q = searchCrop.trim() ? `crop=${encodeURIComponent(searchCrop.trim())}` : '';
      const res = await mobileApi.marketplace.listings(q);
      setListings(res?.data?.listings || []);
    } catch (err: any) {
      setError(err.message || 'Failed to load marketplace listings.');
    } finally {
      setLoading(false);
    }
  }, [searchCrop]);

  useEffect(() => {
    loadListings();
  }, [loadListings]);

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <View style={styles.headerRow}>
        <Text style={styles.title}>{t.tabs.marketplace}</Text>
        <Button
          title={t.orders}
          variant="outline"
          onPress={() => router.push('/orders')}
          style={{ minHeight: 38, paddingVertical: 6, paddingHorizontal: 12 }}
        />
      </View>

      <Input
        placeholder={lang === 'ta' ? 'பயிர் பெயர் தேடுக...' : 'Filter by crop (e.g. Tomato)'}
        value={searchCrop}
        onChangeText={setSearchCrop}
      />

      {error ? <ErrorView message={error} onRetry={loadListings} retryLabel={t.retry} /> : null}

      {loading ? (
        <LoadingView message={t.loading} />
      ) : listings.length === 0 ? (
        <EmptyView title="No open listings match your filter" />
      ) : (
        listings.map((item) => (
          <Card key={item.id}>
            <View style={styles.topRow}>
              <Text style={styles.crop}>{lang === 'ta' ? item.name_ta : item.name_en}</Text>
              <Badge label={item.is_demo ? 'Demo' : item.status} tone={item.is_demo ? 'amber' : 'green'} />
            </View>
            <Text style={styles.meta}>
              {item.quantity} {item.unit} • ₹{Number(item.expected_price).toLocaleString()} / {item.unit}
            </Text>
            <Text style={styles.sub}>
              {item.village ? `${item.village}, ` : ''}
              {item.district} • Farmer: {item.farmer_name || 'Verified Farmer'}
            </Text>
            {user?.role === 'buyer' ? (
              <Button
                title="View & Send Enquiry"
                variant="secondary"
                onPress={() => router.push('/orders')}
                style={{ marginTop: 10 }}
              />
            ) : null}
          </Card>
        ))
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { padding: 16, paddingBottom: 32 },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  title: { fontSize: 22, fontWeight: '800', color: COLORS.textPrimary },
  topRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  crop: { fontSize: 17, fontWeight: '700', color: COLORS.textPrimary },
  meta: { fontSize: 14, fontWeight: '700', color: COLORS.primaryDark, marginTop: 6 },
  sub: { fontSize: 12, color: COLORS.textSecondary, marginTop: 4 },
});
