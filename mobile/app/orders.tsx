import React, { useState, useEffect, useCallback } from 'react';
import { ScrollView, View, Text, StyleSheet } from 'react-native';
import { useRouter } from 'expo-router';
import { useAuth } from '../src/context/AuthContext';
import { useLanguage } from '../src/context/LanguageContext';
import { mobileApi } from '../src/services/apiClient';
import { Card, Badge } from '../src/components/ui/Card';
import { Button } from '../src/components/ui/Button';
import { LoadingView, ErrorView, EmptyView } from '../src/components/ui/StateViews';
import { COLORS } from '../src/theme/colors';

export default function OrdersScreen() {
  const { user } = useAuth();
  const { lang, t } = useLanguage();
  const router = useRouter();

  const [enquiries, setEnquiries] = useState<any[]>([]);
  const [loading, setLoading] = useState(Boolean(user));
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    if (!user) {
      setLoading(false);
      return;
    }
    setLoading(true);
    setError('');
    try {
      const res = await mobileApi.marketplace.enquiries();
      setEnquiries(res?.data?.enquiries || []);
    } catch (err: any) {
      setError(err.message || 'Unable to load enquiries.');
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    load();
  }, [load]);

  if (!user) {
    return (
      <View style={{ padding: 24 }}>
        <EmptyView title="Sign in to view buyer enquiries and orders" />
        <Button title={t.signIn} onPress={() => router.push('/(auth)/login')} />
      </View>
    );
  }

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>{t.orders}</Text>
        <Badge label="Phase 6 Checkout Next" tone="amber" />
      </View>
      {error ? <ErrorView message={error} onRetry={load} retryLabel={t.retry} /> : null}

      {loading ? (
        <LoadingView message={t.loading} />
      ) : enquiries.length === 0 ? (
        <EmptyView
          title="No marketplace enquiries yet"
          subtitle="Direct farmer-to-buyer negotiations and confirmed orders appear here."
        />
      ) : (
        enquiries.map((e) => (
          <Card key={e.id}>
            <View style={styles.row}>
              <Text style={styles.crop}>{lang === 'ta' ? e.name_ta : e.name_en}</Text>
              <Badge
                label={e.status}
                tone={e.status === 'accepted' ? 'green' : e.status === 'declined' ? 'amber' : 'neutral'}
              />
            </View>
            <Text style={styles.msg}>{e.message}</Text>
            {e.offered_price ? (
              <Text style={styles.meta}>
                Offer: ₹{e.offered_price}/{e.unit} • Qty: {e.requested_quantity || '—'} {e.unit}
              </Text>
            ) : null}
          </Card>
        ))
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { padding: 16, paddingBottom: 32 },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 },
  title: { fontSize: 22, fontWeight: '800', color: COLORS.textPrimary },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  crop: { fontSize: 16, fontWeight: '700', color: COLORS.textPrimary },
  msg: { fontSize: 13, color: COLORS.textSecondary, marginTop: 6 },
  meta: { fontSize: 12, fontWeight: '700', color: COLORS.primaryDark, marginTop: 4 },
});
