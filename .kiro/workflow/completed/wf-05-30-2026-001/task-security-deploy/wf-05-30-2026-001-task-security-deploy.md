---
agent: orchestrator
workflow_id: wf-05-30-2026-001
task_id: task-security-deploy
status: completed
timestamp: 05-30-2026 11:00
---

# Finance Tracker — Prototype Overview, Deployment & Security Guide

## Prototype Summary

**Finance Tracker** is a receipt-scanning expense tracker built as a multi-platform prototype. Users photograph receipts, OCR extracts line items and prices, and expenses are logged with running totals.

### What It Does

1. **Capture** — Take a photo of a receipt (camera) or select an image file
2. **Scan** — Tesseract.js performs OCR locally (no cloud API needed)
3. **Parse** — Regex-based parser extracts item names + prices, filters out totals/tax/payment lines
4. **Edit** — User can add, remove, or correct parsed items before saving
5. **Store** — Expenses saved to MongoDB Atlas (web/mobile) or local JSON (Electron)
6. **Review** — Expense history with running total, delete capability

### Platforms

| Platform | Tech | Storage | Camera |
|----------|------|---------|--------|
| Desktop | Electron | Local JSON (`userData/expenses.json`) | `getUserMedia` |
| Web | Express SPA | MongoDB Atlas | `getUserMedia` |
| iOS | Capacitor + WebView | MongoDB Atlas | Native camera plugin |
| Android | Capacitor + WebView | MongoDB Atlas | Native camera plugin |

### Tech Stack

- **Frontend**: Vanilla HTML/CSS/JS (no framework — keeps it simple for a prototype)
- **OCR**: Tesseract.js v5 (runs entirely client-side, ~2-5s per receipt)
- **Backend**: Express.js + Mongoose
- **Database**: MongoDB Atlas (free M0 tier)
- **Mobile**: Capacitor 6 (wraps web app in native shell)
- **Desktop**: Electron 28
- **Deploy**: Render (free tier)

### Receipt Parsing Logic

The parser (`parseReceipt()` in `app.js`) uses a simple approach:
- Scans each line for a price pattern: `$X.XX` or `X.XX`
- Extracts text before the price as the item name
- Filters out lines containing: total, subtotal, tax, change, cash, card, visa, mastercard, balance
- Accepts items where name > 1 char and price is between $0.01–$999.99

### Limitations (Prototype Scope)

- OCR accuracy depends heavily on receipt quality, lighting, and font
- No user authentication (single-user prototype)
- Receipt images stored as base64 in MongoDB (not scalable — use S3 for production)
- No expense categories, budgets, or analytics
- No export functionality (CSV/PDF)
- No offline sync for mobile (requires network)
- Tesseract.js is ~2MB download on first use (cached after)

### Running Locally

**Electron (desktop)**:
```bash
cd finance-tracker
npm install
npm start
```

**Web app**:
```bash
cd finance-tracker/web
cp .env.example .env   # Add your MongoDB Atlas URI
npm install
npm start              # http://localhost:3000
```

**Mobile (requires Xcode/Android Studio)**:
```bash
cd finance-tracker/web
npm install
npx cap add ios        # or android
npx cap sync
npx cap open ios       # or android
```

---

## Architecture

```
┌─────────────────┐     ┌──────────────────┐     ┌─────────────────┐
│  Electron App   │     │   Web Browser     │     │  Mobile App     │
│  (Desktop)      │     │   (SPA)           │     │  (Capacitor)    │
└────────┬────────┘     └────────┬──────────┘     └────────┬────────┘
         │                       │                          │
         │  Local JSON           │  Same-origin             │  HTTPS + API Key
         │                       │                          │
         ▼                       ▼                          ▼
┌─────────────────┐     ┌──────────────────────────────────────────┐
│  Local Storage  │     │  Express API Server (Render)              │
│  (userData/)    │     │  ├── Helmet (security headers)            │
└─────────────────┘     │  ├── Rate limiting (100r/15m, 30w/15m)   │
                        │  ├── API key auth (X-API-Key header)      │
                        │  ├── CORS origin whitelist                │
                        │  ├── Mongo sanitization                   │
                        │  └── Input validation                     │
                        └────────────────────┬─────────────────────┘
                                             │
                                             ▼
                        ┌──────────────────────────────────────────┐
                        │  MongoDB Atlas (Free M0 Cluster)          │
                        │  └── finance-tracker database             │
                        │      └── expenses collection              │
                        └──────────────────────────────────────────┘
```

