import { Router } from 'express';
import { pool } from '../config/db.js';
import { authenticateToken, optionalAuthenticate } from '../middleware/auth.js';
import { calculateMarketNetReturns } from '../services/netReturnService.js';

const router = Router();

const CROP_ALIASES = [
  { key: 'Tomato', patterns: ['tomato', 'tomatoes', 'தக்காளி', 'thakkali', 'thakali'] },
  { key: 'Onion', patterns: ['onion', 'onions', 'வெங்காயம்', 'vengayam', 'vengaym'] },
  { key: 'Potato', patterns: ['potato', 'potatoes', 'உருளைக்கிழங்கு', 'urulai', 'urulaikilangu'] },
  { key: 'Brinjal', patterns: ['brinjal', 'eggplant', 'கத்திரிக்காய்', 'kathirikai', 'kathiri'] },
  { key: 'Paddy', patterns: ['paddy', 'rice', 'நெல்', 'nel', 'nellu'] },
  { key: 'Turmeric', patterns: ['turmeric', 'மஞ்சள்', 'manjal'] },
  { key: 'Banana', patterns: ['banana', 'வாழை', 'vazhai', 'vaazhai'] },
  { key: 'Groundnut', patterns: ['groundnut', 'peanut', 'நிலக்கடலை', 'kadalai', 'nilakadalai'] },
];

const THANGLISH_MARKERS = [
  'epdi', 'eppadi', 'enna', 'entha', 'evvalavu', 'evalo', 'laabam', 'labam',
  'vilai', 'vila', 'sandhai', 'thakkali', 'vengayam', 'manjal', 'vikkalam',
  'kilo', 'than', 'iruku', 'venum', 'mazhai', 'urama', 'poochi', 'marundhu',
];

const FARMING_GUIDES = {
  irrigation: {
    en: 'For irrigation guidance, check root-zone moisture first and avoid watering during high rain probability. Use our Weather & Smart Farming → Irrigation Scheduler for crop-stage recommendations.',
    ta: 'நீர்ப்பாசனத்திற்கு முன் வேர் மண்டல ஈரப்பதத்தைச் சரிபார்க்கவும். அதிக மழை வாய்ப்பு இருந்தால் பாசனத்தைத் தவிர்க்கவும். ஸ்மார்ட் விவசாயம் → பாசன அட்டவணையைப் பயன்படுத்தவும்.',
    source: 'VayalVetri AI Smart Farming Reference Guide',
  },
  fertilizer: {
    en: 'We never invent exact chemical fertilizer dosages without soil test values. Use Smart Farming → Soil & Fertilizer with your Soil Health Card (pH, N, P, K) or confirm with your local Agricultural Officer.',
    ta: 'மண் பரிசோதனை அறிக்கை இன்றி துல்லியமான உர அளவை நாங்கள் கணிப்பதில்லை. உங்கள் மண் ஆரோக்கிய அட்டை (pH, N, P, K) அளவுகளுடன் ஸ்மார்ட் விவசாயம் → மண் & உரம் பகுதியைப் பயன்படுத்தவும் அல்லது வேளாண் அலுவலரை அணுகவும்.',
    source: 'VayalVetri AI Soil Health Card Reference',
  },
  pest: {
    en: 'For pest symptoms, start with IPM monitoring (sticky/pheromone traps and neem-based checks). Do not apply restricted pesticides without confirmation from your local Uzhavar Maiyam or agricultural extension officer.',
    ta: 'பூச்சி தாக்குதலுக்கு முதலில் மஞ்சள் ஒட்டும் பொறி மற்றும் வேப்பெண்ணெய் போன்ற IPM முறைகளைப் பயன்படுத்தவும். வேளாண் அலுவலரின் உறுதிப்பாடு இன்றி இரசாயனப் பூச்சிக்கொல்லிகளைத் தெளிக்க வேண்டாம்.',
    source: 'VayalVetri AI IPM Advisory Guide',
  },
  scheme: {
    en: 'I do not invent government subsidy or scheme eligibility rules. Please verify current Tamil Nadu / Central agricultural schemes on official portals (such as tn.gov.in / pmkisan.gov.in) or at your nearest Uzhavar Maiyam.',
    ta: 'அரசு மானியங்கள் மற்றும் திட்டத் தகுதி விவரங்களை நான் யூகிக்க மாட்டேன். தயவுசெய்து அதிகாரப்பூர்வ அரசு இணையதளங்களில் (tn.gov.in / pmkisan.gov.in) அல்லது அருகிலுள்ள உழவர் மையத்தில் உறுதிப்படுத்தவும்.',
    source: 'Verified Uncertainty Guard',
  },
  weather: {
    en: 'Check live district temperature, humidity, wind speed, and 7-day rainfall directly in the Weather Info module (powered by Open-Meteo).',
    ta: 'மாவட்ட நேரடி வெப்பநிலை, காற்று, ஈரப்பதம் மற்றும் 7-நாள் மழை முன்னறிவிப்பை வானிலை தகவல் (Weather Info) பகுதியில் காணலாம்.',
    source: 'Open-Meteo Live Meteorological API',
  },
};

