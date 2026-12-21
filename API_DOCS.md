# VayalVetri AI — API Documentation

**Base URL (Local):** `http://localhost:5000/api`  
**Base URL (Production):** `https://<your-render-backend>.onrender.com/api`

Protected routes require header:
```http
Authorization: Bearer <jwt_token>
```

---

## 1. Health
- **`GET /api/health`** — Returns backend and PostgreSQL connection status.

## 2. Authentication (`/api/auth`)
- **`POST /api/auth/register`** — Register a `farmer` or `buyer` account (`admin` is rejected with `403`).
- **`POST /api/auth/login`** — Authenticate with `{ identifier, password }` (mobile or email). Returns `{ token, user }`.
- **`GET /api/auth/me`** *(Auth required)* — Returns current user profile.
- **`POST /api/auth/logout`** — Ends client session.

## 3. Farmer Dashboard (`/api/farmer`) *(Role: `farmer` or `admin`)*
- **`GET /api/farmer/dashboard`** — Returns farmer profile, latest market prices, saved crops, available crops, price alerts, and recent NetReturn calculations.
- **`POST /api/farmer/saved-crops`** — `{ cropId }`
- **`DELETE /api/farmer/saved-crops/:cropId`**
- **`POST /api/farmer/alerts`** — `{ cropId, targetPrice, condition }`
- **`DELETE /api/farmer/alerts/:alertId`**

## 4. Smart Mandi Intelligence (`/api/mandi`)
- **`GET /api/mandi/crops`** — Lists configured crops.
- **`GET /api/mandi/markets`** — Lists active mandis (`?state=&district=`).
- **`GET /api/mandi/prices`** — Filterable & paginated market prices (`?cropId=&state=&district=&marketId=&startDate=&endDate=&page=1&limit=25`). Includes `data_type` (`live`, `delayed`, `historical`, `forecast`, `manual`, `demo`).
- **`GET /api/mandi/history`** — Historical prices ordered chronologically for charts.

## 5. AI Price Forecasting (`/api/forecast` & FastAPI)
- **`GET /api/forecast?cropId=&marketId=&horizonDays=7`** — Fetches historical records from PostgreSQL and forwards them to FastAPI `POST /predict`. Returns `predicted_price`, `estimated_range`, `model_performance` (`MAE`, `RMSE`), `disclaimer`, `data_source`, `last_updated_date`, or `status: "insufficient_data"`.
- **FastAPI `GET /health` & `POST /predict`** — Hosted on the Python AI service.

## 6. NetReturn AI (`/api/net-return`)
- **`POST /api/net-return/calculate`** — Calculates `grossRevenue`, `totalExpenses`, `estimatedNetReturn`, `netReturnPerKg`, ranks markets, and returns the recommended market + explanation.

## 7. Bilingual Assistant (`/api/assistant`)
- **`POST /api/assistant/ask`** — Accepts `{ message, language }`, detects Tamil/English, extracts crop & quantity, queries market prices + NetReturn AI, and responds in Tamil or English.

## 8. Marketplace (`/api/marketplace`)
- **`GET /api/marketplace/listings`** — Browse paginated listings (`?crop=&district=&minQty=&maxPrice=&page=1&limit=20&mineOnly=true`). Respects `share_contact` privacy.
- **`POST /api/marketplace/listings`** *(Farmer)* — Create a produce listing.
- **`PUT /api/marketplace/listings/:id`** *(Farmer owner)* — Edit own listing.
- **`DELETE /api/marketplace/listings/:id`** *(Farmer owner or Admin)* — Delete listing.
- **`POST /api/marketplace/listings/:id/report`** *(Auth required)* — Report suspicious listing.
- **`POST /api/marketplace/listings/:id/enquiries`** *(Buyer)* — Send purchase enquiry.
- **`GET /api/marketplace/enquiries`** *(Farmer / Buyer)* — View received or sent enquiries.
- **`PATCH /api/marketplace/enquiries/:id/status`** *(Farmer owner)* — Accept or decline enquiry.

## 9. Admin (`/api/admin`) *(Role: `admin`)*
- **`GET /api/admin/overview`** — Platform counts, users, listings, crops, recent prices, and AI service monitoring.
- **`PATCH /api/admin/users/:id/suspend`** — `{ suspend: true | false }`
- **`PATCH /api/admin/users/:id/verify`** — `{ verified: true | false }`
- **`POST /api/admin/market-prices/import`** — Bulk validate & import market price datasets.
- **`POST /api/admin/market-prices/sync-agmarknet`** — Fetch & cache daily AGMARKNET data via `data.gov.in` (requires `DATA_GOV_IN_API_KEY`).
- **`POST /api/admin/crops`** & **`PUT /api/admin/crops/:id`** — Manage crops and categories.
- **`PATCH /api/admin/listings/:id/moderate`** — `{ moderationStatus: 'active' | 'flagged' | 'removed' }`
