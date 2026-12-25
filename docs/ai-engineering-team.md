# Autonomous Multi-Agent AI Engineering Team Handbook

This handbook documents the **Global Business Financing Platform** **14-role / 12-stage** AI Engineering Team specified in `automated_ai_engineering_platform.md` and aligned with international fintech, security, maintainability, accessibility, and AI governance standards.

---

## 1. Architecture & 12-Stage Delivery Pipeline

```mermaid
flowchart TD
    subgraph ReqPhase["1. Requirement Qualitative Gate (Max 2 Passes)"]
        REQ["requirements-reviewer (docs/requirements/)"]
    end

    subgraph Design["2. Design & Architecture (May Fix Spec — Max 2 Passes)"]
        ARCH["architect (Read-Only)"] --> ARCH_REV["architect-reviewer (docs/adr/)"]
    end

    subgraph Prep["3. Parallel Preparation"]
        TDD["tdd-tester (Red Tests in tests/)"]
        UX["ux-designer (docs/ux/)"]
    end

    subgraph UXGate["4. UX Safety & WCAG 2.2 AA Gate (Max 2 Passes)"]
        UX --> UX_REV["ux-reviewer (docs/ux/)"]
    end

    subgraph Build["5. Construction (Green Phase)"]
        BE["backend-builder"]
        FE["frontend-builder"]
        AI["ai-integrations-builder"]
    end

    subgraph Verify["6. Read-Only Verification Gates (Cannot Fix Code)"]
        CR["code-reviewer"] --> QA["qa-engineer"] --> DEVSEC["devsec"] --> COMP["compliance-reviewer"]
    end

    subgraph Human["7. Immutable Human Release Gate"]
        PM["Human Tech Lead / PM (AWAITING_PM)"]
    end

    REQ -->|"REQUIREMENTS_APPROVED"| Design
    ARCH_REV -->|"READY_FOR_BUILD"| Prep
    UX_REV -->|"IN_BUILD"| Build
    TDD --> Build
    Build -->|"npm run ai:gates GREEN"| Verify
    COMP -->|"COMPLIANCE_APPROVE"| PM
    CR -.->|"CODE_REVIEW_BLOCK"| TDD
    QA -.->|"QA_BLOCK"| TDD
    DEVSEC -.->|"DEVSEC_BLOCK"| TDD
    COMP -.->|"COMPLIANCE_BLOCK"| TDD
```

---

## 2. 14-Role Roster & Write Boundaries

| Platform Agent (`.agents/agents/`) | Primary Stack & Scope | Write Mode |
|---|---|---|
| `orchestrator.md` | `ai-team/BACKLOG.json`, leases, worktrees, workflow dispatch | Single writer of backlog |
| `requirements-reviewer.md` | Qualitative ISO 29148 / BDD review (`docs/requirements/`), max 2 passes | Refine spec only |
| `architect.md` | MADR 3.0 ADRs (`docs/adr/`) | Read-Only |
| `architect-reviewer.md` | Hardens ADRs (`docs/adr/`), max 2 passes | Fix spec only |
| `ux-designer.md` | Multi-portal flows, WCAG 2.2 AA, `EN`/`FR` (`docs/ux/`) | Propose spec only |
| `ux-reviewer.md` | Decision safety, ARIA, bilingual parity (`docs/ux/`), max 2 passes | Fix spec only |
| `tdd-tester.md` | Node 24 native `node:test` (`tests/`) + `ai-team/mutation-catalog.json` | Test-Only |
| `backend-builder.md` | `server.ts`, `server/store.ts`, `src/types/`, `src/services/`, `src/utils/` | Build |
| `frontend-builder.md` | React 19 UI (`src/pages/`, `src/components/`, `src/context/`) | Build |
| `ai-integrations-builder.md` | `server/gemini.ts`, adapters, LLM guardrails | Build |
| `code-reviewer.md` | Modularity, DRY reuse, TypeScript safety, React 19 hygiene, test craft | Read-Only |
| `qa-engineer.md` | E2E & boundary checks, gate execution | Read-Only |
| `devsec.md` | OWASP ASVS v4 / API Top 10 / LLM Top 10 adversarial review | Read-Only |
| `compliance-reviewer.md` | SR 11-7, EU AI Act, NIST AI RMF, GDPR/FADP, ISO 4217, traceability | Read-Only |

