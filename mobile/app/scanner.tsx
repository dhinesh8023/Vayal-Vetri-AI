import React, { useState } from 'react';
import { ScrollView, View, Text, Image, StyleSheet } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { useLanguage } from '../src/context/LanguageContext';
import { Card, Badge } from '../src/components/ui/Card';
import { Button } from '../src/components/ui/Button';
import { ErrorView } from '../src/components/ui/StateViews';
import { COLORS } from '../src/theme/colors';

export default function CropScannerScreen() {
  const { lang, t } = useLanguage();
  const [imageUri, setImageUri] = useState<string | null>(null);
  const [error, setError] = useState('');

  const handleCapture = async () => {
    setError('');
    const permission = await ImagePicker.requestCameraPermissionsAsync();
    if (!permission.granted) {
      setError('Camera permission is required to capture crop leaf photos.');
      return;
    }
    const result = await ImagePicker.launchCameraAsync({
      allowsEditing: true,
      quality: 0.7,
    });
    if (!result.canceled && result.assets?.[0]?.uri) {
      setImageUri(result.assets[0].uri);
    }
  };

  const handlePickLibrary = async () => {
    setError('');
    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) {
      setError('Media library permission is required to select a leaf photo.');
      return;
    }
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      quality: 0.7,
    });
    if (!result.canceled && result.assets?.[0]?.uri) {
      setImageUri(result.assets[0].uri);
    }
  };

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>{t.scanner}</Text>
        <Badge label="Phase 4 AI Preview" tone="amber" />
      </View>
      <Text style={styles.sub}>
        {lang === 'ta'
          ? 'இலை புகைப்படத்தை எடுத்து சரிபார்க்கவும். தானியங்கி நோய் கணிப்பு கட்டம் 4-ல் இணைக்கப்படும்.'
          : 'Capture or upload a crop leaf image with native camera permissions. Automated CNN disease inference launches in Phase 4.'}
      </Text>

      {error ? <ErrorView message={error} /> : null}

      <Card>
        <Button title={lang === 'ta' ? 'கேமரா திற' : 'Take Leaf Photo (Camera)'} onPress={handleCapture} />
        <Button
          title={lang === 'ta' ? 'கேலரியிலிருந்து தேர்ந்தெடு' : 'Choose from Gallery'}
          variant="outline"
          onPress={handlePickLibrary}
          style={{ marginTop: 10 }}
        />
      </Card>

      {imageUri ? (
        <Card>
          <Image source={{ uri: imageUri }} style={styles.preview} />
          <Text style={styles.note}>
            Image staged locally. AI pathology model endpoint connects in Phase 4.
          </Text>
        </Card>
      ) : null}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { padding: 16, paddingBottom: 32 },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 },
  title: { fontSize: 22, fontWeight: '800', color: COLORS.textPrimary },
  sub: { fontSize: 13, color: COLORS.textSecondary, marginBottom: 14, lineHeight: 19 },
  preview: { width: '100%', height: 220, borderRadius: 12, marginBottom: 10 },
  note: { fontSize: 12, color: COLORS.harvest, fontWeight: '600' },
});
