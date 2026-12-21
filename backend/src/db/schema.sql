-- VayalVetri AI - Phase 1 PostgreSQL Database Schema

-- 1. Users
CREATE TABLE IF NOT EXISTS users (
  id SERIAL PRIMARY KEY,
  role VARCHAR(20) NOT NULL CHECK (role IN ('farmer', 'buyer', 'admin')),
  mobile_number VARCHAR(20) UNIQUE NOT NULL,
  email VARCHAR(255) UNIQUE,
  password_hash TEXT NOT NULL,
  preferred_language VARCHAR(5) NOT NULL DEFAULT 'en' CHECK (preferred_language IN ('en', 'ta')),
  is_verified BOOLEAN NOT NULL DEFAULT FALSE,
  is_suspended BOOLEAN NOT NULL DEFAULT FALSE,
  is_demo BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2. Farmer Profiles
CREATE TABLE IF NOT EXISTS farmer_profiles (
  user_id INTEGER PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  full_name VARCHAR(150) NOT NULL,
  district VARCHAR(100) NOT NULL,
  village VARCHAR(100) NOT NULL,
  preferred_crops TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 3. Buyer Profiles
CREATE TABLE IF NOT EXISTS buyer_profiles (
  user_id INTEGER PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  business_name VARCHAR(180) NOT NULL,
  contact_person VARCHAR(150) NOT NULL,
  business_location VARCHAR(150) NOT NULL,
  crops_purchased TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 4. Crops
CREATE TABLE IF NOT EXISTS crops (
  id SERIAL PRIMARY KEY,
  name_en VARCHAR(100) NOT NULL UNIQUE,
  name_ta VARCHAR(100) NOT NULL,
  category VARCHAR(50) NOT NULL,
  default_unit VARCHAR(20) NOT NULL DEFAULT 'quintal',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 5. Markets (Mandis)
CREATE TABLE IF NOT EXISTS markets (
  id SERIAL PRIMARY KEY,
  name VARCHAR(150) NOT NULL,
  district VARCHAR(100) NOT NULL,
  state VARCHAR(80) NOT NULL DEFAULT 'Tamil Nadu',
  mandi_fee_percent NUMERIC(5, 2) NOT NULL DEFAULT 1.00,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (name, district)
);

-- 6. Market Prices
CREATE TABLE IF NOT EXISTS market_prices (
  id SERIAL PRIMARY KEY,
  crop_id INTEGER NOT NULL REFERENCES crops(id) ON DELETE CASCADE,
  market_id INTEGER NOT NULL REFERENCES markets(id) ON DELETE CASCADE,
  min_price NUMERIC(10, 2) NOT NULL,
  max_price NUMERIC(10, 2) NOT NULL,
  modal_price NUMERIC(10, 2) NOT NULL,
  unit VARCHAR(20) NOT NULL DEFAULT 'quintal',
  source_name VARCHAR(120) NOT NULL,
  source_date DATE NOT NULL,
  data_type VARCHAR(20) NOT NULL DEFAULT 'demo' CHECK (data_type IN ('live', 'delayed', 'historical', 'forecast', 'manual', 'demo')),
  is_verified BOOLEAN NOT NULL DEFAULT FALSE,
  is_demo BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 7. Market Arrivals
CREATE TABLE IF NOT EXISTS market_arrivals (
  id SERIAL PRIMARY KEY,
  crop_id INTEGER NOT NULL REFERENCES crops(id) ON DELETE CASCADE,
  market_id INTEGER NOT NULL REFERENCES markets(id) ON DELETE CASCADE,
  arrival_quantity NUMERIC(12, 2) NOT NULL,
  unit VARCHAR(20) NOT NULL DEFAULT 'quintal',
  source_name VARCHAR(120) NOT NULL,
  recorded_date DATE NOT NULL,
  is_demo BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 8. Price Forecasts
CREATE TABLE IF NOT EXISTS price_forecasts (
  id SERIAL PRIMARY KEY,
  crop_id INTEGER NOT NULL REFERENCES crops(id) ON DELETE CASCADE,
  market_id INTEGER NOT NULL REFERENCES markets(id) ON DELETE CASCADE,
  forecast_date DATE NOT NULL,
  horizon_days INTEGER NOT NULL CHECK (horizon_days IN (7, 14, 30)),
  predicted_price NUMERIC(10, 2) NOT NULL,
  unit VARCHAR(20) NOT NULL DEFAULT 'quintal',
  confidence_score NUMERIC(5, 2) NOT NULL CHECK (confidence_score >= 0 AND confidence_score <= 100),
  model_version VARCHAR(50) NOT NULL DEFAULT 'v1.0',
  is_demo BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 9. Transport Costs
CREATE TABLE IF NOT EXISTS transport_costs (
  id SERIAL PRIMARY KEY,
  origin_district VARCHAR(100) NOT NULL,
  market_id INTEGER NOT NULL REFERENCES markets(id) ON DELETE CASCADE,
  distance_km NUMERIC(8, 2) NOT NULL,
  cost_per_km_per_quintal NUMERIC(8, 2) NOT NULL,
  loading_unloading_fee NUMERIC(10, 2) NOT NULL DEFAULT 0,
  unit VARCHAR(20) NOT NULL DEFAULT 'quintal',
  is_demo BOOLEAN NOT NULL DEFAULT FALSE,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (origin_district, market_id)
);

-- 10. Farmer Expenses
CREATE TABLE IF NOT EXISTS farmer_expenses (
  id SERIAL PRIMARY KEY,
  farmer_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  crop_id INTEGER NOT NULL REFERENCES crops(id) ON DELETE CASCADE,
  seed_cost NUMERIC(10, 2) NOT NULL DEFAULT 0,
  fertilizer_cost NUMERIC(10, 2) NOT NULL DEFAULT 0,
  labor_cost NUMERIC(10, 2) NOT NULL DEFAULT 0,
  irrigation_cost NUMERIC(10, 2) NOT NULL DEFAULT 0,
  other_cost NUMERIC(10, 2) NOT NULL DEFAULT 0,
  area_acres NUMERIC(6, 2) NOT NULL DEFAULT 1.00,
  season VARCHAR(40),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 11. Net Return Results
CREATE TABLE IF NOT EXISTS net_return_results (
  id SERIAL PRIMARY KEY,
  farmer_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  crop_id INTEGER NOT NULL REFERENCES crops(id) ON DELETE CASCADE,
  market_id INTEGER NOT NULL REFERENCES markets(id) ON DELETE CASCADE,
  quantity NUMERIC(10, 2) NOT NULL,
  unit VARCHAR(20) NOT NULL DEFAULT 'quintal',
  gross_revenue NUMERIC(12, 2) NOT NULL,
  transport_cost NUMERIC(10, 2) NOT NULL,
  production_cost NUMERIC(10, 2) NOT NULL DEFAULT 0,
  mandi_fee NUMERIC(10, 2) NOT NULL DEFAULT 0,
  net_profit NUMERIC(12, 2) NOT NULL,
  is_recommended BOOLEAN NOT NULL DEFAULT FALSE,
  calculated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 12. Produce Listings (Farmer-to-Buyer Marketplace)
CREATE TABLE IF NOT EXISTS produce_listings (
  id SERIAL PRIMARY KEY,
  farmer_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  crop_id INTEGER NOT NULL REFERENCES crops(id) ON DELETE CASCADE,
  quantity NUMERIC(10, 2) NOT NULL CHECK (quantity > 0),
  unit VARCHAR(20) NOT NULL DEFAULT 'kg',
  expected_price NUMERIC(10, 2) NOT NULL CHECK (expected_price > 0),
  grade VARCHAR(50) NOT NULL DEFAULT 'Grade A',
  harvest_date DATE,
  village VARCHAR(100),
  district VARCHAR(100) NOT NULL,
  location VARCHAR(150),
  share_contact BOOLEAN NOT NULL DEFAULT TRUE,
  status VARCHAR(20) NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'matched', 'sold', 'closed')),
  is_reported BOOLEAN NOT NULL DEFAULT FALSE,
  report_reason TEXT,
  moderation_status VARCHAR(20) NOT NULL DEFAULT 'active' CHECK (moderation_status IN ('active', 'flagged', 'removed')),
  is_demo BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 12b. Buyer Enquiries
CREATE TABLE IF NOT EXISTS buyer_enquiries (
  id SERIAL PRIMARY KEY,
  listing_id INTEGER NOT NULL REFERENCES produce_listings(id) ON DELETE CASCADE,
  buyer_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  offered_price NUMERIC(10, 2),
  requested_quantity NUMERIC(10, 2),
  message TEXT NOT NULL,
  status VARCHAR(20) NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'accepted', 'declined')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 13. Saved Crops
CREATE TABLE IF NOT EXISTS saved_crops (
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  crop_id INTEGER NOT NULL REFERENCES crops(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (user_id, crop_id)
);

-- 14. Price Alerts
CREATE TABLE IF NOT EXISTS price_alerts (
  id SERIAL PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  crop_id INTEGER NOT NULL REFERENCES crops(id) ON DELETE CASCADE,
  market_id INTEGER REFERENCES markets(id) ON DELETE SET NULL,
  target_price NUMERIC(10, 2) NOT NULL,
  unit VARCHAR(20) NOT NULL DEFAULT 'quintal',
  condition VARCHAR(10) NOT NULL DEFAULT 'above' CHECK (condition IN ('above', 'below')),
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  triggered_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 15. Assistant Conversations
CREATE TABLE IF NOT EXISTS assistant_conversations (
  id SERIAL PRIMARY KEY,
  user_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
  language VARCHAR(5) NOT NULL DEFAULT 'en' CHECK (language IN ('en', 'ta')),
  user_message TEXT NOT NULL,
  assistant_reply TEXT NOT NULL,
  intent VARCHAR(60),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 16. System Logs (Errors & Admin Activity)
CREATE TABLE IF NOT EXISTS system_logs (
  id SERIAL PRIMARY KEY,
  level VARCHAR(20) NOT NULL DEFAULT 'info' CHECK (level IN ('info', 'warn', 'error')),
  category VARCHAR(60) NOT NULL DEFAULT 'system',
  message TEXT NOT NULL,
  details JSONB,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Indexes for query performance
CREATE INDEX IF NOT EXISTS idx_users_role ON users(role);
CREATE INDEX IF NOT EXISTS idx_market_prices_crop_market_date ON market_prices(crop_id, market_id, source_date DESC);
CREATE INDEX IF NOT EXISTS idx_market_arrivals_crop_market_date ON market_arrivals(crop_id, market_id, recorded_date DESC);
CREATE INDEX IF NOT EXISTS idx_price_forecasts_crop_market ON price_forecasts(crop_id, market_id, forecast_date);
CREATE INDEX IF NOT EXISTS idx_net_return_farmer ON net_return_results(farmer_id, calculated_at DESC);
CREATE INDEX IF NOT EXISTS idx_produce_listings_status_district ON produce_listings(status, district);
CREATE INDEX IF NOT EXISTS idx_produce_listings_moderation ON produce_listings(moderation_status, is_reported);
CREATE INDEX IF NOT EXISTS idx_buyer_enquiries_listing ON buyer_enquiries(listing_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_buyer_enquiries_buyer ON buyer_enquiries(buyer_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_price_alerts_user_active ON price_alerts(user_id, is_active);
CREATE INDEX IF NOT EXISTS idx_assistant_user_created ON assistant_conversations(user_id, created_at DESC);
