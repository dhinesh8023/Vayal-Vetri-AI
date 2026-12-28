-- Phase 8: Advanced Farmer Services Schema Additions
-- Non-destructive, idempotent migration preserving all prior tables and data.

-- 1. Farmer Expense Ledger (multi-farm, offline-sync aware)
CREATE TABLE IF NOT EXISTS farmer_expense_ledger (
  id SERIAL PRIMARY KEY,
  farmer_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  farm_id INTEGER REFERENCES farms(id) ON DELETE SET NULL,
  client_id VARCHAR(100),
  category VARCHAR(60) NOT NULL CHECK (category IN ('seeds', 'fertilizer', 'pesticide', 'labor', 'irrigation', 'transport', 'machinery', 'packaging', 'other')),
  crop_name VARCHAR(100),
  amount NUMERIC(12, 2) NOT NULL CHECK (amount >= 0),
  expense_date DATE NOT NULL DEFAULT CURRENT_DATE,
  notes TEXT,
  client_updated_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (farmer_id, client_id)
);

-- 2. Harvest Records
CREATE TABLE IF NOT EXISTS harvest_records (
  id SERIAL PRIMARY KEY,
  farmer_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  farm_id INTEGER REFERENCES farms(id) ON DELETE SET NULL,
  farm_crop_id INTEGER REFERENCES farm_crops(id) ON DELETE SET NULL,
  client_id VARCHAR(100),
  crop_name VARCHAR(100) NOT NULL,
  harvest_date DATE NOT NULL DEFAULT CURRENT_DATE,
  quantity_kg NUMERIC(12, 2) NOT NULL CHECK (quantity_kg > 0),
  quality_grade VARCHAR(30) DEFAULT 'Standard',
  market_name VARCHAR(150),
  unit_price_per_kg NUMERIC(10, 2) CHECK (unit_price_per_kg IS NULL OR unit_price_per_kg >= 0),
  total_income NUMERIC(12, 2) CHECK (total_income IS NULL OR total_income >= 0),
  notes TEXT,
  client_updated_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (farmer_id, client_id)
);

-- 3. Farmer Income Entries
CREATE TABLE IF NOT EXISTS farmer_income_entries (
  id SERIAL PRIMARY KEY,
  farmer_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  farm_id INTEGER REFERENCES farms(id) ON DELETE SET NULL,
  harvest_id INTEGER REFERENCES harvest_records(id) ON DELETE SET NULL,
  client_id VARCHAR(100),
  crop_name VARCHAR(100),
  source_type VARCHAR(40) NOT NULL DEFAULT 'harvest_sale' CHECK (source_type IN ('harvest_sale', 'marketplace_order', 'subsidy', 'other')),
  amount NUMERIC(12, 2) NOT NULL CHECK (amount >= 0),
  entry_date DATE NOT NULL DEFAULT CURRENT_DATE,
  buyer_or_market VARCHAR(150),
  notes TEXT,
  client_updated_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (farmer_id, client_id)
);

