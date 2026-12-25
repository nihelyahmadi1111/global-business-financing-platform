import fs from 'node:fs';
import path from 'node:path';

const REPO_ROOT = path.resolve(import.meta.dirname, '..', '..');
const BACKLOG_PATH = path.join(REPO_ROOT, 'ai-team', 'BACKLOG.json');

const VALID_STATUSES = new Set([
  'INGESTED',
  'REQUIREMENTS_REVIEW',
  'ADR_DRAFT',
  'READY_FOR_BUILD',
  'PREP_PARALLEL',
  'IN_BUILD',
  'BUILD_COMPLETE',
  'CODE_REVIEW',
  'QA',
  'DEVSEC',
  'COMPLIANCE_REVIEW',
  'AWAITING_PM',
  'ESCALATED_TO_PM',
  'MERGED',
]);

const VERIFICATION_GATES = new Set(['CODE_REVIEW', 'QA', 'DEVSEC', 'COMPLIANCE_REVIEW']);

function loadBacklog() {
  return JSON.parse(fs.readFileSync(BACKLOG_PATH, 'utf-8'));
}

function saveBacklog(data) {
  fs.writeFileSync(BACKLOG_PATH, `${JSON.stringify(data, null, 2)}\n`, 'utf-8');
}

function getFlagValue(args, flag) {
  const idx = args.indexOf(flag);
  if (idx === -1 || idx + 1 >= args.length) return null;
  return args[idx + 1];
}

function validateBacklog(db) {
  const errors = [];
  const p = db.resourcePolicy;
  if (!p || p.maxConcurrentAgents < 1 || p.maxDbRunners < 1 || !Array.isArray(p.portRange) || p.portRange.length !== 2) {
    errors.push('Invalid resourcePolicy configuration.');
  }
  const seenIds = new Set();
  for (const s of db.stories || []) {
    if (!s.id || seenIds.has(s.id)) errors.push(`Duplicate or missing story ID: ${s.id}`);
    seenIds.add(s.id);
    if (!VALID_STATUSES.has(s.status)) errors.push(`Story ${s.id} has invalid status: ${s.status}`);
    if (!['backend-builder', 'frontend-builder', 'ai-integrations-builder'].includes(s.builder)) {
      errors.push(`Story ${s.id} has invalid builder: ${s.builder}`);
    }
  }
  for (const s of db.stories || []) {
    for (const dep of s.dependsOn || []) {
      if (!seenIds.has(dep)) errors.push(`Story ${s.id} depends on unknown story: ${dep}`);
    }
  }
  if (!Array.isArray(db.activeLeases)) errors.push('activeLeases must be an array.');
  return errors;
}

function allocatePort(db) {
  const [start, end] = db.resourcePolicy.portRange;
  const used = new Set((db.activeLeases || []).map((l) => l.port));
  for (let port = start; port <= end; port++) {
    if (!used.has(port)) return port;
  }
  throw new Error(`No free ports available in range ${start}-${end}.`);
}

function findNextReadyStory(db) {
  const completed = new Set((db.stories || []).filter((s) => s.status === 'MERGED' || s.status === 'AWAITING_PM').map((s) => s.id));
  const leased = new Set((db.activeLeases || []).map((l) => l.storyId));
  return (db.stories || []).find(
    (s) =>
      s.status !== 'MERGED' &&
      s.status !== 'AWAITING_PM' &&
      s.status !== 'ESCALATED_TO_PM' &&
      !leased.has(s.id) &&
      (s.dependsOn || []).every((d) => completed.has(d))
  );
}