export function detectLanguage(text, explicitLang) {
  if (/[\u0B80-\u0BFF]/.test(text)) return 'ta';
  const lower = text.toLowerCase();
  if (THANGLISH_MARKERS.some((w) => lower.includes(w))) {
    return explicitLang === 'en' ? 'en' : 'ta';
  }
  return explicitLang === 'ta' ? 'ta' : 'en';
}

export function extractCropKey(text) {
  const lower = text.toLowerCase();
  for (const item of CROP_ALIASES) {
    if (item.patterns.some((p) => lower.includes(p))) {
      return item.key;
    }
  }
  return null;
}

export function extractQuantityKg(text) {
  const match = text.match(/(\d+(?:\.\d+)?)\s*(kg|kilo|kgs|கிலோ|quintal|குவிண்டால்)?/i);
  if (!match) return 500;
  const val = Number(match[1]);
  const unit = (match[2] || '').toLowerCase();
  if (unit.includes('quintal') || unit.includes('குவிண்டால்')) return val * 100;
  return val;
}

export function detectIntent(text) {
  const lower = text.toLowerCase();
  if (/(scheme|subsidy|pm\s*kisan|loan|insurance|மானியம்|திட்டம்|கடன்)/.test(lower)) return 'scheme';
  if (/(pest|insect|worm|whitefly|aphid|disease|blight|spot|பூச்சி|நோய்|மருந்து|marundhu|poochi)/.test(lower)) return 'pest';
  if (/(fertilizer|npk|urea|dap|soil|ph|உரம்|மண்|uram|urama)/.test(lower)) return 'fertilizer';
  if (/(irrigat|water|drip|பாசனம்|தண்ணீர்|நீர்)/.test(lower)) return 'irrigation';
  if (/(weather|rain|mazhai|forecast|temp|வானிலை|மழை)/.test(lower)) return 'weather';
  return 'market';
}

async function persistConversation({ userId, language, userMessage, assistantReply, intent }) {
  try {
    await pool.query(
      `INSERT INTO assistant_conversations (user_id, language, user_message, assistant_reply, intent)
       VALUES ($1, $2, $3, $4, $5)`,
      [userId || null, language, userMessage, assistantReply, intent]
    );
  } catch {
    // Non-blocking persistence (e.g., unit tests without DB)
  }
}

