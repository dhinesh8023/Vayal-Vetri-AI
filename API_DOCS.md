# VayalVetri AI — API Documentation (Phase 2)

**Base URL (Local):** `http://localhost:5000`  
**Base URL (Production):** `https://vayal-vetri-ai.vercel.app`

VayalVetri AI exposes a **versioned REST API (`/api/v1/*`)** for both the React Web App and the React Native Mobile App, alongside preserved **`/api/*`** routes for full Phase 1 backward compatibility.

---

## Standard `/api/v1` Response Envelope & Headers

Protected endpoints require:
```http
Authorization: Bearer <access_jwt_token>
X-Client-Platform: web | mobile-android | mobile-ios   (optional telemetry)
```

### Success Envelope
```json
{
  "success": true,
  "message": "Optional confirmation message",
  "data": {},
  "meta": { "page": 1, "limit": 20, "total": 42, "totalPages": 3 }
}
```

### Error Envelope
```json
{
  "success": false,
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Human-readable explanation",
    "details": [{ "field": "areaAcres", "message": "areaAcres is invalid." }]
  }
}
```

### Rate Limiting Headers
Every `/api/*` response includes standard rate-limit headers:
- `X-RateLimit-Limit` (`150/min` general API, `30/15min` auth, `40/15min` uploads)
- `X-RateLimit-Remaining`
- `X-RateLimit-Reset` (Unix epoch seconds)

### CORS Configuration (Web & Mobile)
- Allowed browser origins: `https://vayal-vetri-ai.vercel.app`, project-scoped preview URLs (`vayal-vetri-*-dhinesh8023s-projects.vercel.app`), `localhost` (`5173`, `3000`, `8081`, `19006`), `exp://`, and `CORS_ORIGINS` env entries.
- Native mobile clients (`React Native / Expo`) without a browser `Origin` header are permitted safely via bearer JWT auth.

---

## Versioned Endpoints (`/api/v1`)

### 1. Health & API Catalog
- `GET /api/v1/health` — Returns backend status, API version, and PostgreSQL connectivity.
- `GET /api/v1/docs` — Returns machine-readable JSON endpoint catalog.

### 2. Authentication & Refresh Tokens (`/api/v1/auth`)
- `POST /api/v1/auth/register` — Publicly registers `farmer` or `buyer` (`admin` rejected with `403 FORBIDDEN_ROLE`). Returns `{ token, refreshToken, expiresIn, user }`.
- `POST /api/v1/auth/login` — Authenticates with `{ identifier, password }`. Returns `{ token, refreshToken, expiresIn, user }`.
- `POST /api/v1/auth/refresh` — Rotates `{ refreshToken }` and issues fresh `{ token, refreshToken }`.
- `POST /api/v1/auth/logout` — Revokes `{ refreshToken }` in PostgreSQL.
- `GET /api/v1/auth/me` *(Auth)* — Returns full profile + role summary.

### 3. Farmer & Buyer Profiles (`/api/v1/profiles`)
- `GET /api/v1/profiles/me` *(Auth)* — Returns unified user + role profile (`farmerProfile` or `buyerProfile`).
- `PUT /api/v1/profiles/farmer` *(Role: `farmer | admin`)* — Updates `fullName`, `district`, `village`, `preferredCrops`, `alternatePhone`, `farmingExperienceYears`, `primaryIrrigationType`, `soilType`, `preferredLanguage`.
- `PUT /api/v1/profiles/buyer` *(Role: `buyer | admin`)* — Updates `businessName`, `contactPerson`, `businessLocation`, `cropsPurchased`, `gstNumber`, `businessType`, `preferredDistricts`, `preferredLanguage`.

