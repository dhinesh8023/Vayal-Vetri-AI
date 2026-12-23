# Phase 0 — Existing Project Audit Report

**Audit Date:** 2026-12-23  
**Project:** VayalVetri AI (`Grow Smart. Sell Smart. Earn Better.`)  
**Repository:** https://github.com/dhinesh8023/Vayal-Vetri-AI  
**Live Unified Deployment:** https://vayal-vetri-ai.vercel.app  
**Baseline Recovery Tag:** `phase-0-baseline`

---

## 1. Existing Architecture Report

VayalVetri AI currently operates as a **three-service monolithic repository** unified under **Vercel Services** (`vercel.json`) with a Blueprint fallback for **Render** (`render.yaml`):

1. **Web Frontend (`frontend/`):** React 18 + Vite 4 + Tailwind CSS 3 SPA with lazy-loaded pages, React Router DOM 7, Recharts 2, and Lucide React icons. API requests target `/api` in production (configured in `frontend/src/config/api.js`), routed internally by Vercel to the backend service.
2. **Backend API (`backend/`):** Node.js + Express 4 REST API serving 9 route modules under `/api/*`, backed by PostgreSQL (`pg` connection pool in `backend/src/config/db.js`). In production on Vercel, `backend/src/index.js` exports `app` as a serverless function and reads the Vercel-injected `AI_SERVICE_URL` binding.
3. **AI Forecasting Service (`ai-service/`):** Python + FastAPI + Scikit-learn microservice exposing `GET /health` and `POST /predict` (`SeasonalNaiveBaseline` vs `RandomForestRegressor` with chronological splits and MAE/RMSE evaluation).
4. **PostgreSQL Database (`backend/src/db/`):** 17 normalized tables and 11 indexes defined in `schema.sql`, seeded via `seed.sql` and `seedDemo.js`. Currently connected in production to Render Free PostgreSQL (`vayalvetri-db`), with migration planned to persistent Supabase PostgreSQL (`fqkuuvydhxaefosssqzx`).

### Existing System Architecture Diagram

```mermaid
flowchart LR
    U["Browser Client (Desktop / Mobile Web)"] --> V["Vercel Edge Router (vayal-vetri-ai.vercel.app)"]
    V -->|"/* -> frontend"| FE["React + Vite + Tailwind SPA"]
    V -->|"/api/* -> backend"| BE["Node.js + Express REST API"]
    BE -->|"SQL Queries (pg Pool)"| DB[("PostgreSQL (17 Tables)")]
    BE -->|"POST /predict (AI_SERVICE_URL)"| AI["Python + FastAPI + Scikit-learn"]
    BE -.->|"Optional Sync (DATA_GOV_IN_API_KEY)"| AGM["data.gov.in / AGMARKNET"]
```

---

## 2. Existing Project Folder Structure

All **77 tracked files** currently in Git:

```text
vayalvetri-ai/
├── .env.example
├── .gitignore
├── API_DOCS.md
├── DEVELOPMENT_STATUS.md
├── PHASE_0_AUDIT.md
├── README.md
├── TEST_REPORT.md
├── package.json                          # Root dev/build orchestrator scripts
├── render.yaml                           # Render multi-service Blueprint
├── vercel.json                           # Vercel Services config (frontend + backend + ai)
├── ai-service/
│   ├── .env.example
│   ├── forecasting.py                    # Chronological split, SeasonalNaive vs RandomForest
│   ├── main.py                           # FastAPI app (/health, /predict)
│   ├── requirements.txt                  # FastAPI, Uvicorn, Pydantic, Scikit-learn, NumPy, Pandas
│   └── test_forecasting.py               # Python unittest suite
├── backend/
│   ├── .env.example
│   ├── package.json
│   ├── package-lock.json
│   ├── src/
│   │   ├── config/db.js                  # PostgreSQL pool & checkDbConnection()
│   │   ├── db/
│   │   │   ├── DATABASE_SCHEMA.md
│   │   │   ├── migrate.js
│   │   │   ├── schema.sql                # 17 tables + 11 indexes
│   │   │   ├── seed.sql
│   │   │   └── seedDemo.js
│   │   ├── index.js                      # Express app setup, CORS, rate limiters, routes
│   │   ├── middleware/
│   │   │   ├── auth.js                   # JWT verify & role-based access guard
│   │   │   └── rateLimit.js              # In-memory Map rate limiter + security headers
│   │   ├── routes/
│   │   │   ├── admin.js
│   │   │   ├── assistant.js
│   │   │   ├── auth.js
│   │   │   ├── farmer.js
│   │   │   ├── forecast.js
│   │   │   ├── health.js
│   │   │   ├── mandi.js
│   │   │   ├── marketplace.js
│   │   │   └── netReturn.js
│   │   └── services/
│   │       ├── agmarknetService.js
│   │       ├── auditLogger.js
│   │       └── netReturnService.js       # Net return formula & market ranking
│   └── tests/
│       ├── api.test.js
│       └── netReturn.test.js
└── frontend/
    ├── .env.example
    ├── index.html
    ├── package.json
    ├── package-lock.json
    ├── postcss.config.js
    ├── tailwind.config.js
    ├── vite.config.js
    └── src/
        ├── App.jsx                       # BrowserRouter + lazy routes + ProtectedRoute
        ├── index.css
        ├── main.jsx
        ├── components/
        │   ├── ProtectedRoute.jsx
        │   ├── layout/ (AppLayout, Footer, Header, Sidebar)
        │   └── ui/ (Badge, Button, Card, Input, StatCard)
        ├── config/api.js                 # VITE_API_URL / '/api' resolution
        ├── context/ (AuthContext, LanguageContext)
        ├── i18n/translations.js
        └── pages/ (11 pages: Home, Login, Register, FarmerDashboard, BuyerDashboard, AdminDashboard, SmartMandi, PriceForecast, NetReturnAI, Assistant, Marketplace)
```

