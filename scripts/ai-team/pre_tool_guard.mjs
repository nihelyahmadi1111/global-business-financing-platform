import fs from 'node:fs';
import path from 'node:path';

const REPO_ROOT = path.resolve(import.meta.dirname, '..', '..');

const FLOOR_KEYS = [
  'minRequiredTests',
  'minSourceTsFiles',
  'minApiEndpoints',
  'minTraceabilityRows',
  'minAgentDefinitions',
];

const READ_ONLY_ROLES = new Set([
  'architect',
  'code-reviewer',
  'qa-engineer',
  'devsec',
  'compliance-reviewer',
]);

const ROLE_ALLOWED_PREFIXES = {
  'requirements-reviewer': ['docs/requirements/'],
  'architect-reviewer': ['docs/adr/'],
  'ux-designer': ['docs/ux/'],
  'ux-reviewer': ['docs/ux/'],
  'tdd-tester': ['tests/', 'ai-team/mutation-catalog.json'],
};

function normalizeRel(targetPath) {
  if (!targetPath || typeof targetPath !== 'string') return '';
  const abs = path.isAbsolute(targetPath) ? targetPath : path.resolve(REPO_ROOT, targetPath);
  return path.relative(REPO_ROOT, abs).replaceAll('\\', '/');
}

function allow() {
  process.stdout.write(JSON.stringify({ decision: 'allow' }));
}

function deny(reason) {
  process.stdout.write(JSON.stringify({ decision: 'deny', reason }));
}

function hasValidOverrideAdr(overrideAdr) {
  if (!overrideAdr || typeof overrideAdr !== 'string') return false;
  const rel = overrideAdr.replaceAll('\\', '/').trim();
  if (!/^docs\/adr\/ADR-[A-Za-z0-9._-]+\.md$/.test(rel)) return false;
  const full = path.resolve(REPO_ROOT, rel);
  return full.startsWith(REPO_ROOT) && fs.existsSync(full);
}

function checkRunCommand(cmd) {
  if (!cmd || typeof cmd !== 'string') return null;

  // Block direct push to main/master
  if (/\bgit\s+push\b/i.test(cmd)) {
    if (/(--force\b|\s-f\b|--force-with-lease\b)/i.test(cmd)) {
      return 'Human Release Gate Violation: force-pushing is blocked by .agents/hooks.json.';
    }
    if (/(?:\s|^|:)(?:refs\/heads\/)?(?:main|master)(?:\s|$|;|&&|\|)/i.test(cmd)) {
      return 'Human Release Gate Violation: pushing directly to main/master is blocked. Stop at AWAITING_PM for human merge.';
    }
    if (/--delete\b.*?\b(?:main|master)\b/i.test(cmd)) {
      return 'Human Release Gate Violation: deleting main/master is blocked.';
    }
  }

  // Block deleting main/master locally
  if (/\bgit\s+branch\s+-(?:D|d)\s+(?:main|master)\b/i.test(cmd)) {
    return 'Human Release Gate Violation: deleting main/master branch is blocked.';
  }

  // Block merging directly while checking out or targeting main/master in the same command
  if (/\bgit\s+(?:checkout|switch)\s+(?:main|master)\b[\s\S]*\bgit\s+merge\b/i.test(cmd)) {
    return 'Human Release Gate Violation: autonomous merge into main/master is blocked. Stop at AWAITING_PM.';
  }

  return null;
}

function checkWriteBounds(toolName, args) {
  const rel = normalizeRel(args?.Path || args?.path || '');
  if (!rel) return null;

  // Rule 2: Raise-Only Metric Floor Guard
  if (rel === 'ai-team/metric-floors.json' && toolName === 'write_file' && typeof args?.Content === 'string') {
    const floorFile = path.join(REPO_ROOT, 'ai-team', 'metric-floors.json');
    if (fs.existsSync(floorFile)) {
      try {
        const current = JSON.parse(fs.readFileSync(floorFile, 'utf-8'));
        const proposed = JSON.parse(args.Content);
        const lowered = FLOOR_KEYS.filter(
          (key) => typeof current[key] === 'number' && typeof proposed[key] === 'number' && proposed[key] < current[key]
        );
        if (lowered.length > 0 && !hasValidOverrideAdr(proposed.overrideAdr)) {
          return `Raise-Only Floor Violation: lowering metric floor(s) [${lowered.join(', ')}] requires an existing docs/adr/ADR-*.md in overrideAdr.`;
        }
      } catch {
        return 'Raise-Only Floor Violation: proposed ai-team/metric-floors.json is not valid JSON.';
      }
    }
  }

  // Rule 3: Role Write-Boundary Guard (active when AI_TEAM_ROLE is set by orchestrator)
  const role = (process.env.AI_TEAM_ROLE || '').trim();
  if (role) {
    if (READ_ONLY_ROLES.has(role)) {
      return `Asymmetry Principle Violation: read-only role "${role}" is forbidden from using ${toolName}.`;
    }
    const allowed = ROLE_ALLOWED_PREFIXES[role];
    if (allowed) {
      const ok = allowed.some((prefix) => (prefix.endsWith('/') ? rel.startsWith(prefix) : rel === prefix));
      if (!ok) {
        return `Role Boundary Violation: "${role}" may only write [${allowed.join(', ')}], not "${rel}".`;
      }
    }
  }

  return null;
}

function main() {
  let raw = '';
  try {
    raw = fs.readFileSync(0, 'utf-8');
  } catch {
    allow();
    return;
  }

  if (!raw.trim()) {
    allow();
    return;
  }

  let payload;
  try {
    payload = JSON.parse(raw);
  } catch {
    allow();
    return;
  }

  const toolCall = payload?.toolCall || {};
  const toolName = String(toolCall.name || '');
  const args = toolCall.args || {};

  if (toolName === 'run_command') {
    const reason = checkRunCommand(args.CommandLine);
    if (reason) return deny(reason);
  } else if (toolName === 'write_file' || toolName === 'edit_file') {
    const reason = checkWriteBounds(toolName, args);
    if (reason) return deny(reason);
  }

  allow();
}

main();
