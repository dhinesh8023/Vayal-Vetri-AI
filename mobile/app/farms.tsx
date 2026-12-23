import React, { useState, useEffect, useCallback } from 'react';
import { ScrollView, View, Text, StyleSheet } from 'react-native';
import { useRouter } from 'expo-router';
import { useAuth } from '../src/context/AuthContext';
import { useLanguage } from '../src/context/LanguageContext';
import { mobileApi } from '../src/services/apiClient';
import { Card, Badge } from '../src/components/ui/Card';
import { Input } from '../src/components/ui/Input';
import { Button } from '../src/components/ui/Button';
import { LoadingView, ErrorView, EmptyView } from '../src/components/ui/StateViews';
import { COLORS } from '../src/theme/colors';

export default function FarmManagementScreen() {
  const { user } = useAuth();
  const { t } = useLanguage();
  const router = useRouter();

  const [farms, setFarms] = useState<any[]>([]);
  const [farmName, setFarmName] = useState('');
  const [areaAcres, setAreaAcres] = useState('');
  const [village, setVillage] = useState('');
  const [district, setDistrict] = useState('');
  const [loading, setLoading] = useState(Boolean(user));
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const loadFarms = useCallback(async () => {
    if (!user || (user.role !== 'farmer' && user.role !== 'admin')) {
      setLoading(false);
      return;
    }
    setLoading(true);
    setError('');
    try {
      const res = await mobileApi.farms.list();
      setFarms(res?.data?.farms || []);
    } catch (err: any) {
      setError(err.message || 'Unable to load farms.');
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    loadFarms();
  }, [loadFarms]);

  const handleAddFarm = async () => {
    setError('');
    setSaving(true);
    try {
      await mobileApi.farms.create({
        farmName,
        areaAcres: Number(areaAcres),
        village,
        district,
      });
      setFarmName('');
      setAreaAcres('');
      setVillage('');
      setDistrict('');
      await loadFarms();
    } catch (err: any) {
      setError(err.message || 'Failed to add farm.');
    } finally {
      setSaving(false);
    }
  };

  if (!user) {
    return (
      <View style={styles.center}>
        <EmptyView title="Sign in as a farmer to manage your farms" />
        <Button title={t.signIn} onPress={() => router.push('/(auth)/login')} />
      </View>
    );
  }

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <Text style={styles.title}>{t.farms}</Text>
      {error ? <ErrorView message={error} onRetry={loadFarms} retryLabel={t.retry} /> : null}

      {user.role === 'farmer' ? (
        <Card>
          <Text style={styles.formTitle}>Register Farm Plot</Text>
          <Input label="Farm Name" value={farmName} onChangeText={setFarmName} placeholder="East Field" />
          <Input label="Area (Acres)" value={areaAcres} onChangeText={setAreaAcres} keyboardType="numeric" />
          <Input label={t.village} value={village} onChangeText={setVillage} />
          <Input label={t.district} value={district} onChangeText={setDistrict} />
          <Button title="Save Farm" onPress={handleAddFarm} loading={saving} />
        </Card>
      ) : null}

      {loading ? (
        <LoadingView message={t.loading} />
      ) : farms.length === 0 ? (
        <EmptyView title="No farms registered yet" />
      ) : (
        farms.map((f) => (
          <Card key={f.id}>
            <View style={styles.row}>
              <Text style={styles.farmName}>{f.farm_name}</Text>
              <Badge label={`${f.area_acres} acres`} />
            </View>
            <Text style={styles.meta}>
              {f.village}, {f.district} • Active crops: {f.active_crops_count ?? 0}
            </Text>
          </Card>
        ))
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { padding: 16, paddingBottom: 32 },
  center: { padding: 24 },
  title: { fontSize: 22, fontWeight: '800', color: COLORS.textPrimary, marginBottom: 12 },
  formTitle: { fontSize: 16, fontWeight: '700', color: COLORS.textPrimary, marginBottom: 10 },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  farmName: { fontSize: 16, fontWeight: '700', color: COLORS.textPrimary },
  meta: { fontSize: 13, color: COLORS.textSecondary, marginTop: 4 },
});
