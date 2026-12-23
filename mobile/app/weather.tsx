import React, { useState, useEffect, useCallback } from 'react';
import { ScrollView, View, Text, StyleSheet } from 'react-native';
import * as Location from 'expo-location';
import { useLanguage } from '../src/context/LanguageContext';
import { Card, Badge } from '../src/components/ui/Card';
import { Button } from '../src/components/ui/Button';
import { LoadingView, ErrorView } from '../src/components/ui/StateViews';
import { COLORS } from '../src/theme/colors';

export default function WeatherScreen() {
  const { lang, t } = useLanguage();
  const [coords, setCoords] = useState({ lat: 12.1211, lon: 78.1582, label: 'Dharmapuri' });
  const [weather, setWeather] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadWeather = useCallback(async (lat: number, lon: number) => {
    setLoading(true);
    setError('');
    try {
      const url = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current=temperature_2m,relative_humidity_2m,wind_speed_10m,precipitation&daily=temperature_2m_max,temperature_2m_min,precipitation_sum,precipitation_probability_max&timezone=Asia/Kolkata`;
      const res = await fetch(url);
      if (!res.ok) throw new Error(`Weather API failed (${res.status})`);
      const json = await res.json();
      setWeather(json);
    } catch (err: any) {
      setError(err.message || 'Unable to load weather forecast.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadWeather(coords.lat, coords.lon);
  }, [coords.lat, coords.lon, loadWeather]);

  const handleUseGps = async () => {
    setError('');
    const perm = await Location.requestForegroundPermissionsAsync();
    if (!perm.granted) {
      setError('Location permission denied. Showing Dharmapuri default weather.');
      return;
    }
    const pos = await Location.getCurrentPositionAsync({});
    setCoords({
      lat: pos.coords.latitude,
      lon: pos.coords.longitude,
      label: lang === 'ta' ? 'உங்கள் GPS இருப்பிடம்' : 'Your GPS Location',
    });
  };

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <View style={styles.topRow}>
        <Text style={styles.title}>{t.weather}</Text>
        <Badge label="Open-Meteo Live" />
      </View>

      <Button
        title={lang === 'ta' ? 'என் GPS இருப்பிடத்தைப் பயன்படுத்து' : 'Use My GPS Location'}
        variant="secondary"
        onPress={handleUseGps}
        style={{ marginBottom: 14 }}
      />

      {error ? (
        <ErrorView message={error} onRetry={() => loadWeather(coords.lat, coords.lon)} retryLabel={t.retry} />
      ) : null}

      {loading ? (
        <LoadingView message={t.loading} />
      ) : weather?.current ? (
        <>
          <Card style={styles.currentCard}>
            <Text style={styles.loc}>{coords.label}</Text>
            <Text style={styles.temp}>{weather.current.temperature_2m}°C</Text>
            <Text style={styles.meta}>
              Humidity {weather.current.relative_humidity_2m}% • Wind {weather.current.wind_speed_10m} km/h • Rain {weather.current.precipitation} mm
            </Text>
          </Card>

          <Text style={styles.sec}>
            {lang === 'ta' ? '7-நாள் வானிலை' : '7-Day Daily Forecast'}
          </Text>
          {(weather.daily?.time || []).map((date: string, idx: number) => (
            <Card key={date}>
              <View style={styles.dayRow}>
                <Text style={styles.dayDate}>{date}</Text>
                <Text style={styles.dayTemp}>
                  {weather.daily.temperature_2m_max[idx]}° / {weather.daily.temperature_2m_min[idx]}°C
                </Text>
                <Badge
                  label={`${weather.daily.precipitation_sum[idx]} mm`}
                  tone={weather.daily.precipitation_sum[idx] > 2 ? 'amber' : 'green'}
                />
              </View>
            </Card>
          ))}
        </>
      ) : null}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { padding: 16, paddingBottom: 32 },
  topRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 },
  title: { fontSize: 22, fontWeight: '800', color: COLORS.textPrimary },
  currentCard: { backgroundColor: COLORS.primaryTint, borderColor: COLORS.primaryBorder },
  loc: { fontSize: 13, fontWeight: '700', color: COLORS.primaryDark },
  temp: { fontSize: 36, fontWeight: '800', color: COLORS.primaryDark, marginVertical: 4 },
  meta: { fontSize: 13, color: COLORS.textSecondary },
  sec: { fontSize: 16, fontWeight: '800', color: COLORS.textPrimary, marginVertical: 8 },
  dayRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  dayDate: { fontSize: 14, fontWeight: '700', color: COLORS.textPrimary },
  dayTemp: { fontSize: 14, color: COLORS.textSecondary },
});
