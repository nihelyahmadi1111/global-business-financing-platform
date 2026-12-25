---
name: ai-team-pipeline
description: >-
  Use this skill when running a feature, defect fix, or security hardening story
  through the 12-stage autonomous multi-agent engineering pipeline (from INGESTED
  to AWAITING_PM) with worktree isolation, capacity leases, and gate reviews.
---

# AI Engineering Team — 12-Stage Delivery Pipeline Runbook

Follow this runbook to execute a story in `ai-team/BACKLOG.json` using the 14-agent roster in `.agents/agents/` and the governance scripts in `scripts/ai-team/`.

## Option A: Automated Workflow (`run_workflow`)
Invoke the `run_workflow` tool with:
- `ScriptPath`: `ai-team/workflows/deliver_story.py`
- `Args`: `{ "story_id": "<STORY-ID>", "builder": "backend-builder" }` (or `"frontend-builder"` / `"ai-integrations-builder"`)

## Option B: Step-by-Step Orchestrator Dispatch
1. **Validate backlog & check capacity:**
   ```powershell
   node scripts/ai-team/next_dispatch.mjs --validate
   node scripts/ai-team/next_dispatch.mjs --status
   node scripts/ai-team/next_dispatch.mjs --next
   ```
2. **Acquire a resource lease & isolated Git worktree:**
   ```powershell
   node scripts/ai-team/next_dispatch.mjs --lease <STORY-ID> --agent requirements-reviewer
   node scripts/ai-team/next_dispatch.mjs --worktree-cmd <STORY-ID>
   ```
   Execute the printed `git worktree add` command when running concurrent stories (max 3 agents, max 2 DB/server runners, ports `3101–3199`).
3. **Stage 2 (Requirement Qualitative Review — ≤ 2 passes):**
   - Invoke `requirements-reviewer` to refine `docs/requirements/` following `docs/requirements/REQ-0000-template.md`.
   - On `REQUIREMENTS_APPROVED`: `--advance <STORY-ID> --to REQUIREMENTS_REVIEW --verdict APPROVE`.
   - On ambiguous product intent: `--advance <STORY-ID> --to ESCALATED_TO_PM --verdict BLOCK`.
4. **Stages 3–4 (Architecture & Review — ≤ 2 passes):**
   - Invoke `architect` (read-only) and save its MADR 3.0 output to `docs/adr/ADR-<num>-<slug>.md`.
   - Advance: `node scripts/ai-team/next_dispatch.mjs --advance <STORY-ID> --to ADR_DRAFT`.
   - Invoke `architect-reviewer` (may edit `docs/adr/` directly, max 2 passes).
   - On `READY_FOR_BUILD`: `--advance <STORY-ID> --to READY_FOR_BUILD --verdict APPROVE`.
   - On unresolved after pass 2: `--advance <STORY-ID> --to ESCALATED_TO_PM --verdict BLOCK`.
5. **Stage 5 (Parallel Prep):**
   - Run `tdd-tester` (writes failing Red test in `tests/` + mutation entry in `ai-team/mutation-catalog.json`) and `ux-designer` (drafts `docs/ux/UX-<num>-<slug>.md`) in parallel.
   - Advance: `--advance <STORY-ID> --to PREP_PARALLEL`.
6. **Stage 6 (UX Safety & WCAG 2.2 AA Gate — ≤ 2 passes):**
   - Invoke `ux-reviewer` (may fix `docs/ux/` directly, max 2 passes).
   - On approval: `--advance <STORY-ID> --to IN_BUILD --verdict APPROVE`.
7. **Stage 7 (Green Construction):**
   - Invoke the owning builder (`backend-builder`, `frontend-builder`, or `ai-integrations-builder`).
   - Builder turns Red tests Green, updates `docs/traceability.md`, and runs `npm run ai:gates`.
   - Advance: `--advance <STORY-ID> --to BUILD_COMPLETE`.
8. **Stages 8–11 (Read-Only Verification Gates):**
   - Run sequentially: `code-reviewer` (`CODE_REVIEW`) → `qa-engineer` (`QA`) → `devsec` (`DEVSEC`) → `compliance-reviewer` (`COMPLIANCE_REVIEW`).
   - If any gate emits `BLOCK`, record `--verdict BLOCK`: `next_dispatch.mjs` automatically routes the story back to `PREP_PARALLEL` so `tdd-tester` writes a reproducing Red test before the builder patches code.
9. **Stage 12 (Immutable Human Release Gate):**
   - On `COMPLIANCE_APPROVE`, advance to `AWAITING_PM`, release the lease, and print the PM report:
     ```powershell
     node scripts/ai-team/next_dispatch.mjs --advance <STORY-ID> --to AWAITING_PM --verdict APPROVE
     node scripts/ai-team/next_dispatch.mjs --release <STORY-ID>
     node scripts/ai-team/next_dispatch.mjs --report <STORY-ID>
     ```
   - **Stop here.** Only a human Tech Lead/PM may merge to `main` or pass `--human-pm-signoff`.

## Validation
Confirm exit code `0` from `npm run ai:gates` before moving any story to `AWAITING_PM`.
