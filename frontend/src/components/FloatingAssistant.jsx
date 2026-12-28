import { useState, useRef, useEffect } from 'react';
import { Bot, X, Send, Mic, Volume2, Trash2 } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { useAuth } from '../context/AuthContext';
import { apiClient } from '../services/apiClient';

const QUICK_PROMPTS = [
  '500 kg Tomato best market?',
  '500 kilo thakkali entha sandhai?',
  'நான் 500 கிலோ தக்காளி விற்க வேண்டும்',
  'Irrigation tip for flowering stage',
];

export function FloatingAssistant() {
  const { lang, setLang } = useLanguage();
  const { token } = useAuth();
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [listening, setListening] = useState(false);
  const listRef = useRef(null);

  const speechSupported =
    typeof window !== 'undefined' &&
    Boolean(window.SpeechRecognition || window.webkitSpeechRecognition);

  useEffect(() => {
    if (listRef.current) {
      listRef.current.scrollTop = listRef.current.scrollHeight;
    }
  }, [messages, open]);

  const speakText = (text, replyLang) => {
    if (typeof window === 'undefined' || !window.speechSynthesis) return;
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(text);
    utter.lang = replyLang === 'ta' ? 'ta-IN' : 'en-IN';
    window.speechSynthesis.speak(utter);
  };

  const handleVoice = () => {
    if (!speechSupported) return;
    const Recognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    const recognition = new Recognition();
    recognition.lang = lang === 'ta' ? 'ta-IN' : 'en-IN';
    recognition.interimResults = false;
    setListening(true);
    recognition.onresult = (event) => {
      setInput(event.results[0][0].transcript);
      setListening(false);
    };
    recognition.onerror = () => setListening(false);
    recognition.onend = () => setListening(false);
    recognition.start();
  };

  const send = async (overrideText) => {
    const query = (overrideText ?? input).trim();
    if (!query || loading) return;
    setMessages((prev) => [...prev, { role: 'user', text: query }]);
    if (!overrideText) setInput('');
    setLoading(true);
    try {
      const data = await apiClient.post(
        '/assistant/ask',
        { message: query, language: lang },
        { token, skipAuth: !token }
      );
      setMessages((prev) => [
        ...prev,
        {
          role: 'assistant',
          text: data.reply || 'Unable to process request.',
          lang: data.language || lang,
          source: data.sourceReference || null,
        },
      ]);
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          role: 'assistant',
          text:
            lang === 'ta'
              ? 'உதவியாளர் சேவையைத் தொடர்பு கொள்ள முடியவில்லை.'
              : 'Unable to reach assistant service. Please try again.',
          lang,
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed bottom-20 right-3 z-40 sm:right-5 lg:bottom-6 lg:right-6">
      {open ? (
        <div
          role="dialog"
          aria-label="VayalVetri AI Assistant"
          className="flex h-[min(500px,72vh)] w-[calc(100vw-1.5rem)] max-w-[380px] flex-col overflow-hidden rounded-2xl border border-agri-200 bg-white shadow-2xl"
        >
          {/* Header */}
          <div className="flex items-center justify-between bg-agri-700 px-3.5 py-2.5 text-white">
            <div className="flex items-center gap-2 min-w-0">
              <Bot className="h-5 w-5 shrink-0" />
              <div className="min-w-0">
                <p className="truncate text-sm font-bold leading-tight">
                  {lang === 'ta' ? 'வயல்வெற்றி AI உதவியாளர்' : 'VayalVetri AI Assistant'}
                </p>
                <p className="text-[11px] text-agri-100">Tamil • English • Thanglish</p>
              </div>
            </div>
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => setLang(lang === 'ta' ? 'en' : 'ta')}
                className="rounded px-2 py-1 text-[11px] font-semibold bg-agri-600 hover:bg-agri-500"
                aria-label="Switch assistant language"
              >
                {lang === 'ta' ? 'EN' : 'தமிழ்'}
              </button>
              <button
                type="button"
                onClick={() => setMessages([])}
                className="rounded p-1.5 hover:bg-agri-600"
                aria-label="Clear chat"
              >
                <Trash2 className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="rounded p-1.5 hover:bg-agri-600"
                aria-label="Close assistant"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>

          {/* Messages */}
          <div ref={listRef} className="flex-1 space-y-2.5 overflow-y-auto p-3 bg-stone-50/70">
            {messages.length === 0 ? (
              <div className="space-y-2">
                <p className="text-xs text-stone-500">
                  {lang === 'ta'
                    ? 'தமிழ், ஆங்கிலம் அல்லது Thanglish-ல் கேளுங்கள்:'
                    : 'Ask in English, Tamil, or Thanglish:'}
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {QUICK_PROMPTS.map((q) => (
                    <button
                      key={q}
                      type="button"
                      onClick={() => send(q)}
                      className="rounded-full border border-agri-200 bg-white px-2.5 py-1.5 text-left text-xs font-medium text-agri-800 hover:bg-agri-50"
                    >
                      {q}
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              messages.map((m, idx) => (
                <div
                  key={idx}
                  className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}
                >
                  <div
                    className={`max-w-[85%] rounded-2xl px-3 py-2 text-xs leading-relaxed sm:text-sm ${
                      m.role === 'user'
                        ? 'bg-agri-600 text-white'
                        : 'border border-stone-200 bg-white text-stone-900'
                    }`}
                  >
                    <p>{m.text}</p>
                    {m.source && (
                      <p className="mt-1 text-[10px] text-stone-500">Source: {m.source}</p>
                    )}
                    {m.role === 'assistant' &&
                      typeof window !== 'undefined' &&
                      window.speechSynthesis && (
                        <button
                          type="button"
                          onClick={() => speakText(m.text, m.lang)}
                          className="mt-1 inline-flex items-center gap-1 text-[11px] font-medium text-agri-700 hover:underline"
                        >
                          <Volume2 className="h-3 w-3" />
                          <span>{lang === 'ta' ? 'கேள்' : 'Listen'}</span>
                        </button>
                      )}
                  </div>
                </div>
              ))
            )}
          </div>

          {/* Input Bar */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              send();
            }}
            className="flex items-center gap-1.5 border-t border-stone-200 bg-white p-2.5"
          >
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder={
                lang === 'ta' ? 'தமிழில் / Thanglish-ல் கேளுங்கள்...' : 'Ask in EN / TA / Thanglish...'
              }
              className="min-w-0 flex-1 rounded-lg border border-stone-300 px-3 py-2 text-sm focus:border-agri-600 focus:outline-none"
            />
            {speechSupported && (
              <button
                type="button"
                onClick={handleVoice}
                aria-label="Voice input"
                className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border ${
                  listening
                    ? 'border-red-400 bg-red-50 text-red-600'
                    : 'border-stone-300 bg-white text-stone-700 hover:bg-stone-50'
                }`}
              >
                <Mic className="h-4 w-4" />
              </button>
            )}
            <button
              type="submit"
              disabled={loading || !input.trim()}
              aria-label="Send message"
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-agri-600 text-white hover:bg-agri-700 disabled:opacity-50"
            >
              <Send className="h-4 w-4" />
            </button>
          </form>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => setOpen(true)}
          aria-label="Open VayalVetri AI Assistant"
          className="flex h-12 w-12 items-center justify-center rounded-full bg-agri-600 text-white shadow-lg transition-transform hover:scale-105 hover:bg-agri-700 sm:h-14 sm:w-14"
        >
          <Bot className="h-6 w-6" />
        </button>
      )}
    </div>
  );
}
