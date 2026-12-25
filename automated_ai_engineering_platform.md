# Architecture Whitepaper: Autonomous Multi-Agent AI Engineering Platform for Global Business Financing Platform

**Document Metadata**
* **Title:** Engineering Velocity & Fintech Safety at Scale: The 14-Role Autonomous Multi-Agent AI Engineering Pipeline
* **Platform:** **Global Business Financing Platform** (React 19 + TypeScript + Tailwind CSS v4 + Express 4 + `DataStoreAdapter` + `@google/genai` Document Intelligence)
* **Target Audience:** Chief Technology Officer (CTO), VP of Engineering, Head of Product, Chief Risk Officer, Principal Architects
* **Classification:** Platform Engineering Architecture Whitepaper
* **Status:** Implemented & Enforced in Repository

---

## 1. Executive Summary: Industrializing AI-Assisted Fintech Engineering

Modern commercial financing software sits at the intersection of multi-currency financial mathematics, cross-tenant confidentiality, regulatory model governance, and AI-assisted document extraction. Naive generative AI coding assistants ("Copilots" and unstructured chat prompts) create unacceptable risk inside a platform like **Global Business Financing Platform**:

```
          TRADITIONAL COPILOTS                                  GBFP 14-ROLE AUTONOMOUS PLATFORM
 ┌──────────────────────────────────────┐               ┌──────────────────────────────────────────┐
 │  Single-Prompt / Single-Context      │               │  Division of Labor & Segregation         │
 │  • Ambiguous product assumptions     │               │  • 14 specialized agent roles            │
 │  • Vacuous tests & brittle mocks     │               │  • Pre-code requirements & ADR gates     │
 │  • Silent FX & DSCR math regressions │      VS       │  • Strict Red-First TDD + mutation probes│
 │  • Monolith bloat in large files     │               │  • Read-only code, QA, DevSec & comp.    │
 │  • Unchecked AI extraction risks     │               │  • Immutable human gate (AWAITING_PM)    │
 └──────────────────────────────────────┘               └──────────────────────────────────────────┘
```

This whitepaper defines the **Autonomous Multi-Agent AI Engineering Platform** implemented directly in this repository to govern a multi-jurisdiction, multi-currency SME & institutional financing marketplace, credit guarantee hub, international expansion advisor, and `@google/genai` Document Intelligence pipeline — aligned with international standards:

* **ISO 4217** (explicit 3-letter currency codes; zero silent FX conversions or default fallbacks)
* **Basel III / EBA Loan Origination / SR 11-7** (deterministic CFADS-based DSCR, interest-bearing Debt/Equity, entity separation, model risk governance)
* **EU AI Act & NIST AI RMF 1.0** (server-only API secrets, nullable non-hallucinating schemas, mandatory human analyst review)
* **OWASP ASVS v4.0.3 / API Security Top 10 / LLM Top 10** (`organizationId` tenant isolation, `AccessGrant` redaction, maker/checker RBAC, prompt-injection defense)
* **GDPR / Swiss FADP** (consent revocation, synthetic-only fixtures, zero PII or secret leakage)
* **WCAG 2.2 AA & Bilingual `EN`/`FR` Parity** (accessible multi-portal UX via `useLanguage().tr(en, fr)`)
* **ISO/IEC/IEEE 29148 & MADR 3.0** (falsifiable BDD requirements, structured ADRs, automated traceability matrix)
* **ISO/IEC 25010** (anti-monolith modularity, DRY reuse, strict TypeScript hygiene, maintainability)

