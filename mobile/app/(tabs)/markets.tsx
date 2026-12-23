import React, { useState, useEffect, useCallback } from 'react';
import { ScrollView, View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { useLanguage } from '../../src/context/LanguageContext';
import { mobileApi } from '../../src/services/apiClient';
import { Card, Badge } from '../../src/components/ui/Card';
import { Input } from '../../src/components/ui/Input';
import { Button } from '../../src/components/ui/Button';
import { LoadingView, ErrorView, EmptyView } from '../../src/components/ui/StateViews';
import { COLORS } from '../../src/theme/colors';

export default function MarketsTabScreen() {
  const { lang, t } = useLanguage();
  const [crops, setCrops] = useState<any[]>([]);
  const [selectedCropId, setSelectedCropId] = useState<string>('');
  const [prices, setPrices] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Quick NetReturn Calculator
  const [qtyKg, setQtyKg] = useState('500');
  const [transportA, setTransportA] = useState('200');
  const [transportB, setTransportB] = useState('1000');
  const [netResult, setNetResult] = useState<any>(null);
  const [calcLoading, setCalcLoading] = useState(false);

  const loadMarkets = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const q = selectedCropId ? `cropId=${selectedCropId}&limit=15` : 'limit=15';
      const [cRes, pRes] = await Promise.all([
        mobileApi.mandi.crops(),
        mobileApi.mandi.prices(q),
      ]);
      setCrops(cRes.crops || []);
      setPrices(pRes.prices || []);
    } catch (err: any) {
      setError(err.message || 'Failed to load mandi prices.');
    } finally {
      setLoading(false);
    }
  }, [selectedCropId]);

  useEffect(() => {
    loadMarkets();
  }, [loadMarkets]);

  const handleNetReturn = async () => {
    setCalcLoading(true);
    try {
      const res = await mobileApi.netReturn.calculate({
        crop: 'Tomato',
        quantityKg: Number(qtyKg) || 500,
        markets: [
          {
            marketName: 'Local Mandi',
            sellingPricePerKg: 20,
            transportExpense: Number(transportA) || 0,
          },
          {
            marketName: 'Regional Hub',
            sellingPricePerKg: 25,
            transportExpense: Number(transportB) || 0,
          },
        ],
      });
      setNetResult(res.data);
    } catch (err: any) {
      setError(err.message || 'Calculation failed');
    } finally {
      setCalcLoading(false);
    }
  };

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <Text style={styles.title}>{t.tabs.markets}</Text>

      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.chipsScroll}>
        <TouchableOpacity
          onPress={() => setSelectedCropId('')}
          style={[styles.chip, !selectedCropId && styles.chipActive]}
        >
          <Text style={[styles.chipText, !selectedCropId && styles.chipTextActive]}>
            {lang === 'ta' ? 'அனைத்தும்' : 'All'}
          </Text>
        </TouchableOpacity>
        {crops.map((c) => {
          const active = String(c.id) === selectedCropId;
          return (
            <TouchableOpacity
              key={c.id}
              onPress={() => setSelectedCropId(String(c.id))}
              style={[styles.chip, active && styles.chipActive]}
            >
              <Text style={[styles.chipText, active && styles.chipTextActive]}>
                {lang === 'ta' ? c.name_ta : c.name_en}
              </Text>
            </TouchableOpacity>
          );
        })}
      </ScrollView>

      {error ? <ErrorView message={error} onRetry={loadMarkets} retryLabel={t.retry} /> : null}

      {/* Quick NetReturn AI Card */}
      <Card style={styles.netCard}>
        <Text style={styles.cardTitle}>NetReturn AI (Quick Compare)</Text>
        <View style={styles.row3}>
          <View style={{ flex: 1 }}>
            <Input label="Qty (kg)" value={qtyKg} onChangeText={setQtyKg} keyboardType="numeric" />
          </View>
          <View style={{ flex: 1 }}>
            <Input
              label="Local Exp (₹)"
              value={transportA}
              onChangeText={setTransportA}
              keyboardType="numeric"
            />
          </View>
          <View style={{ flex: 1 }}>
            <Input
              label="Hub Exp (₹)"
              value={transportB}
              onChangeText={setTransportB}
              keyboardType="numeric"
            />
          </View>
        </View>
        <Button title="Calculate Best Market" onPress={handleNetReturn} loading={calcLoading} />
        {netResult?.recommended ? (
          <View style={styles.recBox}>
            <Text style={styles.recTitle}>
              Best: {netResult.recommended.marketName} — ₹
              {Number(netResult.recommended.estimatedNetReturn).toLocaleString()}
            </Text>
            <Text style={styles.recSub}>{netResult.explanation}</Text>
          </View>
        ) : null}
      </Card>

      {loading ? (
        <LoadingView message={t.loading} />
      ) : prices.length === 0 ? (
        <EmptyView title="No matching mandi prices" />
      ) : (
        prices.map((row) => (
          <Card key={row.id}>
            <View style={styles.priceTop}>
              <View style={{ flex: 1 }}>
                <Text style={styles.cropName}>{lang === 'ta' ? row.name_ta : row.name_en}</Text>
                <Text style={styles.meta}>
                  {row.market_name} • {row.district}
                </Text>
              </View>
              <Text style={styles.modalPrice}>
                ₹{Number(row.modal_price).toLocaleString()} / {row.unit}
              </Text>
            </View>
            <View style={styles.priceFoot}>
              <Text style={styles.range}>
                Min ₹{Number(row.min_price).toLocaleString()} – Max ₹
                {Number(row.max_price).toLocaleString()}
              </Text>
              <Badge
                label={row.is_demo ? 'Demo' : 'Verified'}
                tone={row.is_demo ? 'amber' : 'green'}
              />
            </View>
          </Card>
        ))
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { padding: 16, paddingBottom: 32 },
  title: { fontSize: 22, fontWeight: '800', color: COLORS.textPrimary, marginBottom: 10 },
  chipsScroll: { marginBottom: 12 },
  chip: {
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.surface,
    borderRadius: 999,
    paddingHorizontal: 14,
    paddingVertical: 8,
    marginRight: 8,
  },
  chipActive: { backgroundColor: COLORS.primaryTint, borderColor: COLORS.primary },
  chipText: { fontSize: 13, fontWeight: '600', color: COLORS.textSecondary },
  chipTextActive: { color: COLORS.primaryDark },
  netCard: { backgroundColor: COLORS.primaryTint, borderColor: COLORS.primaryBorder },
  cardTitle: { fontSize: 15, fontWeight: '800', color: COLORS.primaryDark, marginBottom: 10 },
  row3: { flexDirection: 'row', gap: 8 },
  recBox: {
    marginTop: 12,
    backgroundColor: COLORS.surface,
    borderRadius: 10,
    padding: 10,
    borderWidth: 1,
    borderColor: COLORS.primaryBorder,
  },
  recTitle: { fontSize: 14, fontWeight: '800', color: COLORS.primaryDark },
  recSub: { fontSize: 12, color: COLORS.textSecondary, marginTop: 2 },
  priceTop: { flexDirection: 'row', justifyContent: 'space-between', gap: 8 },
  cropName: { fontSize: 16, fontWeight: '700', color: COLORS.textPrimary },
  meta: { fontSize: 12, color: COLORS.textSecondary, marginTop: 2 },
  modalPrice: { fontSize: 16, fontWeight: '800', color: COLORS.primaryDark },
  priceFoot: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 8,
  },
  range: { fontSize: 12, color: COLORS.textMuted },
});
