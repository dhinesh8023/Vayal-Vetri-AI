import React, { useState } from 'react';
import { ScrollView, View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { useRouter } from 'expo-router';
import { useAuth } from '../../src/context/AuthContext';
import { useLanguage } from '../../src/context/LanguageContext';
import { Input } from '../../src/components/ui/Input';
import { Button } from '../../src/components/ui/Button';
import { Card } from '../../src/components/ui/Card';
import { ErrorView } from '../../src/components/ui/StateViews';
import { COLORS } from '../../src/theme/colors';

export default function RegisterScreen() {
  const { t, lang } = useLanguage();
  const { register } = useAuth();
  const router = useRouter();

  const [role, setRole] = useState<'farmer' | 'buyer'>('farmer');
  const [mobileNumber, setMobileNumber] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  // Farmer fields
  const [fullName, setFullName] = useState('');
  const [district, setDistrict] = useState('');
  const [village, setVillage] = useState('');
  const [preferredCrops, setPreferredCrops] = useState('Tomato, Paddy');

  // Buyer fields
  const [businessName, setBusinessName] = useState('');
  const [contactPerson, setContactPerson] = useState('');
  const [businessLocation, setBusinessLocation] = useState('');
  const [cropsPurchased, setCropsPurchased] = useState('Tomato, Onion');

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleRegister = async () => {
    setError('');
    setLoading(true);
    try {
      const payload =
        role === 'farmer'
          ? {
              role,
              mobileNumber,
              email: email || undefined,
              password,
              fullName,
              district,
              village,
              preferredCrops,
              preferredLanguage: lang,
            }
          : {
              role,
              mobileNumber,
              email,
              password,
              businessName,
              contactPerson,
              businessLocation,
              cropsPurchased,
              preferredLanguage: lang,
            };
      await register(payload);
      router.replace('/(tabs)');
    } catch (err: any) {
      setError(err.message || 'Registration failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <Text style={styles.title}>{t.registerTitle}</Text>

      <View style={styles.roleRow}>
        <TouchableOpacity
          onPress={() => setRole('farmer')}
          style={[styles.roleBtn, role === 'farmer' && styles.roleBtnActive]}
        >
          <Text style={[styles.roleText, role === 'farmer' && styles.roleTextActive]}>
            {t.farmerRole}
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          onPress={() => setRole('buyer')}
          style={[styles.roleBtn, role === 'buyer' && styles.roleBtnActive]}
        >
          <Text style={[styles.roleText, role === 'buyer' && styles.roleTextActive]}>
            {t.buyerRole}
          </Text>
        </TouchableOpacity>
      </View>

      {error ? <ErrorView message={error} /> : null}

      <Card>
        {role === 'farmer' ? (
          <>
            <Input label={t.fullName} value={fullName} onChangeText={setFullName} />
            <Input
              label={t.mobileNumber}
              value={mobileNumber}
              onChangeText={setMobileNumber}
              keyboardType="phone-pad"
            />
            <Input
              label={t.emailOptional}
              value={email}
              onChangeText={setEmail}
              keyboardType="email-address"
              autoCapitalize="none"
            />
            <Input label={t.district} value={district} onChangeText={setDistrict} />
            <Input label={t.village} value={village} onChangeText={setVillage} />
            <Input
              label={t.preferredCrops}
              value={preferredCrops}
              onChangeText={setPreferredCrops}
            />
          </>
        ) : (
          <>
            <Input
              label={t.businessName}
              value={businessName}
              onChangeText={setBusinessName}
            />
            <Input
              label={t.contactPerson}
              value={contactPerson}
              onChangeText={setContactPerson}
            />
            <Input
              label={t.mobileNumber}
              value={mobileNumber}
              onChangeText={setMobileNumber}
              keyboardType="phone-pad"
            />
            <Input
              label="Email"
              value={email}
              onChangeText={setEmail}
              keyboardType="email-address"
              autoCapitalize="none"
            />
            <Input
              label={t.businessLocation}
              value={businessLocation}
              onChangeText={setBusinessLocation}
            />
            <Input
              label={t.cropsPurchased}
              value={cropsPurchased}
              onChangeText={setCropsPurchased}
            />
          </>
        )}

        <Input
          label={t.password}
          value={password}
          onChangeText={setPassword}
          secureTextEntry
        />
        <Button title={t.createAccount} onPress={handleRegister} loading={loading} />
      </Card>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    padding: 20,
    paddingBottom: 40,
  },
  title: {
    fontSize: 22,
    fontWeight: '800',
    color: COLORS.textPrimary,
    marginBottom: 14,
  },
  roleRow: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 16,
  },
  roleBtn: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.surface,
    alignItems: 'center',
  },
  roleBtnActive: {
    backgroundColor: COLORS.primaryTint,
    borderColor: COLORS.primary,
  },
  roleText: {
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.textSecondary,
  },
  roleTextActive: {
    color: COLORS.primaryDark,
  },
});