### Five Core Architectural Pillars
1. **Role Specialization:** **14** distinct agent roles under `.agents/agents/` with segregated duties and least-privilege tool boundaries.
2. **Pre-Code Qualitative Rigor:** Requirements (`requirements-reviewer`), architecture (`architect` + `architect-reviewer`), and bilingual UX (`ux-designer` + `ux-reviewer`) are validated *before* implementation begins.
3. **Test-Driven Rigor & Anti-Vacuity:** Independent `tdd-tester` authors failing Node 24 TypeScript tests (`tests/`) *first*, verified via isolated `os.tmpdir()` mutation testing (`scripts/ai-team/mutation_probe.mjs`).
4. **Multi-Tier Automated Governance:** Raise-only metric floors (`scripts/ai-team/check_gate_test_floor.mjs`), cross-artifact citation verification (`scripts/ai-team/check_doc_citations.mjs`), backlog capacity leases (`scripts/ai-team/next_dispatch.mjs`), and runtime `PreToolUse` safety hooks (`.agents/hooks.json`).
5. **Absolute Human Release Authority:** Every story halts strictly at `AWAITING_PM`. AI agents **never** push to `main`/`master`, force-push, merge pull requests, or deploy to production.

---

## 2. Architecture & Division of Labor: 14 Specialized Roles

Enterprise fintech systems fail when a single prompt acts as product analyst, architect, developer, tester, code reviewer, and security/compliance auditor simultaneously. Our repository enforces **strict segregation of duties** across **14 specialized roles**:

```mermaid
flowchart TD
    subgraph ReqPhase["1. Requirement Qualitative Gate (Pre-Code)"]
        REQ["requirements-reviewer\n(ISO 29148 / BDD — Max 2 Passes)"]
    end

    subgraph DesignPhase["2. Design & Architecture (Pre-Code)"]
        ARCH["architect\n(Read-Only MADR 3.0 ADR)"] --> ARCH_REV["architect-reviewer\n(Hardens ADR — Max 2 Passes)"]
    end

    subgraph ParallelPrep["3. Preparation & Spec (Parallel)"]
        TDD["tdd-tester\n(Red Failing Tests & Mutations)"]
        UX["ux-designer\n(Bilingual EN/FR & Audit Touchpoints)"]
    end

    subgraph UXGate["4. UX Safety & WCAG 2.2 AA Gate"]
        UX --> UX_REV["ux-reviewer\n(Decision Safety & ARIA — Max 2 Passes)"]
    end

    subgraph Construction["5. Construction (Green Phase)"]
        BE["backend-builder\n(server.ts, store.ts, services/, utils/)"]
        FE["frontend-builder\n(React 19 pages/, components/, context/)"]
        AI["ai-integrations-builder\n(server/gemini.ts, External Adapters)"]
    end

    subgraph Verification["6. Automated Verification Gates (Strictly Read-Only)"]
        CR["code-reviewer\n(ISO 25010 Craft & Modularity)"]
        QA["qa-engineer\n(Gates, Boundaries & Flows)"]
        DEVSEC["devsec\n(OWASP ASVS / API / LLM Top 10)"]
        COMP["compliance-reviewer\n(SR 11-7, EU AI Act, GDPR, ISO 4217)"]
        CR --> QA --> DEVSEC --> COMP
    end

    subgraph HumanGate["7. Human Governance"]
        PM["Human Tech Lead / PM\n(Final Review & Merge at AWAITING_PM)"]
    end

    REQ -->|"REQUIREMENTS_APPROVED"| DesignPhase
    ARCH_REV -->|"READY_FOR_BUILD"| ParallelPrep
    UX_REV -->|"IN_BUILD"| Construction
    TDD --> Construction
    Construction -->|"npm run ai:gates GREEN"| Verification
    COMP -->|"COMPLIANCE_APPROVE"| PM
    CR -.->|"CODE_REVIEW_BLOCK"| TDD
    QA -.->|"QA_BLOCK"| TDD
    DEVSEC -.->|"DEVSEC_BLOCK"| TDD
    COMP -.->|"COMPLIANCE_BLOCK"| TDD
```

### 2.1 The 14-Role Agent Roster

