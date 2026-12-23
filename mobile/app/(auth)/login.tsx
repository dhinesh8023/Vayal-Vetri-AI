import React, { useState } from 'react';
import { ScrollView, View, Text, StyleSheet } from 'react-native';
import { useRouter } from 'expo-router';
import { useAuth } from '../../src/context/AuthContext';
import { useLanguage } from '../../src/context/LanguageContext';
import { Input } from '../../src/components/ui/Input';
import { Button } from '../../src/components/ui/Button';
import { Card } from '../../src/components/ui/Card';
import { ErrorView } from '../../src/components/ui/StateViews';
import { COLORS } from '../../src/theme/colors';

export default function LoginScreen() {
  const { t } = useLanguage();
  const { login } = useAuth();
  const router = useRouter();

  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async () => {
    setError('');
    if (!identifier.trim() || !password) {
      setError('Please enter your mobile number/email and password.');
      return;
    }
    setLoading(true);
    try {
      await login(identifier.trim(), password);
      router.replace('/(tabs)');
    } catch (err: any) {
      setError(err.message || 'Login failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <Text style={styles.title}>{t.loginTitle}</Text>
      <Text style={styles.tagline}>{t.tagline}</Text>

      {error ? <ErrorView message={error} /> : null}

      <Card>
        <Input
          label={t.mobileOrEmail}
          value={identifier}
          onChangeText={setIdentifier}
          autoCapitalize="none"
          keyboardType="email-address"
          placeholder="9876543210 or email@example.com"
        />
        <Input
          label={t.password}
          value={password}
          onChangeText={setPassword}
          secureTextEntry
          placeholder="••••••"
        />
        <Button title={t.signIn} onPress={handleSubmit} loading={loading} />
      </Card>

      <View style={styles.links}>
        <Button
          title={t.createAccount}
          variant="secondary"
          onPress={() => router.push('/(auth)/register')}
        />
        <Button
          title={t.continueAsGuest}
          variant="outline"
          onPress={() => router.replace('/(tabs)/markets')}
          style={{ marginTop: 10 }}
        />
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    padding: 20,
    paddingTop: 28,
  },
  title: {
    fontSize: 24,
    fontWeight: '800',
    color: COLORS.textPrimary,
  },
  tagline: {
    fontSize: 13,
    fontWeight: '600',
    color: COLORS.primary,
    marginTop: 4,
    marginBottom: 20,
  },
  links: {
    marginTop: 8,
  },
});