## Security Layers

| Layer | Protection | Package/Config |
|-------|-----------|----------------|
| HTTP Headers | XSS, clickjacking, MIME sniffing, HSTS | `helmet` |
| CORS | Origin whitelist, method restriction | `cors` with `ALLOWED_ORIGINS` |
| Rate Limiting | 100 reads/15min, 30 writes/15min per IP | `express-rate-limit` |
| Authentication | API key required for all `/api/` routes | Custom `middleware/auth.js` |
| Input Validation | Type checking, size limits, field constraints | Custom `middleware/validate.js` |
| NoSQL Injection | Strips `$` and `.` operators from input | `express-mongo-sanitize` |
| Body Size | 10MB max JSON, 5MB max image upload | Express + Multer limits |
| ID Validation | Regex check on MongoDB ObjectIds | Route-level validation |
| Error Masking | Generic errors in production | Global error handler |
| CSP | Script/connect/img source restrictions | Helmet CSP directives |

## Deployment (Render)

### Prerequisites
- GitHub repo with `finance-tracker/web/` contents
- MongoDB Atlas cluster + connection string

### Steps

1. Push code to GitHub
2. Go to [render.com](https://render.com) → **New** → **Blueprint**
3. Connect your repo — Render reads `render.yaml`
4. Set environment variables in Render dashboard:

| Variable | Value |
|----------|-------|
| `MONGODB_URI` | `mongodb+srv://user:pass@cluster.mongodb.net/finance-tracker?retryWrites=true&w=majority` |
| `API_KEY` | (auto-generated by Render, or set your own) |
| `ALLOWED_ORIGINS` | `https://finance-tracker-api.onrender.com,capacitor://localhost,http://localhost` |
| `NODE_ENV` | `production` (set by render.yaml) |

5. Deploy — your API is live at `https://finance-tracker-api.onrender.com`

### Post-Deploy

Update `public/app.js` with your actual Render URL and API key:

```js
const API_BASE = isNative 
  ? 'https://finance-tracker-api.onrender.com/api/expenses'
  : '/api/expenses';

const API_KEY = isNative ? 'your-render-generated-key' : '';
```

Then sync to mobile: `npx cap sync`

## File Structure

```
finance-tracker/
├── main.js              # Electron main process
├── preload.js           # Electron context bridge
├── renderer.js          # Electron renderer (local OCR + JSON storage)
├── index.html           # Electron UI
├── package.json         # Electron deps
│
└── web/                 # Web + Mobile app
    ├── server.js        # Express + security middleware
    ├── capacitor.config.json
    ├── render.yaml      # One-click Render deploy
    ├── .env.example
    ├── models/
    │   └── Expense.js   # Mongoose schema
    ├── routes/
    │   └── expenses.js  # REST API (CRUD + validation)
    ├── middleware/
    │   ├── auth.js      # API key authentication
    │   └── validate.js  # Input validation
    ├── public/
    │   ├── index.html   # SPA frontend
    │   ├── styles.css
    │   └── app.js       # Camera (native + web), OCR, API calls
    ├── ios/             # Generated by `cap add ios`
    └── android/         # Generated by `cap add android`
```

## ALLOWED_ORIGINS Reference

| Origin | Platform |
|--------|----------|
| `https://finance-tracker-api.onrender.com` | Web app (same-origin) |
| `capacitor://localhost` | iOS native (Capacitor WebView) |
| `http://localhost` | Android native (Capacitor WebView) |

Requests with no `Origin` header (common from native apps) are allowed by default.

## MongoDB Atlas Security

- Enable IP whitelist (Render's outbound IPs, or `0.0.0.0/0` for free tier)
- Use a dedicated database user with `readWrite` role on `finance-tracker` DB only
- Enable audit logging if on M10+ tier
- Connection string uses TLS by default (`mongodb+srv://`)

## Next Steps (Future Enhancements)

- [ ] User authentication (JWT or OAuth) for multi-user support
- [ ] Move receipt images to S3/Cloudinary instead of base64 in MongoDB
- [ ] Add expense categories and budgeting
- [ ] Export to CSV/PDF
- [ ] Push notifications for budget alerts (Capacitor Push plugin)
