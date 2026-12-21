import { Router } from 'express';
import { pool } from '../config/db.js';
import { calculateMarketNetReturns } from '../services/netReturnService.js';

const router = Router();

const CROP_ALIASES = [
  { key: 'Tomato', patterns: ['tomato', 'tomatoes', 'தக்காளி'] },
  { key: 'Onion', patterns: ['onion', 'onions', 'வெங்காயம்'] },
  { key: 'Potato', patterns: ['potato', 'potatoes', 'உருளைக்கிழங்கு'] },
  { key: 'Brinjal', patterns: ['brinjal', 'eggplant', 'கத்திரிக்காய்'] },
  { key: 'Paddy', patterns: ['paddy', 'rice', 'நெல்'] },
  { key: 'Turmeric', patterns: ['turmeric', 'மஞ்சள்'] },
  { key: 'Banana', patterns: ['banana', 'வாழை'] },
  { key: 'Groundnut', patterns: ['groundnut', 'peanut', 'நிலக்கடலை'] },
];

function detectLanguage(text, explicitLang) {
  if (/[\u0B80-\u0BFF]/.test(text)) return 'ta';
  return explicitLang === 'ta' ? 'ta' : 'en';
}

function extractCropKey(text) {
  const lower = text.toLowerCase();
  for (const item of CROP_ALIASES) {
    if (item.patterns.some((p) => lower.includes(p))) {
      return item.key;
    }
  }
  return null;
}

function extractQuantityKg(text) {
  const match = text.match(/(\d+(?:\.\d+)?)\s*(kg|kilo|kgs|கிலோ|quintal|குவிண்டால்)?/i);
  if (!match) return 500;
  const val = Number(match[1]);
  const unit = (match[2] || '').toLowerCase();
  if (unit.includes('quintal') || unit.includes('குவிண்டால்')) return val * 100;
  return val;
}

router.post('/ask', async (req, res) => {
  const { message, language } = req.body;
  if (!message || !String(message).trim()) {
    return res.status(400).json({ error: 'Message is required.' });
  }

  const text = String(message).trim();
  const lang = detectLanguage(text, language);
  const cropKey = extractCropKey(text);
  const quantityKg = extractQuantityKg(text);

  try {
    if (!cropKey) {
      const reply =
        lang === 'ta'
          ? 'தயவுசெய்து பயிரின் பெயரைக் குறிப்பிடவும் (உதாரணம்: தக்காளி, வெங்காயம், நெல், மஞ்சள்).'
          : 'Please mention a crop name (for example: Tomato, Onion, Paddy, or Turmeric) so I can check market prices.';
      return res.json({ language: lang, reply, dataUsed: null });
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
          ? `${cropKey} பயிருக்கான சந்தை விலை தரவுகள் தற்போது தரவுத்தளத்தில் இல்லை.`
          : `No market price records are currently available in the database for ${cropKey}.`;
      return res.json({ language: lang, reply, dataUsed: null });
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

    return res.json({
      language: lang,
      reply,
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

export default router;
