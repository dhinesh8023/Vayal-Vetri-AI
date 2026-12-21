# VayalVetri AI

**Grow Smart. Sell Smart. Earn Better.**

VayalVetri AI is an AI-powered agricultural market intelligence, price forecasting, expense-aware net profit optimization (`NetReturn AI`), bilingual (Tamil & English) assistant, and farmer-to-buyer marketplace platform.

- **GitHub Repository:** https://github.com/dhinesh8023/Vayal-Vetri-AI
- **Vercel Account:** https://vercel.com/dhinesh8023s-projects
- **API Documentation:** See [API_DOCS.md](./API_DOCS.md)
- **Database Schema:** See [backend/src/db/DATABASE_SCHEMA.md](./backend/src/db/DATABASE_SCHEMA.md)

---

## Tech Stack
- **Frontend:** React.js (Vite), Tailwind CSS, Recharts, Lucide React
- **Backend:** Node.js, Express.js, JWT, bcryptjs, PostgreSQL (`pg`)
- **AI Service:** Python, FastAPI, Scikit-learn, Pandas, NumPy

---

## Local Setup

### 1. Clone & Install Dependencies
```bash
git clone https://github.com/dhinesh8023/Vayal-Vetri-AI.git
cd Vayal-Vetri-AI
npm run install:all
pip install -r ai-service/requirements.txt
```

### 2. Configure Environment Variables
Copy the example files (never commit `.env` files):
- `frontend/.env.example` → `frontend/.env`
- `backend/.env.example` → `backend/.env`
- `ai-service/.env.example` → `ai-service/.env`

### 3. Run Database Migrations & Seed Data
Ensure PostgreSQL is running and `DATABASE_URL` is set in `backend/.env`:
```bash
npm --prefix backend run migrate:seed
```
To optionally create demo Farmer/Buyer/Admin accounts for testing:
```bash
# Set DEMO_SEED_PASSWORD in your shell first
npm --prefix backend run seed:demo
```

### 4. Start All Services Locally
Run in three terminals:
```bash
npm run dev:frontend   # http://localhost:5173
npm run dev:backend    # http://localhost:5000
npm run dev:ai         # http://localhost:8000
```

---

## Production Deployment Guide

### Step 1: Database Setup (Supabase PostgreSQL)
1. Create a new project in [Supabase](https://supabase.com/).
2. Copy the **Connection String (URI)** from **Project Settings → Database**.
3. Run the Phase 1 migration & seed script against Supabase from your local terminal:
   ```bash
   # PowerShell example:
   $env:DATABASE_URL="postgresql://postgres.<ref>:<password>@aws-0-<region>.pooler.supabase.com:6543/postgres"
   $env:DB_SSL="true"
   npm --prefix backend run migrate:seed
   ```

### Step 2: AI Service Deployment (Render — Python)
1. In [Render](https://render.com/), create a **New Web Service** connected to `https://github.com/dhinesh8023/Vayal-Vetri-AI` (or deploy via `render.yaml`).
2. Set **Root Directory** to `ai-service`.
3. **Build Command:** `pip install -r requirements.txt`
4. **Start Command:** `uvicorn main:app --host 0.0.0.0 --port $PORT`
5. Set Environment Variable:
   - `ALLOWED_ORIGINS` = `https://<your-backend>.onrender.com,https://<your-frontend>.vercel.app`
6. Verify `https://<your-ai-service>.onrender.com/health` returns `{"status":"ok"}`.

### Step 3: Backend Deployment (Render — Node.js)
1. In Render, create a **New Web Service** connected to `https://github.com/dhinesh8023/Vayal-Vetri-AI`.
2. Set **Root Directory** to `backend`.
3. **Build Command:** `npm install`
4. **Start Command:** `npm start`
5. Set Environment Variables (never commit these to GitHub):
   - `NODE_ENV` = `production`
   - `DB_SSL` = `true`
   - `DATABASE_URL` = *(your Supabase PostgreSQL URI)*
   - `JWT_SECRET` = *(strong 64+ character random secret)*
   - `AI_SERVICE_URL` = `https://<your-ai-service>.onrender.com`
   - `CORS_ORIGINS` = `https://<your-frontend>.vercel.app`
6. Verify `https://<your-backend>.onrender.com/api/health` returns `"database": "connected"`.

### Step 4: Frontend Deployment (Vercel)
1. Open [Vercel](https://vercel.com/dhinesh8023s-projects) and click **Add New → Project**.
2. Import `dhinesh8023/Vayal-Vetri-AI`.
3. Configure Build Settings:
   - **Root Directory:** `frontend`
   - **Framework Preset:** `Vite`
   - **Build Command:** `npm run build`
   - **Output Directory:** `dist`
4. Set Environment Variable:
   - `VITE_API_URL` = `https://<your-backend>.onrender.com/api`
5. Deploy! (`frontend/vercel.json` handles SPA routing for all React Router paths.)

---

## Post-Deployment Verification Checklist
1. Check `https://<your-ai-service>.onrender.com/health` → `200 OK`.
2. Check `https://<your-backend>.onrender.com/api/health` → `database: "connected"`.
3. Open your Vercel URL, register a Farmer account, verify redirect to `/farmer`.
4. Test `/mandi` (Dharmapuri / Tomato), `/forecast`, `/net-return`, `/assistant` (Tamil & English), and `/marketplace` (create listing as Farmer → search & send enquiry as Buyer).
5. Log in as Admin and verify `/admin` Overview, User Management, Crop Management, and Marketplace Moderation.
