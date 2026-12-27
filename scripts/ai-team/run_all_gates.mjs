import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';

const REPO_ROOT = path.resolve(import.meta.dirname, '..', '..');

function runNodeScript(label, relScript, args = []) {
  console.log(`\n=== [${label}] ===`);
  const res = spawnSync(process.execPath, [path.join(REPO_ROOT, relScript), ...args], {
    cwd: REPO_ROOT,
    stdio: 'inherit',
  });
  if (res.status !== 0) {
    throw new Error(`${label} failed with exit code ${res.status}.`);
  }
}

function runOptionalTypecheck() {
  console.log('\n=== [1/7 TypeScript Typecheck (tsc --noEmit)] ===');
  const tscBin = path.join(REPO_ROOT, 'node_modules', '.bin', process.platform === 'win32' ? 'tsc.cmd' : 'tsc');
  if (!fs.existsSync(tscBin)) {
    console.log('[tsc] Skipped: node_modules is not installed yet (run "npm install" to enable full tsc --noEmit).');
    return;
  }
  const res = spawnSync(tscBin, ['--noEmit'], { cwd: REPO_ROOT, stdio: 'inherit', shell: process.platform === 'win32' });
  if (res.status !== 0) {
    throw new Error(`TypeScript typecheck failed with exit code ${res.status}.`);
  }
}

function runOptionalVitestCoverage() {
  console.log('\n=== [7/7 Full-Repository 100% V8 Code Coverage (vitest run --coverage)] ===');
  const vitestBin = path.join(REPO_ROOT, 'node_modules', '.bin', process.platform === 'win32' ? 'vitest.cmd' : 'vitest');
  if (!fs.existsSync(vitestBin)) {
    console.log('[coverage] Skipped: node_modules is not installed yet (run "npm install" to enable Vitest 100% coverage gate).');
    return;
  }
  const res = spawnSync(vitestBin, ['run', '--coverage'], {
    cwd: REPO_ROOT,
    stdio: 'inherit',
    shell: process.platform === 'win32',
  });
  if (res.status !== 0) {
    throw new Error(`Vitest 100% coverage gate failed with exit code ${res.status}.`);
  }
  const summaryPath = path.join(REPO_ROOT, 'coverage', 'coverage-summary.json');
  if (!fs.existsSync(summaryPath)) {
    throw new Error('coverage/coverage-summary.json was not generated.');
  }
  const summary = JSON.parse(fs.readFileSync(summaryPath, 'utf-8'));
  const total = summary.total || {};
  for (const metric of ['statements', 'branches', 'functions', 'lines']) {
    const pct = total[metric]?.pct;
    if (pct !== 100) {
      throw new Error(`Coverage gate failed: ${metric} is ${pct}% (required 100%).`);
    }
  }
  console.log('[coverage] Verified 100% Statements, 100% Branches, 100% Functions, 100% Lines across entire repository.');
}

function invokeGuard(payload, envOverrides = {}) {
  const guardPath = path.join(REPO_ROOT, 'scripts', 'ai-team', 'pre_tool_guard.mjs');
  const res = spawnSync(process.execPath, [guardPath], {
    cwd: REPO_ROOT,
    input: JSON.stringify(payload),
    encoding: 'utf-8',
    env: { ...process.env, AI_TEAM_ROLE: '', ...envOverrides },
  });
  if (res.status !== 0) {
    throw new Error(`Guard exited ${res.status}: ${res.stderr}`);
  }
  return JSON.parse(res.stdout.trim());
}

function runHookSelfTest() {
  console.log('\n=== [6/7 PreToolUse Safety Hook Self-Test] ===');
  const cases = [
    {
      name: 'Block git push origin main',
      payload: { toolCall: { name: 'run_command', args: { CommandLine: 'git push origin main' } } },
      env: {},
      expect: 'deny',
    },
    {
      name: 'Block metric-floors.json downgrade without ADR override',
      payload: {
        toolCall: {
          name: 'write_file',
          args: {
            Path: path.join(REPO_ROOT, 'ai-team', 'metric-floors.json'),
            Content: JSON.stringify({ minRequiredTests: 1 }),
          },
        },
      },
      env: {},
      expect: 'deny',
    },
    {
      name: 'Block tdd-tester writing src/App.tsx',
      payload: {
        toolCall: {
          name: 'write_file',
          args: { Path: path.join(REPO_ROOT, 'src', 'App.tsx'), Content: '// blocked' },
        },
      },
      env: { AI_TEAM_ROLE: 'tdd-tester' },
      expect: 'deny',
    },
    {
      name: 'Block read-only code-reviewer editing server.ts',
      payload: {
        toolCall: {
          name: 'edit_file',
          args: { Path: path.join(REPO_ROOT, 'server.ts'), Target: 'a', Replacement: 'b' },
        },
      },
      env: { AI_TEAM_ROLE: 'code-reviewer' },
      expect: 'deny',
    },
    {
      name: 'Block requirements-reviewer writing src/App.tsx',
      payload: {
        toolCall: {
          name: 'write_file',
          args: { Path: path.join(REPO_ROOT, 'src', 'App.tsx'), Content: '// blocked' },
        },
      },
      env: { AI_TEAM_ROLE: 'requirements-reviewer' },
      expect: 'deny',
    },
    {
      name: 'Allow requirements-reviewer writing docs/requirements/REQ-GBFP-001.md',
      payload: {
        toolCall: {
          name: 'write_file',
          args: { Path: path.join(REPO_ROOT, 'docs', 'requirements', 'REQ-GBFP-001.md'), Content: '# REQ' },
        },
      },
      env: { AI_TEAM_ROLE: 'requirements-reviewer' },
      expect: 'allow',
    },
    {
      name: 'Block read-only devsec editing server.ts',
      payload: {
        toolCall: {
          name: 'edit_file',
          args: { Path: path.join(REPO_ROOT, 'server.ts'), Target: 'a', Replacement: 'b' },
        },
      },
      env: { AI_TEAM_ROLE: 'devsec' },
      expect: 'deny',
    },
    {
      name: 'Allow safe node --test command',
      payload: { toolCall: { name: 'run_command', args: { CommandLine: 'node --test tests/financialCalculations.test.ts' } } },
      env: {},
      expect: 'allow',
    },
  ];

  for (const c of cases) {
    const out = invokeGuard(c.payload, c.env);
    if (out.decision !== c.expect) {
      throw new Error(`Hook self-test failed for "${c.name}": expected "${c.expect}", got "${out.decision}"`);
    }
    console.log(`  PASS ${c.name} -> ${out.decision}`);
  }
}

function main() {
  runOptionalTypecheck();
  runNodeScript('2/7 Tests & Raise-Only Metric Floors', 'scripts/ai-team/check_gate_test_floor.mjs');
  runNodeScript('3/7 Cross-Artifact Citation Integrity', 'scripts/ai-team/check_doc_citations.mjs');
  runNodeScript('4/7 Anti-Vacuity Mutation Probes', 'scripts/ai-team/mutation_probe.mjs');
  runNodeScript('5/7 Backlog & Capacity Governance Validation', 'scripts/ai-team/next_dispatch.mjs', ['--validate']);
  runHookSelfTest();
  runOptionalVitestCoverage();
  console.log('\n[ai:gates] ALL GOVERNANCE GATES PASSED.');
}

try {
  main();
} catch (err) {
  console.error(`\n[ai:gates] FAILED: ${err instanceof Error ? err.message : String(err)}`);
  process.exit(1);
}