| Role | Definition File | Platform Responsibility | Mode | Tool Boundary |
|---|---|---|---|---|
| **`orchestrator`** | `.agents/agents/orchestrator.md` | Single writer of `ai-team/BACKLOG.json`; manages capacity leases, Git worktrees, ports (`3101–3199`), 2-pass caps, routing, and `AWAITING_PM` handoff. | Meta | Full coordination (`run_workflow`, `invoke_subagent`, scripts) |
| **`requirements-reviewer`** | `.agents/agents/requirements-reviewer.md` | Audits story clarity, atomicity, BDD `Given/When/Then` criteria, RBAC/`AccessGrant` states, ISO 4217 edge cases, `EN`/`FR` & `AuditLog` needs before ADR design. | **May Refine Spec** (≤ 2 passes) | `read_file`, `edit_file`, `write_file` (`docs/requirements/` only) |
| **`architect`** | `.agents/agents/architect.md` | Investigates `src/types/domain.ts`, engines, `server.ts`, `server/store.ts`, and `server/gemini.ts` to author MADR 3.0 ADRs with rejected alternatives and regulatory mappings. | Read-Only | `read_file`, `search_web` |
| **`architect-reviewer`** | `.agents/agents/architect-reviewer.md` | Challenges and hardens ADRs against multi-tenant leaks, entity conflation, silent FX, persistence races, and vacuous test plans. | **May Fix Spec** (≤ 2 passes) | `read_file`, `edit_file`, `write_file` (`docs/adr/` only) |
| **`ux-designer`** | `.agents/agents/ux-designer.md` | Designs multi-portal flows (`business`, `lender`, `investor`, `partner`, `admin`), bilingual `EN`/`FR` copy, WCAG 2.2 AA specs, and `AuditLog` inventories. | Propose Spec | `read_file`, `edit_file`, `write_file` (`docs/ux/` only) |
| **`ux-reviewer`** | `.agents/agents/ux-reviewer.md` | Audits UX specs for indicative-vs-binding financial safety, redaction states, destructive confirmations, bilingual parity, and ARIA compliance. | **May Fix Spec** (≤ 2 passes) | `read_file`, `edit_file`, `write_file` (`docs/ux/` only) |
| **`tdd-tester`** | `.agents/agents/tdd-tester.md` | Writes failing Red-First Node 24 TypeScript tests (`tests/*.test.ts`) and anti-vacuity mutations (`ai-team/mutation-catalog.json`). | Test-Only | `tests/` & `ai-team/mutation-catalog.json` only |
| **`backend-builder`** | `.agents/agents/backend-builder.md` | Implements `server.ts`, `server/store.ts`, `src/types/`, `src/services/`, `src/utils/`, and `src/data/` to turn Red tests Green and updates `docs/traceability.md`. | Build | Production backend & domain modules |
| **`frontend-builder`** | `.agents/agents/frontend-builder.md` | Implements React 19 + Tailwind CSS v4 UI in `src/pages/`, `src/components/`, `src/context/`, `src/config/`, and `src/i18n/` with `ProtectedRoute` and `useLanguage().tr(en, fr)`. | Build | Production frontend modules |
| **`ai-integrations-builder`** | `.agents/agents/ai-integrations-builder.md` | Owns `server/gemini.ts` and external adapters (Firestore `DataStoreAdapter`, KYB/KYC, credit bureau, FX), enforcing prompt-injection defense and human-review gates. | Build | AI & integration modules |
| **`code-reviewer`** | `.agents/agents/code-reviewer.md` | Audits anti-monolith decomposition (`server.ts`, 100 KB+ pages), DRY reuse, strict TypeScript hygiene, React 19 hooks, algorithmic complexity, and test craft. | **Read-Only** | `read_file`, `run_command` (zero write/edit tools) |
| **`qa-engineer`** | `.agents/agents/qa-engineer.md` | Runs `npm test` and `npm run ai:gates`, verifies boundary cases (zero/negative equity, missing currency, staleness), and validates multi-role flows. | **Read-Only** | `read_file`, `run_command` (zero write/edit tools) |
| **`devsec`** | `.agents/agents/devsec.md` | Adversarial security review: cross-tenant IDOR, `AccessGrant` redaction bypasses, RBAC escalation, HMAC token forgery, upload traversal, and LLM prompt injection. | **Read-Only** | `read_file`, `run_command` (zero write/edit tools) |
| **`compliance-reviewer`** | `.agents/agents/compliance-reviewer.md` | Final pre-PM regulatory gate: SR 11-7 / Basel III, EU AI Act / NIST AI RMF, GDPR / Swiss FADP, ISO 4217, traceability, citations, and raise-only floors. | **Read-Only** | `read_file`, `run_command` (zero write/edit tools) |

