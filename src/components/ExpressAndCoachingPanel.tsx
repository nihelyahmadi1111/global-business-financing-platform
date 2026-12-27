import React, { useState } from 'react';
import { BookOpen, CheckCircle2, FileSpreadsheet, HelpCircle, ShieldCheck, Sparkles, X, Zap } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext.tsx';
import { useWorkspace } from '../context/WorkspaceContext.tsx';
import { evaluateExpressDiagnostic, type ExpressDiagnosticEvaluation } from '../services/accountingImportEngine.ts';
import { getInlineMicroCoachingLesson } from '../services/passportAndLifecycleEngine.ts';
import { isValidCurrencyCode } from '../utils/currencies.ts';

interface ExpressAndCoachingPanelProps {
  companyId: string;
  fiscalYear: number;
  currency: string;
  onSaved?: () => void;
}

export const ExpressAndCoachingPanel: React.FC<ExpressAndCoachingPanelProps> = ({
  companyId,
  fiscalYear,
  currency,
  onSaved,
}) => {
  const { lang, tr } = useLanguage();
  const { apiRequest, toast } = useWorkspace();

  const [modeOpen, setModeOpen] = useState<'none' | 'express' | 'fec' | 'passport'>('none');
  const [coachingKey, setCoachingKey] = useState<
    'missing_cfads' | 'dscr_below_1' | 'unbalanced_bilan' | 'negative_equity' | null
  >(null);

  // 6-Number Express State
  const [revenue, setRevenue] = useState('2400000');
  const [ebitda, setEbitda] = useState('360000');
  const [cfads, setCfads] = useState('270000');
  const [cash, setCash] = useState('180000');
  const [equity, setEquity] = useState('600000');
  const [finDebt, setFinDebt] = useState('450000');
  const [debtService, setDebtService] = useState('150000');
  const [savingExpress, setSavingExpress] = useState(false);
  const [expressEval, setExpressEval] = useState<ExpressDiagnosticEvaluation | null>(null);

  // FEC / Trial-Balance Import State
  const [importFormat, setImportFormat] = useState<'fec' | 'bexio_csv' | 'standard_csv'>('fec');
  const [rawAccountingText, setRawAccountingText] = useState('');
  const [importingFec, setImportingFec] = useState(false);

  // Financial Passport & Credit Memo State
  const [passportPreview, setPassportPreview] = useState<{
    passportId: string;
    title: string;
    summaryText: string;
    integrityHash: string;
  } | null>(null);
  const [magicDomain, setMagicDomain] = useState('cantonalbank.ch');
  const [issuedMagicToken, setIssuedMagicToken] = useState<string | null>(null);

  const hasCurrency = isValidCurrencyCode(currency);
  const toNum = (v: string): number | null => {
    const t = v.trim();
    if (!t) return null;
    const n = Number(t);
    return Number.isFinite(n) ? n : null;
  };

  const liveEval = hasCurrency
    ? evaluateExpressDiagnostic({
        currency,
        revenue: toNum(revenue),
        ebitda: toNum(ebitda),
        cfads: toNum(cfads),
        cashAndEquivalents: toNum(cash),
        totalEquity: toNum(equity),
        totalFinancialDebt: toNum(finDebt),
        annualDebtService: toNum(debtService),
      })
    : null;

  const handleSaveExpress = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!hasCurrency) {
      toast(tr('Select an explicit ISO 4217 currency first.', 'Sélectionnez d’abord une devise ISO 4217.'), 'error');
      return;
    }
    setSavingExpress(true);
    try {
      const res = await apiRequest<{ evaluation: ExpressDiagnosticEvaluation }>('/api/diagnostics/express', {
        method: 'POST',
        body: JSON.stringify({
          companyId,
          fiscalYear,
          currency,
          revenue: toNum(revenue),
          ebitda: toNum(ebitda),
          cfads: toNum(cfads),
          cashAndEquivalents: toNum(cash),
          totalEquity: toNum(equity),
          totalFinancialDebt: toNum(finDebt),
          annualDebtService: toNum(debtService),
          promoteToStatutory: true,
        }),
      });
      setExpressEval(res.evaluation);
      toast(
        tr(
          '6-Number Express Diagnostic saved & promoted to Statutory Draft (Borrower-Attested).',
          'Diagnostic Express (6 chiffres) enregistré et promu en brouillon statutaire (Attesté Entreprise).'
        ),
        'success'
      );
      onSaved?.();
    } catch {
      // handled
    } finally {
      setSavingExpress(false);
    }
  };

  const handleImportFec = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!hasCurrency || !rawAccountingText.trim()) {
      toast(
        tr('Select a currency and paste/load FEC or CSV rows first.', 'Sélectionnez une devise et collez vos lignes FEC ou CSV.'),
        'error'
      );
      return;
    }
    setImportingFec(true);
    try {
      const res = await apiRequest<{ unmappedAccounts: { accountCode: string }[] }>(
        '/api/diagnostics/import-accounting',
        {
          method: 'POST',
          body: JSON.stringify({
            companyId,
            fiscalYear,
            selectedCurrency: currency,
            format: importFormat,
            rawText: rawAccountingText,
          }),
        }
      );
      toast(
        tr(
          `Accounting trial balance imported (${res.unmappedAccounts.length} unmapped account(s) flagged).`,
          `Balance comptable importée (${res.unmappedAccounts.length} compte(s) non mappé(s) signalé(s)).`
        ),
        'success'
      );
      onSaved?.();
    } catch {
      // handled
    } finally {
      setImportingFec(false);
    }
  };

  const handleGeneratePassportAndMemo = async () => {
    try {
      const passRes = await apiRequest<{ passport: { id: string } }>('/api/passports', {
        method: 'POST',
        body: JSON.stringify({ companyId }),
      });
      const memoRes = await apiRequest<{ memo: { title: string; summaryText: string; integrityHash: string } }>(
        `/api/passports/${passRes.passport.id}/credit-memo?lang=${lang}`
      );
      setPassportPreview({
        passportId: passRes.passport.id,
        ...memoRes.memo,
      });
      toast(
        tr('Portable Financial Passport & Credit Memorandum generated.', 'Passeport financier portable & Mémorandum générés.'),
        'success'
      );
    } catch {
      // handled
    }
  };

  const handleIssueMagicLink = async (passportId: string) => {
    try {
      const res = await apiRequest<{ magicLink: { token: string; allowedDomain: string } }>(
        `/api/passports/${passportId}/magic-links`,
        {
          method: 'POST',
          body: JSON.stringify({ allowedDomain: magicDomain, expiresInDays: 7 }),
        }
      );
      setIssuedMagicToken(res.magicLink.token);
      toast(
        tr(
          `Banker verification link scoped to @${res.magicLink.allowedDomain} generated (teaser-only until AccessGrant).`,
          `Lien banquier restreint à @${res.magicLink.allowedDomain} généré (aperçu anonymisé avant AccessGrant).`
        ),
        'success'
      );
    } catch {
      // handled
    }
  };

  const activeLesson = coachingKey ? getInlineMicroCoachingLesson(coachingKey, lang) : null;

  return (
    <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <Zap className="w-4 h-4 text-[#A07F4F]" />
          <span className="text-xs font-semibold text-[#10233F]">
            {tr(
              'Fast-Track Readiness (< 2 Min Express · FEC/CSV Import · Portable Financial Passport)',
              'Accélérateurs de préparation (< 2 min Express · Import FEC/CSV · Passeport Financier Portable)'
            )}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setModeOpen((m) => (m === 'express' ? 'none' : 'express'))}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg border transition-colors ${
              modeOpen === 'express'
                ? 'bg-[#10233F] text-white border-[#10233F]'
                : 'bg-[#FAF8F3] text-[#10233F] border-[#E4DED2] hover:border-[#10233F]'
            }`}
          >
            <Sparkles className="w-3.5 h-3.5 text-[#A07F4F]" />
            <span>{tr('6-Number Express Mode', 'Mode Express (6 chiffres)')}</span>
          </button>

          <button
            type="button"
            onClick={() => setModeOpen((m) => (m === 'fec' ? 'none' : 'fec'))}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors ${
              modeOpen === 'fec'
                ? 'bg-[#10233F] text-white border-[#10233F]'
                : 'bg-white text-[#10233F] border-slate-200 hover:bg-slate-50'
            }`}
          >
            <FileSpreadsheet className="w-3.5 h-3.5" />
            <span>{tr('Import FEC / Bexio CSV', 'Importer FEC / CSV Bexio')}</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setModeOpen('passport');
              handleGeneratePassportAndMemo();
            }}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#10233F] bg-white border border-slate-200 rounded-lg hover:bg-slate-50"
          >
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-700" />
            <span>{tr('Financial Passport & Credit Memo', 'Passeport & Mémorandum Crédit')}</span>
          </button>

          <button
            type="button"
            onClick={() => setCoachingKey((k) => (k ? null : 'missing_cfads'))}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-[#9C7A3E] hover:text-[#10233F]"
          >
            <HelpCircle className="w-3.5 h-3.5" />
            <span>{tr('Why CFADS (not EBITDA)?', 'Pourquoi le CFADS (et non l’EBITDA) ?')}</span>
          </button>
        </div>
      </div>

      {/* Inline Micro-Coaching Drawer (US-50) */}
      {activeLesson && (
        <div
          role="region"
          aria-label={activeLesson.title}
          className="p-4 rounded-xl bg-[#FAF8F3] border border-[#D6B178] text-xs space-y-2"
        >
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-1.5 font-semibold text-[#10233F]">
              <BookOpen className="w-4 h-4 text-[#9C7A3E]" />
              <span>{activeLesson.title}</span>
            </div>
            <button
              type="button"
              onClick={() => setCoachingKey(null)}
              aria-label={tr('Close coaching explanation', 'Fermer l’explication')}
              className="text-slate-500 hover:text-[#10233F]"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
          <p className="text-slate-700 leading-relaxed">{activeLesson.body}</p>
          <div className="font-mono text-[11px] text-[#10233F] bg-white border border-[#E4DED2] rounded px-2.5 py-1.5">
            {activeLesson.formula}
          </div>
          <div className="flex flex-wrap gap-2 pt-1">
            {(
              [
                ['missing_cfads', tr('CFADS vs EBITDA', 'CFADS vs EBITDA')],
                ['unbalanced_bilan', tr('Balance Sheet Equilibrium', 'Équilibre du Bilan')],
                ['dscr_below_1', tr('DSCR < 1.00x Remedies', 'Renforcer un DSCR < 1,00x')],
                ['negative_equity', tr('Negative Equity', 'Fonds propres négatifs')],
              ] as const
            ).map(([k, lbl]) => (
              <button
                key={k}
                type="button"
                onClick={() => setCoachingKey(k)}
                className={`px-2 py-1 rounded text-[11px] font-medium border ${
                  coachingKey === k
                    ? 'bg-[#10233F] text-white border-[#10233F]'
                    : 'bg-white text-slate-700 border-slate-200'
                }`}
              >
                {lbl}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* 6-Number Express Diagnostic Form (US-44) */}
      {modeOpen === 'express' && (
        <form onSubmit={handleSaveExpress} className="pt-3 border-t border-slate-100 space-y-3">
          <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2.5 text-xs">
            {[
              { id: 'exp-rev', label: tr('Revenue', 'Chiffre d’affaires'), val: revenue, set: setRevenue },
              { id: 'exp-ebitda', label: 'EBITDA', val: ebitda, set: setEbitda },
              { id: 'exp-cfads', label: tr('CFADS (Strict)', 'CFADS (Strict)'), val: cfads, set: setCfads },
              { id: 'exp-cash', label: tr('Cash', 'Trésorerie'), val: cash, set: setCash },
              { id: 'exp-eq', label: tr('Total Equity', 'Fonds propres'), val: equity, set: setEquity },
              { id: 'exp-debt', label: tr('Financial Debt', 'Dette financière'), val: finDebt, set: setFinDebt },
              { id: 'exp-ds', label: tr('Annual Debt Service', 'Service dette annuel'), val: debtService, set: setDebtService },
            ].map((f) => (
              <div key={f.id}>
                <label htmlFor={f.id} className="block text-[11px] font-medium text-slate-600 mb-1">
                  {f.label} {hasCurrency ? `(${currency})` : ''}
                </label>
                <input
                  id={f.id}
                  name={f.id}
                  type="number"
                  value={f.val}
                  onChange={(e) => f.set(e.target.value)}
                  className="w-full px-2.5 py-1.5 text-xs font-mono border border-slate-300 rounded-lg"
                />
              </div>
            ))}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 bg-[#F6F8FB] border border-slate-200 rounded-xl px-4 py-2.5 text-xs">
            <div className="flex flex-wrap items-center gap-4 font-mono">
              <span>
                DSCR:{' '}
                <strong className="text-[#10233F]">
                  {liveEval?.dscr !== null && liveEval?.dscr !== undefined ? `${liveEval.dscr.toFixed(2)}x` : 'N/A (Missing CFADS)'}
                </strong>
              </span>
              <span>
                Debt/Equity:{' '}
                <strong className="text-[#10233F]">
                  {liveEval?.debtToEquity !== null && liveEval?.debtToEquity !== undefined ? `${liveEval.debtToEquity.toFixed(2)}x` : 'N/A'}
                </strong>
              </span>
              <span>
                EBITDA %:{' '}
                <strong className="text-[#10233F]">
                  {liveEval?.ebitdaMarginPct !== null && liveEval?.ebitdaMarginPct !== undefined ? `${liveEval.ebitdaMarginPct}%` : 'N/A'}
                </strong>
              </span>
              {expressEval && (
                <span className="inline-flex items-center gap-1 text-emerald-700 font-sans font-semibold">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  {tr('Borrower-Attested Express Saved', 'Express Attesté Entreprise enregistré')}
                </span>
              )}
            </div>
            <button
              type="submit"
              disabled={savingExpress || !hasCurrency}
              className="px-4 py-1.5 text-xs font-semibold text-white bg-[#10233F] rounded-lg hover:bg-[#183256] disabled:opacity-50"
            >
              {savingExpress
                ? tr('Saving...', 'Enregistrement...')
                : tr('Save & Promote to 47-Field Draft', 'Enregistrer & Promouvoir (47 lignes)')}
            </button>
          </div>
        </form>
      )}

      {/* French FEC / Bexio CSV Import (US-34) */}
      {modeOpen === 'fec' && (
        <form onSubmit={handleImportFec} className="pt-3 border-t border-slate-100 space-y-3 text-xs">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <label htmlFor="fec-format-select" className="font-semibold text-[#10233F]">
              {tr('Standardized Accounting Trial-Balance Import', 'Import Balance Comptable Standardisée (FEC / Bexio / CSV)')}
            </label>
            <div className="flex items-center gap-2">
              <select
                id="fec-format-select"
                name="importFormat"
                value={importFormat}
                onChange={(e) => setImportFormat(e.target.value as 'fec' | 'bexio_csv' | 'standard_csv')}
                className="px-2.5 py-1 text-xs border border-slate-300 rounded-lg bg-white"
              >
                <option value="fec">{tr('French FEC (PCG Pipe/Tab)', 'FEC France (Plan Comptable Général)')}</option>
                <option value="bexio_csv">{tr('Swiss Bexio / Abacus CSV', 'CSV Bexio / Abacus Suisse')}</option>
                <option value="standard_csv">{tr('QuickBooks / Xero Standard CSV', 'CSV Standard QuickBooks / Xero')}</option>
              </select>
              <button
                type="button"
                onClick={() =>
                  setRawAccountingText(
                    [
                      `# Currency: ${hasCurrency ? currency : 'EUR'}`,
                      'CompteNum|CompteLib|Debit|Credit',
                      '215000|Installations techniques|600000|0',
                      '310000|Stocks|150000|0',
                      '411000|Clients|250000|0',
                      '512000|Banque|200000|0',
                      '101000|Capital social|0|500000',
                      '106000|Reserves|0|100000',
                      '120000|Resultat net|0|120000',
                      '164000|Emprunts bancaires|0|300000',
                      '401000|Fournisseurs|0|180000',
                      '701000|Chiffre affaires|0|2200000',
                      '601000|Achats|900000|0',
                      '615000|Charges externes|300000|0',
                      '641000|Salaires|600000|0',
                    ].join('\n')
                  )
                }
                className="px-2.5 py-1 text-[11px] font-medium text-[#10233F] border border-slate-200 rounded hover:bg-slate-50"
              >
                {tr('Load sample balanced FEC', 'Charger un exemple FEC équilibré')}
              </button>
            </div>
          </div>
          <label htmlFor="fec-raw-textarea" className="sr-only">
            {tr('Accounting trial balance rows', 'Lignes de balance comptable')}
          </label>
          <textarea
            id="fec-raw-textarea"
            name="rawAccountingText"
            rows={4}
            value={rawAccountingText}
            onChange={(e) => setRawAccountingText(e.target.value)}
            placeholder="CompteNum|CompteLib|Debit|Credit"
            className="w-full px-3 py-2 font-mono text-[11px] border border-slate-300 rounded-lg"
          />
          <div className="flex justify-end">
            <button
              type="submit"
              disabled={importingFec || !hasCurrency}
              className="px-4 py-1.5 text-xs font-semibold text-white bg-[#10233F] rounded-lg hover:bg-[#183256] disabled:opacity-50"
            >
              {importingFec ? tr('Importing...', 'Importation...') : tr('Import & Reconcile (Borrower-Attested)', 'Importer & Rapprocher')}
            </button>
          </div>
        </form>
      )}

      {/* Portable Financial Passport & Credit Memo Panel (US-40, US-41) */}
      {modeOpen === 'passport' && passportPreview && (
        <div className="pt-3 border-t border-slate-100 space-y-3 text-xs">
          <div className="p-3.5 rounded-xl bg-[#F6F8FB] border border-slate-200 space-y-1.5">
            <div className="font-semibold text-[#10233F]">{passportPreview.title}</div>
            <p className="text-slate-700">{passportPreview.summaryText}</p>
            <div className="font-mono text-[11px] text-slate-500">
              SHA-256: {passportPreview.integrityHash}
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <label htmlFor="magic-bank-domain" className="text-slate-600 font-medium">
              {tr('Authorized Bank Domain (Expiring Teaser Magic Link):', 'Domaine bancaire autorisé (lien aperçu temporaire) :')}
            </label>
            <input
              id="magic-bank-domain"
              name="allowedDomain"
              type="text"
              value={magicDomain}
              onChange={(e) => setMagicDomain(e.target.value)}
              placeholder="cantonalbank.ch"
              className="px-2.5 py-1 text-xs font-mono border border-slate-300 rounded-lg"
            />
            <button
              type="button"
              onClick={() => handleIssueMagicLink(passportPreview.passportId)}
              className="px-3 py-1.5 text-xs font-semibold text-white bg-[#10233F] rounded-lg"
            >
              {tr('Issue 7-Day Banker Verification Link', 'Générer lien banquier (7 jours)')}
            </button>
            {issuedMagicToken && (
              <span className="font-mono text-[11px] text-emerald-700">
                Token: {issuedMagicToken.slice(0, 16)}… ({tr('Teaser-only before AccessGrant', 'Aperçu seul avant AccessGrant')})
              </span>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
