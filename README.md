# Global Business Financing Platform (Prototype)

A multi-jurisdiction, multi-currency business financing marketplace and institutional underwriting/investment workspace built with React, TypeScript, Tailwind CSS, Express, and server-side `@google/genai` Document Intelligence.

> **Product Identity Notice:** This prototype is intentionally neutral and unbranded so it can be white-labeled or customized for any financial institution or international market.
> **Demo Data Disclaimer:** All organizations, borrowers, applications, financial statements, loans, investment commitments, FX reference rates, and risk outputs are **fictional demo data**.

---

## 1. Run & Build

- **Install dependencies:** `npm install`
- **Development server (Express + Vite on port 3000):** `npm run dev`
- **Type check / Lint:** `npm run lint`
- **Production build:** `npm run build`
- **Start production server:** `npm start`

### Environment Variables
Configure in AI Studio Secrets or `.env` (never expose API keys in browser code):
- `GEMINI_API_KEY` — Required for server-side Gemini Document Intelligence extraction (`POST /api/documents/:id/extract`).
- `PORT` — Optional HTTP port (defaults to `3000`).

---

## 2. Demo Accounts & Role Switcher

The workspace top bar and `/auth/sign-in` include a **Demo Role & Account Switcher** for prototype testing:
1. **Business / Company (`Northstar Build Group Ltd`, fictional, Canada / USD):**
   - `business_owner` / `business_finance_manager`: Manage company profile, 8-step financing request wizard, Document Vault, and approve/limit/revoke institution access requests.
2. **Bank / Lender (`Atlantic Commercial Credit (Demo)`):**
   - `credit_analyst`: Browse opportunities, request access, run Document Intelligence & analyst validation, run deterministic financial analysis, submit recommendations.
   - `credit_committee`: Record final approval/decline decisions and create separate `Loan` entities.
   - `portfolio_manager`: Monitor multi-currency loan portfolio and early-warning alerts.
3. **Investor (`Horizon Growth Capital Partners (Demo)`):**
   - `investor_analyst`: Screen equity, revenue-based, and private credit opportunities; manage diligence checklists; record non-binding interest.
   - `investor_admin`: Record separate demo `InvestmentCommitment` records.
4. **Operations Oversight:**
   - `operations_admin`: Cross-organization audit log inspection.

> **Authorization Boundary:** The UI switcher is for prototype testing only. Server endpoints (`server.ts`) enforce organization scoping, consent-based redaction of ungranted applications, and role checks on decisions and reviews. Production deployments must verify cryptographic identity tokens (e.g., Firebase Auth ID tokens) on every request.

---

## 3. Architecture & Persistence Adapter

- **Frontend (`src/`):** React 19 + TypeScript + React Router v7 + Tailwind CSS v4.
- **Deterministic Financial Engine (`src/utils/financialCalculations.ts`):** Pure TypeScript calculations for Current Ratio, Debt/Equity (interest-bearing debt definition), EBITDA Margin, DSCR (strictly CFADS numerator, never silently substituted with EBITDA), debt amortization stress scenarios (`Base`, `Downside`, `Rate shock`), Sources & Uses reconciliation, and the transparent rule-based Demo Heuristic Score.
- **Localization & Currency Engine (`src/utils/localization.ts`):** Stores explicit ISO 4217 currency codes on every monetary value, formats numbers/dates/times per user preferences, and never silently converts currencies.
- **Backend (`server.ts`, `server/store.ts`, `server/gemini.ts`):**
  - `DataStoreAdapter` in `server/store.ts` isolates persistence behind a clean interface backed by a local `.demo-db.json` snapshot.
  - **Replacing with Firebase Auth & Cloud Firestore:** Implement `DataStoreAdapter` against Cloud Firestore collections scoped by `organizationId`, validate Firebase Auth ID tokens in `getActorFromRequest`, and enforce organization & `AccessGrant` rules in `firestore.rules`.

---

## 4. Core Data Model Separation

- `FinancingApplication` ≠ `CreditDecision` ≠ `Loan`
- `InvestmentOpportunity` ≠ `InvestmentInterest` (non-binding) ≠ `InvestmentCommitment`
- `FeatureSnapshot` is captured point-in-time and bound to `Prediction` via `featureSnapshotId`
- `ExtractedCandidate` carries source filename, page/cell location, currency, reporting period, confidence, and mandatory analyst review status (`validated`, `edited` with override reason, or `rejected`).

---

## 5. Known Limitations & Production Requirements

- **No live integrations:** No external banking, payment, credit bureau, corporate registry, or live FX API is connected.
- **No trained ML model:** Credit risk displays an illustrative rule-based demo heuristic (`8.5% PD` / `Medium risk` seeded example) with explicit model evaluation placeholders (`ROC-AUC`, `PR-AUC`, `Brier score`, `Log loss`, calibration, fairness, drift) marked *"No trained model / no real metrics yet"*.
- **Production hardening required before launch:** Independent security & penetration testing, jurisdiction-specific legal/compliance review, data residency & retention configuration, encryption-at-rest hardening, KYB/KYC provider integration, and formal credit model validation.
