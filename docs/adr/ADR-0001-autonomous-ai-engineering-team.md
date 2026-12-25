# ADR-0001: Autonomous Multi-Agent AI Engineering Team Architecture

- **Status:** `ACCEPTED`
- **Story ID:** `FOUNDATION`
- **Date:** `2026-12-25`
- **Author:** `architect`
- **Reviewer:** `architect-reviewer` (Pass: `1/2`)
- **Format:** MADR 3.0 (Fintech & AI Governance Profile)

---

## 1. Context & Measured Mechanism
The **Global Business Financing Platform** (`src/`, `server.ts`, `server/store.ts`, `server/gemini.ts`) spans 125+ TypeScript/TSX files, 109 Express API endpoints, multi-portal role workflows (`business`, `lender`, `investor`, `partner`, `admin`), deterministic underwriting math (`src/services/financialMath.ts`, `src/utils/financialCalculations.ts`), strict ISO 4217 multi-currency handling (`src/utils/currencies.ts`), credit risk scoring (`src/services/riskEngine.ts`), credit guarantees (`src/services/guaranteeEngine.ts`), international expansion scoring (`src/services/expansionEngine.ts`), and server-side `@google/genai` Document Intelligence (`server/gemini.ts`).

The repository previously had no automated test suite, no static citation guard, no raise-only quality floors, and no segregated agent roles to prevent self-review bias and silent regressions.

## 2. Decision
Adopt the **14-role Autonomous Multi-Agent AI Engineering Pipeline** from `automated_ai_engineering_platform.md`, tailored natively to Google Antigravity and this repository's Node 24 + TypeScript + React 19 + Express stack:
1. **Always-On Constitution (`AGENTS.md`)** codifying role segregation, the **Asymmetry Principle**, the 12-stage pipeline halting at `AWAITING_PM`, and fintech/AI/security invariants.
2. **14 Native Custom Agents (`.agents/agents/*.md`)** with least-privilege tool grants (`architect`, `code-reviewer`, `qa-engineer`, `devsec`, and `compliance-reviewer` have zero write/edit tools; `requirements-reviewer` is scoped to `docs/requirements/`).
3. **3 Progressive-Disclosure Skills (`.agents/skills/*/SKILL.md`)** for pipeline execution, TDD mutation verification, and fintech compliance audits.
4. **Hard Runtime Safety Hook (`.agents/hooks.json` + `scripts/ai-team/pre_tool_guard.mjs`)** blocking direct pushes/force-pushes/merges to `main`/`master`, unauthorized metric-floor downgrades, and role boundary violations.
5. **Zero-Dependency Native Node 24 TDD Suite (`tests/*.test.ts`)** using `node:test` and `node:assert/strict`, paired with isolated `os.tmpdir()` **anti-vacuity mutation testing** (`scripts/ai-team/mutation_probe.mjs` + `ai-team/mutation-catalog.json`).
6. **Raise-Only Metric Floors (`ai-team/metric-floors.json` + `scripts/ai-team/check_gate_test_floor.mjs`)** and **Cross-Artifact Citation Integrity (`scripts/ai-team/check_doc_citations.mjs`)** verified in CI (`.github/workflows/ai-engineering-gates.yml`).
7. **Deterministic Backlog & Capacity Orchestrator (`ai-team/BACKLOG.json` + `scripts/ai-team/next_dispatch.mjs` + `ai-team/workflows/deliver_story.py`)** enforcing max 3 concurrent agents, max 2 DB/server runners, ports `3101–3199`, isolated Git worktrees, 2-pass design caps, and immutable human PM sign-off.

## 3. Concrete Rejected Alternatives
1. **Single General-Purpose AI Coding Agent:** Rejected because self-review bias allows a single context to weaken assertions, suppress warnings, or overlook cross-tenant `AccessGrant` and ISO 4217 invariants.
2. **Adding Heavy External Test Frameworks (Jest / Vitest / Stryker):** Rejected for the foundational governance layer because Node 24 natively supports TypeScript stripping and `node:test`, enabling instant zero-dependency verification even before `npm install` and keeping `package.json` dependency surface unchanged.
3. **In-Place Mutation Testing on Working Tree:** Rejected because interrupted mutation runs risk leaving broken security guards committed in `src/`. Running mutations strictly inside an isolated `os.tmpdir()` copy guarantees working-tree integrity.

## 4. Data, API, Multi-Tenancy & Entity Separation Impact
No existing application runtime logic in `server.ts`, `server/*`, or `src/*` is modified. All governance tooling lives under `.agents/`, `scripts/ai-team/`, `ai-team/`, `tests/`, `docs/`, and `.github/workflows/`.

## 5. International Regulatory Mapping
| Standard / Framework | Applicability | Control Implemented |
|---|---|---|
| ISO 4217 | Monetary display & storage | `tests/currenciesAndClassification.test.ts` + `MUT-ISO4217-FALLBACK` |
| Basel III / EBA / SR 11-7 | Underwriting math & model governance | `tests/financialCalculations.test.ts`, `tests/riskGuaranteeAndExpansion.test.ts`, `MUT-DSCR-GUARD` |
| EU AI Act / NIST AI RMF 1.0 | Human-in-the-loop AI extraction | `tests/securityAndGovernanceInvariants.test.ts` (server-only key & `needs_review` gate) |
| OWASP ASVS v4.0.3 / API Top 10 / LLM Top 10 | Auth, tenant isolation, uploads, prompts | `devsec` read-only agent + `.agents/hooks.json` + upload/HMAC invariant tests |
| GDPR / Swiss FADP | Consent, privacy, synthetic data | `compliance-reviewer` checklist + `AccessGrant` verification |
| ISO/IEC/IEEE 29148 | Requirements-to-test traceability | `docs/traceability.md` + `scripts/ai-team/check_doc_citations.mjs` |

## 6. Red-First TDD & Anti-Vacuity Mutation Plan
Baseline suite covers 21 passing tests across 4 files (`tests/financialCalculations.test.ts`, `tests/currenciesAndClassification.test.ts`, `tests/riskGuaranteeAndExpansion.test.ts`, `tests/securityAndGovernanceInvariants.test.ts`) and 4 anti-vacuity mutations (`MUT-DSCR-GUARD`, `MUT-ISO4217-FALLBACK`, `MUT-SME-AMBIGUITY`, `MUT-GUARANTEE-VERIFY`).

## 7. Reviewer Sign-Off Block
- **Pass 1/2:** Approved. Zero runtime risk; strict Asymmetry Principle enforced; zero new npm dependencies introduced.
