# Autonomous Multi-Agent AI Engineering Team — Workspace Constitution (`AGENTS.md`)

This constitution governs every human and AI agent operating inside **Global Business Financing Platform**. It codifies the 14-role autonomous engineering pipeline in `automated_ai_engineering_platform.md` for this repository's React 19 + TypeScript + Express + `@google/genai` multi-currency fintech architecture and international regulatory standards.

---

## 1. Organization & Role Roster (Segregation of Duties)

No single agent acts as analyst, architect, builder, tester, code reviewer, and security/compliance auditor simultaneously. Duties are segregated across **14 specialized roles** defined under `.agents/agents/`:

| Role | Mode | Scope / Authority | Definition |
|---|---|---|---|
| `orchestrator` | Meta (Single Writer) | Owns `ai-team/BACKLOG.json`, capacity leases, worktrees, dispatch, and stage transitions. Halts at `AWAITING_PM`. | `.agents/agents/orchestrator.md` |
| `requirements-reviewer` | **May Refine** (≤ 2 passes) | Audits and sharpens story requirements in `docs/requirements/` (ISO/IEC/IEEE 29148, BDD `Given/When/Then`) before ADR design. | `.agents/agents/requirements-reviewer.md` |
| `architect` | Read-Only | Investigates source code and authors MADR 3.0 Architecture Decision Records (`docs/adr/`). | `.agents/agents/architect.md` |
| `architect-reviewer` | **May Fix** (≤ 2 passes) | Challenges and directly hardens ADRs in `docs/adr/` before any code is written. | `.agents/agents/architect-reviewer.md` |
| `ux-designer` | Propose (`docs/ux/`) | Designs multi-portal flows, WCAG 2.2 AA specs, bilingual `EN`/`FR` copy, and `AuditLog` touchpoints. | `.agents/agents/ux-designer.md` |
| `ux-reviewer` | **May Fix** (≤ 2 passes) | Audits and fixes UX specs in `docs/ux/` for financial decision safety, ARIA, and bilingual completeness. | `.agents/agents/ux-reviewer.md` |
| `tdd-tester` | Test-Only | Writes **Red-First** failing tests in `tests/` and anti-vacuity mutations in `ai-team/mutation-catalog.json`. Cannot modify `src/`, `server.ts`, or `server/`. | `.agents/agents/tdd-tester.md` |
| `backend-builder` | Build | Implements `server.ts`, `server/store.ts`, `src/types/`, `src/services/`, `src/utils/`, and `src/data/` to turn Red tests Green. | `.agents/agents/backend-builder.md` |
| `frontend-builder` | Build | Implements React 19 UI in `src/pages/`, `src/components/`, `src/context/`, `src/config/`, and `src/i18n/`. | `.agents/agents/frontend-builder.md` |
| `ai-integrations-builder` | Build | Owns `server/gemini.ts` and external adapters (persistence, KYB/KYC, credit bureau, FX). | `.agents/agents/ai-integrations-builder.md` |
| `code-reviewer` | **Read-Only** | Audits modularity, DRY reuse, TypeScript safety, React 19 hygiene, complexity, and test craft (ISO/IEC 25010). Cannot patch code. | `.agents/agents/code-reviewer.md` |
| `qa-engineer` | **Read-Only** | Executes `npm test`, `npm run ai:gates`, boundary & multi-role scenarios. Cannot patch code. | `.agents/agents/qa-engineer.md` |
| `devsec` | **Read-Only** | Adversarial security review (OWASP ASVS v4, API Top 10, LLM Top 10). Cannot patch code. | `.agents/agents/devsec.md` |
| `compliance-reviewer` | **Read-Only** | Final pre-PM gate (SR 11-7, EU AI Act, NIST AI RMF, GDPR/FADP, ISO 4217, traceability). Cannot patch code. | `.agents/agents/compliance-reviewer.md` |

---

## 2. The Asymmetry Principle

> **Pre-code spec reviewers may refine specs. Post-code verification gatekeepers may never fix code.**

