# The Quantum Veda

A futuristic aerospace research and education platform for satellite missions, propulsion experiments, experiential learning programs, and space science collaboration.

## Platform Architecture

```text
quantum-veda/
├── webapp/                 # Next.js 16 (App Router, Tailwind CSS, Three.js/WebGL)
│   ├── src/app/            # Routes (Mission, Events, Learning Hub, Portal)
│   ├── src/components/     # Tactile Brutalism UI components & animations
│   ├── src/services/       # Resilient client API services & fallback layers
│   └── src/lib/            # Firebase client, config, static JSON data
├── backend/                # Production Vercel Serverless & Node.js backend
│   ├── api/                # Endpoints (Orders, Verification, Admin, Webhooks)
│   └── lib/                # Firebase Admin SDK, Razorpay clients, ledgers
├── admin-panel/            # React 19 + Vite operations & telemetry dashboard
│   ├── src/components/     # KPI cards, charts, tabs (Events, Users, Purchases)
│   └── server/             # Express API server & proxy
├── api/                    # Serverless root gateway proxies
├── docs/                   # System architecture and technical reports
├── scripts/                # Database maintenance and end-to-end test suites
├── HANDOVER.md             # Comprehensive platform handover documentation
└── vercel.json             # Vercel deployment configuration
```

## Quick Start

### 1. Web Application (Frontend)
```bash
cd webapp
cp .env.example .env.local
npm install
npm run dev
```
Open [http://localhost:3000](http://localhost:3000).

### 2. Backend Serverless Functions
```bash
cd backend
cp .env.example .env
npm install
```

### 3. Admin Operations Panel
```bash
cd admin-panel
cp .env.example .env
npm install
npm run dev
```
Open [http://localhost:5173](http://localhost:5173).

## Handover & Documentation
For comprehensive details regarding data models, payment reconciliation, API security, and deployment guides, refer to [HANDOVER.md](HANDOVER.md).