### 2.2 The Asymmetry Principle: Why Verification Gatekeepers Cannot Fix Code

> [!CAUTION]
> Allowing a verifying AI agent to patch its own failing check incentivizes weakening assertions, silencing errors, or bypassing security/compliance controls to reach a superficial "green" status.

This platform enforces a hard structural divide backed by both YAML tool grants (`.agents/agents/`) and runtime hook checks (`scripts/ai-team/pre_tool_guard.mjs`):

* **Pre-Code Spec Reviewers (`requirements-reviewer`, `architect-reviewer`, `ux-reviewer`):** **MAY REFINE/FIX** their own markdown specifications (`docs/requirements/`, `docs/adr/`, `docs/ux/`). Strictly capped at **2 review passes**; unresolved ambiguity or policy conflict escalates to `ESCALATED_TO_PM`.
* **Post-Code Verification Gatekeepers (`code-reviewer`, `qa-engineer`, `devsec`, `compliance-reviewer`):** **STRICTLY READ-ONLY.** They have zero `write_file` or `edit_file` tools. Any `BLOCK` verdict returns concrete reproduction evidence to the `orchestrator`, which routes the story back to `tdd-tester` (writing an explicit failing Red test first) and then to the owning builder.

---

## 3. The 12-Stage Delivery Pipeline

Every feature, defect fix, or security hardening story in `ai-team/BACKLOG.json` executes this deterministic state machine via `scripts/ai-team/next_dispatch.mjs` and `ai-team/workflows/deliver_story.py`:

```
[1. INGESTED] ──> [2. REQUIREMENTS_REVIEW] ──> [3. ADR_DRAFT] ──> [4. READY_FOR_BUILD]
                                                                          │
[6. IN_BUILD] <─────────────────────────────── [5. PREP_PARALLEL: TDD Red + UX Draft]
      │
      └──> [7. BUILD_COMPLETE] ──> [8. CODE_REVIEW] ──> [9. QA] ──> [10. DEVSEC]
                                                                          │
                                 [12. AWAITING_PM] <── [11. COMPLIANCE_REVIEW]
```

1. **`INGESTED`** — Story registered in `ai-team/BACKLOG.json`, dependencies satisfied, isolated Git worktree (`../.worktrees/`) and TCP port (`3101–3199`) leased.
2. **`REQUIREMENTS_REVIEW`** — `requirements-reviewer` produces/refines `docs/requirements/` (using `docs/requirements/REQ-0000-template.md`) into falsifiable BDD criteria covering RBAC, `AccessGrant`, ISO 4217, `EN`/`FR`, and `AuditLog` (≤ 2 passes, or `ESCALATED_TO_PM`).
3. **`ADR_DRAFT`** — `architect` inspects physical source (`src/types/domain.ts`, `src/services/`, `server.ts`, `server/store.ts`, `server/gemini.ts`) and drafts a MADR 3.0 ADR (`docs/adr/ADR-0000-template.md`).
4. **`READY_FOR_BUILD`** — `architect-reviewer` challenges and hardens the ADR (≤ 2 passes), confirming domain entity separation (`FinancingApplication ≠ CreditDecision ≠ Loan`; `InvestmentOpportunity ≠ InvestmentInterest ≠ InvestmentCommitment`), multi-tenancy, and non-vacuous test planning.
5. **`PREP_PARALLEL`** — Runs concurrently:
   * `tdd-tester` writes failing Red-First Node 24 tests under `tests/` and registers anti-vacuity mutations in `ai-team/mutation-catalog.json`.
   * `ux-designer` writes accessible, bilingual (`EN`/`FR`), ISO 4217-safe specs in `docs/ux/` (`docs/ux/UX-0000-template.md`).