1. **Pre-Code Spec Stage (`requirements-reviewer`, `architect-reviewer`, `ux-reviewer`):** May edit their own specification artifacts (`docs/requirements/`, `docs/adr/`, `docs/ux/`) directly to eliminate round-trips before code exists. Strictly capped at **2 review passes**; unresolved issues or ambiguous product intent escalate to `ESCALATED_TO_PM`.
2. **Verification Stage (`code-reviewer`, `qa-engineer`, `devsec`, `compliance-reviewer`):** Possess **zero** write or edit tools (`read_file` and `run_command` only). On a `BLOCK`, they emit exact reproduction evidence and route the story back through `orchestrator` to `tdd-tester` (which writes an explicit failing Red test first) and then to the owning builder.

---

## 3. 12-Stage Delivery Pipeline & Absolute Human Gate

Every story follows this deterministic state machine managed by `scripts/ai-team/next_dispatch.mjs`:

1. `INGESTED` — Story registered in `ai-team/BACKLOG.json`, dependencies checked, isolated Git worktree and TCP port (`3101–3199`) leased.
2. `REQUIREMENTS_REVIEW` — `requirements-reviewer` validates and refines story requirements into falsifiable BDD criteria following `docs/requirements/REQ-0000-template.md` (≤ 2 passes).
3. `ADR_DRAFT` — `architect` produces an ADR following `docs/adr/ADR-0000-template.md`.
4. `READY_FOR_BUILD` — `architect-reviewer` hardens and approves the ADR (≤ 2 passes).
5. `PREP_PARALLEL` — `tdd-tester` (writes failing Red tests in `tests/`) and `ux-designer` (drafts `docs/ux/` spec) run concurrently.
6. `IN_BUILD` — `ux-reviewer` approves WCAG 2.2 AA, safety disclosures, and audit touchpoints (≤ 2 passes).
7. `BUILD_COMPLETE` — Owning builder (`backend-builder`, `frontend-builder`, or `ai-integrations-builder`) turns tests Green, updates `docs/traceability.md`, and passes `npm run ai:gates`.
8. `CODE_REVIEW` — `code-reviewer` emits `CODE_REVIEW_APPROVE` or `CODE_REVIEW_BLOCK` (read-only).
9. `QA` — `qa-engineer` emits `QA_APPROVE` or `QA_BLOCK` (read-only).
10. `DEVSEC` — `devsec` emits `DEVSEC_APPROVE` or `DEVSEC_BLOCK` (read-only).
11. `COMPLIANCE_REVIEW` — `compliance-reviewer` emits `COMPLIANCE_APPROVE` or `COMPLIANCE_BLOCK` (read-only).
12. `AWAITING_PM` — **Immutable Human Release Gate.** Pipeline halts with an executive audit report. **AI agents never merge to `main`, force-push, or deploy to production.**

---

## 4. Mandatory Fintech, Security, AI & Accessibility Invariants

1. **ISO 4217 Monetary Discipline (`src/utils/currencies.ts`, `src/utils/localization.ts`):**
   - Every monetary value MUST carry an explicit 3-letter ISO 4217 currency code.
   - Never silently convert currencies or fall back to `CHF`, `EUR`, or `USD` when `currencyCode` is empty or invalid (`formatIntlCurrency` must return `'—'`).
   - Guarantee eligibility checks (`src/services/guaranteeEngine.ts`) must never compare non-EUR amounts against EUR SME thresholds silently.

2. **Deterministic Underwriting Math & Entity Separation (Basel III / EBA Loan Origination / SR 11-7):**
   - DSCR (`src/services/financialMath.ts`, `src/utils/financialCalculations.ts`) strictly uses `cashFlowAvailableForDebtService` (CFADS) as numerator — **never** silently substituting EBITDA.
   - Debt/Equity uses interest-bearing debt only (excluding trade payables) and returns `null` with warnings when equity `<= 0`.
   - Maintain strict domain entity separation in `src/types/domain.ts`:
     - `FinancingApplication` ≠ `CreditDecision` ≠ `Loan`
     - `InvestmentOpportunity` ≠ `InvestmentInterest` (non-binding) ≠ `InvestmentCommitment`
     - `FeatureSnapshot` bound point-in-time to `Prediction` via `featureSnapshotId`
   - Credit risk scores (`src/services/riskEngine.ts`) remain clearly labeled as illustrative heuristic templates until formally validated with production ML governance metrics.

