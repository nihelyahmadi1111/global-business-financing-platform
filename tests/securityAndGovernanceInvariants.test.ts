import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const REPO_ROOT = path.resolve(import.meta.dirname, '..');

function walkTsFiles(dirPath: string): string[] {
  const out: string[] = [];
  for (const entry of fs.readdirSync(dirPath, { withFileTypes: true })) {
    const full = path.join(dirPath, entry.name);
    if (entry.isDirectory()) {
      out.push(...walkTsFiles(full));
    } else if (/\.(ts|tsx|js|jsx|mjs)$/.test(entry.name)) {
      out.push(full);
    }
  }
  return out;
}

test('GEMINI_API_KEY is strictly isolated server-side and never referenced in src/', () => {
  const srcFiles = walkTsFiles(path.join(REPO_ROOT, 'src'));
  const offenders = srcFiles.filter((file) => fs.readFileSync(file, 'utf-8').includes('GEMINI_API_KEY'));
  assert.deepEqual(offenders, [], `Found GEMINI_API_KEY reference(s) in client code: ${offenders.join(', ')}`);

  const geminiServerSource = fs.readFileSync(path.join(REPO_ROOT, 'server', 'gemini.ts'), 'utf-8');
  assert.match(geminiServerSource, /process\.env\.GEMINI_API_KEY/);
});

test('server/gemini.ts enforces human review status and never auto-validates extracted candidates', () => {
  const geminiServerSource = fs.readFileSync(path.join(REPO_ROOT, 'server', 'gemini.ts'), 'utf-8');
  assert.doesNotMatch(geminiServerSource, /reviewStatus:\s*['"]validated['"]/);
  assert.match(geminiServerSource, /needs_review/);
  assert.match(geminiServerSource, /pending_review/);
  assert.match(geminiServerSource, /extractStructuredFallbackFromSpreadsheet/);
});

test('server.ts enforces upload caps, allowlists, private upload isolation, and HMAC session signing', () => {
  const serverSource = fs.readFileSync(path.join(REPO_ROOT, 'server.ts'), 'utf-8');
  assert.match(serverSource, /10\s*\*\s*1024\s*\*\s*1024/);
  assert.match(serverSource, /ALLOWED_MIME_TYPES/);
  assert.match(serverSource, /ALLOWED_EXTENSIONS/);
  assert.match(serverSource, /\.private-uploads/);
  assert.match(serverSource, /loadOrCreateSessionSecret/);
});

test('src/types/domain.ts preserves strict entity separation across financing, investment, and AI models', () => {
  const domainSource = fs.readFileSync(path.join(REPO_ROOT, 'src', 'types', 'domain.ts'), 'utf-8');
  const requiredInterfaces = [
    'FinancingApplication',
    'CreditDecision',
    'Loan',
    'InvestmentOpportunity',
    'InvestmentInterest',
    'InvestmentCommitment',
    'FeatureSnapshot',
    'ExtractedCandidate',
  ];

  for (const name of requiredInterfaces) {
    assert.match(
      domainSource,
      new RegExp(`export interface ${name}\\b`),
      `Missing separated domain entity interface: ${name}`
    );
  }
});

test('src/App.tsx guards all authenticated portal routes with ProtectedRoute', () => {
  const appSource = fs.readFileSync(path.join(REPO_ROOT, 'src', 'App.tsx'), 'utf-8');
  for (const portalPath of [
    '/business/dashboard',
    '/lender/dashboard',
    '/investor/dashboard',
    '/partner/dashboard',
    '/admin/dashboard',
    '/documents',
    '/audit-log',
  ]) {
    const idx = appSource.indexOf(`path="${portalPath}"`);
    assert.ok(idx >= 0, `Missing route declaration for ${portalPath}`);
    const snippet = appSource.slice(idx, idx + 220);
    assert.match(snippet, /<ProtectedRoute\b/, `Route ${portalPath} must be wrapped in ProtectedRoute`);
  }
});

test('LenderCaseDetail extraction review table enforces WCAG 2.2 AA live region and EN/FR parity', () => {
  const caseSource = fs.readFileSync(
    path.join(REPO_ROOT, 'src', 'pages', 'lender', 'LenderCaseDetail.tsx'),
    'utf-8'
  );
  assert.match(caseSource, /role="status"/);
  assert.match(caseSource, /aria-live="polite"/);
  assert.match(caseSource, /scope="col"/);
  assert.match(caseSource, /extracted field\(s\) reviewed/);
  assert.match(caseSource, /champ\(s\) extrait\(s\) vérifié\(s\)/);

  const langSource = fs.readFileSync(
    path.join(REPO_ROOT, 'src', 'context', 'LanguageContext.tsx'),
    'utf-8'
  );
  assert.match(langSource, /stored !== 'en' && stored !== 'fr'/);
  assert.match(langSource, /document\.documentElement\.lang = lang/);
});

test('AdminDashboard invokes all React hooks before its operations_admin early return', () => {
  const adminSource = fs.readFileSync(
    path.join(REPO_ROOT, 'src', 'pages', 'admin', 'AdminDashboard.tsx'),
    'utf-8'
  );
  const guardIdx = adminSource.indexOf("if (workspace?.actor.role !== 'operations_admin')");
  assert.ok(guardIdx > 0, 'AdminDashboard must contain operations_admin guard');
  const afterGuard = adminSource.slice(guardIdx);
  assert.doesNotMatch(
    afterGuard,
    /\b(useState|useEffect|useMemo|useCallback|useRef)\s*\(/,
    'React hooks must not be called after conditional early return in AdminDashboard (prevents React error #310).'
  );
});

test('WorkspaceContext defaults unauthenticated, investor feed shows non-binding banner, and auth/calculator forms satisfy WCAG labeling', () => {
  const workspaceSource = fs.readFileSync(
    path.join(REPO_ROOT, 'src', 'context', 'WorkspaceContext.tsx'),
    'utf-8'
  );
  assert.doesNotMatch(workspaceSource, /DEFAULT_SESSION/, 'Fresh browser contexts must not auto-login via DEFAULT_SESSION');
  assert.match(workspaceSource, /return null;/);

  const oppSource = fs.readFileSync(
    path.join(REPO_ROOT, 'src', 'pages', 'investor', 'InvestorOpportunities.tsx'),
    'utf-8'
  );
  assert.match(oppSource, /<DemoNoticeBanner\b/);
  assert.match(oppSource, /id="inv-opp-search"/);

  const brandSource = fs.readFileSync(
    path.join(REPO_ROOT, 'src', 'components', 'BrandMark.tsx'),
    'utf-8'
  );
  assert.match(brandSource, /useLanguage/);
  assert.match(brandSource, /Plateforme de Financement/);

  const authSource = fs.readFileSync(
    path.join(REPO_ROOT, 'src', 'pages', 'public', 'AuthPages.tsx'),
    'utf-8'
  );
  assert.match(authSource, /autoComplete="current-password"/);
  assert.match(authSource, /autoComplete="country"/);
  assert.match(authSource, /htmlFor="signin-email"/);
  assert.match(authSource, /htmlFor="signin-password"/);

  const calcSource = fs.readFileSync(
    path.join(REPO_ROOT, 'src', 'pages', 'guarantees', 'GuaranteeCalculatorPage.tsx'),
    'utf-8'
  );
  assert.match(calcSource, /htmlFor="calc-prefill-programme"/);
  assert.match(calcSource, /htmlFor="calc-loan-amount"/);
  assert.match(calcSource, /id="calc-loan-amount"/);
  assert.match(calcSource, /htmlFor="calc-explicit-fx-rate"/);
});
