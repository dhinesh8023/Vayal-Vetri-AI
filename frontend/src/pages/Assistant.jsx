import { useState } from 'react';
import { Bot, Send, Mic, Volume2, Trash2 } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { apiClient } from '../services/apiClient';
import { Card, CardBody } from '../components/ui/Card';
import { Button } from '../components/ui/Button';

const suggestedQuestions = [
  'I have 500 kg of tomatoes. Which market gives me the highest net return?',
  'நான் 500 கிலோ தக்காளி விற்க வேண்டும். எந்த மார்க்கெட்டில் அதிக லாபம் கிடைக்கும்?',
  'I have 1000 kg of paddy. Which market is best?',
];

const uiLabels = {
  en: {
    title: 'VayalVetri AI Assistant',
    subtitle: 'Ask in Tamil or English about market prices and NetReturn AI recommendations.',
    clear: 'Clear',
    empty: 'Type a question in Tamil or English, or click a suggested question above.',
    listen: 'Listen',
    placeholder: 'Ask in English or Tamil...',
    send: 'Send',
    networkError: 'Unable to reach assistant service. Please try again.',
  },
  ta: {
    title: 'வயல்வெற்றி AI உதவியாளர்',
    subtitle: 'மண்டி விலைகள் மற்றும் NetReturn AI பரிந்துரைகள் பற்றி தமிழில் அல்லது ஆங்கிலத்தில் கேளுங்கள்.',
    clear: 'அழி',
    empty: 'தமிழ் அல்லது ஆங்கிலத்தில் கேள்வியைத் தட்டச்சு செய்யவும் அல்லது மேலே உள்ள கேள்விகளில் ஒன்றைத் தேர்ந்தெடுக்கவும்.',
    listen: 'கேள்',
    placeholder: 'தமிழில் அல்லது ஆங்கிலத்தில் கேளுங்கள்...',
    send: 'அனுப்பு',
    networkError: 'உதவியாளர் சேவையைத் தொடர்பு கொள்ள முடியவில்லை. மீண்டும் முயற்சிக்கவும்.',
  },
};

export function Assistant() {
  const { lang, setLang } = useLanguage();
  const txt = uiLabels[lang];
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [listening, setListening] = useState(false);

  const speechSupported =
    typeof window !== 'undefined' &&
    Boolean(window.SpeechRecognition || window.webkitSpeechRecognition);

  const speakText = (text, replyLang) => {
    if (typeof window === 'undefined' || !window.speechSynthesis) return;
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(text);
    utter.lang = replyLang === 'ta' ? 'ta-IN' : 'en-IN';
    window.speechSynthesis.speak(utter);
  };

  const handleVoiceInput = () => {
    if (!speechSupported) return;
    const SpeechRecognition =
      window.SpeechRecognition || window.webkitSpeechRecognition;
    const recognition = new SpeechRecognition();
    recognition.lang = lang === 'ta' ? 'ta-IN' : 'en-IN';
    recognition.interimResults = false;
    setListening(true);

    recognition.onresult = (event) => {
      const transcript = event.results[0][0].transcript;
      setInput(transcript);
      setListening(false);
    };
    recognition.onerror = () => setListening(false);
    recognition.onend = () => setListening(false);
    recognition.start();
  };

  const sendMessage = async (textToSend) => {
    const query = (textToSend ?? input).trim();
    if (!query) return;

    setMessages((prev) => [...prev, { role: 'user', text: query }]);
    if (!textToSend) setInput('');
    setLoading(true);

    try {
      const data = await apiClient.post(
        '/assistant/ask',
        { message: query, language: lang },
        { skipAuth: true }
      );
      const replyText = data.reply || 'Unable to process request.';
      const replyLang = data.language || lang;
      setMessages((prev) => [
        ...prev,
        { role: 'assistant', text: replyText, lang: replyLang },
      ]);
    } catch {
      setMessages((prev) => [
        ...prev,
        { role: 'assistant', text: txt.networkError, lang },
      ]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="flex items-center gap-2 text-2xl font-bold text-stone-900">
            <Bot className="h-6 w-6 text-agri-600" />
            <span>{txt.title}</span>
          </h1>
          <p className="text-sm text-stone-500">{txt.subtitle}</p>
        </div>

        <div className="flex items-center gap-2">
          <select
            value={lang}
            onChange={(e) => setLang(e.target.value)}
            aria-label="Assistant language"
            className="rounded-lg border border-stone-300 bg-white px-3 py-1.5 text-sm"
          >
            <option value="en">English</option>
            <option value="ta">தமிழ் (Tamil)</option>
          </select>
          <Button
            variant="outline"
            size="sm"
            onClick={() => setMessages([])}
            disabled={messages.length === 0}
          >
            <Trash2 className="h-4 w-4" />
            <span>{txt.clear}</span>
          </Button>
        </div>
      </div>

      {/* Suggested Questions */}
      <div className="flex flex-wrap gap-2">
        {suggestedQuestions.map((q) => (
          <button
            key={q}
            type="button"
            onClick={() => sendMessage(q)}
            className="rounded-full border border-agri-200 bg-agri-50 px-3.5 py-1.5 text-xs font-medium text-agri-800 hover:bg-agri-100 text-left"
          >
            {q}
          </button>
        ))}
      </div>

      {/* Chat Area */}
      <Card>
        <CardBody className="flex h-[420px] flex-col justify-between p-4">
          <div className="flex-1 space-y-3 overflow-y-auto pr-1">
            {messages.length === 0 ? (
              <div className="flex h-full items-center justify-center px-4 text-center text-sm text-stone-400">
                {txt.empty}
              </div>
            ) : (
              messages.map((m, idx) => (
                <div
                  key={idx}
                  className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}
                >
                  <div
                    className={`max-w-[85%] rounded-2xl px-4 py-2.5 text-sm ${
                      m.role === 'user'
                        ? 'bg-agri-600 text-white'
                        : 'border border-stone-200 bg-stone-50 text-stone-900'
                    }`}
                  >
                    <p>{m.text}</p>
                    {m.role === 'assistant' &&
                      typeof window !== 'undefined' &&
                      window.speechSynthesis && (
                        <button
                          type="button"
                          onClick={() => speakText(m.text, m.lang)}
                          className="mt-1.5 inline-flex items-center gap-1 text-xs text-agri-700 hover:underline"
                        >
                          <Volume2 className="h-3.5 w-3.5" />
                          <span>{txt.listen}</span>
                        </button>
                      )}
                  </div>
                </div>
              ))
            )}
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              sendMessage();
            }}
            className="mt-3 flex items-center gap-2 border-t border-stone-100 pt-3"
          >
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder={txt.placeholder}
              className="flex-1 rounded-lg border border-stone-300 px-3.5 py-2 text-sm focus:border-agri-500 focus:outline-none"
            />
            {speechSupported && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={handleVoiceInput}
                aria-label="Voice input"
                className={listening ? 'border-red-400 text-red-600' : ''}
              >
                <Mic className="h-4 w-4" />
              </Button>
            )}
            <Button type="submit" disabled={loading || !input.trim()}>
              <Send className="h-4 w-4" />
              <span>{loading ? '...' : txt.send}</span>
            </Button>
          </form>
        </CardBody>
      </Card>
    </div>
  );
}
