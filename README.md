# 🌾 VayalVetri AI

### Grow Smart. Sell Smart. Earn Better.

**VayalVetri AI** is a Smart Agricultural Market Intelligence and Net Profit Optimization Platform designed to help farmers make informed selling decisions using market intelligence, AI price forecasting, and expense-aware market comparisons.

Instead of simply showing farmers which market offers the highest selling price, VayalVetri AI identifies which market provides the highest estimated return after transportation, packaging, loading/unloading, commission, and other expenses.

- **GitHub Repository:** https://github.com/dhinesh8023/Vayal-Vetri-AI
- **Vercel Projects:** https://vercel.com/dhinesh8023s-projects
- **API Documentation:** [API_DOCS.md](./API_DOCS.md)
- **Database Schema:** [backend/src/db/DATABASE_SCHEMA.md](./backend/src/db/DATABASE_SCHEMA.md)
- **Development Status:** [DEVELOPMENT_STATUS.md](./DEVELOPMENT_STATUS.md)

---

## ✨ Key Features

### 1. Smart Mandi Intelligence (`/mandi`)
- Crop, state, district, market, and date-range filters with server-side pagination.
- Historical price trend charts (`Recharts`) and market arrival volume when available.
- Data source, source date, and explicit data type badges (`delayed`, `manual`, `historical`, `demo`).

### 2. NetReturn AI (`/net-return`)
```text
Gross Revenue = Quantity × Selling Price
Total Expenses = Transport + Packaging + Loading/Unloading + Commission + Other Expenses
Estimated Net Return = Gross Revenue − Total Expenses
Net Return per kg = Estimated Net Return / Quantity
```
- Flags blank expenses as **Missing** rather than silently treating them as zero, and distinguishes user-provided costs from estimates.

### 3. AI Price Forecasting (`/forecast`)
- Chronological 80/20 train/test split (no future data leakage).
- Compares **Seasonal Naive Baseline** and **Random Forest Regressor** using **MAE** and **RMSE**.
- Displays prediction intervals, model performance, data freshness, and an explicit insufficient-data guard (`< 10` records).

### 4. Tamil–English AI Assistant (`/assistant`)
- Bilingual Tamil and English text + browser voice support (Speech-to-Text & Text-to-Speech).
- Queries actual market prices and NetReturn AI calculations from the backend.

### 5. Farmer-Buyer Marketplace (`/marketplace`)
- Farmers can create, edit, and delete produce listings with privacy controls for mobile numbers and accept/decline buyer enquiries.
- Buyers can search by crop, filter by district, quantity, and max price, submit enquiries, and report suspicious listings.

### 6. Farmer, Buyer & Admin Dashboards (`/farmer`, `/buyer`, `/admin`)
- Protected by JWT authentication (`bcryptjs` password hashing) and role-based access control.
- Admin Dashboard includes user suspension/verification, CSV/JSON & AGMARKNET (`data.gov.in`) market-data ingestion, crop management, marketplace moderation, AI monitoring, and system error logs.

---

## 🛠️ Technology Stack

| Component | Technology |
|---|---|
| Frontend | React.js (Vite), Tailwind CSS, React Router, Recharts, Lucide React |
| Backend | Node.js, Express.js, `pg`, `bcryptjs`, `jsonwebtoken` |
| AI/ML Service | Python, FastAPI, Uvicorn, Pandas, NumPy, Scikit-learn |
| Database | PostgreSQL (local or Supabase) |
| Hosting | Vercel (Frontend), Render (Backend & AI Service), Supabase (PostgreSQL) |

---

## 📁 Project Structure

