---
name: fintech-compliance-audit
description: >-
  Use this skill during architect-reviewer, devsec, or compliance-reviewer
  audits to verify OWASP ASVS v4/LLM Top 10, Basel III/SR 11-7, EU AI Act,
  GDPR/Swiss FADP, ISO 4217, and WCAG 2.2 AA compliance against repository files.
---

# Fintech, Security, AI & Accessibility Audit Checklist

Use this concrete file-mapped checklist during Stage 3 (`architect-reviewer`), Stage 8 (`devsec`), and Stage 9 (`compliance-reviewer`).

## 1. ISO 4217 Monetary Integrity
- Files: `src/utils/currencies.ts`, `src/utils/localization.ts`, `src/services/guaranteeEngine.ts`
- Checks:
  - Missing/empty/malformed currency code returns `'—'` (never silently defaults to `CHF`, `EUR`, or `USD`).
  - `deriveCompanySizeFromAnswers` avoids silent FX conversion when `turnoverCurrency !== 'EUR'`.
  - All monetary interfaces carry explicit 3-letter ISO 4217 currency fields.

## 2. Model Risk Management (SR 11-7 / Basel III / EBA Loan Origination)
- Files: `src/services/financialMath.ts`, `src/utils/financialCalculations.ts`, `src/services/riskEngine.ts`, `src/types/domain.ts`
- Checks:
  - DSCR uses `cashFlowAvailableForDebtService` (CFADS) exclusively — never silently falls back to EBITDA.
  - Debt/Equity uses interest-bearing debt only and guards `totalEquity <= 0`.
  - Distinct entities preserved: `FinancingApplication ≠ CreditDecision ≠ Loan`; `InvestmentOpportunity ≠ InvestmentInterest ≠ InvestmentCommitment`.
  - `FeatureSnapshot` remains bound point-in-time to `Prediction`; heuristic risk scores carry explicit demo disclaimers.

## 3. EU AI Act & NIST AI RMF 1.0 + OWASP LLM Top 10
- Files: `server/gemini.ts`, `src/`
- Checks:
  - Zero occurrences of `GEMINI_API_KEY` anywhere under `src/`.
  - Untrusted document text is never concatenated into `systemInstruction` (LLM01 prompt injection defense).
  - Model schema allows nullable outputs with `needsReview: true` instead of fabricated figures.
  - All extracted candidates enter `needs_review` or `pending_review` (never auto-`validated`) with `sourceFilename`, `sourceLocation`, and bounded `confidence`.
  - Deterministic `xlsx`/CSV parser fallback remains intact when no API key is configured.

## 4. OWASP ASVS v4.0.3 / API Security Top 10 & GDPR / Swiss FADP
- Files: `server.ts`, `server/store.ts`
- Checks:
  - Multi-tenant `organizationId` scoping and borrower consent `AccessGrant` redaction (`approved`/`limited`/`revoked`).
  - Maker/checker RBAC checks on decisions (`credit_committee`), commitments (`investor_admin`), and admin endpoints (`/api/admin/*`).
  - Upload limits enforced: `10 * 1024 * 1024` (10 MB), `ALLOWED_MIME_TYPES`, `ALLOWED_EXTENSIONS`, `.private-uploads`.
  - HMAC-signed session tokens; zero secrets/tokens/real PII logged or committed in synthetic fixtures.

## 5. WCAG 2.2 AA & Bilingual (`EN`/`FR`) UX
- Files: `src/context/LanguageContext.tsx`, `src/App.tsx`, `src/pages/*`, `src/components/*`
- Checks:
  - User-facing copy supports `en` and `fr` via `useLanguage().tr(en, fr)`.
  - `ProtectedRoute` guards every authenticated portal route.
  - Color badges pair with text/icons; async states announce via `aria-live`; binding/destructive actions require confirmation.

## Automated Verification
```powershell
npm run ai:gates
```
Confirm all static checks, citation checks (`docs/traceability.md`), raise-only floors (`ai-team/metric-floors.json`), mutation probes, and hook self-tests pass with exit code `0`.
