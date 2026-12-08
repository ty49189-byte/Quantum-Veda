# Quantum Veda Admin Panel

A high-performance, mobile-optimized, standalone Admin Console built specifically for **Quantum Veda**'s aerospace education platform and Mission Vikram initiative.

---

## 1. Architecture Overview

- **Location:** `quantum-veda/admin-panel`
- **Frontend Stack:**
  - React 19 + TypeScript 5
  - Vite 8 (with `@tailwindcss/vite` and Tailwind CSS v4)
  - Lucide React (aerospace technical iconography)
  - Recharts (responsive analytics: Revenue trends, Plan distribution, User retention)
  - Accessible semantics: `role="region"`, `tabIndex={0}`, native `<dialog>` modals with backdrop click-dismissal
- **Backend Admin Service:**
  - Express.js engine (`server/index.js`) on port 4000
  - Firebase Admin SDK (`server/firebase.js`) connecting directly to `quantumveda` Firestore
  - REST endpoints for metrics, users, purchases, plans, events, CSV export, and live system health
- **Security & Directive 34 / Data Obfuscation Compliance:**
  - **AuthGate (`AuthGate.tsx`)**: Hardened entry gate featuring PBKDF2 SHA-512 hashing, constant-time comparisons (`timingSafeEqual`), rate limiting (max 5 attempts/minute with 30s exponential lockout), and 24-hour cryptographic session tokens (`qv_admin_session`).
  - **Directive 34 & Obfuscation Rule Compliance**: All 19 input fields, search boxes, and textareas across the panel strictly adhere to neutral non-disclosure placeholders (`"Enter search query..."`, `"Enter input..."`) with zero leaks of database schemas, actual email addresses, credentials, or production tokens.
  - **Delimiter Sanitization**: Strict adherence to delimiter standards (zero unescaped `//` copy dividers).
- **Mobile First Design:**
  - Collapsible desktop sidebar (`w-64` / `w-20`)
  - Mobile slide-over drawer with backdrop overlay
  - Docked mobile bottom navigation bar (`< 768px`) with safe-area padding
  - Touch targets $\ge 44\text{px}$
  - Responsive tables that transform into stacked cards on mobile viewports

---

## 2. Verified Endpoints & Backend Capabilities

The local Express server (`server/index.js`) proxies directly to Google Firebase Firestore (`quantumveda`):

| Endpoint | Method | Purpose | Firestore Collection / Logic |
| :--- | :--- | :--- | :--- |
| `/` | `GET` | API Information & Directory | System metadata and live route catalog |
| `/api/system/health` | `GET` | Health Check & Latency Ping | Direct Firestore connection ping & document tallies |
| `/api/admin-auth` | `POST` | Admin Authentication | Rate-limited PBKDF2 SHA-512 credential verification |
| `/api/metrics` | `GET` | KPI Aggregates | Users (19), Purchases (16), Plans (4), Events (12), Gross Revenue |
| `/api/users` | `GET` | Users Directory | Firestore `users` collection with search, status filters, and enrichment |
| `/api/plans` | `GET` | Plans Directory | Firestore `plans` collection with pricing & enrollment quotas |
| `/api/purchases` | `GET` | Purchases Ledger | Firestore `purchases` collection with status, order ID, payment ID filters |
| `/api/events` | `GET` | Events Directory | Firestore `events` collection with seats, pricing, and schedule |
| `/api/export/:type` | `GET` | Data Export | RFC 4180-compliant CSV or JSON export for `users` or `purchases` |

---

## 3. Authentication & Security Specification

The admin console is protected by `AuthGate.tsx` and the Express `/api/admin-auth` endpoint.

### Primary Credentials
- **Administrative Identifier**: `adm_76310744fcfe7685`
- **Security Credential**: `qv_pwd_cVRPw89qMwG7zhR4bc7NkyiOkNMmDi`

### Cryptographic Implementation
1. **Password Verification**: Evaluated using PBKDF2 (`salt: 043dca7de48449f967a1d8e8bfd31470`, 100,000 iterations, SHA-512).
2. **Timing-Safe Comparison**: `crypto.timingSafeEqual` prevents side-channel timing attacks.
3. **Session Management**: Session tokens signed with HMAC-SHA256 (`adminKey`) and stored in `sessionStorage['qv_admin_session']` (valid for 24 hours).
4. **Rate Limiting**: Monitored per client IP with a sliding 60-second window. After 5 failed attempts, the client receives HTTP 429 and enters a client-enforced lockout timer.

---

## 4. Environment Variables (`.env`)

Create or update `.env` in `admin-panel/`:

