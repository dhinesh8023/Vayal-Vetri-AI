import React from 'react';
import { ScrollView, View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../../src/context/AuthContext';
import { useLanguage } from '../../src/context/LanguageContext';
import { Card, Badge } from '../../src/components/ui/Card';
import { Button } from '../../src/components/ui/Button';
import { COLORS } from '../../src/theme/colors';

export default function ProfileTabScreen() {
  const { user, logout } = useAuth();
  const { t, lang, toggleLanguage } = useLanguage();
  const router = useRouter();

  const handleLogout = async () => {
    await logout();
    router.replace('/(auth)/login');
  };

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <Text style={styles.title}>{t.tabs.profile}</Text>

      {user ? (
        <Card style={styles.profileCard}>
          <View style={styles.avatar}>
            <Text style={styles.avatarText}>
              {(user.farmerProfile?.fullName || user.buyerProfile?.businessName || user.role)
                .slice(0, 1)
                .toUpperCase()}
            </Text>
          </View>
          <Text style={styles.name}>
            {user.farmerProfile?.fullName || user.buyerProfile?.businessName || user.mobileNumber}
          </Text>
          <View style={{ marginTop: 6 }}>
            <Badge label={user.role.toUpperCase()} />
          </View>
          <Text style={styles.meta}>Mobile: {user.mobileNumber}</Text>
          {user.email ? <Text style={styles.meta}>Email: {user.email}</Text> : null}
          {user.farmerProfile ? (
            <Text style={styles.meta}>
              {user.farmerProfile.village}, {user.farmerProfile.district}
            </Text>
          ) : null}
        </Card>
      ) : (
        <Card>
          <Text style={styles.guestTitle}>
            {lang === 'ta' ? 'கணக்கில் உள்நுழையவும்' : 'Sign in to access personalized features'}
          </Text>
          <Text style={styles.guestSub}>
            {lang === 'ta'
              ? 'பண்ணை பதிவு, பயிர் எச்சரிக்கை மற்றும் சந்தை விசாரணைகளை நிர்வகிக்கவும்.'
              : 'Manage farms, saved crops, notifications, and buyer/farmer trade enquiries.'}
          </Text>
          <View style={{ marginTop: 12, gap: 10 }}>
            <Button title={t.signIn} onPress={() => router.push('/(auth)/login')} />
            <Button
              title={t.createAccount}
              variant="outline"
              onPress={() => router.push('/(auth)/register')}
            />
          </View>
        </Card>
      )}

      {/* Navigation Links */}
      <Card>
        {[
          { label: t.farms, icon: 'map-outline', route: '/farms' },
          { label: t.notifications, icon: 'notifications-outline', route: '/notifications' },
          { label: t.orders, icon: 'receipt-outline', route: '/orders' },
          { label: t.settings, icon: 'settings-outline', route: '/settings' },
        ].map((item, idx, arr) => (
          <TouchableOpacity
            key={item.route}
            onPress={() => router.push(item.route as any)}
            style={[styles.menuRow, idx < arr.length - 1 && styles.menuBorder]}
          >
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
              <Ionicons name={item.icon as any} size={20} color={COLORS.primary} />
              <Text style={styles.menuLabel}>{item.label}</Text>
            </View>
            <Ionicons name="chevron-forward" size={18} color={COLORS.textMuted} />
          </TouchableOpacity>
        ))}
      </Card>

      <Button
        title={`${lang === 'ta' ? 'மொழியை மாற்று' : 'Switch Language'}: ${t.languageLabel}`}
        variant="secondary"
        onPress={toggleLanguage}
        style={{ marginBottom: 12 }}
      />

      {user ? <Button title={t.logout} variant="danger" onPress={handleLogout} /> : null}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { padding: 16, paddingBottom: 36 },
  title: { fontSize: 22, fontWeight: '800', color: COLORS.textPrimary, marginBottom: 12 },
  profileCard: { alignItems: 'center', paddingVertical: 20 },
  avatar: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: COLORS.primaryTint,
    borderWidth: 1,
    borderColor: COLORS.primaryBorder,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 10,
  },
  avatarText: { fontSize: 24, fontWeight: '800', color: COLORS.primaryDark },
  name: { fontSize: 18, fontWeight: '800', color: COLORS.textPrimary },
  meta: { fontSize: 13, color: COLORS.textSecondary, marginTop: 4 },
  guestTitle: { fontSize: 16, fontWeight: '800', color: COLORS.textPrimary },
  guestSub: { fontSize: 13, color: COLORS.textSecondary, marginTop: 4 },
  menuRow: {
    minHeight: 48,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 10,
  },
  menuBorder: { borderBottomWidth: 1, borderBottomColor: COLORS.border },
  menuLabel: { fontSize: 15, fontWeight: '600', color: COLORS.textPrimary },
});