-- 4. User Notification Preferences (including FCM token)
CREATE TABLE IF NOT EXISTS notification_preferences (
  user_id INTEGER PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  weather_alerts BOOLEAN NOT NULL DEFAULT TRUE,
  price_alerts BOOLEAN NOT NULL DEFAULT TRUE,
  order_updates BOOLEAN NOT NULL DEFAULT TRUE,
  expert_replies BOOLEAN NOT NULL DEFAULT TRUE,
  push_enabled BOOLEAN NOT NULL DEFAULT FALSE,
  preferred_language VARCHAR(5) NOT NULL DEFAULT 'en' CHECK (preferred_language IN ('en', 'ta')),
  fcm_token TEXT,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 5. Government Scheme Directory (verified public reference links)
CREATE TABLE IF NOT EXISTS government_schemes (
  id SERIAL PRIMARY KEY,
  code VARCHAR(60) UNIQUE NOT NULL,
  name_en VARCHAR(200) NOT NULL,
  name_ta VARCHAR(200) NOT NULL,
  category VARCHAR(60) NOT NULL,
  level VARCHAR(30) NOT NULL CHECK (level IN ('Central', 'Tamil Nadu')),
  summary_en TEXT NOT NULL,
  summary_ta TEXT NOT NULL,
  eligibility_note_en TEXT NOT NULL,
  eligibility_note_ta TEXT NOT NULL,
  official_url TEXT NOT NULL,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Seed verified public schemes (idempotent)
INSERT INTO government_schemes (code, name_en, name_ta, category, level, summary_en, summary_ta, eligibility_note_en, eligibility_note_ta, official_url)
VALUES
  (
    'PM_KISAN',
    'PM-KISAN (Income Support)',
    'பிரதமர் கிசான் சம்மான் நிதி (PM-KISAN)',
    'income_support',
    'Central',
    'Direct income support scheme for eligible landholding farmer families as per Government of India guidelines.',
    'இந்திய அரசின் விதிகளின்படி தகுதியான நிலவுடைமை விவசாயக் குடும்பங்களுக்கான நேரடி வருமான ஆதரவுத் திட்டம்.',
    'Verify current landholding and eKYC eligibility on the official portal.',
    'தற்போதைய நிலவுடைமை மற்றும் eKYC தகுதியை அதிகாரப்பூர்வ இணையதளத்தில் சரிபார்க்கவும்.',
    'https://pmkisan.gov.in/'
  ),
  (
    'PMFBY',
    'PMFBY (Crop Insurance)',
    'பிரதமர் பயிர் காப்பீட்டுத் திட்டம் (PMFBY)',
    'insurance',
    'Central',
    'Crop insurance protection against non-preventable natural risks from pre-sowing to post-harvest stages.',
    'விதைப்புக்கு முன் முதல் அறுவடைக்குப் பின் வரை இயற்கை பேரிடர்களுக்கான பயிர் காப்பீட்டுப் பாதுகாப்பு.',
    'Check notified crops, seasonal cut-off dates, and premium rates for your district.',
    'உங்கள் மாவட்டத்திற்கான அறிவிக்கப்பட்ட பயிர்கள் மற்றும் காலக்கெடுவை சரிபார்க்கவும்.',
    'https://pmfby.gov.in/'
  ),
  (
    'SOIL_HEALTH_CARD',
    'Soil Health Card Scheme',
    'மண் வள அட்டைத் திட்டம்',
    'soil',
    'Central',
    'Provides soil nutrient status assessments and fertilizer dosage advisories for farm plots.',
    'விளைநிலங்களின் மண் சத்து நிலை மற்றும் உரப் பரிந்துரைகளை வழங்கும் திட்டம்.',
    'Available through local agricultural offices and Krishi Vigyan Kendras (KVK).',
    'உள்ளூர் வேளாண்மை அலுவலகங்கள் மற்றும் வேளாண் அறிவியல் மையங்கள் மூலம் அணுகலாம்.',
    'https://soilhealth.dac.gov.in/'
  ),
  (
    'TN_AGRI_PORTAL',
    'Tamil Nadu Agriculture Dept. Schemes',
    'தமிழ்நாடு வேளாண்மைத் துறை திட்டங்கள்',
    'subsidy',
    'Tamil Nadu',
    'State portal listing horticulture, micro-irrigation, machinery subsidies, and Uzhavar Sandhai services.',
    'தோட்டக்கலை, நுண்ணீர் பாசனம், வேளாண் இயந்திர மானியங்கள் மற்றும் உழவர் சந்தை சேவைகளை பட்டியலிடும் மாநில தளம்.',
    'Always confirm current funding availability via the Uzhavar Maiyam or official TN Agrisnet portal.',
    'உழவர் மையம் அல்லது அதிகாரப்பூர்வ TN Agrisnet தளத்தில் தற்போதைய ஒதுக்கீட்டை உறுதிப்படுத்தவும்.',
    'https://www.tnagrisnet.tn.gov.in/'
  ),
  (
    'KISAN_CREDIT_CARD',
    'Kisan Credit Card (KCC)',
    'கிசான் கிரெடிட் கார்டு (KCC)',
    'credit',
    'Central',
    'Institutional short-term credit facility for cultivation expenses, post-harvest needs, and allied activities.',
    'பயிர் சாகுபடி செலவுகள் மற்றும் அறுவடைக்குப் பிந்தைய தேவைகளுக்கான குறுகிய கால கடன் வசதி.',
    'Apply through your nearest public sector, cooperative, or regional rural bank.',
    'அருகிலுள்ள தேசிய, கூட்டுறவு அல்லது கிராமப்புற வங்கி மூலம் விண்ணப்பிக்கலாம்.',
    'https://www.myscheme.gov.in/schemes/kcc'
  )
ON CONFLICT (code) DO NOTHING;

-- 6. Agricultural Expert Consultation Foundation
CREATE TABLE IF NOT EXISTS expert_consultations (
  id SERIAL PRIMARY KEY,
  farmer_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  crop_name VARCHAR(100) NOT NULL,
  topic VARCHAR(120) NOT NULL,
  question TEXT NOT NULL,
  urgency VARCHAR(20) NOT NULL DEFAULT 'normal' CHECK (urgency IN ('low', 'normal', 'high')),
  status VARCHAR(20) NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'answered', 'closed')),
  expert_response TEXT,
  responded_by INTEGER REFERENCES users(id) ON DELETE SET NULL,
  responded_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Indexes
CREATE INDEX IF NOT EXISTS idx_expense_ledger_farmer_date ON farmer_expense_ledger(farmer_id, expense_date DESC);
CREATE INDEX IF NOT EXISTS idx_harvest_records_farmer_date ON harvest_records(farmer_id, harvest_date DESC);
CREATE INDEX IF NOT EXISTS idx_income_entries_farmer_date ON farmer_income_entries(farmer_id, entry_date DESC);
CREATE INDEX IF NOT EXISTS idx_expert_consultations_farmer ON expert_consultations(farmer_id, status, created_at DESC);