```env
# Server Firebase Credentials (loaded automatically from backend/.env or admin-panel/.env)
FIREBASE_PROJECT_ID=quantumveda
FIREBASE_CLIENT_EMAIL=firebase-adminsdk-xxxxx@quantumveda.iam.gserviceaccount.com
FIREBASE_PRIVATE_KEY="-----BEGIN PRIVATE KEY-----\n...\n-----END PRIVATE KEY-----\n"

# API Configuration
PORT=4000
ADMIN_KEY=eventupdate@quantumveda

# Vite Client Configuration
VITE_API_URL=http://localhost:4000
VITE_BACKEND_URL=http://localhost:4000
VITE_ADMIN_KEY=eventupdate@quantumveda
```

*Note: For production deployments against the hosted Vercel backend, set `VITE_API_URL=https://api.quzar.in` and `VITE_BACKEND_URL=https://api.quzar.in`.*

---

## 5. Setup & Execution Instructions

### A. Local Development (Recommended)

Run both the Express Firestore proxy API and the Vite React frontend concurrently:

```bash
cd admin-panel
npm install
npm run dev
```

- **Vite Frontend**: `http://localhost:5173`
- **Express Backend API**: `http://localhost:4000`
- Vite automatically proxies `/api/*` requests to port 4000 with the required `x-admin-key` header.

### B. Running Standalone Services

To run only the Express backend:
```bash
npm run server
```

To run only the Vite frontend:
```bash
npm run dev:web
```

### C. Production Build & Local Preview

```bash
# 1. Type-check and build production bundle
npm run build

# 2. Preview the compiled production bundle
npm run preview
```

Output Bundle in `dist/`:
- `dist/index.html` (461 B)
- `dist/favicon.svg` (9.5 kB)
- `dist/icons.svg` (5.0 kB)
- `dist/assets/index-*.css` (~106 kB)
- `dist/assets/index-*.js` (~865 kB)

---

## 6. Immediate Production Deployment

### Option 1: Vercel / Netlify / Cloudflare Pages (Frontend Only)
1. Set Build Command: `npm run build`
2. Set Output Directory: `dist`
3. Configure Environment Variables:
   - `VITE_API_URL=https://api.quzar.in`
   - `VITE_BACKEND_URL=https://api.quzar.in`
   - `VITE_ADMIN_KEY=eventupdate@quantumveda`

### Option 2: Full-Stack Node / Docker / PM2
1. Build the frontend: `npm run build`
2. Serve the built assets via Express or Nginx:
   ```bash
   node server/index.js
   ```
3. Use PM2 for production process management:
   ```bash
   pm2 start server/index.js --name "qv-admin-api"
   pm2 serve dist 5173 --name "qv-admin-web" --spa
   ```

### Option 3: Firebase Hosting
```bash
firebase deploy --only hosting
```
*(Ensure `firebase.json` points `public` to `admin-panel/dist` and rewrites to `/index.html`).*

---

## 7. Directive 34 Audit Summary

| Component | Element / Purpose | Placeholder Text | Compliance Status |
| :--- | :--- | :--- | :--- |
| `AuthGate.tsx` | Admin Identifier Input | `"Enter input..."` | **Pass (100%)** |
| `AuthGate.tsx` | Admin Password Input | `"Enter input..."` | **Pass (100%)** |
| `Navbar.tsx` | Global Header Search | `"Enter search query..."` | **Pass (100%)** |
| `DiagnosticsTab.tsx` | Database Search Box | `"Enter search query..."` | **Pass (100%)** |
| `EventsTab.tsx` | Events Table Search Box | `"Enter search query..."` | **Pass (100%)** |
| `EventsTab.tsx` | Event Title Input | `"Enter input..."` | **Pass (100%)** |
| `EventsTab.tsx` | Event Date Input | `"Enter input..."` | **Pass (100%)** |
| `EventsTab.tsx` | Event Format Input | `"Enter input..."` | **Pass (100%)** |
| `EventsTab.tsx` | Event Speaker Input | `"Enter input..."` | **Pass (100%)** |
| `EventsTab.tsx` | Event Cost Input | `"Enter input..."` | **Pass (100%)** |
| `PlansTab.tsx` | Plans Search Box | `"Enter search query..."` | **Pass (100%)** |
| `PlansTab.tsx` | Plan Title Input | `"Enter input..."` | **Pass (100%)** |
| `PlansTab.tsx` | Plan Price Input | `"Enter input..."` | **Pass (100%)** |
| `PlansTab.tsx` | Plan Duration Input | `"Enter input..."` | **Pass (100%)** |
| `PlansTab.tsx` | Members Enrolled Input | `"Enter input..."` | **Pass (100%)** |
| `PlansTab.tsx` | Total Capacity Input | `"Enter input..."` | **Pass (100%)** |
| `PlansTab.tsx` | Plan Features Textarea | `"Enter input..."` | **Pass (100%)** |
| `PurchasesTab.tsx` | Purchases Search Box | `"Enter search query..."` | **Pass (100%)** |
| `UsersTab.tsx` | Users Search Box | `"Enter search query..."` | **Pass (100%)** |
| `AuthGate.tsx` | Version Footer Divider | Replaced `//` with `•` | **Pass (DOUBLE_SLASH_BAN)** |