---

## 3. Existing Feature Inventory

| Module | Implemented Features | Current Limitations |
| --- | --- | --- |
| **Landing Page (`Home.jsx`)** | Navbar, hero (`Grow Smart. Sell Smart. Earn Better.`), Problem/Solution/How-It-Works sections, NetReturn AI highlight, footer, EN/TA language toggle. | Sits outside `AppLayout`; mobile navigation menu behavior and full mobile polish can be improved. |
| **Authentication & RBAC** | Farmer/Buyer registration (`bcryptjs` + JWT `7d`), Login, `GET /api/auth/me`, Logout, `ProtectedRoute` (`farmer`, `buyer`, `admin`), admin public signup blocked (`403`). | Uses `localStorage` (`vv_token`) only; no refresh tokens or `POST /api/auth/refresh`; mobile RN will need SecureStore + refresh flow. |
| **Farmer Dashboard** | Welcome card (name, village, district, language), saved crops CRUD, market overview, price trend chart (Recharts), price alerts CRUD, quick actions, recent NetReturn activity. | Static polling/fetch on mount; missing Farms, Soil Reports, Disease Scan, Expenses, Harvests, and Weather cards (scheduled Phases 4–8). |
| **Smart Mandi Intelligence** | Crop/district/market/date filters, min/max/modal prices, arrival quantity, data source & source date badge, Recharts history chart, multi-market comparison table. | Manual `sync-agmarknet` trigger in Admin; no scheduled automated ingestion cron or live weather correlation yet. |
| **AI Price Forecasting** | FastAPI `/predict` endpoint comparing `SeasonalNaiveBaseline` and `RandomForestRegressor` with chronological train/test splits, MAE/RMSE, predicted range, and fallback messaging on sparse data. | Lacks XGBoost, confidence calibration across all crops, crop recommendation, disease vision detection, soil analysis, and yield prediction. |
| **NetReturn AI Engine** | Multi-market comparison (>=3 markets), Gross Revenue, Transport/Packaging/Loading/Commission/Other expenses, Net Return, Net Return/kg, ranking, best-market explanation, savings diff, `estimatedFields` tracking. | Missing automated road-distance/fuel estimator integration and partial Tamil labels on `NetReturnAI.jsx`. |
| **Tamil–English Assistant** | Bilingual intent parsing (`assistant.js`) for crop + quantity, live DB mandi + NetReturn calculations, Web Speech API STT/TTS fallback on Web. | No location extraction from natural sentences, no LLM/RAG grounded fallback, conversation persistence incomplete in DB, Web Speech API unsupported in React Native. |
| **Farmer–Buyer Marketplace** | Role-protected produce listing CRUD, buyer search/filters, contact privacy toggle, buyer enquiry submission & status patch, listing reporting & admin moderation. | Text-only listings (no uploaded crop photos), no in-app price negotiation thread, no order lifecycle, no payment gateway, no reviews. |
| **Admin Dashboard** | Overview KPIs, user verification/suspension, CSV/JSON price import, AGMARKNET sync, crop CRUD, listing moderation, AI model telemetry & system logs. | No order/payment monitoring, complaint desk, or cross-platform analytics yet. |

