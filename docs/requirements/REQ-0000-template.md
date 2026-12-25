# REQ-0000: [Story Title]

- **Story ID:** `GBFP-000`
- **Status:** `DRAFT` | `REQUIREMENTS_APPROVED` | `ESCALATED_TO_PM`
- **Date:** `YYYY-MM-DD`
- **Reviewer:** `requirements-reviewer` (Pass: `0/2`)
- **Standard:** ISO/IEC/IEEE 29148, INCOSE, INVEST & BDD (`Given / When / Then`)

---

## 1. Problem Statement & Business Outcome
State the concrete user/regulatory problem and measurable outcome in plain, unambiguous language. Avoid vague qualifiers (*"properly"*, *"intuitive"*, *"fast"*, *"secure"*).

## 2. Portal Actors & RBAC Scope
Check all impacted portals and exact roles (`src/types/domain.ts`):
- `business`: `business_owner` | `business_finance_manager` | `company_admin` | `accountant`
- `lender`: `credit_analyst` | `credit_committee` | `risk_officer` | `portfolio_manager`
- `investor`: `investor_analyst` | `investor_admin`
- `partner`: `consultant` | `trainer`
- `operations_admin`

## 3. Falsifiable BDD Acceptance Criteria (`Given / When / Then`)
Each criterion must be independently testable by `tdd-tester`:

1. **AC-1 (Happy Path):**
   - **Given** ...
   - **When** ...
   - **Then** ...
2. **AC-2 (Error / Validation Path):**
   - **Given** ...
   - **When** ...
   - **Then** ...

## 4. Negative, Redaction & Boundary Controls
- **Multi-Tenant & Consent (`AccessGrant`):** Behavior for `pending`, `limited`, `revoked`, and cross-organization requests.
- **ISO 4217 Monetary Discipline:** Explicit currency code required; behavior when missing, malformed, or mismatched across line items (`'—'` / explicit warning, zero silent FX conversion).
- **Deterministic Financial Math & Entity Separation:** Non-positive/zero/negative denominator handling; strict CFADS DSCR; separation of `FinancingApplication ≠ CreditDecision ≠ Loan` and `InvestmentOpportunity ≠ InvestmentInterest ≠ InvestmentCommitment`.
- **AI Governance (if applicable):** `needs_review` / `pending_review` state, `sourceFilename` / `sourceLocation` / `confidence`, override reason requirement, server-only `GEMINI_API_KEY`.

## 5. Bilingual (`EN`/`FR`), WCAG 2.2 AA & `AuditLog` Impact
- **EN/FR Copy Required:** `Yes` / `No` (`useLanguage().tr(en, fr)`)
- **WCAG 2.2 AA Interactions:** Keyboard, focus, `aria-live`, color-plus-text status labels
- **Indicative vs Binding Disclaimer:** Required? (`Yes` / `No`)
- **`AuditLog` Events Required:** List exact state transitions to log (without secrets or real PII)

## 6. Out of Scope & Atomicity Check
- Explicitly list what this story does **not** change.
- Confirm the story is atomic (delivers one cohesive outcome; split if it mixes unrelated portals or domain engines).

## 7. Qualitative Review Sign-Off
- **Pass 1/2:** [Findings / Direct Refinements / Verdict]
- **Pass 2/2:** [Findings / Direct Refinements / Verdict — if business intent remains ambiguous, set `ESCALATED_TO_PM`]