### 4. Farms & Cultivation Cycles (`/api/v1/farms`) *(Role: `farmer | admin`)*
- `GET /api/v1/farms` — Lists farmer's registered farms with active crop counts.
- `POST /api/v1/farms` — Registers a farm (`farmName`, `areaAcres > 0`, `village`, `district`, optional `soilType`, `irrigationType`, `latitude`, `longitude`, `isPrimary`).
- `GET /api/v1/farms/:id` — Returns farm details + active/past crop cycles (`farm_crops`).
- `PUT /api/v1/farms/:id` — Updates farmer-owned farm.
- `DELETE /api/v1/farms/:id` — Deletes farmer-owned farm.
- `GET /api/v1/farms/:id/crops` — Lists cultivation cycles on a farm.
- `POST /api/v1/farms/:id/crops` — Adds a crop cycle (`cropId`, `season`, `sowingDate`, `expectedHarvestDate`, `areaAcres`, `estimatedYieldKg`, `notes`).
- `PATCH /api/v1/farms/crops/:cropCycleId` — Updates cycle `status` (`planned | active | harvested | cancelled`), yield estimate, or notes.
- `DELETE /api/v1/farms/crops/:cropCycleId` — Deletes farmer-owned crop cycle.

### 5. Crops Catalog (`/api/v1/crops`)
- `GET /api/v1/crops?category=` — Lists crops catalog (filterable by category).
- `GET /api/v1/crops/:id` — Returns single crop details.
- `POST /api/v1/crops` *(Role: `admin`)* — Adds crop (`nameEn`, `nameTa`, `category`, `defaultUnit`).
- `PUT /api/v1/crops/:id` *(Role: `admin`)* — Updates crop metadata.

### 6. Market Intelligence (`/api/v1`)
- `GET /api/v1/markets?state=&district=` — Lists active mandis.
- `GET /api/v1/forecast?cropId=&marketId=&horizonDays=7` — Statistical AI price forecast via FastAPI.
- `POST /api/v1/net-return/calculate` — Expense-aware NetReturn calculation & ranking.

### 7. Marketplace Foundations (`/api/v1/marketplace`)
- `GET /api/v1/marketplace/listings` — Paginated listings (`?crop=&district=&minQty=&maxPrice=&page=1&limit=20&mineOnly=true`) including attached `images` array and privacy-aware contact visibility.
- `GET /api/v1/marketplace/listings/:id` — Listing details.
- `POST /api/v1/marketplace/listings` *(Role: `farmer`)* — Publishes listing (accepts optional `imageFileIds`).
- `PUT /api/v1/marketplace/listings/:id` *(Farmer owner)* — Updates listing.
- `DELETE /api/v1/marketplace/listings/:id` *(Farmer owner | Admin)* — Deletes listing.
- `POST /api/v1/marketplace/listings/:id/enquiries` *(Role: `buyer`)* — Sends enquiry & creates farmer notification.
- `GET /api/v1/marketplace/enquiries` *(Farmer / Buyer / Admin)* — Views enquiries.
- `PATCH /api/v1/marketplace/enquiries/:id/status` *(Farmer owner)* — Marks `accepted` or `declined` & notifies buyer.

### 8. Notifications (`/api/v1/notifications`) *(Auth required)*
- `GET /api/v1/notifications?unreadOnly=true&limit=30` — Lists notifications + `meta.unreadCount`.
- `POST /api/v1/notifications` *(Role: `admin`)* — Dispatches notification to `userId`.
- `PATCH /api/v1/notifications/read-all` — Marks all user notifications as read.
- `PATCH /api/v1/notifications/:id/read` — Marks single notification read.
- `DELETE /api/v1/notifications/:id` — Deletes notification.

### 9. Secure File Uploads (`/api/v1/uploads`) *(Auth required)*
- `POST /api/v1/uploads` (`multipart/form-data`, field `file`, `entityType`: `listing | crop_scan | soil_report | profile`, optional `entityId`) — Enforces `<= 5 MB`, MIME whitelist (`image/jpeg`, `image/png`, `image/webp`, `application/pdf`), and magic-byte signature verification.
- `GET /api/v1/uploads/:id` — Returns stored upload metadata & checksum.

---

## Preserved Phase 1 Endpoints (`/api/*`)
All Phase 1 endpoints (`/api/health`, `/api/auth/*`, `/api/farmer/*`, `/api/mandi/*`, `/api/forecast`, `/api/net-return/calculate`, `/api/assistant/ask`, `/api/marketplace/*`, `/api/admin/*`) remain active and unchanged for existing clients.
