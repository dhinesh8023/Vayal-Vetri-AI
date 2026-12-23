import React, { useState, useEffect, useCallback } from 'react';
import { ScrollView, View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { useRouter } from 'expo-router';
import { useAuth } from '../src/context/AuthContext';
import { useLanguage } from '../src/context/LanguageContext';
import { mobileApi } from '../src/services/apiClient';
import { Card, Badge } from '../src/components/ui/Card';
import { Button } from '../src/components/ui/Button';
import { LoadingView, ErrorView, EmptyView } from '../src/components/ui/StateViews';
import { COLORS } from '../src/theme/colors';

export default function NotificationsScreen() {
  const { user } = useAuth();
  const { t } = useLanguage();
  const router = useRouter();

  const [items, setItems] = useState<any[]>([]);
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
      const res = await mobileApi.notifications.list();
      setItems(res?.data?.notifications || []);
    } catch (err: any) {
      setError(err.message || 'Failed to load notifications.');
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    load();
  }, [load]);

  const markAll = async () => {
    try {
      await mobileApi.notifications.markAllRead();
      await load();
    } catch (err: any) {
      setError(err.message);
    }
  };

  if (!user) {
    return (
      <View style={{ padding: 24 }}>
        <EmptyView title="Sign in to view your notifications" />
        <Button title={t.signIn} onPress={() => router.push('/(auth)/login')} />
      </View>
    );
  }

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <View style={styles.topRow}>
        <Text style={styles.title}>{t.notifications}</Text>
        {items.length > 0 ? (
          <Button
            title="Mark All Read"
            variant="outline"
            onPress={markAll}
            style={{ minHeight: 36, paddingVertical: 6, paddingHorizontal: 10 }}
          />
        ) : null}
      </View>

      {error ? <ErrorView message={error} onRetry={load} retryLabel={t.retry} /> : null}

      {loading ? (
        <LoadingView message={t.loading} />
      ) : items.length === 0 ? (
        <EmptyView title="No notifications yet" subtitle="Market price alerts and buyer enquiries will appear here." />
      ) : (
        items.map((n) => (
          <TouchableOpacity
            key={n.id}
            onPress={async () => {
              if (!n.is_read) {
                await mobileApi.notifications.markRead(n.id);
                await load();
              }
            }}
          >
            <Card style={!n.is_read ? styles.unreadCard : undefined}>
              <View style={styles.row}>
                <Text style={styles.itemTitle}>{n.title}</Text>
                <Badge label={n.type} tone={n.is_read ? 'neutral' : 'green'} />
              </View>
              <Text style={styles.msg}>{n.message}</Text>
            </Card>
          </TouchableOpacity>
        ))
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { padding: 16, paddingBottom: 32 },
  topRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 },
  title: { fontSize: 22, fontWeight: '800', color: COLORS.textPrimary },
  unreadCard: { borderColor: COLORS.primaryBorder, backgroundColor: COLORS.primaryTint },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  itemTitle: { fontSize: 15, fontWeight: '700', color: COLORS.textPrimary, flex: 1 },
  msg: { fontSize: 13, color: COLORS.textSecondary, marginTop: 4 },
});
