"""Antigravity dynamic workflow: 12-stage / 14-role autonomous delivery halting at AWAITING_PM.

Invoke via run_workflow with:
  ScriptPath: "ai-team/workflows/deliver_story.py"
  Args: {"story_id": "GBFP-001", "builder": "backend-builder"}
"""

story_id = args.get("story_id", "GBFP-001")
builder_type = args.get("builder", "backend-builder")
max_design_passes = 2


async def run_pipeline(scope):
    phase("1. Requirement Qualitative Gate")
    req_approved = False
    req_summary = ""
    for attempt in range(1, max_design_passes + 1):
        req_review = await agent(
            f"Audit and refine requirements for story {story_id} (Pass {attempt}/{max_design_passes}) "
            "following docs/requirements/REQ-0000-template.md. "
            "Check ISO/IEC/IEEE 29148 unambiguity, Given/When/Then criteria, RBAC/AccessGrant redaction, "
            "ISO 4217 currency rules, EN/FR bilingual needs, and AuditLog coverage. "
            "Emit REQUIREMENTS_APPROVED or ESCALATED_TO_PM if product intent is ambiguous.",
            schema={
                "type": "object",
                "properties": {
                    "verdict": {"type": "string", "enum": ["REQUIREMENTS_APPROVED", "ESCALATED_TO_PM"]},
                    "summary": {"type": "string"},
                },
                "required": ["verdict", "summary"],
            },
            role=f"Requirements Reviewer Pass {attempt}",
            type_name="requirements-reviewer",
        )
        req_summary = req_review["summary"]
        log(f"Requirements Review Pass {attempt}: {req_review['verdict']} — {req_summary}")
        if req_review["verdict"] == "REQUIREMENTS_APPROVED":
            req_approved = True
            break
        if req_review["verdict"] == "ESCALATED_TO_PM":
            return {"status": "ESCALATED_TO_PM", "stage": "REQUIREMENTS_REVIEW", "detail": req_summary}

    if not req_approved:
        return {"status": "ESCALATED_TO_PM", "stage": "REQUIREMENTS_REVIEW", "detail": "Exceeded 2-pass requirements cap."}

    phase("2-3. Architecture & ADR")
    adr_draft = await agent(
        f"Produce a complete MADR 3.0 ADR for story {story_id} following docs/adr/ADR-0000-template.md. "
        f"Approved requirements summary:\n{req_summary}\n\n"
        "Cite exact inspected repository paths and symbols.",
        schema={"type": "string"},
        role=f"Architect ({story_id})",
        type_name="architect",
    )

    adr_approved = False
    for attempt in range(1, max_design_passes + 1):
        adr_review = await agent(
            f"Review and harden the ADR for story {story_id} (Pass {attempt}/{max_design_passes}). "
            f"ADR content:\n\n{adr_draft}\n\n"
            "Emit READY_FOR_BUILD if approved, or describe unresolved blockers.",
            schema={
                "type": "object",
                "properties": {
                    "verdict": {"type": "string", "enum": ["READY_FOR_BUILD", "NEEDS_FIX", "ESCALATED_TO_PM"]},
                    "summary": {"type": "string"},
                },
                "required": ["verdict", "summary"],
            },
            role=f"ADR Reviewer Pass {attempt}",
            type_name="architect-reviewer",
        )
        log(f"ADR Review Pass {attempt}: {adr_review['verdict']} — {adr_review['summary']}")
        if adr_review["verdict"] == "READY_FOR_BUILD":
            adr_approved = True
            break
        if adr_review["verdict"] == "ESCALATED_TO_PM":
            return {"status": "ESCALATED_TO_PM", "stage": "ADR_REVIEW", "detail": adr_review["summary"]}

    if not adr_approved:
        return {"status": "ESCALATED_TO_PM", "stage": "ADR_REVIEW", "detail": "Exceeded 2-pass ADR cap."}

    phase("4. Parallel Prep — Red TDD & UX Design")
    tdd_task = agent(
        f"Write failing Red-First Node 24 TypeScript test(s) under tests/ and add a mutation entry to "
        f"ai-team/mutation-catalog.json for story {story_id}. Confirm initial Red failure output.",
        schema={"type": "string"},
        role=f"TDD Tester ({story_id})",
        type_name="tdd-tester",
    )
    ux_task = agent(
        f"Write a bilingual EN/FR, WCAG 2.2 AA, ISO 4217-safe UX spec under docs/ux/ for story {story_id} "
        "following docs/ux/UX-0000-template.md.",
        schema={"type": "string"},
        role=f"UX Designer ({story_id})",
        type_name="ux-designer",
    )
    tdd_result, ux_result = await parallel([tdd_task, ux_task], lambda a: a)
    log("Parallel prep completed (TDD Red + UX draft).")

    phase("5. UX Safety & WCAG 2.2 AA Review")
    ux_review = await agent(
        f"Audit and harden the UX spec for story {story_id} (Pass 1/{max_design_passes}). "
        f"Summary:\n{ux_result}\nEmit IN_BUILD or ESCALATED_TO_PM.",
        schema={
            "type": "object",
            "properties": {
                "verdict": {"type": "string", "enum": ["IN_BUILD", "ESCALATED_TO_PM"]},
                "summary": {"type": "string"},
            },
            "required": ["verdict", "summary"],
        },
        role=f"UX Reviewer ({story_id})",
        type_name="ux-reviewer",
    )
    if ux_review["verdict"] != "IN_BUILD":
        return {"status": "ESCALATED_TO_PM", "stage": "UX_REVIEW", "detail": ux_review["summary"]}

    phase("6. Green Construction")
    build_result = await agent(
        f"Implement story {story_id} to turn Red tests Green:\n{tdd_result}\n"
        "Update docs/traceability.md and confirm `npm run ai:gates` exits 0.",
        schema={"type": "string"},
        role=f"Builder ({builder_type})",
        type_name=builder_type,
    )
    log("Build completed:", build_result)

    phase("7. Read-Only Verification Gates")
    gates = [
        ("code-reviewer", "CODE_REVIEW_APPROVE", f"Code Review ({story_id})"),
        ("qa-engineer", "QA_APPROVE", f"QA ({story_id})"),
        ("devsec", "DEVSEC_APPROVE", f"DevSec ({story_id})"),
        ("compliance-reviewer", "COMPLIANCE_APPROVE", f"Compliance ({story_id})"),
    ]
    verdicts = []
    for role_name, approve_token, card_role in gates:
        res = await agent(
            f"Run strictly read-only verification for story {story_id}. "
            f"Emit {approve_token} or the corresponding BLOCK verdict with exact evidence.",
            schema={
                "type": "object",
                "properties": {
                    "verdict": {"type": "string"},
                    "evidence": {"type": "string"},
                },
                "required": ["verdict", "evidence"],
            },
            role=card_role,
            type_name=role_name,
        )
        verdicts.append({"role": role_name, **res})
        log(f"{role_name}: {res['verdict']}")
        if res["verdict"] != approve_token:
            return {
                "status": "ROUTED_TO_TDD",
                "blocked_by": role_name,
                "verdicts": verdicts,
                "tokens": tokens_used(scope),
            }

    phase("8. Human Release Gate — AWAITING_PM")
    spend = tokens_used(scope)
    log(f"Story {story_id} halted at AWAITING_PM. Total tokens: {spend['total_tokens']}")
    return {
        "status": "AWAITING_PM",
        "story_id": story_id,
        "verdicts": verdicts,
        "tokens": spend,
    }


result = await with_budget(run_pipeline, max_agents=16, max_seconds=1800)
print(result)