### Reusable Components Identified
- **UI Primitives (`frontend/src/components/ui/`):** `Badge`, `Button`, `Card` (`CardHeader`, `CardBody`), `Input`, `StatCard`
- **Layout & Guards:** `AppLayout`, `Header`, `Sidebar`, `Footer`, `ProtectedRoute`
- **State & Config:** `AuthContext`, `LanguageContext`, `translations.js`, `src/config/api.js`
- **Backend Core Services:** `netReturnService.js`, `agmarknetService.js`, `auditLogger.js`, `middleware/auth.js`, `middleware/rateLimit.js`

---

## 4. Database Overview (`backend/src/db/schema.sql`)

PostgreSQL schema consists of **17 tables** and **11 performance indexes**:

| Category | Tables | Key Relationships & Notes |
| --- | --- | --- |
| **Identity & Profiles** | `users`, `farmer_profiles`, `buyer_profiles` | `1:1` from `users(id)` with `ON DELETE CASCADE`; roles constrained to `farmer \| buyer \| admin`. |
| **Market Intelligence** | `crops`, `markets`, `market_prices`, `market_arrivals`, `price_forecasts` | `market_prices` tracks `source_name`, `source_date`, `unit`, `is_demo`, and unique index on `(crop_id, market_id, source_date, source_name)`. |
| **Decision & Expenses** | `transport_costs`, `farmer_expenses`, `net_return_results` | `net_return_results` stores JSON breakdowns per market linked to `users(id)` and `crops(id)`. |
| **Marketplace & Engagement** | `produce_listings`, `buyer_enquiries`, `saved_crops`, `price_alerts` | `produce_listings` enforces `is_reported` & `moderation_status`; `buyer_enquiries` links buyer + listing + farmer. |
| **AI & Operations** | `assistant_conversations`, `system_logs` | Conversation logs and backend HTTP 500 / audit events (`auditLogger.js`). |

> **Hosting Risk Note:** Production DB currently runs on **Render Free PostgreSQL** (`vayalvetri-db`, time-limited free tier). Persistent migration to the user's **Supabase** project (`fqkuuvydhxaefosssqzx`) requires configuring the IPv4 Session Pooler URL in Vercel environment variables.

---

## 5. API Inventory

All endpoints mounted under `/api` in `backend/src/index.js`:

| Domain | Endpoints | Auth / Roles |
| --- | --- | --- |
| **Health** | `GET /api/health` | Public |
| **Auth** | `POST /api/auth/register`, `POST /api/auth/login`, `POST /api/auth/logout`, `GET /api/auth/me` | Public / JWT (`me`) |
| **Farmer** | `GET /api/farmer/dashboard`, `POST /api/farmer/saved-crops`, `DELETE /api/farmer/saved-crops/:cropId`, `POST /api/farmer/alerts`, `DELETE /api/farmer/alerts/:alertId` | JWT (`farmer`, `admin`) |
| **Smart Mandi** | `GET /api/mandi/crops`, `GET /api/mandi/markets`, `GET /api/mandi/prices`, `GET /api/mandi/history` | Public |
| **Forecasting** | `GET /api/forecast` -> proxies to FastAPI `POST /predict` | Public |
| **NetReturn AI** | `POST /api/net-return/calculate` | Public |
| **Assistant** | `POST /api/assistant/ask` | Public |
| **Marketplace** | `GET /api/marketplace/listings`, `POST/PUT/DELETE /api/marketplace/listings`, `POST /api/marketplace/listings/:id/report`, `POST /api/marketplace/listings/:id/enquiries`, `GET /api/marketplace/enquiries`, `PATCH /api/marketplace/enquiries/:id/status` | Public read / Role-guarded writes (`farmer`, `buyer`, `admin`) |
| **Admin** | `GET /api/admin/overview`, `PATCH /api/admin/users/:id/suspend`, `PATCH /api/admin/users/:id/verify`, `POST /api/admin/market-prices/import`, `POST /api/admin/market-prices/sync-agmarknet`, `POST/PUT /api/admin/crops`, `PATCH /api/admin/listings/:id/moderate` | JWT (`admin` only) |