router.post('/ask', optionalAuthenticate, async (req, res) => {
  const { message, language } = req.body;
  if (!message || !String(message).trim()) {
    return res.status(400).json({ error: 'Message is required.' });
  }

  const text = String(message).trim();
  const lang = detectLanguage(text, language);
  const cropKey = extractCropKey(text);
  const quantityKg = extractQuantityKg(text);
  const intent = detectIntent(text);
  const isThanglish = !/[\u0B80-\u0BFF]/.test(text) && THANGLISH_MARKERS.some((w) => text.toLowerCase().includes(w));

  try {
    // 1. Knowledge-guided non-market intents (with explicit uncertainty/source refs)
    if (intent !== 'market' && FARMING_GUIDES[intent]) {
      const guide = FARMING_GUIDES[intent];
      const reply = lang === 'ta' ? guide.ta : guide.en;
      await persistConversation({
        userId: req.user?.id,
        language: lang,
        userMessage: text,
        assistantReply: reply,
        intent,
      });
      return res.json({
        language: lang,
        inputStyle: isThanglish ? 'thanglish' : lang,
        intent,
        reply,
        sourceReference: guide.source,
        expertVerificationRecommended: intent === 'pest' || intent === 'fertilizer' || intent === 'scheme',
        dataUsed: null,
      });
    }

    // 2. Market price & NetReturn AI grounded lookup
    if (!cropKey) {
      const reply =
        lang === 'ta'
          ? 'தயவுசெய்து பயிரின் பெயரைக் குறிப்பிடவும் (உதாரணம்: தக்காளி / thakkali, வெங்காயம் / vengayam, நெல் / nel, மஞ்சள் / manjal). உரங்கள், பாசனம், வானிலை அல்லது பூச்சி கட்டுப்பாடு குறித்தும் கேட்கலாம்.'
          : 'Please mention a crop name (e.g., Tomato, Onion, Paddy, Turmeric — Tamil/Thanglish also supported) to compare market net returns. You can also ask about irrigation, soil/fertilizer, pests, or weather.';
      return res.json({
        language: lang,
        inputStyle: isThanglish ? 'thanglish' : lang,
        intent: 'clarify',
        reply,
        sourceReference: null,
        dataUsed: null,
      });
    }

    const pricesRes = await pool.query(
      `SELECT mp.modal_price, mp.unit, mp.source_name, mp.source_date, mp.is_demo,
              m.name AS market_name, m.district, c.name_en, c.name_ta
       FROM market_prices mp
       JOIN crops c ON c.id = mp.crop_id
       JOIN markets m ON m.id = mp.market_id
       WHERE LOWER(c.name_en) LIKE $1
       ORDER BY mp.source_date DESC
       LIMIT 5`,
      [`%${cropKey.toLowerCase()}%`]
    );

    if (pricesRes.rows.length === 0) {
      const reply =
        lang === 'ta'
          ? `${cropKey} பயிருக்கான சந்தை விலை தரவுகள் தற்போது தரவுத்தளத்தில் இல்லை. தயவுசெய்து அருகிலுள்ள உழவர் சந்தையைச் சரிபார்க்கவும்.`
          : `No market price records are currently available in the database for ${cropKey}. Please check your local mandi rates directly.`;
      return res.json({
        language: lang,
        inputStyle: isThanglish ? 'thanglish' : lang,
        intent: 'market_no_data',
        reply,
        sourceReference: 'VayalVetri PostgreSQL Market Records',
        dataUsed: null,
      });
    }

    const marketsForCalc = pricesRes.rows.map((row) => {
      const perKg =
        row.unit === 'quintal' ? Number(row.modal_price) / 100 : Number(row.modal_price);
      return {
        marketName: `${row.market_name} (${row.district})`,
        sellingPricePerKg: Number(perKg.toFixed(2)),
        transportExpense: 300,
        dataFreshness: `${row.source_name} (${new Date(row.source_date).toLocaleDateString()})`,
      };
    });

    const netResult = calculateMarketNetReturns({
      quantityKg,
      markets: marketsForCalc,
    });

    const best = netResult.recommended;
    const sampleRow = pricesRes.rows[0];
    const sourceDate = new Date(sampleRow.source_date).toLocaleDateString();

    const reply =
      lang === 'ta'
        ? `கிடைக்கக்கூடிய தரவுகளின் அடிப்படையில் (${sampleRow.source_name}, ${sourceDate}), ${quantityKg} கிலோ ${sampleRow.name_ta} விற்பனைக்கு ${best.marketName} அதிகபட்ச நிகர லாபமாக ₹${best.estimatedNetReturn.toLocaleString()} தரும் என மதிப்பிடப்பட்டுள்ளது. விற்பனைக்கு முன் போக்குவரத்து செலவு மற்றும் இன்றைய சந்தை விலையைச் சரிபார்க்கவும்.`
        : `Based on the available data (${sampleRow.source_name}, ${sourceDate}), for ${quantityKg} kg of ${sampleRow.name_en}, ${best.marketName} gives the highest estimated net return of ₹${best.estimatedNetReturn.toLocaleString()} after estimated expenses. Please verify transportation costs and current market prices before selling.`;

    await persistConversation({
      userId: req.user?.id,
      language: lang,
      userMessage: text,
      assistantReply: reply,
      intent: 'market_net_return',
    });

    return res.json({
      language: lang,
      inputStyle: isThanglish ? 'thanglish' : lang,
      intent: 'market_net_return',
      reply,
      sourceReference: `${sampleRow.source_name} (${sourceDate})`,
      expertVerificationRecommended: false,
      dataUsed: {
        crop: sampleRow.name_en,
        quantityKg,
        recommendedMarket: best.marketName,
        estimatedNetReturn: best.estimatedNetReturn,
        source: sampleRow.source_name,
        sourceDate,
      },
    });
  } catch {
    return res.status(500).json({ error: 'Assistant failed to process your request.' });
  }
});

router.get('/history', authenticateToken, async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT id, language, user_message, assistant_reply, intent, created_at
       FROM assistant_conversations
       WHERE user_id = $1
       ORDER BY created_at DESC
       LIMIT 30`,
      [req.user.id]
    );
    return res.json({ history: result.rows });
  } catch {
    return res.status(500).json({ error: 'Failed to load conversation history.' });
  }
});

router.delete('/history', authenticateToken, async (req, res) => {
  try {
    await pool.query(`DELETE FROM assistant_conversations WHERE user_id = $1`, [req.user.id]);
    return res.json({ message: 'Conversation history cleared.' });
  } catch {
    return res.status(500).json({ error: 'Failed to clear conversation history.' });
  }
});

export default router;
