import React, { useState } from 'react';
import { ScrollView, View, Text, Image, StyleSheet } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { useLanguage } from '../src/context/LanguageContext';
import { mobileApi } from '../src/services/apiClient';
import { Card, Badge } from '../src/components/ui/Card';
import { Button } from '../src/components/ui/Button';
import { ErrorView } from '../src/components/ui/StateViews';
import { COLORS } from '../src/theme/colors';

export default function CropScannerScreen() {
  const { lang, t } = useLanguage();
  const [imageAsset, setImageAsset] = useState<ImagePicker.ImagePickerAsset | null>(null);
  const [result, setResult] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleCapture = async () => {
    setError('');
    setResult(null);
    const permission = await ImagePicker.requestCameraPermissionsAsync();
    if (!permission.granted) {
      setError('Camera permission is required to capture crop leaf photos.');
      return;
    }
    const picked = await ImagePicker.launchCameraAsync({
      allowsEditing: true,
      quality: 0.7,
    });
    if (!picked.canceled && picked.assets?.[0]) {
      setImageAsset(picked.assets[0]);
    }
  };

  const handlePickLibrary = async () => {
    setError('');
    setResult(null);
    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) {
      setError('Media library permission is required to select a leaf photo.');
      return;
    }
    const picked = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      quality: 0.7,
    });
    if (!picked.canceled && picked.assets?.[0]) {
      setImageAsset(picked.assets[0]);
    }
  };

  const handleAnalyze = async () => {
    if (!imageAsset) return;
    setLoading(true);
    setError('');
    try {
      const form = new FormData();
      form.append('cropName', 'Tomato');
      form.append('file', {
        uri: imageAsset.uri,
        name: imageAsset.fileName || 'leaf.jpg',
        type: imageAsset.mimeType || 'image/jpeg',
      } as any);
      const res: any = await mobileApi.smartFarming.detectDisease(form);
      setResult(res.data);
    } catch (err: any) {
      setError(err.message || 'Leaf screening failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>{t.scanner}</Text>
        <Badge label="Preliminary Screening" tone="amber" />
      </View>
      <Text style={styles.sub}>
        {lang === 'ta'
          ? 'இலை புகைப்படத்தை எடுத்து முதற்கட்ட நோய் ஆய்வுக்கு அனுப்பவும். மருந்து தெளிக்கும் முன் வேளாண் அலுவலரை அணுகவும்.'
          : 'Capture or upload a crop leaf image for preliminary screening. Always confirm with an agricultural officer before chemical spraying.'}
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

      {imageAsset ? (
        <Card>
          <Image source={{ uri: imageAsset.uri }} style={styles.preview} />
          <Button
            title={lang === 'ta' ? 'இலையை ஆய்வு செய்' : 'Analyze Leaf Image'}
            onPress={handleAnalyze}
            loading={loading}
          />
        </Card>
      ) : null}

      {result ? (
        <Card style={styles.resCard}>
          <Badge label={`Severity: ${result.severity}`} tone="amber" />
          {(result.predictions || []).map((p: any) => (
            <View key={p.condition} style={styles.predBox}>
              <Text style={styles.predTitle}>
                {lang === 'ta' ? p.condition_ta : p.condition} ({Math.round(p.confidence * 100)}%)
              </Text>
              <Text style={styles.predBasis}>{p.basis}</Text>
            </View>
          ))}
          <Text style={styles.disclaimer}>{result.model_info?.limitation}</Text>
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
  preview: { width: '100%', height: 220, borderRadius: 12, marginBottom: 12 },
  resCard: { borderColor: COLORS.primaryBorder, backgroundColor: COLORS.primaryTint },
  predBox: { marginTop: 10, backgroundColor: COLORS.surface, padding: 10, borderRadius: 10 },
  predTitle: { fontSize: 14, fontWeight: '700', color: COLORS.textPrimary },
  predBasis: { fontSize: 12, color: COLORS.textSecondary, marginTop: 3 },
  disclaimer: { fontSize: 12, color: COLORS.harvest, marginTop: 10, lineHeight: 17 },
});