function main() {
  const args = process.argv.slice(2);
  const db = loadBacklog();

  if (args.includes('--validate')) {
    const errors = validateBacklog(db);
    if (errors.length > 0) {
      console.error('[dispatch] Validation errors:', errors);
      process.exit(1);
    }
    console.log(
      `[dispatch] Backlog valid: ${(db.stories || []).length} stories, ${(db.activeLeases || []).length}/${db.resourcePolicy.maxConcurrentAgents} agents active.`
    );
    return;
  }

  if (args.includes('--status') || args.length === 0) {
    console.log(`[dispatch] Capacity: ${(db.activeLeases || []).length}/${db.resourcePolicy.maxConcurrentAgents} agents | ${(db.activeLeases || []).filter((l) => l.needsDb).length}/${db.resourcePolicy.maxDbRunners} DB runners | ports ${db.resourcePolicy.portRange[0]}-${db.resourcePolicy.portRange[1]}`);
    for (const s of db.stories || []) {
      const deps = (s.dependsOn || []).length ? ` (deps: ${s.dependsOn.join(',')})` : '';
      console.log(`  - ${s.id} [${s.status}] (${s.builder}) ${s.title}${deps}`);
    }
    return;
  }

  if (args.includes('--next')) {
    const next = findNextReadyStory(db);
    console.log(next ? JSON.stringify(next, null, 2) : 'NONE');
    return;
  }

  const worktreeId = getFlagValue(args, '--worktree-cmd');
  if (worktreeId) {
    const wtRoot = db.resourcePolicy.worktreeRoot || '../.worktrees';
    const branch = `ai-team/${worktreeId.toLowerCase()}`;
    console.log(`git worktree add -b ${branch} "${wtRoot}/${worktreeId}" HEAD`);
    return;
  }

  const leaseId = getFlagValue(args, '--lease');
  if (leaseId) {
    const agent = getFlagValue(args, '--agent') || 'orchestrator';
    const needsDb = args.includes('--needs-db');
    if (db.activeLeases.some((l) => l.storyId === leaseId)) {
      throw new Error(`Story ${leaseId} already holds an active lease.`);
    }
    if (db.activeLeases.length >= db.resourcePolicy.maxConcurrentAgents) {
      throw new Error(`Capacity limit reached (${db.resourcePolicy.maxConcurrentAgents} concurrent agents).`);
    }
    if (needsDb && db.activeLeases.filter((l) => l.needsDb).length >= db.resourcePolicy.maxDbRunners) {
      throw new Error(`DB runner capacity reached (${db.resourcePolicy.maxDbRunners} max).`);
    }
    const port = allocatePort(db);
    const lease = {
      storyId: leaseId,
      agent,
      needsDb,
      port,
      worktreePath: `${db.resourcePolicy.worktreeRoot}/${leaseId}`,
      leasedAt: new Date().toISOString(),
    };
    db.activeLeases.push(lease);
    saveBacklog(db);
    console.log(`[dispatch] Leased ${leaseId} on port ${port} for ${agent}.`);
    return;
  }

  const releaseId = getFlagValue(args, '--release');
  if (releaseId) {
    const before = db.activeLeases.length;
    db.activeLeases = db.activeLeases.filter((l) => l.storyId !== releaseId);
    saveBacklog(db);
    console.log(`[dispatch] Released ${releaseId} (leases: ${before} -> ${db.activeLeases.length}).`);
    return;
  }

  const advanceId = getFlagValue(args, '--advance');
  if (advanceId) {
    const story = db.stories.find((s) => s.id === advanceId);
    if (!story) throw new Error(`Unknown story: ${advanceId}`);
    const target = getFlagValue(args, '--to');
    const verdict = getFlagValue(args, '--verdict') || 'APPROVE';
    const note = getFlagValue(args, '--note') || '';
    const humanSignoff = args.includes('--human-pm-signoff');

    if (!target || !VALID_STATUSES.has(target)) {
      throw new Error(`Invalid target status: ${target}`);
    }

    // Hard Human Release Gate
    if (target === 'MERGED' && !humanSignoff) {
      throw new Error('Human Release Gate Violation: advancing to MERGED requires --human-pm-signoff.');
    }

    const from = story.status;
    let nextStatus = target;

    // 2-pass cap on pre-code spec review fixes
    if (verdict === 'FIX' && (from === 'INGESTED' || from === 'REQUIREMENTS_REVIEW' || from === 'ADR_DRAFT' || from === 'PREP_PARALLEL')) {
      const key =
        from === 'INGESTED' || from === 'REQUIREMENTS_REVIEW'
          ? 'requirements'
          : from === 'ADR_DRAFT'
            ? 'architect'
            : 'ux';
      story.designReviewPasses[key] = (story.designReviewPasses[key] || 0) + 1;
      if (story.designReviewPasses[key] > db.resourcePolicy.maxDesignReviewPasses) {
        nextStatus = 'ESCALATED_TO_PM';
      }
    }

    // Asymmetry Principle routing: verification BLOCK returns to PREP_PARALLEL for a Red TDD test first
    if (verdict === 'BLOCK' && VERIFICATION_GATES.has(from)) {
      nextStatus = 'PREP_PARALLEL';
    }

    story.status = nextStatus;
    story.verdicts.push({
      from,
      to: nextStatus,
      verdict,
      note,
      timestamp: new Date().toISOString(),
    });
    saveBacklog(db);
    console.log(`[dispatch] ${advanceId}: ${from} -> ${nextStatus} (verdict=${verdict})`);
    return;
  }

  const reportId = getFlagValue(args, '--report');
  if (reportId) {
    const story = db.stories.find((s) => s.id === reportId);
    if (!story) throw new Error(`Unknown story: ${reportId}`);
    console.log(`# Human PM Gate Report — ${story.id}`);
    console.log(`- Title: ${story.title}`);
    console.log(`- Current Status: ${story.status}`);
    console.log(`- Owning Builder: ${story.builder}`);
    console.log(`- Standards: ${(story.standards || []).join(', ')}`);
    console.log(`- Design Review Passes: requirements=${story.designReviewPasses?.requirements || 0}, architect=${story.designReviewPasses?.architect || 0}, ux=${story.designReviewPasses?.ux || 0}`);
    console.log(`- Verdicts Recorded: ${(story.verdicts || []).length}`);
    for (const v of story.verdicts || []) {
      console.log(`  * [${v.timestamp}] ${v.from} -> ${v.to} (${v.verdict}) ${v.note}`);
    }
    return;
  }

  throw new Error(`Unknown arguments: ${args.join(' ')}`);
}

try {
  main();
} catch (err) {
  console.error(`[dispatch] ERROR: ${err instanceof Error ? err.message : String(err)}`);
  process.exit(1);
}
