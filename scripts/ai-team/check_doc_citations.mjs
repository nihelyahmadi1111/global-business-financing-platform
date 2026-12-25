import fs from 'node:fs';
import path from 'node:path';

const REPO_ROOT = path.resolve(import.meta.dirname, '..', '..');

const CITATION_REGEX =
  /(?:^|[\s`("'])((?:src|server|tests|scripts|docs|ai-team|\.agents|\.github)\/[A-Za-z0-9_./-]+\.[A-Za-z0-9]+|server\.ts|AGENTS\.md|README\.md|package\.json|automated_ai_engineering_platform\.md)(?=[\s`)"',:;]|$)/g;

function walkMarkdown(targetPath) {
  const out = [];
  if (!fs.existsSync(targetPath)) return out;
  const stat = fs.statSync(targetPath);
  if (stat.isFile()) return targetPath.endsWith('.md') ? [targetPath] : [];
  for (const entry of fs.readdirSync(targetPath, { withFileTypes: true })) {
    const full = path.join(targetPath, entry.name);
    if (entry.isDirectory()) {
      out.push(...walkMarkdown(full));
    } else if (entry.name.endsWith('.md')) {
      out.push(full);
    }
  }
  return out.sort();
}

function shouldSkipCitation(cit) {
  return (
    cit.includes('*') ||
    cit.includes('<') ||
    cit.includes('>') ||
    cit.includes('XXXX') ||
    cit.includes('0000') && !fs.existsSync(path.join(REPO_ROOT, cit)) ||
    cit.includes('.slot-') ||
    cit.includes('example.')
  );
}

function checkRuleA() {
  const targets = [
    path.join(REPO_ROOT, 'AGENTS.md'),
    path.join(REPO_ROOT, 'automated_ai_engineering_platform.md'),
    ...walkMarkdown(path.join(REPO_ROOT, '.agents')),
    ...walkMarkdown(path.join(REPO_ROOT, 'docs')),
  ];

  const failures = [];
  let checked = 0;

  for (const file of targets) {
    const content = fs.readFileSync(file, 'utf-8');
    const relDoc = path.relative(REPO_ROOT, file).replaceAll('\\', '/');
    const seen = new Set();
    let match;
    while ((match = CITATION_REGEX.exec(content)) !== null) {
      const cit = match[1].replaceAll('\\', '/');
      if (seen.has(cit) || shouldSkipCitation(cit)) continue;
      seen.add(cit);
      checked += 1;
      const full = path.resolve(REPO_ROOT, cit);
      if (!full.startsWith(REPO_ROOT) || !fs.existsSync(full)) {
        failures.push(`Rule A (missing cited path): ${relDoc} -> ${cit}`);
      }
    }
  }

  return { checked, failures };
}

function stripTicks(cell) {
  return cell.trim().replace(/^`|`$/g, '').trim();
}

function escapeRegExp(str) {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function checkRulesBAndC() {
  const tracePath = path.join(REPO_ROOT, 'docs', 'traceability.md');
  if (!fs.existsSync(tracePath)) {
    return { rows: 0, failures: ['Rule B: docs/traceability.md is missing'] };
  }

  const lines = fs.readFileSync(tracePath, 'utf-8').split(/\r?\n/);
  const dataLines = lines.filter((l) => /^\|\s*REQ-[A-Z0-9-]+/.test(l.trim()));
  const failures = [];

  for (const line of dataLines) {
    const cols = line
      .trim()
      .split('|')
      .slice(1, -1)
      .map(stripTicks);

    if (cols.length < 7) {
      failures.push(`Rule B (malformed row): ${line}`);
      continue;
    }

    const [reqId, _standard, adrPath, sourceFile, symbolName, testFile, testCase] = cols;

    // Rule B: ADR + source file + symbol
    const fullAdr = path.resolve(REPO_ROOT, adrPath);
    if (!fs.existsSync(fullAdr)) {
      failures.push(`Rule B (${reqId}): ADR missing -> ${adrPath}`);
    }
    const fullSrc = path.resolve(REPO_ROOT, sourceFile);
    if (!fs.existsSync(fullSrc)) {
      failures.push(`Rule B (${reqId}): source file missing -> ${sourceFile}`);
    } else {
      const srcContent = fs.readFileSync(fullSrc, 'utf-8');
      if (!srcContent.includes(symbolName)) {
        failures.push(`Rule B (${reqId}): symbol "${symbolName}" not found in ${sourceFile}`);
      }
    }

    // Rule C: test file + exact test case name
    const fullTest = path.resolve(REPO_ROOT, testFile);
    if (!fs.existsSync(fullTest)) {
      failures.push(`Rule C (${reqId}): test file missing -> ${testFile}`);
    } else {
      const testContent = fs.readFileSync(fullTest, 'utf-8');
      const testRegex = new RegExp(`\\b(?:test|it)\\s*\\(\\s*['"\`]${escapeRegExp(testCase)}['"\`]`);
      if (!testRegex.test(testContent)) {
        failures.push(`Rule C (${reqId}): test case "${testCase}" not found in ${testFile}`);
      }
    }
  }

  return { rows: dataLines.length, failures };
}

function main() {
  const ruleA = checkRuleA();
  const rulesBC = checkRulesBAndC();
  const allFailures = [...ruleA.failures, ...rulesBC.failures];

  console.log(`[citations] Rule A checked ${ruleA.checked} unique path citation(s).`);
  console.log(`[citations] Rules B & C checked ${rulesBC.rows} traceability row(s).`);

  if (allFailures.length > 0) {
    console.error('[citations] FAILURES:');
    for (const f of allFailures) console.error(`  - ${f}`);
    process.exit(1);
  }
  console.log('[citations] All cross-artifact citations and traceability mappings resolved cleanly.');
}

main();