6. **`IN_BUILD`** — `ux-reviewer` approves financial decision safety, redaction states, destructive confirmations, ARIA/WCAG 2.2 AA, and `AuditLog` touchpoints (≤ 2 passes).
7. **`BUILD_COMPLETE`** — Owning builder (`backend-builder`, `frontend-builder`, or `ai-integrations-builder`) turns Red tests Green, updates `docs/traceability.md`, and verifies `npm run ai:gates` exits `0`.
8. **`CODE_REVIEW`** — `code-reviewer` (read-only) checks modularity (preventing bloat in `server.ts` and large portal pages like `src/pages/business/FinancialDiagnosticPage.tsx` and `src/pages/lender/LenderCaseDetail.tsx`), DRY reuse, strict TypeScript hygiene, React 19 patterns, and test craft.
9. **`QA`** — `qa-engineer` (read-only) executes `npm test` and `npm run ai:gates`, verifies boundary safeguards (missing currencies, zero/negative equity, stale guarantee programmes), and confirms 100% mutation kill rate.
10. **`DEVSEC`** — `devsec` (read-only) probes multi-tenant IDOR, `AccessGrant` bypasses, maker/checker RBAC escalation, HMAC session verification, 10 MB / allowlisted `.private-uploads` isolation, and OWASP LLM01 indirect prompt injection inside `server/gemini.ts`.
11. **`COMPLIANCE_REVIEW`** — `compliance-reviewer` (read-only) verifies SR 11-7 / Basel III underwriting math, `FeatureSnapshot` binding, EU AI Act / NIST AI RMF human-in-the-loop guarantees, GDPR / Swiss FADP hygiene, ISO 4217 compliance, and ISO/IEC/IEEE 29148 traceability.
12. **`AWAITING_PM`** — **Immutable Human Release Gate.** Pipeline halts, releases its capacity lease, emits a structured PM gate report via `node scripts/ai-team/next_dispatch.mjs --report <STORY-ID>`, and waits for human Tech Lead/PM review and merge.

---

## 4. Engineering Rigor & Anti-Hallucination Controls

```mermaid
graph LR
    subgraph Safeguards["Automated Anti-Hallucination & Anti-Vacuity Suite (npm run ai:gates)"]
        direction TB
        M1["Isolated Mutation Testing\n(scripts/ai-team/mutation_probe.mjs in os.tmpdir)"]
        M2["Raise-Only Metric Floors\n(scripts/ai-team/check_gate_test_floor.mjs)"]
        M3["Cross-Artifact Citation Graph\n(scripts/ai-team/check_doc_citations.mjs)"]
        M4["PreToolUse Safety Hook & Worktree Leases\n(scripts/ai-team/pre_tool_guard.mjs & next_dispatch.mjs)"]
    end
```

### 4.1 Isolated Anti-Vacuity Mutation Testing (`scripts/ai-team/mutation_probe.mjs`)
To prove tests genuinely enforce critical fintech guards rather than passing vacuously, `mutation_probe.mjs` copies `src/` TypeScript sources (skipping image assets) and `tests/` into an isolated `os.tmpdir()` directory, injects each mutation from `ai-team/mutation-catalog.json`, and confirms the target test suite **turns Red**:

* `MUT-DSCR-GUARD` — Weakens `computeDscr` in `src/services/financialMath.ts` → must fail `tests/financialCalculations.test.ts`.
* `MUT-ISO4217-FALLBACK` — Makes `formatIntlCurrency` in `src/utils/currencies.ts` return `'CHF 0'` instead of `'—'` → must fail `tests/currenciesAndClassification.test.ts`.
* `MUT-SME-AMBIGUITY` — Suppresses `ambiguousFlag` in `src/services/companyClassification.ts` on headcount/financial divergence → must fail `tests/currenciesAndClassification.test.ts`.
* `MUT-GUARANTEE-VERIFY` — Drops `officialSourceUrl` verification in `src/services/guaranteeEngine.ts` → must fail `tests/riskGuaranteeAndExpansion.test.ts`.

The live repository working tree is never mutated.

