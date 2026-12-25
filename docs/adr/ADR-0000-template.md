# ADR-0000: [Short Title]

- **Status:** `DRAFT` | `READY_FOR_BUILD` | `ACCEPTED` | `SUPERSEDED` | `ESCALATED_TO_PM`
- **Story ID:** `GBFP-000`
- **Date:** `YYYY-MM-DD`
- **Author:** `architect`
- **Reviewer:** `architect-reviewer` (Pass: `0/2`)
- **Format:** MADR 3.0 (Fintech & AI Governance Profile)

---

## 1. Context & Measured Mechanism
Describe the problem, requirement, or defect strictly from inspected repository files (cite exact paths and symbols). Never assume behavior without reading source.

## 2. Decision
State the minimal, cohesive architectural change to be built. List every file expected to change and its owning builder (`backend-builder`, `frontend-builder`, or `ai-integrations-builder`).

## 3. Concrete Rejected Alternatives
Evaluate at least **2** alternatives and explain why each was rejected with technical or regulatory evidence:
1. **Alternative A:** [Name] — Rejected because ...
2. **Alternative B:** [Name] — Rejected because ...

## 4. Data, API, Multi-Tenancy & Entity Separation Impact
- `organizationId` scoping & `AccessGrant` redaction (`approved`, `limited`, `revoked`):
- RBAC roles (`credit_analyst` vs `credit_committee`, `investor_analyst` vs `investor_admin`, `operations_admin`):
- Persistence (`server/store.ts` `DataStoreAdapter` / Firestore migration readiness):
- Domain entity separation (`FinancingApplication ≠ CreditDecision ≠ Loan`; `InvestmentOpportunity ≠ InvestmentInterest ≠ InvestmentCommitment`; `FeatureSnapshot → Prediction`):
- ISO 4217 currency discipline (explicit 3-letter codes, zero silent FX conversion):

## 5. International Regulatory Mapping
| Standard / Framework | Applicability | Control Implemented |
|---|---|---|
| ISO 4217 | Monetary display & storage | |
| Basel III / EBA / SR 11-7 | Underwriting math & model governance | |
| EU AI Act / NIST AI RMF 1.0 | Human-in-the-loop AI extraction | |
| OWASP ASVS v4.0.3 / API Top 10 / LLM Top 10 | Auth, tenant isolation, uploads, prompts | |
| GDPR / Swiss FADP | Consent, privacy, synthetic data | |
| WCAG 2.2 AA | Accessibility & financial decision safety | |

## 6. Red-First TDD & Anti-Vacuity Mutation Plan
- **Failing Tests (`tdd-tester`):** List exact test file(s) under `tests/` and test case names to write before implementation.
- **Anti-Vacuity Mutation (`ai-team/mutation-catalog.json`):** Specify the exact code guard mutation that must turn the new test suite Red.

## 7. Reviewer Sign-Off Block
- **Pass 1/2:** [Findings / Direct ADR Edits / Verdict]
- **Pass 2/2:** [Findings / Direct ADR Edits / Verdict — if unresolved, set `ESCALATED_TO_PM`]