---

## 6. Environment Variables Audit (Keys Only — Zero Secrets Exposed)

- **Root `.env.example`:** `VITE_API_URL`, `VITE_AI_URL`, `PORT`, `DATABASE_URL`, `AI_SERVICE_URL`, `AI_PORT`
- **Frontend `frontend/.env.example`:** `VITE_API_URL`
- **Backend `backend/.env.example`:** `PORT`, `NODE_ENV`, `DB_SSL`, `DATABASE_URL`, `AI_SERVICE_URL`, `CORS_ORIGINS`, `JWT_SECRET`, `JWT_EXPIRES_IN`, `DATA_GOV_IN_API_KEY`
- **AI Service `ai-service/.env.example`:** `ALLOWED_ORIGINS`

---

## 7. Deployment Overview

| Service | Platform | Configuration | Current Status |
| --- | --- | --- | --- |
| **Unified Web + API + AI** | **Vercel Services** (`vercel.json`) | `frontend` (`vite`, `dist`), `backend` (`src/index.js` + `AI_SERVICE_URL` service binding), `ai` (`main:app`), `/api/*` rewrite -> `backend` | Live at `https://vayal-vetri-ai.vercel.app` |
| **Fallback / Dedicated Hosts** | **Render Blueprint** (`render.yaml`) | `vayalvetri-backend` (Node `/api/health`) and `vayalvetri-ai-service` (Python `/health`) | Standby / configured in `render.yaml` |
| **Database** | **PostgreSQL** | `DATABASE_URL` with SSL enabled in production (`backend/src/config/db.js`) | Connected (verified via `/api/health`) |

---

## 8. Dependencies & Outdated Packages Audit

### Outdated npm Packages (Observed via `npm outdated`)
- **Frontend (`frontend/package.json`):**
  - `react` & `react-dom`: `18.3.1` -> Latest `19.3.1` (keep `18.x` for Recharts/React Native alignment stability)
  - `recharts`: `2.15.4` -> Latest `3.11.3`
  - `lucide-react`: `0.468.0` -> Latest `1.96.0`
  - `tailwindcss`: `3.4.19` -> Latest `4.3.5`
  - `@vitejs/plugin-react`: `4.7.0` -> Latest `6.4.0` (`vite` on `4.3.4`)
- **Backend (`backend/package.json`):**
  - `express`: `4.22.3` -> Latest `5.3.0` (stay on `4.x` LTS in Phase 1–2 to avoid breaking middleware behavior)
  - `dotenv`: `16.6.1` -> Latest `18.0.10`
- **AI Service (`ai-service/requirements.txt` pinned vs installed local Python env):**
  - Pinned: `fastapi==0.115.6`, `uvicorn==0.34.0`, `pydantic==2.10.4`, `scikit-learn==1.6.1`, `numpy==2.2.1`, `pandas==2.2.3`. Local Python environment has newer installed builds (`fastapi 0.165.0`, `scikit-learn 1.9.1`, `numpy 2.4.6`, `pandas 3.1.0`, `uvicorn 0.55.0`); pin testing & Vercel Python build compatibility carefully before upgrading.

---

## 9. Security, Bug Report & Mobile Compatibility Audit

### Security Evaluation
- **Strong Baseline Controls:** `bcryptjs` password hashing, `jsonwebtoken` verification, router-level RBAC guards (`admin.js`, `farmer.js`, `marketplace.js`), admin self-registration blocked (`403`), SQL parameterized queries (`$1, $2`), HTTP security headers (`X-Content-Type-Options`, `X-Frame-Options: DENY`, `Referrer-Policy`), fail-closed `JWT_SECRET` check when `NODE_ENV === 'production'`.
- **Security Gaps to Remediate:**
  1. **Broad CORS Pattern (`backend/src/index.js` line 33):** `origin.endsWith('.vercel.app')` permits *any* `.vercel.app` subdomain rather than restricting strictly to project-owned preview/production domains.
  2. **Ephemeral Rate Limiting (`backend/src/middleware/rateLimit.js`):** In-memory `Map` resets on every serverless cold start across Vercel instances.
  3. **Token Lifecycle:** Single long-lived `7d` JWT in `localStorage` without refresh-token revocation/rotation.

