# ADR-0002: 10/10 Commercial, GTM & Full-Lifecycle Excellence Architecture (Epics 12–22 · `US-34`–`US-55`)

- **Status:** `ACCEPTED`
- **Story ID:** `GBFP-004`–`GBFP-025` (`US-34`–`US-55`)
- **Date:** `2026-12-25`
- **Author:** `architect`
- **Reviewer:** `architect-reviewer` (Pass: `1/2`)
- **Format:** MADR 3.0 (Fintech, Commercial & Lifecycle Governance Profile)

---

## 1. Context & Measured Mechanism
The 11-pillar commercial and lifecycle audit of **Global Business Financing Platform** (`docs/PRD.md` v2.0.0) identified exact architectural gaps preventing `10/10` commercial readiness across all 11 dimensions:
1. **Pillar 1 (Product Features):** Borrowers face a 141-field manual accounting entry barrier in `src/pages/business/FinancialDiagnosticPage.tsx`, Guarantee Funds lack an active counter-underwriting certificate queue, and `Loan` booking lacks a Pre-Disbursement Conditions Precedent (CP) Closing Room.
2. **Pillar 2 (Business Model):** Zero server-side subscription entitlements, CPA client-seat quotas, metered AI spreading credit ledgers, or regulatory fee guardrails (`MiFID II` / `ECSPR` / `ORIAS` / `FINMA` / `SEC`) exist in `server.ts`.
3. **Pillar 3 (Market):** All jurisdictions appear equally open without `corridorStatus` (`live_marketplace` vs. `readiness_export_only`), pre-submission `>= 3` institutional liquidity density checks, or Basel III / CRR III guarantee RWA-relief splits.
4. **Pillar 4 (Competitors & Moat):** Validated diagnostics and vault files are not packaged into an immutable checksummed `FinancialPassportSnapshot` or exportable bilingual Credit Memorandum with expiring off-platform banker magic links.
5. **Pillar 5 (Acquisition):** Public PLG calculators (`src/components/public/FreeFinancialToolsSuite.tsx`, `src/pages/guarantees/GuaranteeCalculatorPage.tsx`) drop entered figures across `/auth/sign-up`, and `server.ts` lacks `/sitemap.xml` and server-side zero-PII channel attribution.
6. **Pillar 6 (Onboarding):** Non-accountant founders lack a `< 2 min` 6-Number Express Diagnostic mode; institutional registration hardcodes sectors; `GuideRole` in `src/config/guideFlowsConfig.ts` omits `'investor'`.
7. **Pillar 7 (Activation):** No server-verified idempotent `*_activated` state machine or automated `24h`/`72h` `AccessRequest` unblocker engine exists.
8. **Pillar 8 (Retention):** Post-disbursement `Loan` surveillance (`src/pages/lender/LenderPortfolio.tsx`) is disconnected from recurring borrower quarterly covenant filings and `60/30/7-day` expiry watchdogs.
9. **Pillar 9 (Training & Enablement):** Financial warnings lack inline bilingual micro-coaching drawers; `credit_analyst` users lack an EU AI Act Art. 14 3-candidate calibration gate (`HTTP 428`); production mode lacks a `DISABLE_DEMO_SWITCHER` guard.
10. **Pillar 10 (Referrals & Viral Loops):** CPAs cannot initiate outbound client workspace invitations from `src/pages/partner/PartnerWorkspacePage.tsx`, and bank declines lack zero-adverse-signaling consented fallback routing to Guarantees, Leasing, or Factoring.
11. **Pillar 11 (Support & Trust Ops):** No 4-tier contextual `SupportTicket` SLA engine (`Sev-1 < 15m`), consented `<= 120m` `SupportDiagnosticGrant`, or atomic 1-click Borrower Emergency Access Kill-Switch (`POST /api/security/revoke-all-access`) exists.

## 2. Decision
Decompose the `US-34`–`US-55` capabilities into **three modular, pure TypeScript domain engines** under `src/services/` (preventing monolith bloat under ISO/IEC 25010), backed by strongly typed entities in `src/types/domain.ts`, REST routes in `server.ts`, and bilingual `EN`/`FR` WCAG 2.2 AA React 19 UI components:

1. **`src/services/accountingImportEngine.ts` (`US-34`, `US-44`):**
   - `parseAccountingTrialBalance`: Parses French `FEC` and `Bexio`/standard CSV exports with strict ISO 4217 currency validation, surfacing unknown accounts in `unmappedAccounts` and stamping `validationStatus: 'borrower_attested'`.
   - `evaluateExpressDiagnostic` & `promoteExpressToStatutoryRecord`: Computes `< 2 min` 6-number bankability ratios preserving CFADS-strict DSCR (`null` when `cfads === null`, never substituting `ebitda`) and promoting losslessly to the 47-field `FinancialYearRecord`.
2. **`src/services/commercialGovernanceEngine.ts` (`US-36`, `US-37`, `US-38`, `US-39`):**
   - `evaluateSubscriptionEntitlement`: Guarantees `0`-fee borrower application submission (`zeroBorrowerPaywall`), enforces CPA client-seat tiers (`402` on overflow while keeping active clients editable), and manages idempotent AI spreading credits + token gross-margin calculation.
   - `evaluateRegulatoryFeeGuardrail`: Blocks (`422 REGULATORY_FEE_BLOCKED`) `%` securities/equity placement fees and unlicensed credit-intermediation `bps`, failing closed to flat SaaS/VDR billing when licenses expire.
   - `evaluateMarketplaceLiquidityDensity` & `computeIndicativeBaselRwaRelief`: Computes anonymized matched institutional mandate counts (`>= 3` high density) and verified-only Basel III guaranteed vs. uncovered exposure tranches.