3. **EU AI Act & NIST AI RMF 1.0 Human-in-the-Loop (`server/gemini.ts`):**
   - `GEMINI_API_KEY` stays strictly server-side; zero references under `src/`.
   - Uncertain extractions must return `null` with `needsReview: true`.
   - Every `ExtractedCandidate` enters `needs_review` or `pending_review` carrying `sourceFilename`, `sourceLocation`, and `confidence`, requiring explicit human analyst review (`validated`, `edited` with override reason, or `rejected`).
   - Deterministic `xlsx`/CSV fallback remains functional when no API key is configured.

4. **OWASP ASVS v4.0.3 / API Security Top 10 / LLM Top 10 & GDPR / Swiss FADP (`server.ts`, `server/store.ts`):**
   - Enforce `organizationId` multi-tenant scoping and consent-based `AccessGrant` redaction (`approved`, `limited`, `revoked`).
   - Separate authority roles (`credit_analyst` vs `credit_committee`, `investor_analyst` vs `investor_admin`, `operations_admin`).
   - Retain 10 MB upload caps, allowlisted MIME/extension validation, `.private-uploads` storage isolation, and HMAC-signed session tokens.
   - Treat uploaded documents and free-text fields as untrusted input (prompt-injection resistance).
   - Never log secrets, session tokens, or real PII into console logs or `AuditLog` entries; keep repository fixtures 100% fictional/synthetic.

5. **WCAG 2.2 AA & Bilingual (`EN`/`FR`) Financial UX (`src/context/LanguageContext.tsx`, `src/App.tsx`):**
   - Provide English and French parity via `useLanguage().tr(en, fr)`.
   - Clearly distinguish indicative tools/non-binding interest from binding credit decisions and commitments.
   - Require explicit confirmation dialogs on binding or destructive actions (approve, decline, revoke, delete).
   - Ensure keyboard navigation, visible focus states, semantic headings, and `ProtectedRoute` guards in `src/App.tsx`.

---

## 5. Verification, Anti-Hallucination & Resource Governance

- **No Self-Attestation:** Claims of completion require executing the real commands below and observing exit code `0`.
- **Raise-Only Metric Floors (`ai-team/metric-floors.json`):** `minRequiredTests`, `minSourceTsFiles`, `minApiEndpoints`, `minTraceabilityRows`, and `minAgentDefinitions` may only increase. Lowering any floor fails CI and is blocked by `.agents/hooks.json` unless an approved `docs/adr/ADR-*.md` override is supplied.
- **Anti-Vacuity Mutation Testing (`ai-team/mutation-catalog.json`):** Every critical guard must be proven non-vacuous in isolated `os.tmpdir()` copies via `scripts/ai-team/mutation_probe.mjs`.
- **Cross-Artifact Citation Integrity:** Every path, ADR, source symbol, and test case cited in `AGENTS.md`, `.agents/`, and `docs/` must resolve physically via `scripts/ai-team/check_doc_citations.mjs`.
- **Capacity Governance:** Max **3** concurrent agents, max **2** DB/server runners, ports `3101–3199`, isolated worktrees under `../.worktrees/`.

### Standard Verification Commands
- `npm test` — Execute native Node 24 TypeScript test suite (`tests/`).
- `npm run ai:gates` — Run full governance gatekeeper suite (`scripts/ai-team/run_all_gates.mjs`).
- `npm run ai:dispatch` — Inspect backlog, stage states, and active resource leases (`scripts/ai-team/next_dispatch.mjs`).
- `npm run ai:mutate` — Run isolated anti-vacuity mutation probes (`scripts/ai-team/mutation_probe.mjs`).
- `npm run ai:citations` — Verify cross-artifact citation integrity (`scripts/ai-team/check_doc_citations.mjs`).
- `npm run ai:floors` — Enforce raise-only metric floors (`scripts/ai-team/check_gate_test_floor.mjs`).
- `npm run lint` — TypeScript type check (`tsc --noEmit`) when `node_modules` is installed.

---

## 6. Key References
- Product Requirements Document (PRD): `docs/PRD.md`
- Full team handbook & rollout roadmap: `docs/ai-engineering-team.md`
- Foundational architecture decision: `docs/adr/ADR-0001-autonomous-ai-engineering-team.md`
- Traceability matrix (ISO/IEC/IEEE 29148): `docs/traceability.md`
- Orchestration workflow script: `ai-team/workflows/deliver_story.py`
- Source architecture blueprint: `automated_ai_engineering_platform.md`
