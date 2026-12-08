# Quantum Veda • Technical Handover & Platform Architecture

> **Document Version:** 1.0 (Production Handover)  
> **Author & Maintainer:** Quantum Veda Team <dev@quantumveda.in>  
> **Production Frontend:** [https://quantumveda.in](https://quantumveda.in)  
> **Production Backend:** [https://api.quzar.in](https://api.quzar.in)  
> **Admin Portal:** [https://quantumveda.in/qv-a](https://quantumveda.in/qv-a)

---

## 1. Executive Summary

**Quantum Veda** is an advanced educational and space technology platform designed to bridge classical scientific wisdom with modern aerospace engineering, satellite development, rocketry, and observational astrophysics.

The platform serves students, researchers, and space enthusiasts across India and globally through:

* **Mission Vikram Educational Programs:** Tiered experiential learning tracks (Learners, Innovators, Builders, and Fellowship programs) focusing on satellite subsystem design, space communications, and hands-on rocketry.
* **Masterclasses & Technical Workshops:** Live interactive sessions, webinars, and specialized workshops conducted by aerospace researchers, scientists, and educators.
* **Interactive 3D Visualizations:** In-browser Three.js and WebGL interactive Earth models, orbital tracking, and space mission simulations.
* **Gated Student Learning Hub:** Secure digital delivery of live meeting credentials, session recordings, resource documents, and entitlement-based course content.
* **Operations & Telemetry Admin Center:** Real-time metrics, capacity management, enrollment ledgers, user directory, and CMS operations for educational offerings.

---

## 2. Platform Architecture Overview

The Quantum Veda platform utilizes a decoupled, resilient architecture designed for extreme availability, sub-second global static asset delivery, and secure transactional operations.

```mermaid
flowchart TD
    Client["Client Web Browser (Desktop / Mobile)"]

    subgraph Firebase_Hosting["Firebase Global CDN (Hosting)"]
        WebappStatic["Next.js Static Export (quantumveda.in)"]
        AdminStatic["Vite Admin SPA (/qv-a)"]
    end

    subgraph Vercel_Serverless["Vercel Serverless Platform (api.quzar.in)"]
        AuthAPI["/api/admin-auth"]
        MetricsAPI["/api/admin-metrics"]
        UsersAPI["/api/admin-users"]
        PlansAPI["/api/admin-plans"]
        EventsAPI["/api/admin-events"]
        PurchasesAPI["/api/admin-purchases"]
        OrderAPI["/api/create-order"]
        VerifyAPI["/api/verify-payment"]
        WebhookAPI["/api/webhook/razorpay"]
        GatedAPI["/api/gated-content"]
    end

    subgraph Google_Firebase["Google Cloud Firebase"]
        FirebaseAuth["Firebase Authentication (Client Auth)"]
        FirestoreDB[("Cloud Firestore (NoSQL Database)")]
    end

    subgraph External_Services["External Services"]
        WhatsApp["WhatsApp Business Routing (+91 91189 08095)"]
        Razorpay["Razorpay Payment Gateway (Optional Mode)"]
    end

    Client -->|"HTTP GET (HTML, CSS, JS, Assets)"| WebappStatic
    Client -->|"HTTP GET (/qv-a/)"| AdminStatic
    Client -->|"Client SDK Auth & Token Refresh"| FirebaseAuth
    Client -->|"Read Public Collections"| FirestoreDB
    Client -->|"Direct Inquiries & Enrollment"| WhatsApp
    Client -->|"Direct Orders & Verification"| Vercel_Serverless
    Client -->|"Payment Processing (Modal)"| Razorpay

    Vercel_Serverless -->|"Firebase Admin SDK (Service Account)"| FirestoreDB
    Vercel_Serverless -->|"Verify Webhooks & Signatures"| Razorpay
```

### Architectural Principles

1. **Static Export Delivery (`output: 'export'`):** The user-facing webapp and the admin portal are pre-rendered into static HTML, JavaScript, and CSS bundles. This guarantees zero server cold starts, lightning-fast TTFB (Time to First Byte), and native immunity to web-layer denial of service attacks.
2. **Serverless Backend Isolation:** All sensitive operations (cryptographic order verification, payment signature validation, admin identity checks, rate limiting, and write-heavy database transactions) are isolated on Vercel Serverless Functions.
3. **Database Security Boundaries:** Client browsers have read-only access strictly controlled by declarative Firestore rules (`firestore.rules`). All financial ledgers (`purchases`), enrollment permissions, and administrative operations are executed exclusively through the server-side Firebase Admin SDK with administrative privileges.
4. **Resilient Dual-Mode Checkout:** The platform features an active WhatsApp routing pipeline for personal admissions and counseling, alongside a pre-integrated Razorpay payment gateway that can be toggled on demand.

---

## 3. Tech Stack Breakdown

### Frontend Web Application (`webapp/`)
* **Framework:** Next.js 16 (App Router, static HTML export mode via `output: 'export'`)
* **UI Engine:** React 19, TypeScript
* **Styling & Design System:** Tailwind CSS v4, PostCSS, Framer Motion
* **3D Visualizations & Graphics:** Three.js, `@react-three/fiber`, `@react-three/drei` (Real-time 3D planetary rendering)
* **Iconography & Components:** Lucide React, clsx
* **Client SDKs:** Firebase Web SDK 13 (`firebase/app`, `firebase/auth`, `firebase/firestore`), `react-razorpay`

### Backend APIs (`backend/` & `api/`)
* **Runtime:** Node.js 20+ Serverless on Vercel
* **Admin SDK:** `firebase-admin` 13/14 (Firestore, Authentication, Service Account verification)
* **Payment Processing:** `razorpay` Node.js SDK
* **Security & Verification:** Node.js `crypto` (HMAC SHA-256 signatures, PBKDF2 credential hashing), `jose` (JWKS token parsing)
* **API Utilities:** In-memory sliding-window IP rate limiter, cross-origin resource sharing (CORS) headers

### Datastore & Cloud Infrastructure
* **Database:** Google Cloud Firestore (Multi-region NoSQL document datastore)
* **Security Rules:** Granular access rules enforced in `firestore.rules`
* **Static Hosting CDN:** Google Firebase Hosting with global Edge caching
* **API Edge Network:** Vercel Global Edge Network with automatic SSL termination

### Admin Operations Portal (`admin-panel/`)
* **Framework:** Vite 8, React 19, TypeScript
* **Styling:** Tailwind CSS v4, Lucide React
* **Analytics & Graphs:** Recharts
* **Deployment Mode:** Client-side SPA built with base path `/qv-a/` and hosted on Firebase Hosting

---

## 4. Repository Structure

```
quantum-veda/
├── vercel.json                        • Root Vercel CORS configuration and API route mappings
├── package.json                       • Root package metadata & verification scripts
│
├── webapp/                            • Main User-Facing Next.js Application
│   ├── firebase.json                  • Firebase Hosting headers & Firestore rules mapping
│   ├── firestore.rules                • Declarative security rules for Firestore
│   ├── next.config.ts                 • Static export settings & build timestamp injection
│   ├── package.json                   • Webapp dependencies & build scripts
│   ├── public/                        • Public static assets (brand logos, 3D models, documents)
│   ├── scripts/                       • Asset generation & version hashing scripts
│   └── src/
│       ├── app/                       • App router pages (Home, Programs, Events, Legal)
│       ├── components/                • Modular UI components (Navbar, 3D Canvas, Modals)
│       ├── hooks/                     • Custom React hooks (useCheckout, useAuth)
│       ├── lib/                       • Firebase client initialization & site data
│       ├── config/                    • Typed environment configuration registry
│       ├── types/                     • Domain primitives and nominal types
│       └── services/                  • Business logic (checkout-service.ts, admin-data-adapter.ts)
│
├── backend/                           • Serverless Backend Functions & Libraries
│   ├── api/                           • API Route handlers
│   │   ├── admin-auth.js              • Admin credentials validation & session token issuance
│   │   ├── admin-events.js            • CMS endpoint for managing public & private events
│   │   ├── admin-metrics.js           • Platform telemetry, user counts & revenue analytics
│   │   ├── admin-plans.js             • Curriculum tiers & subscription plan management
│   │   ├── admin-purchases.js         • Ledger history & transaction pagination
│   │   ├── admin-users.js             • User directory, search, & entitlement updates
│   │   ├── create-order.js            • Razorpay order creation endpoint
│   │   ├── verify-payment.js          • Payment verification & free event fast-path
│   │   ├── verify-refund.js           • Refund processing & validation
│   │   ├── gated-content.js           • Enrolled student access to Zoom/Meet & recordings
│   │   ├── health.js                  • Uptime probe & status check endpoint
│   │   └── webhook/
│   │       └── razorpay.js            • Asynchronous Razorpay webhook processing
│   ├── lib/
│   │   ├── firebase.js                • Firebase Admin SDK initialization & token verifier
│   │   ├── identity.js                • User identity normalization & metadata resolution
│   │   └── rate-limiter.js            • Sliding-window IP rate limiter
│   ├── package.json                   • Backend dependencies
│   └── vercel.json                    • Backend Vercel configuration
│
├── admin-panel/                       • Dedicated Operations & Telemetry Admin SPA
│   ├── index.html                     • Vite entry HTML
│   ├── vite.config.ts                 • Base URL configuration (/qv-a/) & backend proxy
│   ├── package.json                   • Admin panel dependencies
│   └── src/
│       ├── App.tsx                    • Main app component, routing & tab state
│       ├── components/
│       │   ├── auth/                  • AuthGate component with lockout rate limiting
│       │   ├── layout/                • Navbar, Sidebar, and MobileNav
│       │   └── tabs/                  • Overview, Users, Plans, Purchases, Events, Diagnostics
│       ├── lib/                       • API client with x-admin-key injection (api.ts)
│       └── types/                     • TypeScript schema definitions
│
├── api/                               • Root Serverless Proxy Layer
│   ├── admin-auth.js                  • Re-exports ../backend/api/admin-auth
│   ├── admin-events.js                • Re-exports ../backend/api/admin-events
│   ├── admin-metrics.js               • Re-exports ../backend/api/admin-metrics
│   ├── admin-plans.js                 • Re-exports ../backend/api/admin-plans
│   ├── admin-purchases.js             • Re-exports ../backend/api/admin-purchases
│   ├── admin-users.js                 • Re-exports ../backend/api/admin-users
│   ├── create-order.js                • Re-exports ../backend/api/create-order
│   ├── verify-payment.js              • Re-exports ../backend/api/verify-payment
│   └── webhook/                       • Re-exports backend webhooks
│
└── scripts/                           • Operational, Diagnostic & Migration Tooling
    ├── test-client-services-e2e.mjs   • Comprehensive E2E test suite for checkout flows
    ├── heal-missing-user-identities.mjs• Identity synchronization between Auth & Firestore
    ├── restore-normal-production.ps1  • Automated build and deploy PowerShell routine
    ├── repair-database-relations.mjs  • Relational consistency validation script
    └── seed-plans.js                  • Initial plan seeding script
```

---

## 5. Environment Variables Guide

Every tier of the platform requires specific environment variables for local testing and production operation.

### A. Web Application (`webapp/.env.local`)

Create or update `webapp/.env.local`:

```env
# Firebase Client SDK Configuration (Safe for client browsers)
NEXT_PUBLIC_FIREBASE_API_KEY=your_firebase_web_api_key_here
NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN=your_project.firebaseapp.com
NEXT_PUBLIC_FIREBASE_PROJECT_ID=your_firebase_project_id
NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET=your_project.firebasestorage.app
NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID=your_messaging_sender_id
NEXT_PUBLIC_FIREBASE_APP_ID=your_firebase_app_id

# Payment Gateway Configuration (Public Key)
NEXT_PUBLIC_RAZORPAY_KEY_ID=your_razorpay_key_id

# Backend API Endpoint
NEXT_PUBLIC_API_URL=https://api.quzar.in

# Checkout Mode: 'whatsapp' (Active) or 'razorpay'
NEXT_PUBLIC_CHECKOUT_MODE=whatsapp
```

### B. Backend Services (`backend/.env`)

Create or update `backend/.env` (and add to Vercel Project Settings):

```env
# Razorpay Merchant Credentials
RAZORPAY_KEY_ID=your_razorpay_key_id
RAZORPAY_KEY_SECRET=your_razorpay_key_secret
RAZORPAY_WEBHOOK_SECRET=your_razorpay_webhook_secret

# Google Firebase Admin SDK Credentials
FIREBASE_PROJECT_ID=your_firebase_project_id
FIREBASE_CLIENT_EMAIL=firebase-adminsdk-xxxxx@your_project.iam.gserviceaccount.com
FIREBASE_PRIVATE_KEY="-----BEGIN PRIVATE KEY-----\nyour_private_key_here\n-----END PRIVATE KEY-----\n"

# Master Admin Key for Administrative Endpoints
ADMIN_KEY=your_admin_secret_key
```

> **Note on `FIREBASE_PRIVATE_KEY` formatting:** Ensure private key newlines are represented as `\n` if enclosed in quotes, or actual line breaks in multi-line Vercel environment variable inputs.

### C. Admin Portal (`admin-panel/.env`)

Create or update `admin-panel/.env`:

```env
# Backend API Base URL
VITE_API_URL=https://api.quzar.in
VITE_BACKEND_URL=https://api.quzar.in

# Master Admin Key (Sent via x-admin-key header)
VITE_ADMIN_KEY=eventupdate@quantumveda
```

---

### Step-by-Step Guide: Generating a Firebase Service Account Key

If generating a fresh Firebase service account key:

1. Open the [Firebase Console](https://console.firebase.google.com/).
2. Select the **quantumveda** project (or your designated project).
3. Click the **Settings Gear** icon next to *Project Overview* in the left sidebar and select **Project settings**.
4. Navigate to the **Service accounts** tab.
5. Under the **Firebase Admin SDK** section, confirm the **Node.js** radio button is selected.
6. Click the **Generate new private key** button.
7. A dialog will appear warning that this key gives full admin access to your project. Click **Generate key**.
8. A `.json` file will download to your local machine (e.g. `quantumveda-firebase-adminsdk-*.json`).
9. Open the JSON file in an editor:
   * Copy `project_id` into `FIREBASE_PROJECT_ID`.
   * Copy `client_email` into `FIREBASE_CLIENT_EMAIL`.
   * Copy `private_key` into `FIREBASE_PRIVATE_KEY`.
10. Store the JSON file securely and never commit it to source control.

---

## 6. Local Development Setup

Follow these steps to run the complete platform locally.

### Prerequisites
* **Node.js:** v20.x or v22.x LTS installed.
* **Package Manager:** `npm` (v10+).
* **Firebase CLI:** Installed globally via `npm install -g firebase-tools`.
* **Git:** Configured with active repository access.

### 1. Web Application (Next.js)

```bash
# Navigate to webapp directory
cd webapp

# Install dependencies
npm install

# Start development server
npm run dev
```
The web application will be available at `http://localhost:3000`.

### 2. Serverless Backend APIs (Local Vercel / Node)

You can run the backend functions using the Vercel CLI to replicate the production serverless runtime:

```bash
# In repository root or backend directory
npm install -g vercel

# Link to project or run development server directly
cd backend
npm install
vercel dev --listen 5000
```
The backend API endpoints will be accessible at `http://localhost:5000/api/*`.

### 3. Admin Panel (Vite)

```bash
# Navigate to admin-panel directory
cd admin-panel

# Install dependencies
npm install

# Run the Vite development server
npm run dev:web
```
The admin panel will be accessible at `http://localhost:5173/qv-a/`. The local Vite development server is pre-configured with a proxy to route `/api/*` calls directly to your configured backend target with the `x-admin-key` header automatically attached.

---

## 7. Deployment Guide

The deployment strategy decouples the frontend static hosting on Firebase from the serverless API runtime on Vercel.

### A. Frontend & Admin Portal Deployment (Firebase Hosting)

Firebase Hosting hosts both the Next.js static site and the Vite Admin Panel under a single CDN domain.

```mermaid
sequenceDiagram
    autonumber
    actor Dev as Developer / CI Runner
    participant Next as Next.js Build (webapp)
    participant Vite as Vite Build (admin-panel)
    participant Out as Export Directory (webapp/out)
    participant FB as Firebase Hosting CDN

    Dev->>Next: npm run build (in webapp/)
    Next-->>Out: Emits static HTML/assets to webapp/out/
    Dev->>Vite: npm run build (in admin-panel/)
    Vite-->>Dev: Emits SPA bundle to admin-panel/dist/
    Dev->>Out: Copy admin-panel/dist/* to webapp/out/qv-a/
    Dev->>FB: firebase deploy --only hosting --project quantumveda
    FB-->>Dev: Deployment complete (quantumveda.in & /qv-a)
```

#### Step-by-Step Command Sequence:

1. **Build the Next.js Webapp:**
   ```bash
   cd webapp
   npm run build
   ```
   *Note: This generates static pages in `webapp/out/`.*

2. **Build the Admin Panel:**
   ```bash
   cd ../admin-panel
   npm run build
   ```
   *Note: This compiles the SPA with `/qv-a/` base into `admin-panel/dist/`.*

3. **Integrate the Admin Panel into the Firebase Output:**
   *On Windows PowerShell:*
   ```powershell
   New-Item -ItemType Directory -Force -Path "..\webapp\out\qv-a"
   Copy-Item -Recurse -Force "dist\*" "..\webapp\out\qv-a\"
   ```
   *On macOS / Linux Bash:*
   ```bash
   mkdir -p ../webapp/out/qv-a
   cp -R dist/* ../webapp/out/qv-a/
   ```

4. **Deploy to Firebase Hosting:**
   ```bash
   cd ../webapp
   firebase deploy --only hosting --project quantumveda
   ```

The public website is immediately live at `https://quantumveda.in` and the admin portal is live at `https://quantumveda.in/qv-a`.

---

### B. Backend Deployment (Vercel)

The backend serverless functions are deployed to Vercel under the production domain `api.quzar.in`.

1. **Deploy using Vercel CLI:**
   ```bash
   # From the root directory or backend directory
   cd backend
   vercel --prod
   ```

2. **Connecting via GitHub Integration (Recommended):**
   * Link the GitHub repository in the Vercel Dashboard.
   * Set **Root Directory** to `backend` (or root if using root proxy).
   * In **Project Settings** -> **Environment Variables**, configure:
     * `RAZORPAY_KEY_ID`
     * `RAZORPAY_KEY_SECRET`
     * `RAZORPAY_WEBHOOK_SECRET`
     * `FIREBASE_PROJECT_ID`
     * `FIREBASE_CLIENT_EMAIL`
     * `FIREBASE_PRIVATE_KEY`
     * `ADMIN_KEY`
   * In **Domains**, map `api.quzar.in` to the production deployment.

---

## 8. Dual Checkout System Documentation

Quantum Veda includes an architected dual checkout system managed inside `webapp/src/services/checkout-service.ts`.

```mermaid
flowchart TD
    User([User clicks Enroll or Register]) --> ModeCheck{Active Checkout Mode}

    subgraph Mode_WhatsApp["Mode 1: WhatsApp Direct Inquiries (Current Active)"]
        EntitlementCheck{Has Active Plan OR Event is Free?}
        EntitlementCheck -->|Yes| InstantPass[Call /api/verify-payment with isFree: true]
        InstantPass --> InstantAccess[Grant Instant Access to Student Dashboard]
        EntitlementCheck -->|No| BuildMsg[buildWhatsAppMessage item, student identity, cost]
        BuildMsg --> OpenWA[Redirect to wa.me/919118908095]
        OpenWA --> TeamOnboarding[Quantum Veda Team handles enrollment & onboarding]
    end

    subgraph Mode_Razorpay["Mode 2: Razorpay Gateway (Ready for Re-enablement)"]
        CreateOrder[POST /api/create-order] --> RzpModal[Open Razorpay Checkout Modal]
        RzpModal -->|Payment Success| VerifySig[POST /api/verify-payment with HMAC]
        VerifySig --> DBWrite[Atomic Firestore write to purchases & entitlements]
        RzpModal -->|Payment Failed / Dismissed| HandleError[Display retry state]
        RazorpayWebhook[Razorpay Webhook: order.paid / payment.captured] --> WebhookVerify[Verify x-razorpay-signature]
        WebhookVerify --> AsyncDBWrite[Idempotent Firestore Transaction]
    end

    ModeCheck -->|NEXT_PUBLIC_CHECKOUT_MODE=whatsapp| Mode_WhatsApp
    ModeCheck -->|NEXT_PUBLIC_CHECKOUT_MODE=razorpay| Mode_Razorpay
```

---

### Mode 1: WhatsApp Direct Inquiries (Current Active Mode)

* **Design Goal:** Highly personalized student admissions, counseling on appropriate Mission Vikram tiers, and direct team engagement without gateway friction.
* **Routing Destination:** Direct WhatsApp Business routing to `+91 91189 08095` (`https://wa.me/919118908095`).
* **Concurrency Locking:** In-flight checkout locks (`inFlightCheckoutLocks`) debounce requests per student to prevent multiple duplicate window triggers within 30 seconds.
* **Free & Entitlement Fast-Path:** If an authenticated student already has an active fellowship/builder plan, or if the event is 0 INR / Free, the system bypasses WhatsApp and immediately invokes `/api/verify-payment` (`isFree: true`), instantly unlocking the session in the user's dashboard.

#### Pre-Rendered Formatted Messages

1. **For Mission Vikram Program Plans:**
   ```
   Hello Quantum Veda Team! 🚀
   I would like to enroll in the *[Plan Title]* plan (₹[Cost]).
   Student: [Student Display Name] ([Student Email])
   Please share the enrollment steps and onboarding access.
   ```

2. **For Masterclasses & Events:**
   ```
   Hello Quantum Veda Team! 🛰️
   I would like to register for the *[Event Title]* event (Date: [Date], ₹[Cost] or Free).
   Student: [Student Display Name] ([Student Email])
   Please share the registration link and session details.
   ```

---

### Mode 2: Razorpay Payment Gateway (Re-Enablement Guide)

To switch the platform to automated, self-serve credit card, UPI, and net-banking transactions:

#### Step 1: Update Environment Variables
In `webapp/.env.local`:
```env
NEXT_PUBLIC_CHECKOUT_MODE=razorpay
NEXT_PUBLIC_RAZORPAY_KEY_ID=rzp_live_TlVYtqbnXBP9lR
```

In `backend/.env` & Vercel Dashboard:
```env
RAZORPAY_KEY_ID=rzp_live_TlVYtqbnXBP9lR
RAZORPAY_KEY_SECRET=YOUR_PRODUCTION_KEY_SECRET
RAZORPAY_WEBHOOK_SECRET=YOUR_PRODUCTION_WEBHOOK_SECRET
```

#### Step 2: Enable Gateway Dispatcher in `checkout-service.ts`
The backend order creation and signature verification endpoints (`/api/create-order` and `/api/verify-payment`) are fully maintained and tested in `backend/api/`.

To branch the client flow into Razorpay:
1. In `webapp/src/services/checkout-service.ts`, read the mode switch:
   ```typescript
   const checkoutMode = process.env.NEXT_PUBLIC_CHECKOUT_MODE || 'whatsapp';
   ```
2. When `checkoutMode === 'razorpay'`:
   * Call `createBackendOrder({ item, activeUser, isPlan, token, userProfile })` to generate a Razorpay order ID via `POST /api/create-order`.
   * Initialize Razorpay using `react-razorpay` or the window Razorpay object.
   * Attach the order ID, amount, currency (`INR`), prefilled student email, name, and phone.
   * In the checkout modal `handler`, post the returned `razorpay_order_id`, `razorpay_payment_id`, and `razorpay_signature` to `POST /api/verify-payment`.

#### Step 3: Configure Webhook in Razorpay Dashboard
1. Log in to the [Razorpay Dashboard](https://dashboard.razorpay.com/).
2. Navigate to **Settings** -> **Webhooks** -> **Add New Webhook**.
3. **Webhook URL:** `https://api.quzar.in/api/webhook/razorpay`
4. **Secret:** Set a secure random string and add it to backend environment as `RAZORPAY_WEBHOOK_SECRET`.
5. **Active Events:**
   * `order.paid`
   * `payment.captured`
   * `payment.failed`
6. The webhook handler in `backend/api/webhook/razorpay.js` automatically validates the HMAC SHA-256 signature using `x-razorpay-signature` and performs idempotent database writes to `purchases` and `users` collections.

---

## 9. Admin Portal & Telemetry Guide

The Quantum Veda Admin Portal is an integrated mission control center for operations, enrollment tracking, capacity monitoring, and content publishing.

* **Path:** `https://quantumveda.in/qv-a` (or `http://localhost:5173/qv-a/` locally)
* **Master Admin Secret Key:** `eventupdate@quantumveda`

### Administrative Credentials & Fallbacks
When accessing `/qv-a`, the administrative gate (`AuthGate`) requires authentication:
* **Username:** `adm_76310744fcfe7685`
* **Password:** `qv_pwd_cVRPw89qMwG7zhR4bc7NkyiOkNMmDi`
* **Security Controls:**
  * PBKDF2 hash verification with 100,000 iterations and SHA-512 digest.
  * Rate-limited to 5 failed attempts per 60 seconds with progressive lockout.
  * Constant-time comparison to prevent timing attacks.
  * Authenticated sessions are signed with HMAC SHA-256 and valid for 24 hours.

---

### Backend Administrative Endpoints

All admin endpoints require the header `x-admin-key: eventupdate@quantumveda` and are rate-limited.

| Endpoint | Methods | Description |
| :--- | :--- | :--- |
| `/api/admin-metrics` | `GET` | Computes comprehensive platform metrics: total users, active enrolled users, paid plan users, total purchases, verified revenue, capacity metrics, and occupancy percentages. |
| `/api/admin-users` | `GET` | Paginated user directory with chunked reverse-chronological queries, search filters, and hydrated purchase matrices without full collection scans. |
| `/api/admin-plans` | `GET`, `PUT` | CRUD operations for Mission Vikram program tiers (Learners, Innovators, Builders). Allows updating pricing, duration, features, and active status. |
| `/api/admin-purchases` | `GET` | Financial transaction ledger with status filtering (`completed`, `created`, `refunded`), item type filters (`plan`, `event`), and user customer mapping. |
| `/api/admin-events` | `GET`, `POST`, `PUT`, `DELETE` | Full CMS for events. Manage titles, summaries, format, speakers, dates, pricing, capacity, and gated Zoom/Google Meet links and session recordings. |
| `/api/admin-auth` | `POST` | Validates admin username and password against Firestore `_admin_credentials` or cryptographic fallbacks and returns a signed 24h session token. |

---

## 10. GitHub Repository Transfer & Account Migration Guide

When transferring the Quantum Veda platform codebase between GitHub accounts or organizational units, follow these step-by-step instructions.

### Method 1: GitHub Web UI Transfer (Preserves History & Issues)

1. Log into the source GitHub account with repository owner permissions.
2. Navigate to repository **Settings**.
3. Scroll to the **Danger Zone** at the bottom of the *General* tab.
4. Click **Transfer repository**.
5. In the modal:
   * Enter the destination GitHub username or Organization name.
   * Type the repository name to confirm transfer.
   * Click **I understand, transfer this repository**.
6. The new owner will receive an email or organization notification to accept the transfer. Once accepted, all branches, tags, commit history, pull requests, and issues move seamlessly.

---

### Method 2: Git CLI Remote Migration (Mirror Method)

If creating a fresh repository under a new account:

1. **Create the New Target Repository:**
   * In the target GitHub account, create an empty repository: `https://github.com/<new-owner>/quantum-veda.git`.

2. **Mirror Push from Local Repository:**
   ```bash
   # Open terminal in the quantum-veda repository directory
   cd path/to/quantum-veda

   # Fetch all remote branches and tags
   git fetch --all --tags

   # Add or change the origin remote URL to the new account
   git remote set-url origin https://github.com/<new-owner>/quantum-veda.git

   # Push all branches and tags to the new repository
   git push --all origin
   git push --tags origin
   ```

---

### Setting Up Authentication (SSH & Personal Access Tokens)

#### A. Setting Up SSH Authentication (Recommended)

1. Generate a new dedicated SSH key:
   ```bash
   ssh-keygen -t ed25519 -C "dev@quantumveda.in" -f ~/.ssh/id_quantumveda
   ```
2. Start the SSH agent and add the key:
   ```bash
   eval "$(ssh-agent -s)"
   ssh-add ~/.ssh/id_quantumveda
   ```
3. Copy the public key:
   ```bash
   # Windows PowerShell
   Get-Content ~/.ssh/id_quantumveda.pub | Set-Clipboard

   # Linux / macOS
   pbcopy < ~/.ssh/id_quantumveda.pub || cat ~/.ssh/id_quantumveda.pub
   ```
4. In GitHub, go to **Settings** -> **SSH and GPG keys** -> **New SSH key**.
5. Paste the key and save.
6. Switch your local repository remote to SSH:
   ```bash
   git remote set-url origin git@github.com:<new-owner>/quantum-veda.git
   ```
7. Verify connection:
   ```bash
   ssh -T git@github.com
   ```

#### B. Personal Access Token (PAT) Configuration

If connecting over HTTPS:
1. In GitHub, go to **Settings** -> **Developer settings** -> **Personal access tokens** -> **Fine-grained tokens** (or Tokens Classic).
2. Generate token with `repo` permissions (Read and Write access to code, pull requests, and commits).
3. Use the PAT as your password when executing Git CLI push/fetch operations.

---

### Post-Migration Checklist

* [ ] **Vercel Integration:** Link the new GitHub repository in the Vercel Dashboard under *Project Settings* -> *Git*.
* [ ] **Firebase CI/CD Secrets:** If using GitHub Actions for Firebase Hosting deployment, update `FIREBASE_SERVICE_ACCOUNT_QUANTUMVEDA` in repository secrets.
* [ ] **Environment Variables:** Verify that all environment variables specified in Section 5 are configured in the deployment environments.
* [ ] **Custom Domain Verification:** Ensure DNS records for `quantumveda.in` (Firebase Hosting) and `api.quzar.in` (Vercel) remain pointed to the proper CNAME and A records.
* [ ] **Admin Portal Verification:** Visit `https://quantumveda.in/qv-a` and confirm telemetry loads successfully with the master admin key.

---

*Document finalized by Quantum Veda Platform Team • <dev@quantumveda.in>*