3. **`src/services/passportAndLifecycleEngine.ts` (`US-35`, `US-40`–`US-43`, `US-46`–`US-55`):**
   - `createFinancialPassportSnapshot`, `buildBilingualCreditMemorandum`, and `validateBankerMagicLinkDomain` (blocking consumer webmail domains from claiming institutional banker magic links).
   - `validatePlgHandoffPayload`, `sanitizeAcquisitionAttribution`, and `buildPublicSitemapXml`.
   - `evaluatePersonaActivation` (idempotent `sme_activated`, `partner_activated`, `lender_activated`, `investor_activated` excluding `isDemo` orgs) and `computeAccessRequestUnblockerNudges` (`24h`/`72h` cap = `2`).
   - `evaluateQuarterlyCovenantFiling` (strict currency match + automatic `PortfolioAlert` on `dscr < covenantDscrMin`) and `scanWorkspaceExpiries` (`60/30/7-day` alerts, zero silent `AccessGrant` auto-extension).
   - `evaluateAiCalibrationSubmission` (3-item EU AI Act drill), `getInlineMicroCoachingLesson`, `buildDeclineFallbackRecommendations` (zero adverse-signaling leakage of declining bank identity/notes), `answerTier1ZeroPiiSupportQuery`, and `computeSupportTicketSla`.

## 3. Concrete Rejected Alternatives
1. **Charging Borrowers an Upfront Application Fee (`US-36`):** Rejected because upfront borrower paywalls induce severe adverse selection in B2B lending marketplaces and starve institutional lenders of prime deal flow.
2. **Allowing Borrowers to Auto-Validate Lender `ExtractedCandidate` Records (`US-34`):** Rejected because it violates EU AI Act human-in-the-loop underwriting independence (`TC-21`); two-tier separation (`borrower_attested` vs. `bank_validated`) delivers fast SME pre-fill while preserving bank credit governance.
3. **Auto-Forwarding Bank-Declined Dossiers to Alternative Lenders (`US-53`):** Rejected because automatic forwarding violates GDPR / Swiss FADP explicit consent and leaks adverse bank rejection signals; fallback recommendations must require an explicit borrower click creating a clean `AccessGrant`.

## 4. Data, API, Multi-Tenancy & Entity Separation Impact
- Extends `DemoDatabase` (`src/types/domain.ts`, `server/store.ts`) with backwards-compatible collections (`guaranteeCertificates`, `closingConditions`, `subscriptionPlans`, `jurisdictionLicenses`, `financialPassports`, `passportMagicLinks`, `covenantFilings`, `partnerClientInvites`, `supportTickets`, `supportDiagnosticGrants`, `activationRecords`) while preserving `FinancingApplication ≠ CreditDecision ≠ Loan` and `InvestmentOpportunity ≠ InvestmentInterest ≠ InvestmentCommitment`.
- Seeded demo analysts (`usr-lender-*`) initialize pre-calibrated in `server/store.ts` so baseline suites (`TC-01`–`TC-44`) remain backwards-compatible, while newly registered analysts (`aiCalibrationCompletedAt: null`) enforce HTTP `428` until calibrated (`TC-61`).

## 5. International Regulatory Mapping
| Standard / Framework | Control Implemented |
|---|---|
| ISO 4217 | Explicit currency validation on `FEC`/CSV imports, PLG handoffs, fee ledgers, RWA splits, and quarterly covenant filings |
| Basel III / CRR III / EBA / SR 11-7 | Express CFADS-strict DSCR, immutable `FinancialPassportSnapshot`, CP closing gate, verified-only guarantee RWA split |
| EU AI Act (Art. 14) / NIST AI RMF | Two-tier `borrower_attested` vs. `bank_validated` separation + mandatory 3-candidate analyst calibration gate (`428`) |
| MiFID II / ECSPR / ORIAS / FINMA | `evaluateRegulatoryFeeGuardrail` blocking unlicensed `%` securities/credit commissions + anti-kickback credit rewards |
| GDPR / Swiss FADP / OWASP ASVS v4 | Atomic 1-click Emergency Access Kill-Switch (`US-55`), zero-PII Tier-1 RAG & attribution, `<= 120m` consented Tier-2 grants |
| WCAG 2.2 AA & EN/FR i18n | Universal `FirstLoginWelcomeModal` (`investor` included), bilingual micro-coaching drawers, explicit confirmation dialogs |

## 6. Red-First TDD & Anti-Vacuity Mutation Plan
- Author `tests/tenOutOfTenEngines.test.ts` and `tests/tenOutOfTenLifecycle.e2e.test.ts` covering `TC-45`–`TC-66` in Red state first before implementing the 3 engines and `server.ts` endpoints.
- Add 4 new anti-vacuity mutations (`MUT-EXPRESS-CFADS`, `MUT-FEE-GUARDRAIL`, `MUT-MAGICLINK-WEBMAIL`, `MUT-COVENANT-CURRENCY`) to `ai-team/mutation-catalog.json` (total `10/10` killed).

## 7. Reviewer Sign-Off Block
- **Pass 1/2:** Approved (`READY_FOR_BUILD`). Preserves all 5 constitutional invariants in `AGENTS.md` and backwards compatibility with `TC-01`–`TC-44`.
