# VayalVetri AI — Phase 1 PostgreSQL Database Schema

## Overview
The Phase 1 database is designed around 15 normalized tables supporting **Farmers**, **Buyers**, and **Administrators**, with consistent units (`quintal`, `ton`), `TIMESTAMPTZ` audit timestamps, `source_name`/`source_date` tracking on market data, and `is_demo` / `is_verified` flags to distinguish sample/demo records from verified production data.

## Entity Relationships

### 1. User & Role Profiles
- **`users`** (PK: `id`) stores authentication credentials, `role` (`farmer`, `buyer`, `admin`), `preferred_language` (`en`, `ta`), `is_verified`, and `is_demo`.
- **`farmer_profiles`** (PK/FK: `user_id → users.id`) stores farmer-specific details (`full_name`, `district`, `village`, `preferred_crops`) in a 1:1 relationship.
- **`buyer_profiles`** (PK/FK: `user_id → users.id`) stores buyer-specific details (`business_name`, `contact_person`, `business_location`, `crops_purchased`) in a 1:1 relationship.

### 2. Market Intelligence & Forecasting
- **`crops`** (PK: `id`) stores bilingual crop names (`name_en`, `name_ta`), `category`, and `default_unit`.
- **`markets`** (PK: `id`) stores regional mandis (`name`, `district`, `state`, `mandi_fee_percent`).
- **`market_prices`** references `crops(id)` and `markets(id)` with `min_price`, `max_price`, `modal_price`, `unit`, `source_name`, `source_date`, `is_verified`, and `is_demo`.
- **`market_arrivals`** references `crops(id)` and `markets(id)` to track daily arrival volumes (`arrival_quantity`, `unit`, `recorded_date`).
- **`price_forecasts`** references `crops(id)` and `markets(id)` for 7, 14, and 30-day AI price predictions (`predicted_price`, `confidence_score`, `model_version`).

### 3. NetReturn AI & Expenses
- **`transport_costs`** maps `(origin_district, market_id)` to `distance_km`, `cost_per_km_per_quintal`, and `loading_unloading_fee`.
- **`farmer_expenses`** references `users(id)` and `crops(id)` to record seed, fertilizer, labor, irrigation, and other input costs per season.
- **`net_return_results`** references `users(id)`, `crops(id)`, and `markets(id)` to store calculated `gross_revenue`, `transport_cost`, `production_cost`, `mandi_fee`, `net_profit`, and `is_recommended`.

### 4. Marketplace, Alerts & Assistant
- **`produce_listings`** references `users(id)` (farmer) and `crops(id)` for direct farmer-to-buyer harvest listings (`open`, `matched`, `sold`, `closed`).
- **`saved_crops`** (Composite PK: `user_id, crop_id`) lets users bookmark crops they track.
- **`price_alerts`** references `users(id)`, `crops(id)`, and optionally `markets(id)` for target-price notifications.
- **`assistant_conversations`** references `users(id)` (nullable) to log bilingual (`en`/`ta`) AI assistant queries and replies.

## Setup Commands
```bash
psql -U postgres -d vayalvetri_ai -f backend/src/db/schema.sql
psql -U postgres -d vayalvetri_ai -f backend/src/db/seed.sql
```