### 4.2 Raise-Only Metric Floors (`ai-team/metric-floors.json`)
`scripts/ai-team/check_gate_test_floor.mjs` executes the native Node 24 TypeScript test suite (`node:test`) and enforces monotonically non-decreasing floors against `HEAD`:
* `minRequiredTests`: `21` (and ratcheted upward as new stories ship)
* `minSourceTsFiles`: `125`
* `minApiEndpoints`: `109`
* `minTraceabilityRows`: `14`
* `minAgentDefinitions`: `14`

Lowering any floor fails CI (`.github/workflows/ai-engineering-gates.yml`) and is blocked at runtime by `.agents/hooks.json` unless accompanied by an existing `docs/adr/ADR-*.md` override reference.

### 4.3 Cross-Artifact Citation Verification (`scripts/ai-team/check_doc_citations.mjs`)
Every `npm run ai:gates` execution validates three strict rules:
* **Rule A (Docs & Governance Integrity):** Every repository path cited across `AGENTS.md`, `automated_ai_engineering_platform.md`, `.agents/`, and `docs/` resolves physically on disk.
* **Rule B (Traceability Mapping):** Every `REQ-*` row in `docs/traceability.md` resolves to an existing ADR, source file, and symbol token.
* **Rule C (Executable Test Binding):** Every cited test file and exact test case name in `docs/traceability.md` physically exists in `tests/*.test.ts`.

### 4.4 Resource Governance & Runtime Safety Hooks
* **Backlog & Lease Orchestration (`scripts/ai-team/next_dispatch.mjs`):** Max **3** concurrent agents, max **2** DB/server runners, deterministic TCP ports `3101–3199`, isolated Git worktrees under `../.worktrees/`, automatic 2-pass escalation on pre-code reviewers, automatic `PREP_PARALLEL` routing on verification `BLOCK`s, and hard refusal to mark `MERGED` without `--human-pm-signoff`.
* **Runtime `PreToolUse` Hook (`.agents/hooks.json` → `scripts/ai-team/pre_tool_guard.mjs`):** Blocks direct pushes/force-pushes/merges to `main`/`master`, blocks unauthorized metric-floor downgrades, and enforces role write boundaries when `AI_TEAM_ROLE` is set.
* **Dynamic Workflow (`ai-team/workflows/deliver_story.py`):** Native Antigravity `run_workflow` script executing all 12 stages under bounded agent and wall-clock budgets.

---

## 5. Strategic Comparison for Global Business Financing Platform

| Dimension | Ad-Hoc Copilot Usage | GBFP 14-Role Autonomous Platform |
|---|---|---|
| **Requirement Clarity** | Silently guesses RBAC, FX, or redaction rules | **`requirements-reviewer` enforces BDD `Given/When/Then` pre-ADR** |
| **Architectural Integrity** | Drifts across 125+ TS files & 109 endpoints | **MADR 3.0 ADRs hardened by `architect-reviewer` + citation checks** |
| **Test Rigor** | Often missing or vacuous | **Red-First Node 24 TDD + 100% mutation kill gate** |
| **Code Maintainability** | Accelerates monolith bloat (`server.ts`, 100 KB+ pages) | **Read-only `code-reviewer` enforces modularity & DRY reuse** |
| **Fintech & AI Safety** | High risk of silent FX/DSCR/key-leak regressions | **Dedicated `devsec`, `compliance-reviewer`, and invariant tests** |
| **Traceability & Audit** | Manual and routinely stale | **Machine-verified `docs/traceability.md` (ISO/IEC/IEEE 29148)** |
| **Release Control** | Unchecked diffs overwhelmed in PR review | **Immutable `AWAITING_PM` human sign-off gate** |

---

## 6. Fintech & AI Risk Management Controls

