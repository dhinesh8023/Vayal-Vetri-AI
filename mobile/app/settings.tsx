import React, { useState } from 'react';
import { ScrollView, Text, StyleSheet } from 'react-native';
import { useLanguage } from '../src/context/LanguageContext';
import { useAuth } from '../src/context/AuthContext';
import { API_BASE_URL, mobileApi } from '../src/services/apiClient';
import { Card, Badge } from '../src/components/ui/Card';
import { Button } from '../src/components/ui/Button';
import { COLORS } from '../src/theme/colors';

export default function SettingsScreen() {
  const { lang, setLang, t } = useLanguage();
  const { user, logout } = useAuth();
  const [healthStatus, setHealthStatus] = useState<string>('');
  const [checking, setChecking] = useState(false);

  const testBackend = async () => {
    setChecking(true);
    try {
      const res: any = await mobileApi.health();
      setHealthStatus(`Connected (${res.data.database})`);
    } catch (err: any) {
      setHealthStatus(`Error: ${err.message}`);
    } finally {
      setChecking(false);
    }
  };

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <Text style={styles.title}>{t.settings}</Text>

      <Card>
        <Text style={styles.label}>Interface Language</Text>
        <Button
          title="English"
          variant={lang === 'en' ? 'primary' : 'outline'}
          onPress={() => setLang('en')}
          style={{ marginBottom: 8 }}
        />
        <Button
          title="தமிழ் (Tamil)"
          variant={lang === 'ta' ? 'primary' : 'outline'}
          onPress={() => setLang('ta')}
        />
      </Card>

      <Card>
        <Text style={styles.label}>Backend Connection</Text>
        <Text style={styles.url}>{API_BASE_URL}</Text>
        {healthStatus ? (
          <Badge label={healthStatus} tone={healthStatus.startsWith('Connected') ? 'green' : 'amber'} />
        ) : null}
        <Button
          title="Verify API Health"
          variant="secondary"
          onPress={testBackend}
          loading={checking}
          style={{ marginTop: 10 }}
        />
      </Card>

      {user ? <Button title={t.logout} variant="danger" onPress={logout} /> : null}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { padding: 16, paddingBottom: 32 },
  title: { fontSize: 22, fontWeight: '800', color: COLORS.textPrimary, marginBottom: 12 },
  label: { fontSize: 15, fontWeight: '700', color: COLORS.textPrimary, marginBottom: 10 },
  url: { fontSize: 12, color: COLORS.textSecondary, marginBottom: 8 },
});