```text
vayalvetri-ai/
├── frontend/
│   ├── src/
│   │   ├── components/       # Layout (Header, Sidebar, Footer) & UI primitives
│   │   ├── context/          # AuthContext, LanguageContext (EN / TA)
│   │   ├── i18n/             # Bilingual translations
│   │   └── pages/            # Home, Login, Register, Dashboards, Mandi, Forecast, NetReturnAI, Assistant, Marketplace
│   ├── vercel.json           # SPA rewrite config
│   ├── .env.example
│   └── package.json
├── backend/
│   ├── src/
│   │   ├── config/db.js      # PostgreSQL pool with SSL support
│   │   ├── db/               # schema.sql, seed.sql, migrate.js, seedDemo.js, DATABASE_SCHEMA.md
│   │   ├── middleware/       # auth.js (JWT + RBAC), rateLimit.js (rate limiting + security headers)
│   │   ├── routes/           # auth, farmer, mandi, forecast, netReturn, assistant, marketplace, admin, health
│   │   └── services/         # netReturnService.js, agmarknetService.js, auditLogger.js
│   ├── tests/                # netReturn.test.js, api.test.js
│   ├── .env.example
│   └── package.json
├── ai-service/
│   ├── forecasting.py        # Cleaning, chronological split, model selection
│   ├── main.py               # FastAPI /health and /predict
│   ├── test_forecasting.py
│   ├── requirements.txt
│   └── .env.example
├── API_DOCS.md
├── DEVELOPMENT_STATUS.md
├── TEST_REPORT.md
├── render.yaml               # Render Blueprint for backend & AI service
├── package.json              # Root scripts
└── README.md
```

---

## ⚙️ Local Installation & Setup

### 1. Clone & Install Dependencies
```bash
git clone https://github.com/dhinesh8023/Vayal-Vetri-AI.git
cd Vayal-Vetri-AI
npm run install:all
pip install -r ai-service/requirements.txt
```

### 2. Configure Environment Variables
Copy `.env.example` → `.env` in `frontend/`, `backend/`, and `ai-service/`. Never commit `.env` files.

### 3. Run Database Migrations & Seed Data
```bash
npm --prefix backend run migrate:seed
```
To create optional demo Farmer/Buyer/Admin accounts for local testing:
```bash
# Set DEMO_SEED_PASSWORD in your environment first
npm --prefix backend run seed:demo
```

### 4. Start All Services
```bash
npm run dev:frontend   # http://localhost:5173
npm run dev:backend    # http://localhost:5000
npm run dev:ai         # http://localhost:8000
```

---

## 🧪 Testing & Production Build

```bash
# Backend unit & API tests
cd backend && node --test tests/netReturn.test.js tests/api.test.js

# Python FastAPI & Scikit-learn tests
cd ai-service && python -m unittest -v test_forecasting.py

# Frontend production build
npm run build:frontend
```

---

## 🚀 Production Deployment (Supabase + Render + Vercel)

### 1. Database (Supabase PostgreSQL)
1. Create a Supabase project and copy the PostgreSQL URI from **Project Settings → Database**.
2. Run migrations and initial seed data:
   ```bash
   $env:DATABASE_URL="postgresql://postgres.<ref>:<password>@aws-0-<region>.pooler.supabase.com:6543/postgres"
   $env:DB_SSL="true"
   npm --prefix backend run migrate:seed
   ```

### 2. AI Service (Render — Python)
- **Root Directory:** `ai-service`
- **Build Command:** `pip install -r requirements.txt`
- **Start Command:** `uvicorn main:app --host 0.0.0.0 --port $PORT`
- **Env Vars:** `ALLOWED_ORIGINS=https://<your-backend>.onrender.com,https://<your-frontend>.vercel.app`

### 3. Backend API (Render — Node.js)
- **Root Directory:** `backend`
- **Build Command:** `npm install`
- **Start Command:** `npm start`
- **Env Vars:** `NODE_ENV=production`, `DB_SSL=true`, `DATABASE_URL`, `JWT_SECRET`, `AI_SERVICE_URL`, `CORS_ORIGINS`, optional `DATA_GOV_IN_API_KEY`

### 4. Frontend (Vercel)
1. Import `dhinesh8023/Vayal-Vetri-AI` on [Vercel](https://vercel.com/dhinesh8023s-projects).
2. Set **Root Directory** to `frontend`, **Build Command** to `npm run build`, **Output Directory** to `dist`.
3. Set `VITE_API_URL=https://<your-backend>.onrender.com/api` and deploy.

---

## 🔄 Backup & Recovery (PostgreSQL / Supabase)
- **Cloud Backups:** Enable Supabase Daily Backups / Point-in-Time Recovery (PITR).
- **Manual Backup:**
  ```bash
  pg_dump "$DATABASE_URL" --format=custom --file=vayalvetri_backup_$(date +%F).dump
  ```
- **Manual Restore:**
  ```bash
  pg_restore --clean --if-exists --dbname="$DATABASE_URL" vayalvetri_backup_YYYY-MM-DD.dump
  ```