### Bug & Incomplete Feature Report
1. **Incomplete Tamil (`ta`) Localization:** `NetReturnAI.jsx`, `Marketplace.jsx`, `BuyerDashboard.jsx`, `AdminDashboard.jsx`, and `Assistant.jsx` still render substantial English-only headings, form labels, and table headers when Tamil is active.
2. **No Shared Frontend API Client:** Pages call raw `fetch(${API_URL}/...)` individually, duplicating auth header assembly and 401/error handling.
3. **Inconsistent Backend JSON Envelopes:** Routes return varied root keys (`{ prices }`, `{ crops }`, `{ listings }`, `{ forecast }`) without a standardized `{ success, data, meta, error }` structure.
4. **Assistant Limitations:** `backend/src/routes/assistant.js` extracts crop + quantity only (no district/market extraction) and does not persist logged-in histories to `assistant_conversations`.
5. **No Automated Price Alert Evaluator or Media Storage:** `price_alerts` rows are saved in DB without a background job evaluating prices, and listings lack image upload support.

### Mobile Compatibility Issues (Web & Native App Readiness)
1. **No Native Mobile Codebase Yet:** `mobile/` (Expo + React Native + TypeScript + Expo Router) does not exist yet (scheduled Phase 3).
2. **Wide Data Tables on Small Viewports (`< 640px`):** `SmartMandi`, `NetReturnAI`, `BuyerDashboard`, and `AdminDashboard` depend on `overflow-x-auto` wide tables instead of stacked mobile cards.
3. **Web Speech API Incompatibility:** `Assistant.jsx` relies on browser `SpeechRecognition` / `speechSynthesis`, which is unavailable in React Native and unsupported in some mobile webviews.
4. **Auth Storage Assumption:** `localStorage` (`AuthContext.jsx`) cannot be used in React Native (must abstract token storage for `expo-secure-store`).

---

## 10. Risk Assessment, Preservation Strategy & Phase 1 Plan

### Risk Assessment & Preservation Strategy
- **Risks:** (1) Breaking live Vercel `/api/*` routing or Render/Supabase DB connectivity during upgrades; (2) Render Free DB expiry window before Supabase Session Pooler cutover; (3) Drift between Web and future Mobile API contracts.
- **Preservation Strategy:** Keep `main` Git history intact, anchor recovery point at `git tag phase-0-baseline`, preserve existing route paths while adding backward-compatible fields or `/api/v1/*` transitions, and verify Node tests + Python tests + Vite build + live health checks at every phase boundary.

### Proposed Final Ecosystem Architecture (Phases 1–9)

```mermaid
flowchart TB
    WEB["Web SPA (React + Vite + Tailwind)"] --> GW["Vercel / Express API Gateway (/api/v1/* + legacy /api/*)"]
    MOB["Mobile App (Expo RN + TS + Expo Router - Android & iOS)"] --> GW
    GW --> AUTH["JWT + Refresh Tokens + RBAC + Rate Limiting"]
    AUTH --> BL["Core Modules: Farms, Marketplace, Orders, Payments, Alerts, Admin"]
    BL --> AI["Python FastAPI AI Services (Forecast, Crop/Soil, Disease Vision, Assistant)"]
    BL --> DB[("Persistent Supabase PostgreSQL")]
    BL --> EXT["External Integrations (AGMARKNET, Weather, Object Storage, FCM, Payment Gateway)"]
```

### Recommended Improvements & Phase 1 Implementation Plan (`Phase 1 – Website Enhancement`)
**Goal:** Upgrade the existing React web application cleanly without breaking any backend/DB contract:
1. Create a centralized frontend API service layer (`frontend/src/services/apiClient.js`) replacing duplicated raw `fetch()` calls, with automatic bearer-token injection, clean error normalization, and `401` session handling.
2. Complete **100% Tamil (`ta`) & English (`en`) UI parity** across `NetReturnAI`, `Marketplace`, `BuyerDashboard`, `AdminDashboard`, `Assistant`, `Header`, and `Footer`.
3. Improve **mobile web responsiveness** (`< 640px` stacked card views alongside desktop comparison tables in `SmartMandi`, `NetReturnAI`, `Marketplace`, and `AdminDashboard`, plus touch-friendly filters and responsive landing navbar drawer on `Home.jsx`).
4. Add standardized reusable UI states (`LoadingState`, `EmptyState`, `ErrorBanner`) and preserve all working endpoints and Recharts visualizations.
5. Re-run `vite build`, Node API/NetReturn tests, Python AI tests, verify visual preview in browser, commit, and push to GitHub.
