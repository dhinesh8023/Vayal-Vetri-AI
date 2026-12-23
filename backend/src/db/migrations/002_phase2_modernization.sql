-- Phase 2 Backend Modernization Schema Additions
-- Non-destructive migration preserving all Phase 1 tables and existing records.

-- 1. Refresh Tokens for JWT rotation & session revocation (Web + Mobile)
CREATE TABLE IF NOT EXISTS refresh_tokens (
  id SERIAL PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  token_hash VARCHAR(128) UNIQUE NOT NULL,
  device_info VARCHAR(200),
  expires_at TIMESTAMPTZ NOT NULL,
  revoked_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2. Extend Farmer & Buyer Profiles safely
ALTER TABLE farmer_profiles
  ADD COLUMN IF NOT EXISTS alternate_phone VARCHAR(20),
  ADD COLUMN IF NOT EXISTS farming_experience_years INTEGER CHECK (farming_experience_years IS NULL OR farming_experience_years >= 0),
  ADD COLUMN IF NOT EXISTS primary_irrigation_type VARCHAR(80),
  ADD COLUMN IF NOT EXISTS soil_type VARCHAR(80),
  ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW();

ALTER TABLE buyer_profiles
  ADD COLUMN IF NOT EXISTS gst_number VARCHAR(30),
  ADD COLUMN IF NOT EXISTS business_type VARCHAR(80),
  ADD COLUMN IF NOT EXISTS preferred_districts TEXT,
  ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW();

-- 3. Farms (Land & Location Registry)
CREATE TABLE IF NOT EXISTS farms (
  id SERIAL PRIMARY KEY,
  farmer_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  farm_name VARCHAR(150) NOT NULL,
  area_acres NUMERIC(8, 2) NOT NULL CHECK (area_acres > 0),
  soil_type VARCHAR(80),
  irrigation_type VARCHAR(80),
  village VARCHAR(100) NOT NULL,
  district VARCHAR(100) NOT NULL,
  state VARCHAR(100) NOT NULL DEFAULT 'Tamil Nadu',
  latitude NUMERIC(9, 6),
  longitude NUMERIC(9, 6),
  is_primary BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 4. Farm Crops (Cultivation Cycle Registry per Farm)
CREATE TABLE IF NOT EXISTS farm_crops (
  id SERIAL PRIMARY KEY,
  farm_id INTEGER NOT NULL REFERENCES farms(id) ON DELETE CASCADE,
  farmer_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  crop_id INTEGER NOT NULL REFERENCES crops(id) ON DELETE RESTRICT,
  season VARCHAR(60),
  sowing_date DATE,
  expected_harvest_date DATE,
  area_acres NUMERIC(8, 2) CHECK (area_acres IS NULL OR area_acres > 0),
  estimated_yield_kg NUMERIC(10, 2) CHECK (estimated_yield_kg IS NULL OR estimated_yield_kg >= 0),
  status VARCHAR(20) NOT NULL DEFAULT 'active' CHECK (status IN ('planned', 'active', 'harvested', 'cancelled')),
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 5. Notifications Center
CREATE TABLE IF NOT EXISTS notifications (
  id SERIAL PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  title VARCHAR(180) NOT NULL,
  message TEXT NOT NULL,
  type VARCHAR(40) NOT NULL DEFAULT 'system' CHECK (type IN ('price_alert', 'marketplace', 'system', 'weather', 'farming')),
  is_read BOOLEAN NOT NULL DEFAULT FALSE,
  metadata JSONB,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 6. Secure File Uploads Registry & Listing Image Links
CREATE TABLE IF NOT EXISTS uploaded_files (
  id SERIAL PRIMARY KEY,
  uploader_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  entity_type VARCHAR(40) NOT NULL CHECK (entity_type IN ('listing', 'crop_scan', 'soil_report', 'profile')),
  entity_id INTEGER,
  original_name VARCHAR(255) NOT NULL,
  mime_type VARCHAR(100) NOT NULL,
  size_bytes INTEGER NOT NULL CHECK (size_bytes > 0 AND size_bytes <= 5242880),
  storage_provider VARCHAR(40) NOT NULL DEFAULT 'local_tmp',
  storage_key VARCHAR(255) NOT NULL,
  public_url TEXT,
  checksum_sha256 VARCHAR(64) NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS listing_images (
  id SERIAL PRIMARY KEY,
  listing_id INTEGER NOT NULL REFERENCES produce_listings(id) ON DELETE CASCADE,
  file_id INTEGER NOT NULL REFERENCES uploaded_files(id) ON DELETE CASCADE,
  is_primary BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (listing_id, file_id)
);

-- Phase 2 Performance Indexes
CREATE INDEX IF NOT EXISTS idx_refresh_tokens_user ON refresh_tokens(user_id, expires_at DESC);
CREATE INDEX IF NOT EXISTS idx_farms_farmer ON farms(farmer_id, is_primary DESC);
CREATE INDEX IF NOT EXISTS idx_farm_crops_farm ON farm_crops(farm_id, status);
CREATE INDEX IF NOT EXISTS idx_farm_crops_farmer ON farm_crops(farmer_id, status);
CREATE INDEX IF NOT EXISTS idx_notifications_user_read ON notifications(user_id, is_read, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_uploaded_files_entity ON uploaded_files(entity_type, entity_id);