---

## 3. International Standards Alignment

- **ISO 4217:** Explicit currency codes everywhere; zero silent FX conversions or default fallbacks (`src/utils/currencies.ts`, `src/services/guaranteeEngine.ts`).
- **Basel III / EBA Loan Origination / SR 11-7:** Strict CFADS-based DSCR, interest-bearing Debt/Equity, entity separation (`FinancingApplication ≠ CreditDecision ≠ Loan`; `InvestmentOpportunity ≠ InvestmentInterest ≠ InvestmentCommitment`), point-in-time `FeatureSnapshot` binding.
- **EU AI Act & NIST AI RMF 1.0:** Server-side `GEMINI_API_KEY` isolation, nullable non-hallucinating schemas, mandatory human analyst review (`needs_review`/`pending_review`).
- **OWASP ASVS v4.0.3 / API Security Top 10 / LLM Top 10:** Multi-tenant `organizationId` scoping, `AccessGrant` redaction, maker/checker RBAC, 10 MB allowlisted uploads, HMAC sessions, prompt-injection resistance.
- **GDPR / Swiss FADP:** Consent revocation, synthetic-only fixtures, zero PII/secrets in logs.
- **WCAG 2.2 AA & Bilingual (`EN`/`FR`):** Keyboard/focus/ARIA rules, color-plus-text indicators, `useLanguage().tr(en, fr)`.
- **ISO/IEC/IEEE 29148 & INCOSE / INVEST / BDD:** Falsifiable `Given / When / Then` requirements (`docs/requirements/REQ-0000-template.md`) and machine-verified traceability (`docs/traceability.md`).
- **ISO/IEC 25010 & Google Engineering Practices:** Read-only `code-reviewer` preventing monolith bloat in `server.ts` and large portal pages while enforcing DRY reuse and strict TypeScript hygiene.
- **MADR 3.0:** Structured ADR templates (`docs/adr/ADR-0000-template.md`).

---

## 4. Operating the Team in Antigravity & CI

### Running Governance Gates Locally
```powershell
npm test             # Run baseline Node 24 TypeScript tests
npm run ai:gates     # Run floors, citations, mutation probes, backlog validation & hook self-test
npm run ai:dispatch  # Inspect backlog & active resource leases
npm run ai:mutate    # Run isolated os.tmpdir() anti-vacuity mutation probes
npm run ai:citations # Validate cross-artifact citations & docs/traceability.md
npm run ai:floors    # Verify raise-only metric floors in ai-team/metric-floors.json
```

### Launching a Story Workflow
- Use the `ai-team-pipeline` skill (`.agents/skills/ai-team-pipeline/SKILL.md`), or run Antigravity's `run_workflow` tool with `ai-team/workflows/deliver_story.py` and `Args: { "story_id": "GBFP-001", "builder": "backend-builder" }`.
- Every individual role is selectable directly in Antigravity as a main agent or invocable as a subagent via `.agents/agents/<role>.md`.
- Lifecycle protection is always active via `.agents/hooks.json` (`scripts/ai-team/pre_tool_guard.mjs`).

---

## 5. Phased Rollout Roadmap

1. **Phase 1 — Pilot & Guardrails (Weeks 1–3):** Run `GBFP-001` through `GBFP-003` in `ai-team/BACKLOG.json` using isolated Git worktrees, keeping `minRequiredTests` and `minTraceabilityRows` ratcheting upward.
2. **Phase 2 — Full CI & Runtime E2E (Weeks 4–6):** Install project dependencies in CI (`.github/workflows/ai-engineering-gates.yml`), enforce `npm run lint` + `npm run ai:gates` as required branch-protection checks, and add Express HTTP integration tests using ephemeral test ports (`3101–3199`).
3. **Phase 3 — Production Hardening (Weeks 7+):** Replace `.demo-db.json` in `server/store.ts` with a production `DataStoreAdapter` (Firestore / PostgreSQL), integrate cryptographic auth tokens, connect live KYB/KYC and FX feeds, and execute formal SR 11-7 credit model validation.
