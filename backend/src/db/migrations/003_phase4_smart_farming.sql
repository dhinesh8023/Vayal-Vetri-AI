-- Phase 4 Smart Farming AI Schema Additions
-- Non-destructive migration preserving all Phase 1 & Phase 2 tables and records.

-- 1. Soil Reports (Farmer-saved lab / field readings & AI interpretation)
CREATE TABLE IF NOT EXISTS soil_reports (
  id SERIAL PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  farm_id INTEGER REFERENCES farms(id) ON DELETE SET NULL,
  crop_name VARCHAR(100) NOT NULL DEFAULT 'Tomato',
  ph NUMERIC(4, 2) NOT NULL CHECK (ph >= 3.0 AND ph <= 10.5),
  nitrogen NUMERIC(8, 2) NOT NULL CHECK (nitrogen >= 0),
  phosphorus NUMERIC(8, 2) NOT NULL CHECK (phosphorus >= 0),
  potassium NUMERIC(8, 2) NOT NULL CHECK (potassium >= 0),
  organic_carbon NUMERIC(5, 2),
  analysis_result JSONB NOT NULL,
  expert_verified BOOLEAN NOT NULL DEFAULT FALSE,
  expert_notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2. Disease Reports (Leaf screening uploads & expert verification flag)
CREATE TABLE IF NOT EXISTS disease_reports (
  id SERIAL PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  farm_id INTEGER REFERENCES farms(id) ON DELETE SET NULL,
  crop_name VARCHAR(100) NOT NULL DEFAULT 'Tomato',
  file_name VARCHAR(255) NOT NULL,
  mime_type VARCHAR(100) NOT NULL,
  size_bytes INTEGER NOT NULL CHECK (size_bytes > 0 AND size_bytes <= 5242880),
  prediction_label VARCHAR(200) NOT NULL,
  confidence NUMERIC(4, 2),
  severity VARCHAR(40),
  analysis_result JSONB NOT NULL,
  expert_verified BOOLEAN NOT NULL DEFAULT FALSE,
  expert_notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 3. Saved Smart Farming Recommendations (Crop, Fertilizer, Irrigation, Pest, Yield)
CREATE TABLE IF NOT EXISTS smart_farming_recommendations (
  id SERIAL PRIMARY KEY,
  user_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
  recommendation_type VARCHAR(40) NOT NULL CHECK (
    recommendation_type IN ('crop', 'fertilizer', 'irrigation', 'pest', 'yield')
  ),
  crop_name VARCHAR(100),
  input_payload JSONB NOT NULL,
  result_payload JSONB NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_soil_reports_user ON soil_reports(user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_disease_reports_user ON disease_reports(user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_sf_rec_user_type ON smart_farming_recommendations(user_id, recommendation_type, created_at DESC);
