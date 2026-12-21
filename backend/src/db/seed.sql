-- VayalVetri AI - Phase 1 Seed Data (Demo & Testing)
-- Note: Demo records are flagged with is_demo = TRUE to distinguish from verified production data.

-- Crops
INSERT INTO crops (name_en, name_ta, category, default_unit) VALUES
  ('Tomato', 'தக்காளி', 'Vegetables', 'quintal'),
  ('Onion', 'வெங்காயம்', 'Vegetables', 'quintal'),
  ('Potato', 'உருளைக்கிழங்கு', 'Vegetables', 'quintal'),
  ('Brinjal', 'கத்திரிக்காய்', 'Vegetables', 'quintal'),
  ('Paddy (ADT-43)', 'நெல் (ADT-43)', 'Cereals', 'quintal'),
  ('Turmeric (Finger)', 'மஞ்சள்', 'Spices', 'quintal'),
  ('Banana (Poovan)', 'வாழை (பூவன்)', 'Fruits', 'quintal'),
  ('Groundnut (TMV-7)', 'நிலக்கடலை', 'Oilseeds', 'quintal'),
  ('Sugarcane', 'கரும்பு', 'Cash Crops', 'ton')
ON CONFLICT (name_en) DO NOTHING;

-- Markets
INSERT INTO markets (name, district, state, mandi_fee_percent, is_active) VALUES
  ('Thanjavur Regulated Market', 'Thanjavur', 'Tamil Nadu', 1.00, TRUE),
  ('Erode Turmeric Market', 'Erode', 'Tamil Nadu', 1.50, TRUE),
  ('Madurai Central Mandi', 'Madurai', 'Tamil Nadu', 1.00, TRUE),
  ('Trichy Gandhi Market', 'Tiruchirappalli', 'Tamil Nadu', 1.25, TRUE),
  ('Villupuram Agri Mandi', 'Villupuram', 'Tamil Nadu', 1.00, TRUE),
  ('Dharmapuri Uzhavar Sandhai', 'Dharmapuri', 'Tamil Nadu', 1.00, TRUE)
ON CONFLICT (name, district) DO NOTHING;

-- 14-day Tomato historical prices in Dharmapuri & Madurai (Demo) for Forecasting & Smart Mandi
INSERT INTO market_prices (crop_id, market_id, min_price, max_price, modal_price, unit, source_name, source_date, is_verified, is_demo)
SELECT c.id, m.id,
       2000 + (d * 20), 2400 + (d * 25), 2200 + (d * 22),
       'quintal', 'Agmarknet Demo Feed', CURRENT_DATE - (14 - d) * INTERVAL '1 day', FALSE, TRUE
FROM crops c, markets m, generate_series(0, 13) AS d
WHERE c.name_en = 'Tomato' AND m.district = 'Dharmapuri';

INSERT INTO market_prices (crop_id, market_id, min_price, max_price, modal_price, unit, source_name, source_date, is_verified, is_demo)
SELECT c.id, m.id, 2100.00, 2550.00, 2350.00, 'quintal', 'Agmarknet Demo Feed', CURRENT_DATE, FALSE, TRUE
FROM crops c, markets m
WHERE c.name_en = 'Tomato' AND m.district = 'Madurai';

-- Market Prices (Demo)
INSERT INTO market_prices (crop_id, market_id, min_price, max_price, modal_price, unit, source_name, source_date, is_verified, is_demo)
SELECT c.id, m.id, 2240.00, 2380.00, 2320.00, 'quintal', 'Agmarknet Demo Feed', CURRENT_DATE, FALSE, TRUE
FROM crops c, markets m
WHERE c.name_en = 'Paddy (ADT-43)' AND m.district = 'Thanjavur';

INSERT INTO market_prices (crop_id, market_id, min_price, max_price, modal_price, unit, source_name, source_date, is_verified, is_demo)
SELECT c.id, m.id, 2280.00, 2410.00, 2360.00, 'quintal', 'Agmarknet Demo Feed', CURRENT_DATE, FALSE, TRUE
FROM crops c, markets m
WHERE c.name_en = 'Paddy (ADT-43)' AND m.district = 'Tiruchirappalli';

INSERT INTO market_prices (crop_id, market_id, min_price, max_price, modal_price, unit, source_name, source_date, is_verified, is_demo)
SELECT c.id, m.id, 13800.00, 14600.00, 14250.00, 'quintal', 'Erode Mandi Demo Feed', CURRENT_DATE, FALSE, TRUE
FROM crops c, markets m
WHERE c.name_en = 'Turmeric (Finger)' AND m.district = 'Erode';

-- Market Arrivals (Demo)
INSERT INTO market_arrivals (crop_id, market_id, arrival_quantity, unit, source_name, recorded_date, is_demo)
SELECT c.id, m.id, 420.00, 'quintal', 'Agmarknet Demo Feed', CURRENT_DATE, TRUE
FROM crops c, markets m
WHERE c.name_en = 'Paddy (ADT-43)' AND m.district = 'Thanjavur';

-- Price Forecasts (Demo)
INSERT INTO price_forecasts (crop_id, market_id, forecast_date, horizon_days, predicted_price, unit, confidence_score, model_version, is_demo)
SELECT c.id, m.id, CURRENT_DATE + INTERVAL '7 days', 7, 2375.00, 'quintal', 89.50, 'v1.0-demo', TRUE
FROM crops c, markets m
WHERE c.name_en = 'Paddy (ADT-43)' AND m.district = 'Thanjavur';

-- Transport Costs (Demo)
INSERT INTO transport_costs (origin_district, market_id, distance_km, cost_per_km_per_quintal, loading_unloading_fee, unit, is_demo)
SELECT 'Thanjavur', m.id, 18.00, 2.50, 40.00, 'quintal', TRUE
FROM markets m WHERE m.district = 'Thanjavur'
ON CONFLICT (origin_district, market_id) DO NOTHING;

INSERT INTO transport_costs (origin_district, market_id, distance_km, cost_per_km_per_quintal, loading_unloading_fee, unit, is_demo)
SELECT 'Thanjavur', m.id, 62.00, 2.60, 45.00, 'quintal', TRUE
FROM markets m WHERE m.district = 'Tiruchirappalli'
ON CONFLICT (origin_district, market_id) DO NOTHING;
