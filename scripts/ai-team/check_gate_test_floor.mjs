import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';

const REPO_ROOT = path.resolve(import.meta.dirname, '..', '..');
const FLOORS_PATH = path.join(REPO_ROOT, 'ai-team', 'metric-floors.json');
const TRACEABILITY_PATH = path.join(REPO_ROOT, 'docs', 'traceability.md');
const AGENTS_DIR = path.join(REPO_ROOT, '.agents', 'agents');
const TESTS_DIR = path.join(REPO_ROOT, 'tests');

const FLOOR_KEYS = [
  'minRequiredTests',
  'minSourceTsFiles',
  'minApiEndpoints',
  'minTraceabilityRows',
  'minAgentDefinitions',
];

function discoverFiles(dirPath, predicate) {
  const results = [];
  if (!fs.existsSync(dirPath)) return results;
  for (const entry of fs.readdirSync(dirPath, { withFileTypes: true })) {
    const full = path.join(dirPath, entry.name);
    if (entry.isDirectory()) {
      if (entry.name === 'node_modules' || entry.name === 'dist' || entry.name === '.git') continue;
      results.push(...discoverFiles(full, predicate));
    } else if (predicate(full, entry.name)) {
      results.push(full);
    }
  }
  return results.sort();
}

function checkNoLoweredFloors(current) {
  const gitRes = spawnSync('git', ['show', 'HEAD:ai-team/metric-floors.json'], {
    cwd: REPO_ROOT,
    encoding: 'utf-8',
  });
  if (gitRes.status !== 0 || !gitRes.stdout.trim()) {
    return; // Not yet committed in HEAD
  }
  const previous = JSON.parse(gitRes.stdout);
  const lowered = FLOOR_KEYS.filter(
    (k) => typeof previous[k] === 'number' && typeof current[k] === 'number' && current[k] < previous[k]
  );
  if (lowered.length === 0) return;

  const override = typeof current.overrideAdr === 'string' ? current.overrideAdr.replaceAll('\\', '/').trim() : '';
  const validOverride =
    /^docs\/adr\/ADR-[A-Za-z0-9._-]+\.md$/.test(override) &&
    fs.existsSync(path.resolve(REPO_ROOT, override));

  if (!validOverride) {
    throw new Error(
      `Raise-Only Floor Violation: [${lowered.join(', ')}] lowered vs HEAD without a valid docs/adr/ADR-*.md overrideAdr.`
    );
  }
  console.log(`[floors] Override ADR accepted for [${lowered.join(', ')}]: ${override}`);
}

function runTestSuite() {
  const testFiles = discoverFiles(TESTS_DIR, (_full, name) => name.endsWith('.test.ts'));
  if (testFiles.length === 0) {
    throw new Error('No .test.ts files discovered under tests/.');
  }

  const res = spawnSync(process.execPath, ['--test', '--test-reporter=tap', ...testFiles], {
    cwd: REPO_ROOT,
    encoding: 'utf-8',
  });

  if (res.stdout) process.stdout.write(res.stdout);
  if (res.stderr) process.stderr.write(res.stderr);

  const combined = `${res.stdout || ''}\n${res.stderr || ''}`;
  const passMatch = combined.match(/^# pass (\d+)/m);
  const failMatch = combined.match(/^# fail (\d+)/m);
  const passed = passMatch ? Number(passMatch[1]) : 0;
  const failed = failMatch ? Number(failMatch[1]) : 0;

  if (res.status !== 0 || failed > 0) {
    throw new Error(`Test suite failed (exit=${res.status}, pass=${passed}, fail=${failed}).`);
  }
  return { testFileCount: testFiles.length, passed };
}

function countTraceabilityRows() {
  if (!fs.existsSync(TRACEABILITY_PATH)) return 0;
  const lines = fs.readFileSync(TRACEABILITY_PATH, 'utf-8').split(/\r?\n/);
  return lines.filter((line) => /^\|\s*REQ-[A-Z0-9-]+/.test(line.trim())).length;
}

function main() {
  const testsOnly = process.argv.includes('--tests-only');
  const { testFileCount, passed } = runTestSuite();

  if (testsOnly) {
    console.log(`[tests] Passed ${passed} test(s) across ${testFileCount} file(s).`);
    return;
  }

  const floors = JSON.parse(fs.readFileSync(FLOORS_PATH, 'utf-8'));
  checkNoLoweredFloors(floors);

  const sourceTsFiles =
    discoverFiles(path.join(REPO_ROOT, 'src'), (_f, n) => /\.(ts|tsx)$/.test(n)).length +
    discoverFiles(path.join(REPO_ROOT, 'server'), (_f, n) => /\.(ts|tsx)$/.test(n)).length;

  const serverSrc = fs.readFileSync(path.join(REPO_ROOT, 'server.ts'), 'utf-8');
  const apiEndpoints = (serverSrc.match(/\bapp\.(get|post|put|patch|delete)\(/g) || []).length;
  const traceabilityRows = countTraceabilityRows();
  const agentDefinitions = discoverFiles(AGENTS_DIR, (_f, n) => n.endsWith('.md')).length;

  const metrics = {
    testsPassed: { actual: passed, floor: floors.minRequiredTests },
    sourceTsFiles: { actual: sourceTsFiles, floor: floors.minSourceTsFiles },
    apiEndpoints: { actual: apiEndpoints, floor: floors.minApiEndpoints },
    traceabilityRows: { actual: traceabilityRows, floor: floors.minTraceabilityRows },
    agentDefinitions: { actual: agentDefinitions, floor: floors.minAgentDefinitions },
  };

  console.log('\n[floors] Raise-Only Metric Floor Check:');
  let failed = false;
  for (const [name, { actual, floor }] of Object.entries(metrics)) {
    const ok = actual >= floor;
    console.log(`  ${ok ? 'PASS' : 'FAIL'} ${name}: actual=${actual} >= floor=${floor}`);
    if (!ok) failed = true;
  }

  if (failed) {
    process.exitCode = 1;
    throw new Error('One or more raise-only metric floors were not met.');
  }
  console.log('[floors] All raise-only metric floors satisfied.');
}

try {
  main();
} catch (err) {
  console.error(`[floors] ERROR: ${err instanceof Error ? err.message : String(err)}`);
  process.exit(1);
}
