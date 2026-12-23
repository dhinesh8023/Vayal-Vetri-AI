import React, { useState } from 'react';
import {
  ScrollView,
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { useLanguage } from '../src/context/LanguageContext';
import { mobileApi } from '../src/services/apiClient';
import { Card } from '../src/components/ui/Card';
import { Input } from '../src/components/ui/Input';
import { Button } from '../src/components/ui/Button';
import { COLORS } from '../src/theme/colors';

interface Msg {
  role: 'user' | 'assistant';
  text: string;
}

const SUGGESTIONS = [
  'I have 500 kg of tomatoes. Which market gives me the highest net return?',
  'நான் 500 கிலோ தக்காளி விற்க வேண்டும். எந்த மார்க்கெட்டில் அதிக லாபம் கிடைக்கும்?',
];

export default function AssistantScreen() {
  const { lang, t } = useLanguage();
  const [messages, setMessages] = useState<Msg[]>([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);

  const send = async (queryText?: string) => {
    const q = (queryText ?? input).trim();
    if (!q) return;
    setMessages((prev) => [...prev, { role: 'user', text: q }]);
    if (!queryText) setInput('');
    setLoading(true);
    try {
      const res = await mobileApi.assistant.ask(q, lang);
      setMessages((prev) => [
        ...prev,
        { role: 'assistant', text: res.reply || 'No reply returned.' },
      ]);
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          role: 'assistant',
          text:
            lang === 'ta'
              ? 'சேவையைத் தொடர்பு கொள்ள முடியவில்லை.'
              : 'Unable to reach assistant service.',
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView
      style={{ flex: 1 }}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView contentContainerStyle={styles.container}>
        <Text style={styles.title}>{t.assistant}</Text>
        <Text style={styles.subtitle}>
          {lang === 'ta'
            ? 'தமிழ் அல்லது ஆங்கிலத்தில் மண்டி மற்றும் நிகர லாபம் பற்றி கேளுங்கள்'
            : 'Ask in Tamil or English backed by live mandi & NetReturn APIs'}
        </Text>

        <View style={styles.chips}>
          {SUGGESTIONS.map((s) => (
            <TouchableOpacity key={s} onPress={() => send(s)} style={styles.chip}>
              <Text style={styles.chipText}>{s}</Text>
            </TouchableOpacity>
          ))}
        </View>

        <Card style={{ minHeight: 260 }}>
          {messages.length === 0 ? (
            <Text style={styles.empty}>
              {lang === 'ta'
                ? 'கேள்வியைத் தட்டச்சு செய்யவும் அல்லது மேலே உள்ள உதாரணத்தைத் தட்டவும்.'
                : 'Type a question below or tap a suggested prompt above.'}
            </Text>
          ) : (
            messages.map((m, idx) => (
              <View
                key={idx}
                style={[styles.bubble, m.role === 'user' ? styles.userBubble : styles.botBubble]}
              >
                <Text style={m.role === 'user' ? styles.userText : styles.botText}>
                  {m.text}
                </Text>
              </View>
            ))
          )}
        </Card>

        <Input
          placeholder={lang === 'ta' ? 'தமிழில் அல்லது ஆங்கிலத்தில் கேளுங்கள்...' : 'Ask a question...'}
          value={input}
          onChangeText={setInput}
        />
        <Button title={lang === 'ta' ? 'அனுப்பு' : 'Send Question'} onPress={() => send()} loading={loading} />
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { padding: 16, paddingBottom: 40 },
  title: { fontSize: 22, fontWeight: '800', color: COLORS.textPrimary },
  subtitle: { fontSize: 13, color: COLORS.textSecondary, marginTop: 2, marginBottom: 12 },
  chips: { gap: 8, marginBottom: 12 },
  chip: {
    borderWidth: 1,
    borderColor: COLORS.primaryBorder,
    backgroundColor: COLORS.primaryTint,
    borderRadius: 12,
    padding: 10,
  },
  chipText: { fontSize: 13, color: COLORS.primaryDark, fontWeight: '600' },
  empty: { color: COLORS.textMuted, textAlign: 'center', marginTop: 60, fontSize: 13 },
  bubble: { borderRadius: 12, padding: 12, marginBottom: 8, maxWidth: '88%' },
  userBubble: { alignSelf: 'flex-end', backgroundColor: COLORS.primary },
  botBubble: { alignSelf: 'flex-start', backgroundColor: '#f5f5f4', borderWidth: 1, borderColor: COLORS.border },
  userText: { color: COLORS.surface, fontSize: 14 },
  botText: { color: COLORS.textPrimary, fontSize: 14, lineHeight: 20 },
});