| Platform Risk | Enforced Mitigation |
|---|---|
| **Autonomous Runaway / Unauthorized Merge** | `.agents/hooks.json` blocks push/force-push/merge to `main`/`master`; `next_dispatch.mjs` refuses `MERGED` without `--human-pm-signoff`. |
| **Silent Currency or Underwriting Math Errors** | `tests/currenciesAndClassification.test.ts` + `tests/financialCalculations.test.ts` enforce `'—'` missing currency and CFADS-only DSCR; backed by `MUT-ISO4217-FALLBACK` and `MUT-DSCR-GUARD`. |
| **Cross-Tenant Data Leak / RBAC Escalation** | `devsec` read-only audit of `organizationId` scoping, `AccessGrant` redaction, and maker/checker roles (`credit_analyst` vs `credit_committee`, `investor_analyst` vs `investor_admin`). |
| **AI Hallucination & Key Exposure (`server/gemini.ts`)** | `tests/securityAndGovernanceInvariants.test.ts` asserts zero `GEMINI_API_KEY` under `src/` and zero auto-`validated` `ExtractedCandidate` records; deterministic `xlsx`/CSV fallback retained. |
| **Monolith Sprawl & Technical Debt** | `code-reviewer` (read-only) rejects inline bloat in `server.ts`, `src/pages/business/FinancialDiagnosticPage.tsx`, and `src/pages/lender/LenderCaseDetail.tsx`. |
| **Data Privacy / Real PII Leakage** | Synthetic/fictional demo fixtures only (`src/data/seedData.ts`); `compliance-reviewer` audits GDPR / Swiss FADP log hygiene. |

---

## 7. Phased Rollout Roadmap

```mermaid
flowchart LR
    P1["Phase 1: Pilot Stories (Weeks 1–3)\n• GBFP-001 (ISO 4217 Sources & Uses)\n• GBFP-002 (AI override reason audit)\n• GBFP-003 (WCAG EN/FR live regions)"]
    P2["Phase 2: CI Enforcement (Weeks 4–6)\n• Enable npm run lint + npm run ai:gates\n• Add HTTP integration tests (ports 3101–3199)\n• Ratchet floors upward per merged story"]
    P3["Phase 3: Production Readiness (Weeks 7+)\n• Swap .demo-db.json DataStoreAdapter\n• Integrate live Auth, KYB/KYC & FX feeds\n• Formal SR 11-7 credit model validation"]

    P1 --> P2 --> P3
```

1. **Phase 1 — Pilot Execution:** Deliver the starter backlog (`GBFP-001`, `GBFP-002`, `GBFP-003` in `ai-team/BACKLOG.json`) end-to-end through the 12-stage pipeline using isolated worktrees and `ai-team/workflows/deliver_story.py`.
2. **Phase 2 — Full CI & Runtime Integration:** Run `npm install` + `npm run lint` + `npm run ai:gates` inside `.github/workflows/ai-engineering-gates.yml` as required branch-protection checks, expanding `tests/` with Express endpoint authorization tests on leased ports `3101–3199`.
3. **Phase 3 — Production Hardening:** Implement production `DataStoreAdapter` backends behind `server/store.ts` (Cloud Firestore / PostgreSQL), verify cryptographic identity tokens on every request, connect regulated KYB/KYC/credit bureau/FX adapters via `ai-integrations-builder`, and complete independent SR 11-7 model validation and penetration testing.

---

## 8. Key Repository References

* Workspace constitution: `AGENTS.md`
* Team handbook & quick start: `docs/ai-engineering-team.md`
* Foundational architecture decision: `docs/adr/ADR-0001-autonomous-ai-engineering-team.md`
* Specification templates: `docs/requirements/REQ-0000-template.md`, `docs/adr/ADR-0000-template.md`, `docs/ux/UX-0000-template.md`
* Traceability matrix: `docs/traceability.md`
* Governance scripts: `scripts/ai-team/run_all_gates.mjs`, `scripts/ai-team/check_gate_test_floor.mjs`, `scripts/ai-team/check_doc_citations.mjs`, `scripts/ai-team/mutation_probe.mjs`, `scripts/ai-team/next_dispatch.mjs`, `scripts/ai-team/pre_tool_guard.mjs`
* Pipeline workflow: `ai-team/workflows/deliver_story.py`
* Metric floors & mutation catalog: `ai-team/metric-floors.json`, `ai-team/mutation-catalog.json`, `ai-team/BACKLOG.json`
