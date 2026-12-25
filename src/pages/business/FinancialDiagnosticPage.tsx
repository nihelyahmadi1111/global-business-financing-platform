import React, { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowRight,
  BarChart3,
  CheckCircle2,
  Copy,
  FileSpreadsheet,
  HelpCircle,
  Plus,
  Save,
  Upload,
} from 'lucide-react';
import {
  CurrencyRequiredBanner,
  CurrencySelector,
  CurrencySwitchConfirmPanel,
} from '../../components/CurrencySelector.tsx';
import { ExpressAndCoachingPanel } from '../../components/ExpressAndCoachingPanel.tsx';
import { PortalLayout } from '../../components/LayoutShell.tsx';
import { DashboardGuideCard } from '../../components/guide/DashboardGuideCard.tsx';
import { StatusText } from '../../components/UiPrimitives.tsx';
import { useLanguage } from '../../context/LanguageContext.tsx';
import { useWorkspace } from '../../context/WorkspaceContext.tsx';
import {
  computeFinancialYearSummary,
  generateTraceableInterpretations,
  type DiagnosticIndicator,
} from '../../services/diagnosticEngine.ts';
import type { ExtractedCandidate, FinancialYearRecord } from '../../types/domain.ts';
import { getDefaultCurrencyForCountry } from '../../data/countryConfig.ts';
import { ALL_PLATFORM_CURRENCIES, isValidCurrencyCode } from '../../utils/currencies.ts';
import { formatMoney } from '../../utils/localization.ts';

type DiagnosticStep = 'bilan' | 'income' | 'cashflow' | 'analysis';
type AnalysisCategory = 'all' | 'liquidity' | 'solvency' | 'profitability' | 'cashflow_ops';

const PRESET_YEARS = [2023, 2024, 2025, 2026];

function createEmptyFinancialYear(
  companyId: string,
  year: number,
  currency: string,
  headcount: number | null
): FinancialYearRecord {
  return {
    id: `fy-${companyId}-${year}`,
    companyId,
    fiscalYear: year,
    label: `FY ${year}`,
    currency,
    accountingStandard: 'National GAAP / IFRS (Demo)',
    validationStatus: 'unverified',
    source: 'Direct manual entry',
    intangibleAssets: null,
    tangibleFixedAssets: null,
    financialFixedAssets: null,
    netFixedAssets: null,
    inventory: null,
    tradeReceivables: null,
    otherCurrentReceivables: null,
    otherCurrentAssets: null,
    cashAndEquivalents: null,
    shareCapital: null,
    reserves: null,
    retainedEarnings: null,
    reservesAndOtherEquity: null,
    otherEquityItems: null,
    netResult: null,
    longTermFinancialDebt: null,
    mediumTermFinancialDebt: null,
    longMediumTermDebt: null,
    otherLongTermLiabilities: null,
    shortTermBankDebt: null,
    tradePayables: null,
    operatingLiabilities: null,
    otherCurrentLiabilities: null,
    otherLiabilities: null,
    revenue: null,
    productionOrOperatingRevenue: null,
    otherOperatingIncome: null,
    purchases: null,
    externalExpenses: null,
    personnelCosts: null,
    taxesAndDuties: null,
    otherOperatingExpenses: null,
    depreciationAndProvisions: null,
    financialIncome: null,
    financialExpenses: null,
    incomeTax: null,
    cashGeneratedFromOperations: null,
    workingCapitalChanges: null,
    operatingCashFlow: null,
    equipmentAcquisitions: null,
    otherInvestments: null,
    investingCashFlow: null,
    newLoans: null,
    loanRepayments: null,
    capitalContributions: null,
    dividendsPaid: null,
    financingCashFlow: null,
    openingCashBalance: null,
    cfads: null,
    annualDebtService: null,
    employeeHeadcount: headcount,
  };
}

interface AccountingAmountInputProps {
  value: number | null | undefined;
  onChange: (val: number | null) => void;
  placeholder?: string;
  disabled?: boolean;
  ariaLabel: string;
  locale?: string;
}

const AccountingAmountInput: React.FC<AccountingAmountInputProps> = ({
  value,
  onChange,
  placeholder = 'Unknown',
  disabled = false,
  ariaLabel,
  locale = 'en-US',
}) => {
  const [focused, setFocused] = useState(false);
  const [rawText, setRawText] = useState(value !== null && value !== undefined ? String(value) : '');

  useEffect(() => {
    if (!focused) {
      setRawText(value !== null && value !== undefined ? String(value) : '');
    }
  }, [value, focused]);

  const formattedDisplay =
    value !== null && value !== undefined ? value.toLocaleString(locale) : '';

  return (
    <input
      type="text"
      inputMode="decimal"
      aria-label={ariaLabel}
      disabled={disabled}
      value={focused ? rawText : formattedDisplay}
      placeholder={placeholder}
      onFocus={() => {
        setFocused(true);
        setRawText(value !== null && value !== undefined ? String(value) : '');
      }}
      onChange={(e) => {
        const txt = e.target.value.replace(/[\s,']/g, '');
        if (txt === '' || txt === '-') {
          setRawText(txt);
          if (txt === '') onChange(null);
          return;
        }
        const parsed = Number(txt);
        if (!Number.isNaN(parsed)) {
          setRawText(txt);
          onChange(parsed);
        }
      }}
      onBlur={() => {
        setFocused(false);
        const trimmed = rawText.trim();
        if (trimmed === '' || trimmed === '-') {
          onChange(null);
        } else {
          const parsed = Number(trimmed);
          onChange(Number.isNaN(parsed) ? null : parsed);
        }
      }}
      className="w-40 sm:w-44 px-3 py-1.5 text-right text-sm font-mono tabular-nums border border-slate-200 rounded-lg bg-white text-[#10233F] focus:outline-none focus:border-[#10233F] disabled:bg-slate-50 disabled:text-slate-500"
    />
  );
};

interface StatementRowDef {
  key: keyof FinancialYearRecord;
  label: string;
  explanation: string;
  required?: 'Mandatory' | 'Optional';
  example?: string;
}

export const FinancialDiagnosticPage: React.FC = () => {
  const { workspace, activeUser, apiRequest, uploadDocument, toast } = useWorkspace();
  const { lang, tr } = useLanguage();
  const [searchParams] = useSearchParams();
  const isPartner = workspace?.actor.accountType === 'partner';
  const portalType = isPartner ? 'partner' : 'business';
  const inputLocale = lang === 'fr' ? 'fr-FR' : 'en-US';

  const modeParam = searchParams.get('mode');
  const stepParam = searchParams.get('step') as DiagnosticStep | null;
  const statementIdParam = searchParams.get('statementId');
  const yearParam = searchParams.get('year');
  const companyIdParam = searchParams.get('companyId');

  const companies = workspace?.companies ?? [];
  const [selectedCompanyId, setSelectedCompanyId] = useState<string>(companyIdParam || '');
  const [selectedYear, setSelectedYear] = useState<number>(2025);
  const [activeStep, setActiveStep] = useState<DiagnosticStep>(
    stepParam && ['bilan', 'income', 'cashflow', 'analysis'].includes(stepParam)
      ? stepParam
      : 'bilan'
  );
  const [analysisCategory, setAnalysisCategory] = useState<AnalysisCategory>('all');
  const [draft, setDraft] = useState<FinancialYearRecord | null>(null);
  const [dirty, setDirty] = useState(false);
  const [saving, setSaving] = useState(false);
  const [openHelpKey, setOpenHelpKey] = useState<string | null>(null);

  // Add custom year modal / inline bar
  const [addingYearOpen, setAddingYearOpen] = useState(false);
  const [customYearInput, setCustomYearInput] = useState<number>(2027);

  // Entry method drawer: Upload / Import prior year
  const [entryModal, setEntryModal] = useState<'none' | 'upload' | 'import'>(
    modeParam === 'upload' ? 'upload' : 'none'
  );
  const [uploadFile, setUploadFile] = useState<File | null>(null);
  const [uploadingDoc, setUploadingDoc] = useState(false);
  const [aiConsent, setAiConsent] = useState(true);
  const [extractedCandidates, setExtractedCandidates] = useState<
    Array<{ id: string; fieldKey: string; label: string; value: string; currency: string; sourceLocation: string; confidence: number }>
  >([]);
  const [extractionNote, setExtractionNote] = useState<string>('');
  const [importSourceYear, setImportSourceYear] = useState<number>(2025);
  const [pendingCurrencySwitch, setPendingCurrencySwitch] = useState<string | null>(null);

  useEffect(() => {
    if (companyIdParam && companies.some((c) => c.id === companyIdParam)) {
      setSelectedCompanyId(companyIdParam);
    } else if (!selectedCompanyId && companies.length > 0) {
      setSelectedCompanyId(companies[0].id);
    }
  }, [companies, selectedCompanyId, companyIdParam]);

  useEffect(() => {
    if (statementIdParam && workspace?.financialYears) {
      const targetFy = workspace.financialYears.find((f) => f.id === statementIdParam);
      if (targetFy) {
        setSelectedCompanyId(targetFy.companyId);
        setSelectedYear(targetFy.fiscalYear);
      }
    } else if (yearParam) {
      const parsedYear = Number(yearParam);
      if (Number.isFinite(parsedYear) && parsedYear >= 1990 && parsedYear <= 2100) {
        setSelectedYear(parsedYear);
      }
    }
    if (stepParam && ['bilan', 'income', 'cashflow', 'analysis'].includes(stepParam)) {
      setActiveStep(stepParam);
    }
    if (modeParam === 'upload') {
      setEntryModal('upload');
    } else if (modeParam === 'manual') {
      setEntryModal('none');
      if (!stepParam) setActiveStep('bilan');
    }
  }, [statementIdParam, yearParam, stepParam, modeParam, workspace?.financialYears]);

  const activeCompany = companies.find((c) => c.id === selectedCompanyId) || companies[0];

  const companyYears = useMemo(
    () =>
      (workspace?.financialYears ?? [])
        .filter((f) => f.companyId === activeCompany?.id)
        .sort((a, b) => a.fiscalYear - b.fiscalYear),
    [workspace?.financialYears, activeCompany?.id]
  );

  // Combine 2023..2026 preset buttons with any custom years already entered
  const selectableYears = useMemo(() => {
    const set = new Set<number>(PRESET_YEARS);
    companyYears.forEach((y) => set.add(y.fiscalYear));
    return Array.from(set).sort((a, b) => a - b);
  }, [companyYears]);

  const storedForSelectedYear = useMemo(
    () => companyYears.find((y) => y.fiscalYear === selectedYear) || null,
    [companyYears, selectedYear]
  );

  const priorYearRecord = useMemo(
    () => companyYears.find((y) => y.fiscalYear === selectedYear - 1) || null,
    [companyYears, selectedYear]
  );

  const priorYearSummary = useMemo(
    () => (priorYearRecord ? computeFinancialYearSummary(priorYearRecord) : null),
    [priorYearRecord]
  );

  // Sync working draft whenever company or selectedYear changes
  useEffect(() => {
    if (!activeCompany) {
      setDraft(null);
      return;
    }
    if (storedForSelectedYear) {
      setDraft({
        ...storedForSelectedYear,
        otherCurrentLiabilities:
          storedForSelectedYear.otherCurrentLiabilities ?? storedForSelectedYear.otherLiabilities ?? null,
      });
    } else {
      setDraft(null);
    }
    setDirty(false);
  }, [activeCompany?.id, selectedYear, storedForSelectedYear?.id, storedForSelectedYear?.validationStatus]);

  const workingSummary = useMemo(
    () => (draft ? computeFinancialYearSummary(draft) : null),
    [draft]
  );

  // Multi-year summaries for Analysis Charts & Comparisons
  const allSummaries = useMemo(() => {
    const merged = [...companyYears];
    if (draft) {
      const idx = merged.findIndex((m) => m.fiscalYear === draft.fiscalYear);
      if (idx >= 0) merged[idx] = draft;
      else merged.push(draft);
    }
    return merged
      .sort((a, b) => a.fiscalYear - b.fiscalYear)
      .map((record) => ({ record, summary: computeFinancialYearSummary(record) }));
  }, [companyYears, draft]);

  const interpretations = useMemo(
    () => generateTraceableInterpretations(allSummaries.map((s) => s.summary)),
    [allSummaries]
  );

  const fyLabel = (yr: number | string) => tr(`FY ${yr}`, `Ex. ${yr}`);

  const startManualDraftForYear = (yr: number) => {
    if (!activeCompany) return;
    const defaultCur =
      activeCompany.preferredCurrency ||
      getDefaultCurrencyForCountry(activeCompany.jurisdictionCode || activeCompany.country) ||
      'EUR';
    setDraft(
      createEmptyFinancialYear(
        activeCompany.id,
        yr,
        defaultCur,
        activeCompany.employeeCount || null
      )
    );
    setPendingCurrencySwitch(null);
    setDirty(true);
    setActiveStep('bilan');
  };

  const handleConfirmImportYear = () => {
    if (!activeCompany) return;
    const sourceRec = companyYears.find((y) => y.fiscalYear === importSourceYear);
    if (!sourceRec) {
      toast(tr('Selected source financial year has no data.', 'L’exercice source sélectionné ne contient aucune donnée.'), 'error');
      return;
    }
    setDraft({
      ...sourceRec,
      id: `fy-${activeCompany.id}-${selectedYear}`,
      fiscalYear: selectedYear,
      label: `FY ${selectedYear}`,
      validationStatus: 'unverified',
      source: `Imported from FY ${importSourceYear} (Draft pending review)`,
    });
    setDirty(true);
    setEntryModal('none');
    setActiveStep('bilan');
    toast(
      tr(
        `Imported figures from FY ${importSourceYear} into FY ${selectedYear} draft. Review and adjust before saving.`,
        `Données importées de l’exercice ${importSourceYear} vers le brouillon ${selectedYear}. Vérifiez avant d’enregistrer.`
      ),
      'info'
    );
  };

  const handleUploadStatementExtraction = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!uploadFile || !activeCompany) {
      toast(tr('Choose a PDF, Excel, or CSV statement file first.', 'Sélectionnez d’abord un fichier PDF, Excel ou CSV.'), 'error');
      return;
    }
    if (!aiConsent) {
      toast(
        tr(
          'Please confirm consent to upload and extract candidate figures from this file.',
          'Veuillez confirmer votre consentement pour importer et extraire les données de ce fichier.'
        ),
        'error'
      );
      return;
    }
    const targetCurrency =
      (draft && isValidCurrencyCode(draft.currency) ? draft.currency : '') ||
      activeCompany.preferredCurrency ||
      getDefaultCurrencyForCountry(activeCompany.jurisdictionCode || activeCompany.country) ||
      'EUR';

    setUploadingDoc(true);
    try {
      const fd = new FormData();
      fd.append('file', uploadFile);
      fd.append('category', 'Financial');
      fd.append('reportingPeriod', `FY ${selectedYear}`);
      fd.append('currency', targetCurrency);
      const up = await uploadDocument(fd);
      const ext = await apiRequest<{
        candidates?: ExtractedCandidate[];
        document?: { extractedCandidates?: ExtractedCandidate[]; balanceSheetCheckNote?: string };
        balanceSheetCheckNote?: string;
        modelUsed?: string;
      }>(`/api/documents/${up.document.id}/extract`, {
        method: 'POST',
        body: JSON.stringify({ consentConfirmed: true }),
      });

      const list = ext.candidates ?? ext.document?.extractedCandidates ?? [];
      setExtractedCandidates(
        list.map((c) => ({
          id: c.id,
          fieldKey: c.fieldKey || 'other',
          label: c.label,
          value: c.value !== null && c.value !== undefined ? String(c.value) : '',
          currency: c.currency || targetCurrency,
          sourceLocation: c.sourceLocation || tr('Uploaded statement', 'État importé'),
          confidence: c.confidence ?? 0.5,
        }))
      );
      setExtractionNote(
        ext.balanceSheetCheckNote ||
          ext.document?.balanceSheetCheckNote ||
          tr(
            'Review and correct extracted values below before applying them to your statement.',
            'Vérifiez et corrigez les valeurs extraites ci-dessous avant de les appliquer à votre état.'
          )
      );
      toast(
        list.length > 0
          ? tr(
              `Extracted ${list.length} candidate fields into Shared Document Centre. Review and edit before applying.`,
              `${list.length} champs extraits et enregistrés dans le Centre documentaire. Vérifiez avant application.`
            )
          : tr(
              'File stored in Shared Document Centre. Enter or complete missing lines manually below.',
              'Fichier archivé dans le Centre documentaire. Complétez les lignes manquantes manuellement ci-dessous.'
            ),
        'info'
      );
    } catch {
      // handled
    } finally {
      setUploadingDoc(false);
    }
  };

  const handleApplyExtractedToDraft = () => {
    if (!activeCompany) return;
    const defaultCur =
      (draft && isValidCurrencyCode(draft.currency) ? draft.currency : '') ||
      activeCompany.preferredCurrency ||
      getDefaultCurrencyForCountry(activeCompany.jurisdictionCode || activeCompany.country) ||
      'EUR';

    const baseDraft: FinancialYearRecord =
      draft ??
      createEmptyFinancialYear(
        activeCompany.id,
        selectedYear,
        defaultCur,
        activeCompany.employeeCount || null
      );

    const next: FinancialYearRecord = {
      ...baseDraft,
      source: `Document extraction reviewed (${uploadFile?.name || 'uploaded statement'})`,
      validationStatus: 'unverified',
    };

    const allowedNumericKeys = new Set<keyof FinancialYearRecord>([
      'revenue',
      'purchases',
      'externalExpenses',
      'personnelCosts',
      'depreciationAndProvisions',
      'financialExpenses',
      'incomeTax',
      'netResult',
      'ebitdaOverride',
      'netFixedAssets',
      'inventory',
      'tradeReceivables',
      'cashAndEquivalents',
      'shareCapital',
      'longMediumTermDebt',
      'shortTermBankDebt',
      'tradePayables',
      'operatingCashFlow',
      'cfads',
      'annualDebtService',
    ]);

    let appliedCount = 0;
    for (const row of extractedCandidates) {
      const trimmed = row.value.trim();
      if (!trimmed) continue;
      const num = Number(trimmed.replace(/[,\s]/g, ''));
      if (Number.isNaN(num)) continue;
      if (allowedNumericKeys.has(row.fieldKey as keyof FinancialYearRecord)) {
        (next as unknown as Record<string, unknown>)[row.fieldKey] = num;
        appliedCount += 1;
      } else if (row.fieldKey === 'ebitda') {
        next.ebitdaOverride = num;
        appliedCount += 1;
      } else if (row.fieldKey === 'scheduledDebtService') {
        next.annualDebtService = num;
        appliedCount += 1;
      }
    }

    setDraft(next);
    setDirty(true);
    setEntryModal('none');
    setActiveStep('bilan');
    toast(
      appliedCount > 0
        ? tr(
            `Applied ${appliedCount} verified numeric figure(s) to FY ${selectedYear} draft. Review all statements before saving.`,
            `${appliedCount} chiffre(s) vérifié(s) appliqué(s) au brouillon ${selectedYear}. Relisez vos états avant d’enregistrer.`
          )
        : tr(
            'No mappable numeric fields were selected; you can continue entering figures manually.',
            'Aucun champ numérique applicable sélectionné ; vous pouvez poursuivre la saisie manuelle.'
          ),
      appliedCount > 0 ? 'success' : 'info'
    );
  };

  const hasDraftCurrency = Boolean(draft && isValidCurrencyCode(draft.currency));

  const hasDraftNumericValues = useMemo(() => {
    if (!draft) return false;
    return Object.entries(draft).some(
      ([k, v]) => k !== 'fiscalYear' && k !== 'employeeHeadcount' && typeof v === 'number'
    );
  }, [draft]);

  const handleRequestDraftCurrencyChange = (nextCurrency: string) => {
    if (!draft || nextCurrency === draft.currency) return;
    if (isValidCurrencyCode(draft.currency) && hasDraftNumericValues) {
      setPendingCurrencySwitch(nextCurrency);
      return;
    }
    setDraft({ ...draft, currency: nextCurrency });
    setDirty(true);
    setPendingCurrencySwitch(null);
  };

  const clearDraftNumericAmounts = (targetCurrency: string) => {
    if (!draft) return;
    const cleared = createEmptyFinancialYear(
      draft.companyId,
      draft.fiscalYear,
      targetCurrency,
      draft.employeeHeadcount ?? null
    );
    setDraft({
      ...cleared,
      id: draft.id,
      source: draft.source,
      accountingStandard: draft.accountingStandard,
      validationStatus: 'unverified',
    });
    setDirty(true);
  };

  const updateField = (key: keyof FinancialYearRecord, val: number | null) => {
    if (!draft) return;
    setDraft({ ...draft, [key]: val });
    setDirty(true);
  };

  const handleSaveDraft = async (
    statusOverride?: FinancialYearRecord['validationStatus'],
    nextStep?: DiagnosticStep
  ) => {
    if (!draft) return;
    if (!isValidCurrencyCode(draft.currency)) {
      toast(tr('Please select your statement currency before saving.', 'Veuillez sélectionner la devise de l’état avant d’enregistrer.'), 'error');
      return;
    }
    setSaving(true);
    const payload: FinancialYearRecord = {
      ...draft,
      validationStatus: statusOverride ?? draft.validationStatus,
    };
    try {
      await apiRequest('/api/diagnostics/financial-years', {
        method: 'PUT',
        body: JSON.stringify(payload),
      });
      setDraft(payload);
      setDirty(false);
      toast(
        tr(
          `Saved ${payload.label} (${payload.currency}) financial statements.`,
          `États financiers ${payload.label} (${payload.currency}) enregistrés.`
        ),
        'success'
      );
      if (nextStep) setActiveStep(nextStep);
    } catch {
      // handled
    } finally {
      setSaving(false);
    }
  };

  const handleAddCustomYear = () => {
    if (customYearInput < 1990 || customYearInput > 2050) {
      toast(tr('Enter a valid 4-digit financial year.', 'Saisissez un exercice à 4 chiffres valide.'), 'error');
      return;
    }
    setSelectedYear(customYearInput);
    setAddingYearOpen(false);
    if (!companyYears.some((y) => y.fiscalYear === customYearInput)) {
      startManualDraftForYear(customYearInput);
    }
  };

  // Completion progress computation across the 4 steps
  const stepStatus = useMemo(() => {
    const hasBilan = Boolean(
      workingSummary && (workingSummary.totalAssets !== null || workingSummary.totalEquityAndLiabilities !== null)
    );
    const hasIncome = Boolean(draft && (draft.revenue !== null || workingSummary?.ebitda !== null));
    const hasCashFlow = Boolean(
      workingSummary && (workingSummary.operatingCashFlowComputed !== null || draft?.cfads !== null)
    );
    const completedCount = [hasBilan, hasIncome, hasCashFlow].filter(Boolean).length;
    return {
      hasBilan,
      hasIncome,
      hasCashFlow,
      pct: Math.round((completedCount / 3) * 100),
    };
  }, [draft, workingSummary]);

  const formatCellMoney = (v: number | null | undefined, cur: string) => {
    if (!isValidCurrencyCode(cur)) return tr('Select currency', 'Choisir la devise');
    if (v === null || v === undefined) return tr('Missing', 'Manquant');
    return formatMoney(v, cur, activeUser?.preferredLocale);
  };

  const renderPriorValue = (key: keyof FinancialYearRecord) => {
    if (!priorYearRecord) return '—';
    const v = priorYearRecord[key];
    if (typeof v !== 'number') return '—';
    return formatMoney(v, priorYearRecord.currency, activeUser?.preferredLocale);
  };

  const formatExampleDisplay = (rawExample: string, key: keyof FinancialYearRecord) => {
    if (key === 'employeeHeadcount') return rawExample;
    if (!hasDraftCurrency || !draft) return `${rawExample} ${tr('(in selected currency)', '(dans la devise choisie)')}`;
    const numericMatch = rawExample.match(/^(-?[\d,]+)(.*)$/);
    if (numericMatch) {
      const num = Number(numericMatch[1].replace(/,/g, ''));
      const suffix = numericMatch[2] || '';
      if (!Number.isNaN(num)) {
        return `${formatMoney(num, draft.currency, activeUser?.preferredLocale)}${suffix}`;
      }
    }
    return `${draft.currency} ${rawExample}`;
  };

  const renderInputRow = (def: StatementRowDef) => {
    if (!draft) return null;
    const currentVal = draft[def.key] as number | null | undefined;
    const isHelpOpen = openHelpKey === String(def.key);

    return (
      <tr key={String(def.key)} className="border-b border-slate-100 hover:bg-slate-50/60">
        <td className="py-3 px-4 align-top">
          <div className="flex items-start gap-2">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-sm font-medium text-[#10233F]">{def.label}</span>
                {def.required && (
                  <span className="text-[11px] text-slate-400">
                    {def.required === 'Mandatory' ? tr('Mandatory', 'Obligatoire') : tr('Optional', 'Optionnel')}
                  </span>
                )}
              </div>
              <p className="text-xs text-slate-500 mt-0.5">{def.explanation}</p>
              {isHelpOpen && def.example && (
                <p className="text-xs text-[#10233F] bg-[#F6F8FB] border border-slate-200 rounded px-2.5 py-1.5 mt-1.5">
                  {tr('Example:', 'Exemple :')} {formatExampleDisplay(def.example, def.key)} ·{' '}
                  {tr(
                    'Leave blank if unknown; enter 0 only when the real figure is zero.',
                    'Laissez vide si inconnu ; saisissez 0 uniquement si le montant réel est nul.'
                  )}
                </p>
              )}
            </div>
            {def.example && (
              <button
                type="button"
                onClick={() => setOpenHelpKey(isHelpOpen ? null : String(def.key))}
                aria-label={`${tr('Help for', 'Aide pour')} ${def.label}`}
                className="text-slate-400 hover:text-[#10233F] mt-0.5 shrink-0"
              >
                <HelpCircle className="w-4 h-4" />
              </button>
            )}
          </div>
        </td>
        <td className="py-3 px-4 text-right align-top">
          <AccountingAmountInput
            ariaLabel={`${def.label} (${hasDraftCurrency ? draft.currency : tr('Select currency', 'Choisir la devise')})`}
            disabled={!hasDraftCurrency}
            value={currentVal}
            locale={inputLocale}
            onChange={(val) => updateField(def.key, val)}
            placeholder={hasDraftCurrency ? tr('Blank = unknown', 'Vide = inconnu') : tr('Select currency', 'Choisir la devise')}
          />
        </td>
        <td className="py-3 px-4 text-right font-mono text-xs tabular-nums text-slate-500 align-middle whitespace-nowrap">
          {renderPriorValue(def.key)}
        </td>
        <td className="py-3 px-4 text-right text-xs align-middle whitespace-nowrap">
          {currentVal === 0 ? (
            <span className="text-slate-600 font-medium">{tr('Explicit 0', 'Zéro explicite')}</span>
          ) : currentVal === null || currentVal === undefined ? (
            <span className="text-slate-400">{tr('Not entered', 'Non saisi')}</span>
          ) : (
            <span className="text-emerald-700 font-medium">{tr('Entered', 'Saisi')}</span>
          )}
        </td>
      </tr>
    );
  };

  const renderSubtotalRow = (
    label: string,
    currVal: number | null,
    prevVal: number | null | undefined,
    isGrandTotal = false
  ) => {
    const cur = draft?.currency || '';
    return (
      <tr className={isGrandTotal ? 'bg-[#10233F] text-white font-semibold' : 'bg-[#F6F8FB] font-semibold text-[#10233F]'}>
        <td className="py-3 px-4 text-sm">{label}</td>
        <td className="py-3 px-4 text-right font-mono text-sm tabular-nums whitespace-nowrap">
          {currVal !== null && isValidCurrencyCode(cur)
            ? formatMoney(currVal, cur, activeUser?.preferredLocale)
            : isValidCurrencyCode(cur)
              ? tr('Missing inputs', 'Données manquantes')
              : tr('Select currency', 'Choisir la devise')}
        </td>
        <td className={`py-3 px-4 text-right font-mono text-xs tabular-nums whitespace-nowrap ${isGrandTotal ? 'text-slate-200' : 'text-slate-500'}`}>
          {prevVal !== null && prevVal !== undefined && isValidCurrencyCode(priorYearSummary?.currency || cur)
            ? formatMoney(prevVal, priorYearSummary?.currency || cur, activeUser?.preferredLocale)
            : '—'}
        </td>
        <td className={`py-3 px-4 text-right text-xs whitespace-nowrap ${isGrandTotal ? 'text-[#B89555]' : 'text-slate-500'}`}>
          {tr('Auto-calculated', 'Calculé auto.')}
        </td>
      </tr>
    );
  };

  const stateBadgeTone = (state: DiagnosticIndicator['state']) => {
    if (state === 'computed') return 'success';
    if (state === 'zero') return 'neutral';
    if (state === 'unverified') return 'warning';
    return 'danger';
  };

  const stateLabel = (ind: DiagnosticIndicator) => {
    if (ind.state === 'computed') return tr('Computed', 'Calculé');
    if (ind.state === 'zero') return tr('Explicit 0', 'Zéro explicite');
    if (ind.state === 'not_applicable') return tr('N/A', 'S/O');
    if (ind.state === 'unverified') return tr('Draft', 'Brouillon');
    return tr('Missing input', 'Donnée manquante');
  };

  const renderIndicatorCard = (ind: DiagnosticIndicator) => (
    <div key={ind.key} className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col justify-between gap-3">
      <div>
        <div className="flex items-start justify-between gap-2">
          <div className="text-xs font-medium text-slate-600">
            {ind.label} · {ind.reportingPeriod}
          </div>
          <StatusText label={stateLabel(ind)} tone={stateBadgeTone(ind.state)} />
        </div>
        <div className="mt-2 font-mono text-2xl font-bold text-[#10233F] tabular-nums">
          {ind.formatted === 'Missing input' ? tr('Missing input', 'Donnée manquante') : ind.formatted}
        </div>
        <p className="mt-1.5 text-xs text-slate-600 leading-relaxed">{ind.explanation}</p>
      </div>
      <div className="pt-2.5 border-t border-slate-100 space-y-1">
        <div className="text-[11px] font-mono text-slate-500">{tr('Formula:', 'Formule :')} {ind.formula}</div>
        {ind.warning && <div className="text-[11px] font-medium text-amber-700">{ind.warning}</div>}
      </div>
    </div>
  );

  if (!activeCompany) {
    return (
      <PortalLayout portalType={portalType}>
        <div className="bg-white border border-slate-200 rounded-xl p-8 text-sm text-slate-600">
          {tr('No company workspace is attached to this session yet.', 'Aucun espace entreprise n’est associé à cette session.')}
        </div>
      </PortalLayout>
    );
  }

  return (
    <PortalLayout portalType={portalType}>
      <div className="space-y-6">
        {isPartner && <DashboardGuideCard portalRole="partner" />}
        <ExpressAndCoachingPanel
          companyId={activeCompany.id}
          fiscalYear={selectedYear}
          currency={
            (draft && isValidCurrencyCode(draft.currency) ? draft.currency : '') ||
            activeCompany.preferredCurrency ||
            ''
          }
        />
        {/* Top Header + Interactive Year Selector */}
        <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-5">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div>
              <div className="text-xs font-medium text-[#9C7A3E]">
                {activeCompany.legalName} · {tr('Reporting Currency', 'Devise de référence')}{' '}
                {draft
                  ? hasDraftCurrency
                    ? draft.currency
                    : tr('No currency selected', 'Aucune devise sélectionnée')
                  : activeCompany.preferredCurrency || tr('No currency selected', 'Aucune devise sélectionnée')}{' '}
                · {fyLabel(selectedYear)}
              </div>
              <h1 className="mt-1 font-display text-2xl font-bold text-[#10233F]">
                {tr(`Financial Diagnostic — FY ${selectedYear}`, `Diagnostic financier — Exercice ${selectedYear}`)}
              </h1>
              <p className="mt-1 text-sm text-slate-600">
                {tr(
                  'Select your currency and enter statements step by step across Balance Sheet, Income Statement, and Cash Flow. Blank means unknown; enter 0 only for an actual zero.',
                  'Sélectionnez votre devise et saisissez vos états étape par étape (Bilan, Compte de résultat, Tableau des flux). Laissez vide si inconnu ; saisissez 0 uniquement pour un zéro réel.'
                )}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              {companies.length > 1 && (
                <select
                  value={activeCompany.id}
                  onChange={(e) => setSelectedCompanyId(e.target.value)}
                  className="px-3 py-2 text-xs font-medium border border-slate-300 rounded-lg bg-white text-[#10233F]"
                >
                  {companies.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.legalName}{c.preferredCurrency ? ` (${c.preferredCurrency})` : ''}
                    </option>
                  ))}
                </select>
              )}
              <Link
                to="/business/business-plan?tab=swot"
                className="px-3 py-2 text-xs font-medium text-[#10233F] border border-slate-200 rounded-lg hover:bg-slate-50 whitespace-nowrap"
              >
                {tr('Strategic & SWOT', 'Stratégie & SWOT')}
              </Link>
              <Link
                to="/business/business-plan"
                className="px-3 py-2 text-xs font-medium text-[#10233F] border border-slate-200 rounded-lg hover:bg-slate-50 whitespace-nowrap"
              >
                {tr('Business Plan', 'Business Plan')}
              </Link>
            </div>
          </div>

          {/* Real Interactive Financial Year Selector */}
          <div className="pt-4 border-t border-slate-100 flex flex-wrap items-center justify-between gap-4">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-medium text-slate-500 mr-1">{tr('Financial Year:', 'Exercice :')}</span>
              {selectableYears.map((yr) => {
                const exists = companyYears.some((y) => y.fiscalYear === yr);
                const isActive = yr === selectedYear;
                return (
                  <button
                    key={yr}
                    type="button"
                    onClick={() => setSelectedYear(yr)}
                    className={`px-3.5 py-1.5 text-xs font-mono font-medium rounded-lg border transition-colors whitespace-nowrap ${
                      isActive
                        ? 'bg-[#10233F] text-white border-[#10233F]'
                        : exists
                        ? 'bg-white text-[#10233F] border-slate-300 hover:bg-slate-50'
                        : 'bg-[#F6F8FB] text-slate-500 border-slate-200 hover:text-[#10233F]'
                    }`}
                  >
                    {yr}
                    {exists ? tr(' · Saved', ' · Enregistré') : tr(' · Empty', ' · Vide')}
                  </button>
                );
              })}

              {!addingYearOpen ? (
                <button
                  type="button"
                  onClick={() => setAddingYearOpen(true)}
                  className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium text-[#10233F] border border-dashed border-slate-300 rounded-lg hover:bg-slate-50 whitespace-nowrap"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>{tr('Add another year', 'Ajouter un exercice')}</span>
                </button>
              ) : (
                <div className="inline-flex items-center gap-1.5 bg-[#F6F8FB] border border-slate-200 rounded-lg p-1">
                  <input
                    type="number"
                    min={1990}
                    max={2050}
                    value={customYearInput}
                    onChange={(e) => setCustomYearInput(Number(e.target.value))}
                    className="w-20 px-2 py-1 text-xs font-mono border border-slate-200 rounded bg-white"
                  />
                  <button
                    type="button"
                    onClick={handleAddCustomYear}
                    className="px-2.5 py-1 text-xs font-medium text-white bg-[#10233F] rounded"
                  >
                    {tr('Add', 'Ajouter')}
                  </button>
                  <button
                    type="button"
                    onClick={() => setAddingYearOpen(false)}
                    className="px-2 py-1 text-xs text-slate-500"
                  >
                    {tr('Cancel', 'Annuler')}
                  </button>
                </div>
              )}
            </div>

            {draft && (
              <div className="flex flex-wrap items-center gap-2.5">
                <CurrencySelector
                  id="diagnostic-fy-currency"
                  label={tr('Select your currency', 'Choisir la devise')}
                  value={draft.currency}
                  currencies={ALL_PLATFORM_CURRENCIES}
                  onChange={handleRequestDraftCurrencyChange}
                  compact
                />
                <button
                  type="button"
                  onClick={() => setEntryModal(entryModal === 'upload' ? 'none' : 'upload')}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 border border-slate-200 rounded-lg hover:bg-slate-50 whitespace-nowrap"
                >
                  <Upload className="w-3.5 h-3.5" />
                  <span>{tr('Upload statements', 'Importer des états')}</span>
                </button>
                {companyYears.length > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      const other = companyYears.find((y) => y.fiscalYear !== selectedYear) || companyYears[0];
                      setImportSourceYear(other.fiscalYear);
                      setEntryModal(entryModal === 'import' ? 'none' : 'import');
                    }}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 border border-slate-200 rounded-lg hover:bg-slate-50 whitespace-nowrap"
                  >
                    <Copy className="w-3.5 h-3.5" />
                    <span>{tr('Import prior year', 'Reprendre N-1')}</span>
                  </button>
                )}
                <button
                  type="button"
                  disabled={saving || !hasDraftCurrency}
                  onClick={() => handleSaveDraft('unverified')}
                  className="inline-flex items-center gap-1.5 px-4 py-1.5 text-xs font-medium text-[#10233F] bg-[#F6EFE2] border border-[#D8C29B] rounded-lg hover:bg-[#efe3cd] disabled:opacity-50 whitespace-nowrap"
                >
                  <Save className="w-3.5 h-3.5" />
                  <span>
                    {saving
                      ? tr('Saving...', 'Enregistrement...')
                      : dirty
                        ? tr('Save Draft *', 'Enregistrer brouillon *')
                        : tr('Save Draft', 'Enregistrer brouillon')}
                  </span>
                </button>
              </div>
            )}
          </div>

          {draft && !hasDraftCurrency && (
            <CurrencyRequiredBanner
              message={tr(
                `Please select a currency to start entering FY ${selectedYear} financial statements.`,
                `Veuillez sélectionner une devise avant de saisir les états financiers ${selectedYear}.`
              )}
            />
          )}

          {draft && pendingCurrencySwitch !== null && (
            <CurrencySwitchConfirmPanel
              fromCurrency={draft.currency}
              toCurrency={pendingCurrencySwitch}
              onClearAndSwitch={() => {
                clearDraftNumericAmounts(pendingCurrencySwitch);
                setPendingCurrencySwitch(null);
              }}
              onConfirmKeepNominal={() => {
                setDraft({ ...draft, currency: pendingCurrencySwitch });
                setDirty(true);
                setPendingCurrencySwitch(null);
              }}
              onCancel={() => setPendingCurrencySwitch(null)}
            />
          )}

          {/* 4-Step Guided Navigation + Progress Bar */}
          <div className="pt-2 space-y-3">
            <div className="flex items-center justify-between text-xs text-slate-500">
              <span>{tr(`Statement Completion for FY ${selectedYear}`, `Avancement de la saisie — Exercice ${selectedYear}`)}</span>
              <span className="font-mono font-semibold text-[#10233F]">
                {stepStatus.pct}% {tr('complete', 'complété')}
              </span>
            </div>
            <div className="w-full h-1.5 bg-slate-100 rounded-full overflow-hidden">
              <div
                className="h-full bg-[#10233F] transition-all duration-200"
                style={{ width: `${stepStatus.pct}%` }}
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2 pt-1">
              {(
                [
                  {
                    id: 'bilan',
                    num: '1',
                    title: tr('Balance Sheet', 'Bilan'),
                    sub: tr('Assets, Equity & Liabilities', 'Actif, Capitaux propres & Passif'),
                    done: stepStatus.hasBilan,
                  },
                  {
                    id: 'income',
                    num: '2',
                    title: tr('Income Statement', 'Compte de résultat'),
                    sub: tr('Revenue, EBITDA & Net Result', 'CA, EBE/EBITDA & Résultat net'),
                    done: stepStatus.hasIncome,
                  },
                  {
                    id: 'cashflow',
                    num: '3',
                    title: tr('Cash Flow Statement', 'Tableau des flux'),
                    sub: tr('Operating, Investing & Financing', 'Exploitation, Investissement & Financement'),
                    done: stepStatus.hasCashFlow,
                  },
                  {
                    id: 'analysis',
                    num: '4',
                    title: tr('Financial Analysis', 'Analyse financière'),
                    sub: tr('Ratios, Charts & Interpretation', 'Ratios, Graphiques & Synthèse'),
                    done: stepStatus.pct > 0,
                  },
                ] as const
              ).map((tab) => {
                const active = activeStep === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setActiveStep(tab.id)}
                    className={`text-left p-3.5 rounded-xl border transition-colors flex items-start gap-3 ${
                      active
                        ? 'bg-[#10233F] text-white border-[#10233F]'
                        : 'bg-[#F6F8FB] text-[#10233F] border-slate-200 hover:bg-white'
                    }`}
                  >
                    <span
                      className={`w-6 h-6 rounded-full text-xs font-semibold inline-flex items-center justify-center shrink-0 ${
                        active
                          ? 'bg-[#B89555] text-[#10233F]'
                          : tab.done
                          ? 'bg-emerald-100 text-emerald-800'
                          : 'bg-white text-slate-600 border border-slate-200'
                      }`}
                    >
                      {tab.num}
                    </span>
                    <div className="min-w-0">
                      <div className="text-xs font-semibold truncate">{tab.title}</div>
                      <div className={`text-[11px] truncate ${active ? 'text-slate-300' : 'text-slate-500'}`}>
                        {tab.sub}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Upload / AI Extraction Review Drawer */}
        {entryModal === 'upload' && (
          <form onSubmit={handleUploadStatementExtraction} className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2 className="font-display text-base font-semibold text-[#10233F]">
                  {tr(
                    `Upload Financial Statements for Extraction · FY ${selectedYear}`,
                    `Importer des états financiers pour extraction · Exercice ${selectedYear}`
                  )}
                </h2>
                <p className="text-xs text-slate-600 mt-1">
                  {tr(
                    'Uploads to your Shared Document Centre and extracts candidate figures. Missing items remain blank (never fabricated) and you can review/correct every line before applying.',
                    'Enregistre la pièce dans le Centre documentaire partagé et extrait les montants détectés. Les lignes absentes restent vides (jamais estimées) et vous pouvez tout corriger avant application.'
                  )}
                </p>
              </div>
              <button type="button" onClick={() => setEntryModal('none')} className="text-xs text-slate-500 underline">
                {tr('Close', 'Fermer')}
              </button>
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <input
                type="file"
                accept=".pdf,.xlsx,.xls,.csv,.png,.jpg,.jpeg"
                onChange={(e) => setUploadFile(e.target.files?.[0] ?? null)}
                className="text-xs text-slate-600"
              />
              <label className="inline-flex items-center gap-2 text-xs text-slate-700">
                <input
                  type="checkbox"
                  checked={aiConsent}
                  onChange={(e) => setAiConsent(e.target.checked)}
                />
                <span>
                  {tr(
                    'I consent to extract structured figures from this uploaded file.',
                    'Je consens à l’extraction structurée des données de ce document.'
                  )}
                </span>
              </label>
              <button
                type="submit"
                disabled={uploadingDoc || !aiConsent}
                className="px-4 py-2 text-xs font-medium text-white bg-[#10233F] rounded-lg hover:bg-[#183256] disabled:opacity-50"
              >
                {uploadingDoc
                  ? tr('Extracting Figures...', 'Extraction en cours...')
                  : tr('Upload & Extract Figures', 'Importer et extraire')}
              </button>
            </div>

            {extractionNote && (
              <div className="p-3 rounded-lg bg-[#F6EFE2] border border-[#B89555]/50 text-xs text-[#10233F]">
                {extractionNote}
              </div>
            )}

            {extractedCandidates.length > 0 && (
              <div className="space-y-3 border border-slate-200 rounded-xl p-4 bg-[#FAFAF8]">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="text-xs font-semibold text-[#10233F]">
                    {tr(
                      'Review & Correct Extracted Figures (Editable Before Applying)',
                      'Vérifier et corriger les chiffres extraits (modifiables avant application)'
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={handleApplyExtractedToDraft}
                    className="px-4 py-1.5 text-xs font-semibold text-white bg-[#10233F] rounded-lg hover:bg-[#183256]"
                  >
                    {tr(`Apply Verified Figures to FY ${selectedYear} Draft`, `Appliquer au brouillon ${selectedYear}`)}
                  </button>
                </div>
                <div className="overflow-x-auto bg-white border border-slate-200 rounded-lg">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="bg-[#F6F8FB] border-b border-slate-200 text-slate-600">
                        <th className="py-2 px-3">{tr('Extracted Label', 'Libellé extrait')}</th>
                        <th className="py-2 px-3">{tr('Target Statement Field', 'Ligne comptable cible')}</th>
                        <th className="py-2 px-3">{tr('Numeric Value (Blank = Missing)', 'Montant (vide = absent)')}</th>
                        <th className="py-2 px-3">{tr('Source', 'Source')}</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {extractedCandidates.map((cand, idx) => (
                        <tr key={cand.id}>
                          <td className="py-2 px-3 font-medium text-[#10233F]">{cand.label}</td>
                          <td className="py-2 px-3">
                            <select
                              value={cand.fieldKey}
                              onChange={(e) => {
                                const next = [...extractedCandidates];
                                next[idx] = { ...cand, fieldKey: e.target.value };
                                setExtractedCandidates(next);
                              }}
                              className="px-2 py-1 text-xs border border-slate-200 rounded bg-white text-[#10233F]"
                            >
                              <option value="revenue">{tr('Revenue', 'Chiffre d’affaires')}</option>
                              <option value="purchases">{tr('Purchases / COGS', 'Achats consommés')}</option>
                              <option value="externalExpenses">{tr('External Expenses', 'Charges externes')}</option>
                              <option value="personnelCosts">{tr('Personnel Costs', 'Charges de personnel')}</option>
                              <option value="ebitda">{tr('EBITDA', 'EBE / EBITDA')}</option>
                              <option value="depreciationAndProvisions">{tr('Depreciation & Provisions', 'Dotations amort. & provisions')}</option>
                              <option value="financialExpenses">{tr('Financial Expenses', 'Charges financières')}</option>
                              <option value="incomeTax">{tr('Income Tax', 'Impôt sur les sociétés')}</option>
                              <option value="netResult">{tr('Net Result', 'Résultat net')}</option>
                              <option value="netFixedAssets">{tr('Net Fixed Assets', 'Actif immobilisé net')}</option>
                              <option value="inventory">{tr('Inventory', 'Stocks')}</option>
                              <option value="tradeReceivables">{tr('Trade Receivables', 'Créances clients')}</option>
                              <option value="cashAndEquivalents">{tr('Cash & Equivalents', 'Trésorerie disponible')}</option>
                              <option value="shareCapital">{tr('Share Capital', 'Capital social')}</option>
                              <option value="longMediumTermDebt">{tr('Long & Medium-Term Debt', 'Dettes financières LMT')}</option>
                              <option value="shortTermBankDebt">{tr('Short-Term Bank Debt', 'Dettes bancaires CT')}</option>
                              <option value="tradePayables">{tr('Trade Payables', 'Dettes fournisseurs')}</option>
                              <option value="operatingCashFlow">{tr('Operating Cash Flow', 'Flux de trésorerie d’exploitation')}</option>
                              <option value="cfads">{tr('CFADS', 'Cash disponible pour la dette (CFADS)')}</option>
                              <option value="annualDebtService">{tr('Scheduled Debt Service', 'Service annuel de la dette')}</option>
                              <option value="other">{tr('Skip / Other', 'Ignorer / Autre')}</option>
                            </select>
                          </td>
                          <td className="py-2 px-3">
                            <input
                              type="text"
                              value={cand.value}
                              placeholder={tr('Missing', 'Manquant')}
                              onChange={(e) => {
                                const next = [...extractedCandidates];
                                next[idx] = { ...cand, value: e.target.value };
                                setExtractedCandidates(next);
                              }}
                              className="w-36 px-2.5 py-1 text-xs font-mono text-right border border-slate-300 rounded"
                            />
                            <span className="ml-2 font-mono text-[11px] text-slate-500">{cand.currency}</span>
                          </td>
                          <td className="py-2 px-3 text-slate-500">{cand.sourceLocation}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </form>
        )}

        {entryModal === 'import' && companyYears.length > 0 && (
          <div className="bg-white border border-slate-200 rounded-2xl p-6 flex flex-wrap items-center justify-between gap-4">
            <div>
              <h2 className="font-display text-base font-semibold text-[#10233F]">
                {tr(
                  `Import figures from an existing year into FY ${selectedYear}`,
                  `Importer les données d’un exercice existant vers ${selectedYear}`
                )}
              </h2>
              <p className="text-xs text-slate-600 mt-0.5">
                {tr(
                  'Existing years are never copied automatically without your confirmation. Imported figures start as an unverified draft.',
                  'Les exercices antérieurs ne sont jamais copiés sans votre accord. Les données reprises démarrent en brouillon non vérifié.'
                )}
              </p>
            </div>
            <div className="flex items-center gap-2.5">
              <select
                value={importSourceYear}
                onChange={(e) => setImportSourceYear(Number(e.target.value))}
                className="px-3 py-2 text-xs font-mono border border-slate-200 rounded-lg bg-white"
              >
                {companyYears.map((y) => (
                  <option key={y.id} value={y.fiscalYear}>
                    {tr('Source:', 'Source :')} {y.label} ({y.currency})
                  </option>
                ))}
              </select>
              <button
                type="button"
                onClick={handleConfirmImportYear}
                className="px-4 py-2 text-xs font-medium text-white bg-[#10233F] rounded-lg hover:bg-[#183256]"
              >
                {tr(`Confirm Import into FY ${selectedYear}`, `Confirmer l’import vers ${selectedYear}`)}
              </button>
            </div>
          </div>
        )}

        {/* EMPTY STATE when selected year has no draft/data yet */}
        {!draft && activeStep !== 'analysis' && (
          <div className="bg-white border border-slate-200 rounded-2xl p-8 sm:p-10 space-y-6">
            <div>
              <div className="text-xs font-semibold text-[#9C7A3E]">
                {tr(`FY ${selectedYear} · No Data Recorded Yet`, `Exercice ${selectedYear} · Aucune donnée enregistrée`)}
              </div>
              <h2 className="mt-1 font-display text-xl font-bold text-[#10233F]">
                {tr(
                  `How would you like to provide your FY ${selectedYear} financial information?`,
                  `Comment souhaitez-vous saisir vos données financières ${selectedYear} ?`
                )}
              </h2>
              <p className="mt-1 text-sm text-slate-600 max-w-2xl">
                {tr(
                  'Blank financial years are kept strictly empty and never auto-filled from other years without your confirmation.',
                  'Les exercices vierges restent strictement vides et ne sont jamais préremplis sans votre confirmation.'
                )}
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <button
                type="button"
                onClick={() => startManualDraftForYear(selectedYear)}
                className="text-left p-5 rounded-xl border border-slate-200 hover:border-[#10233F] bg-[#F6F8FB] hover:bg-white transition-colors space-y-2"
              >
                <FileSpreadsheet className="w-5 h-5 text-[#10233F]" />
                <div className="text-sm font-semibold text-[#10233F]">{tr('1. Enter figures manually', '1. Saisir les chiffres manuellement')}</div>
                <p className="text-xs text-slate-600">
                  {tr(
                    'Fill in your Balance Sheet, Income Statement, and Cash Flow row by row with plain-language guides.',
                    'Renseignez votre Bilan, Compte de résultat et Tableau des flux ligne par ligne avec nos guides.'
                  )}
                </p>
                <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#10233F] pt-1">
                  <span>{tr('Enter Financial Data', 'Saisir les données')}</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </span>
              </button>

              <button
                type="button"
                onClick={() => {
                  startManualDraftForYear(selectedYear);
                  setEntryModal('upload');
                }}
                className="text-left p-5 rounded-xl border border-slate-200 hover:border-[#10233F] bg-[#F6F8FB] hover:bg-white transition-colors space-y-2"
              >
                <Upload className="w-5 h-5 text-[#10233F]" />
                <div className="text-sm font-semibold text-[#10233F]">{tr('2. Upload financial statements', '2. Importer une liasse ou un bilan')}</div>
                <p className="text-xs text-slate-600">
                  {tr(
                    'Attach PDF, Excel, or CSV statements to your Document Vault and preview extracted figures.',
                    'Déposez vos fichiers PDF, Excel ou CSV dans le Coffre documentaire et vérifiez les montants extraits.'
                  )}
                </p>
              </button>

              <button
                type="button"
                disabled={companyYears.length === 0}
                onClick={() => {
                  if (companyYears.length > 0) {
                    setImportSourceYear(companyYears[companyYears.length - 1].fiscalYear);
                    setEntryModal('import');
                  }
                }}
                className="text-left p-5 rounded-xl border border-slate-200 hover:border-[#10233F] bg-[#F6F8FB] hover:bg-white transition-colors space-y-2 disabled:opacity-50"
              >
                <Copy className="w-5 h-5 text-[#10233F]" />
                <div className="text-sm font-semibold text-[#10233F]">{tr('3. Import a previous year’s data', '3. Reprendre un exercice précédent')}</div>
                <p className="text-xs text-slate-600">
                  {companyYears.length > 0
                    ? tr(
                        `Copy baseline structure from ${companyYears[companyYears.length - 1].label} as an unverified draft.`,
                        `Copier la structure de ${companyYears[companyYears.length - 1].label} en brouillon à ajuster.`
                      )
                    : tr('Available once at least one prior year has been saved.', 'Disponible dès qu’un premier exercice a été enregistré.')}
                </p>
              </button>
            </div>
          </div>
        )}

        {/* STEP 1: BALANCE SHEET */}
        {draft && workingSummary && activeStep === 'bilan' && (
          <div className="space-y-6">
            {/* Mandatory Balance Verification Banner */}
            <div
              className={`rounded-2xl border p-5 flex flex-col md:flex-row md:items-center justify-between gap-4 ${
                workingSummary.balanceSheetBalanced === true
                  ? 'border-emerald-200 bg-emerald-50/70 text-emerald-950'
                  : workingSummary.balanceSheetBalanced === false
                  ? 'border-red-200 bg-red-50 text-red-950'
                  : 'border-amber-200 bg-[#F6EFE2] text-[#10233F]'
              }`}
            >
              <div className="flex items-start gap-3">
                {workingSummary.balanceSheetBalanced === true ? (
                  <CheckCircle2 className="w-5 h-5 text-emerald-700 shrink-0 mt-0.5" />
                ) : (
                  <AlertTriangle className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" />
                )}
                <div className="space-y-1 text-xs">
                  <div className="text-sm font-semibold">
                    {tr('Balance Sheet Verification', 'Contrôle d’équilibre du Bilan')} ({draft.label} ·{' '}
                    {hasDraftCurrency ? draft.currency : tr('No currency selected', 'Aucune devise')}):{' '}
                    {workingSummary.balanceSheetBalanced === true
                      ? tr('BALANCED', 'ÉQUILIBRÉ')
                      : workingSummary.balanceSheetBalanced === false
                      ? tr('NOT BALANCED', 'DÉSÉQUILIBRÉ')
                      : tr('MISSING INFORMATION', 'INFORMATIONS MANQUANTES')}
                  </div>
                  <div className="flex flex-wrap gap-x-5 gap-y-1 font-mono tabular-nums">
                    <span>
                      {tr('Total Assets:', 'Total Actif :')}{' '}
                      {workingSummary.totalAssets !== null
                        ? formatCellMoney(workingSummary.totalAssets, draft.currency)
                        : tr('Missing', 'Manquant')}
                    </span>
                    <span>
                      {tr('Total Equity & Liabilities:', 'Total Passif :')}{' '}
                      {workingSummary.totalEquityAndLiabilities !== null
                        ? formatCellMoney(workingSummary.totalEquityAndLiabilities, draft.currency)
                        : tr('Missing', 'Manquant')}
                    </span>
                  </div>
                  {workingSummary.balanceSheetBalanced === false && workingSummary.balanceSheetDifference !== null && (
                    <p className="font-medium text-red-800">
                      {tr('Difference of', 'Écart de')} {formatCellMoney(Math.abs(workingSummary.balanceSheetDifference), draft.currency)} (
                      {workingSummary.balanceSheetDifference > 0
                        ? tr(
                            'Assets exceed Equity & Liabilities — check Debt, Payables, or Net Result',
                            'L’Actif dépasse le Passif — vérifiez les dettes, fournisseurs ou le résultat net'
                          )
                        : tr(
                            'Equity & Liabilities exceed Assets — check Fixed Assets, Receivables, or Cash',
                            'Le Passif dépasse l’Actif — vérifiez les immobilisations, créances ou la trésorerie'
                          )}
                      ). {tr('Your entries are never modified silently.', 'Vos saisies ne sont jamais modifiées automatiquement.')}
                    </p>
                  )}
                </div>
              </div>
              <div className="flex items-center gap-2 text-xs shrink-0">
                <select
                  aria-label={tr('Statement validation status', 'Statut de validation de l’état')}
                  value={draft.validationStatus}
                  onChange={(e) => {
                    setDraft({ ...draft, validationStatus: e.target.value as FinancialYearRecord['validationStatus'] });
                    setDirty(true);
                  }}
                  className="px-3 py-1.5 border border-slate-300 rounded-lg bg-white text-[#10233F]"
                >
                  <option value="unverified">{tr('Draft / Unverified', 'Brouillon / Non vérifié')}</option>
                  <option value="analyst_edited">{tr('Accountant Reviewed', 'Revu par expert-comptable')}</option>
                  <option value="validated">{tr('Validated / Audited', 'Validé / Audité')}</option>
                </select>
              </div>
            </div>

            {/* A. ASSETS */}
            <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
              <div className="px-6 py-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="font-display text-lg font-bold text-[#10233F]">
                    {tr('A. ASSETS', 'A. ACTIF')} ({draft.label} · {hasDraftCurrency ? draft.currency : tr('No currency selected', 'Aucune devise')})
                  </h2>
                  <p className="text-xs text-slate-500">
                    {tr('What the company owns and controls as of year-end.', 'Ce que l’entreprise détient et contrôle à la clôture de l’exercice.')}
                  </p>
                </div>
                <span className="text-xs font-mono text-slate-500">
                  {hasDraftCurrency
                    ? tr(`All amounts in ${draft.currency}`, `Tous les montants en ${draft.currency}`)
                    : tr('Select currency above', 'Sélectionnez une devise ci-dessus')}
                </span>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-slate-200 bg-[#F6F8FB] text-xs font-medium text-slate-600">
                      <th className="py-2.5 px-4">{tr('Asset Line Item', 'Poste d’actif')}</th>
                      <th className="py-2.5 px-4 text-right">
                        {draft.label} ({hasDraftCurrency ? draft.currency : tr('No currency selected', 'Aucune devise')})
                      </th>
                      <th className="py-2.5 px-4 text-right">
                        {priorYearRecord ? `${priorYearRecord.label} (${priorYearRecord.currency || tr('No currency', 'Aucune devise')})` : tr('Prior Year', 'Exercice N-1')}
                      </th>
                      <th className="py-2.5 px-4 text-right">{tr('Input State', 'État de saisie')}</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr>
                      <td colSpan={4} className="py-2 px-4 bg-slate-50 text-xs font-semibold text-[#10233F]">
                        {tr('Non-Current Assets (Long-Term Assets)', 'Actif immobilisé (actifs à long terme)')}
                      </td>
                    </tr>
                    {renderInputRow({
                      key: 'intangibleAssets',
                      label: tr('Intangible Assets (Optional)', 'Immobilisations incorporelles (optionnel)'),
                      explanation: tr('Software licenses, patents, trademarks, or capitalized R&D.', 'Licences logicielles, brevets, marques ou frais de R&D immobilisés.'),
                      required: 'Optional',
                      example: '45,000',
                    })}
                    {renderInputRow({
                      key: 'tangibleFixedAssets',
                      label: tr('Tangible Fixed Assets (Optional breakdown)', 'Immobilisations corporelles (détail optionnel)'),
                      explanation: tr('Machinery, real estate, vehicles, and production equipment after depreciation.', 'Machines, immobilier, véhicules et matériels nets d’amortissements.'),
                      required: 'Optional',
                      example: '1,250,000',
                    })}
                    {renderInputRow({
                      key: 'financialFixedAssets',
                      label: tr('Financial Fixed Assets (Optional)', 'Immobilisations financières (optionnel)'),
                      explanation: tr('Long-term deposits, guarantees, or equity participations.', 'Dépôts de garantie long terme, cautions ou titres de participation.'),
                      required: 'Optional',
                      example: '25,000',
                    })}
                    {renderInputRow({
                      key: 'netFixedAssets',
                      label: tr('Net Fixed Assets (Combined Total)', 'Total actif immobilisé net'),
                      explanation: tr('Total net long-term assets. Used directly if the 3 breakdown lines above are blank.', 'Total net des immobilisations. Utilisé directement si le détail ci-dessus est vide.'),
                      required: 'Mandatory',
                      example: '1,300,000',
                    })}
                    {renderSubtotalRow(tr('Subtotal: Total Non-Current Assets', 'Sous-total : Actif immobilisé net'), workingSummary.totalNonCurrentAssets, priorYearSummary?.totalNonCurrentAssets)}

                    <tr>
                      <td colSpan={4} className="py-2 px-4 bg-slate-50 text-xs font-semibold text-[#10233F]">
                        {tr('Current Assets (Short-Term Operating & Cash)', 'Actif circulant & Trésorerie')}
                      </td>
                    </tr>
                    {renderInputRow({
                      key: 'inventory',
                      label: tr('Inventory & Work in Progress', 'Stocks et en-cours'),
                      explanation: tr('Raw materials, goods in production, and finished products held for sale.', 'Matières premières, encours de production et marchandises ou produits finis.'),
                      required: 'Mandatory',
                      example: tr('250,000 (or 0 for service businesses)', '250,000 (ou 0 pour une société de services)'),
                    })}
                    {renderInputRow({
                      key: 'tradeReceivables',
                      label: tr('Trade Receivables', 'Créances clients'),
                      explanation: tr('Amounts your customers still owe your company from unpaid invoices.', 'Factures émises restant à encaisser auprès de vos clients.'),
                      required: 'Mandatory',
                      example: '260,000',
                    })}
                    {renderInputRow({
                      key: 'otherCurrentReceivables',
                      label: tr('Other Current Receivables', 'Autres créances d’exploitation'),
                      explanation: tr('Tax credits, VAT recoverable, or prepaid supplier advances.', 'Crédits d’impôt, TVA déductible ou avances fournisseurs.'),
                      required: 'Optional',
                      example: '15,000',
                    })}
                    {renderInputRow({
                      key: 'otherCurrentAssets',
                      label: tr('Other Current Assets', 'Autres actifs courants & charges constatées d’avance'),
                      explanation: tr('Prepaid expenses or short-term marketable assets.', 'Charges constatées d’avance ou valeurs mobilières de placement.'),
                      required: 'Optional',
                      example: '40,000',
                    })}
                    {renderInputRow({
                      key: 'cashAndEquivalents',
                      label: tr('Cash and Cash Equivalents', 'Disponibilités (trésorerie active)'),
                      explanation: tr('Money available in your company bank accounts and petty cash.', 'Soldes bancaires disponibles et caisse.'),
                      required: 'Mandatory',
                      example: '150,000',
                    })}
                    {renderSubtotalRow(tr('Subtotal: Total Current Assets', 'Sous-total : Actif circulant & trésorerie'), workingSummary.totalCurrentAssets, priorYearSummary?.totalCurrentAssets)}
                    {renderSubtotalRow(tr('TOTAL ASSETS', 'TOTAL ACTIF'), workingSummary.totalAssets, priorYearSummary?.totalAssets, true)}
                  </tbody>
                </table>
              </div>
            </div>

            {/* B. EQUITY AND LIABILITIES */}
            <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
              <div className="px-6 py-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="font-display text-lg font-bold text-[#10233F]">
                    {tr('B. EQUITY AND LIABILITIES', 'B. PASSIF (CAPITAUX PROPRES & DETTES)')} ({draft.label} · {hasDraftCurrency ? draft.currency : tr('No currency selected', 'Aucune devise')})
                  </h2>
                  <p className="text-xs text-slate-500">
                    {tr('How the company is financed by shareholders, banks, and suppliers.', 'Origine des ressources financières : actionnaires, banques et fournisseurs.')}
                  </p>
                </div>
                <span className="text-xs font-mono text-slate-500">
                  {hasDraftCurrency
                    ? tr(`All amounts in ${draft.currency}`, `Tous les montants en ${draft.currency}`)
                    : tr('Select currency above', 'Sélectionnez une devise ci-dessus')}
                </span>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-slate-200 bg-[#F6F8FB] text-xs font-medium text-slate-600">
                      <th className="py-2.5 px-4">{tr('Equity & Liability Line Item', 'Poste de passif')}</th>
                      <th className="py-2.5 px-4 text-right">
                        {draft.label} ({hasDraftCurrency ? draft.currency : tr('No currency selected', 'Aucune devise')})
                      </th>
                      <th className="py-2.5 px-4 text-right">
                        {priorYearRecord ? `${priorYearRecord.label} (${priorYearRecord.currency || tr('No currency', 'Aucune devise')})` : tr('Prior Year', 'Exercice N-1')}
                      </th>
                      <th className="py-2.5 px-4 text-right">{tr('Input State', 'État de saisie')}</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr>
                      <td colSpan={4} className="py-2 px-4 bg-slate-50 text-xs font-semibold text-[#10233F]">
                        {tr('Shareholder Equity', 'Capitaux propres')}
                      </td>
                    </tr>
                    {renderInputRow({
                      key: 'shareCapital',
                      label: tr('Share Capital', 'Capital social'),
                      explanation: tr('The capital contributed by the company’s shareholders at incorporation or capital raises.', 'Apports en capital réalisés par les associés ou actionnaires.'),
                      required: 'Mandatory',
                      example: '300,000',
                    })}
                    {renderInputRow({
                      key: 'reserves',
                      label: tr('Reserves (Optional split)', 'Réserves (détail optionnel)'),
                      explanation: tr('Legal and voluntary reserves accumulated by the business.', 'Réserves légales, statutaires ou facultatives.'),
                      required: 'Optional',
                      example: '180,000',
                    })}
                    {renderInputRow({
                      key: 'retainedEarnings',
                      label: tr('Retained Earnings (Optional split)', 'Report à nouveau (détail optionnel)'),
                      explanation: tr('Accumulated profits kept in the business from prior years.', 'Bénéfices ou pertes cumulés non distribués des exercices antérieurs.'),
                      required: 'Optional',
                      example: '200,000',
                    })}
                    {renderInputRow({
                      key: 'reservesAndOtherEquity',
                      label: tr('Reserves & Retained Equity (Combined)', 'Réserves & report à nouveau (cumulés)'),
                      explanation: tr('Combined reserves & prior retained earnings if not entered separately above.', 'Montant cumulé des réserves et reports si non ventilés ci-dessus.'),
                      required: 'Mandatory',
                      example: '380,000',
                    })}
                    {renderInputRow({
                      key: 'netResult',
                      label: tr('Net Result (Year Profit or Loss)', 'Résultat net de l’exercice'),
                      explanation: tr('Net profit (or negative loss) for the selected financial year.', 'Bénéfice net (ou perte négative) de l’exercice sélectionné.'),
                      required: 'Mandatory',
                      example: '120,000',
                    })}
                    {renderInputRow({
                      key: 'otherEquityItems',
                      label: tr('Other Equity Items', 'Autres fonds propres / Comptes courants bloqués'),
                      explanation: tr('Shareholder current accounts or subordinated quasi-equity if applicable.', 'Subventions d’investissement, provisions réglementées ou quasi-fonds propres.'),
                      required: 'Optional',
                      example: '0',
                    })}
                    {renderSubtotalRow(tr('Subtotal: Total Equity', 'Sous-total : Capitaux propres'), workingSummary.totalEquity, priorYearSummary?.totalEquity)}

                    <tr>
                      <td colSpan={4} className="py-2 px-4 bg-slate-50 text-xs font-semibold text-[#10233F]">
                        {tr('Non-Current Liabilities (Maturing > 12 Months)', 'Dettes à long et moyen terme (> 12 mois)')}
                      </td>
                    </tr>
                    {renderInputRow({
                      key: 'longTermFinancialDebt',
                      label: tr('Long-Term Financial Debt (Optional split)', 'Dettes financières long terme (optionnel)'),
                      explanation: tr('Bank loans, mortgages, or leasing contracts due beyond 5 years.', 'Emprunts bancaires ou crédits immobiliers échéant à plus de 5 ans.'),
                      required: 'Optional',
                      example: '400,000',
                    })}
                    {renderInputRow({
                      key: 'mediumTermFinancialDebt',
                      label: tr('Medium-Term Financial Debt (Optional split)', 'Dettes financières moyen terme (optionnel)'),
                      explanation: tr('Equipment or term loans maturing between 1 and 5 years.', 'Crédits d’équipement ou prêts amortissables entre 1 et 5 ans.'),
                      required: 'Optional',
                      example: '350,000',
                    })}
                    {renderInputRow({
                      key: 'longMediumTermDebt',
                      label: tr('Long & Medium-Term Financial Debt (Combined)', 'Dettes financières LMT (cumulées)'),
                      explanation: tr('Total non-current bank debt & financial lease obligations maturing after 12 months.', 'Total des emprunts et crédits-bails à plus d’un an.'),
                      required: 'Mandatory',
                      example: '750,000',
                    })}
                    {renderInputRow({
                      key: 'otherLongTermLiabilities',
                      label: tr('Other Long-Term Liabilities', 'Autres passifs non courants & provisions'),
                      explanation: tr('Long-term provisions, deferred taxes, or non-bank term payables.', 'Provisions pour risques à long terme ou impôts différés passifs.'),
                      required: 'Optional',
                      example: '0',
                    })}
                    {renderSubtotalRow(tr('Subtotal: Total Non-Current Liabilities', 'Sous-total : Passif non courant'), workingSummary.totalNonCurrentLiabilities, priorYearSummary?.totalNonCurrentLiabilities)}

                    <tr>
                      <td colSpan={4} className="py-2 px-4 bg-slate-50 text-xs font-semibold text-[#10233F]">
                        {tr('Current Liabilities (Due Within 12 Months)', 'Passif circulant & Dettes court terme (< 12 mois)')}
                      </td>
                    </tr>
                    {renderInputRow({
                      key: 'shortTermBankDebt',
                      label: tr('Short-Term Bank Debt', 'Concours bancaires courants & échéances CT'),
                      explanation: tr('Overdrafts, credit lines, and current portion of bank loans due within 12 months.', 'Découverts, lignes de trésorerie et part à moins d’un an des emprunts.'),
                      required: 'Mandatory',
                      example: '150,000',
                    })}
                    {renderInputRow({
                      key: 'tradePayables',
                      label: tr('Trade Payables (Optional split)', 'Dettes fournisseurs (détail optionnel)'),
                      explanation: tr('Unpaid invoices owed to your suppliers and vendors.', 'Factures fournisseurs restant à régler à la clôture.'),
                      required: 'Optional',
                      example: '240,000',
                    })}
                    {renderInputRow({
                      key: 'operatingLiabilities',
                      label: tr('Other Operating Liabilities / Payables', 'Dettes fiscales, sociales & d’exploitation'),
                      explanation: tr('Trade suppliers, accrued payroll, social charges, and VAT payable.', 'Fournisseurs, salaires dus, cotisations sociales et TVA à décaisser.'),
                      required: 'Mandatory',
                      example: '310,000',
                    })}
                    {renderInputRow({
                      key: 'otherCurrentLiabilities',
                      label: tr('Other Current Liabilities', 'Autres dettes courantes'),
                      explanation: tr('Short-term customer prepayments or miscellaneous current obligations.', 'Acomptes clients reçus ou autres créditeurs divers.'),
                      required: 'Optional',
                      example: '40,000',
                    })}
                    {renderSubtotalRow(tr('Subtotal: Total Current Liabilities', 'Sous-total : Passif courant'), workingSummary.totalCurrentLiabilities, priorYearSummary?.totalCurrentLiabilities)}
                    {renderSubtotalRow(tr('TOTAL EQUITY & LIABILITIES', 'TOTAL PASSIF'), workingSummary.totalEquityAndLiabilities, priorYearSummary?.totalEquityAndLiabilities, true)}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
              <span className="text-xs text-slate-500">
                {tr(`Step 1 of 4 · Balance Sheet (${draft.label})`, `Étape 1 sur 4 · Bilan (${draft.label})`)}
              </span>
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => handleSaveDraft()}
                  className="px-4 py-2.5 text-xs font-medium text-[#10233F] border border-slate-300 rounded-lg hover:bg-slate-50"
                >
                  {tr('Save Draft', 'Enregistrer le brouillon')}
                </button>
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => handleSaveDraft(undefined, 'income')}
                  className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium text-white bg-[#10233F] rounded-lg hover:bg-[#183256]"
                >
                  <span>{tr('Save & Next: Income Statement', 'Enregistrer & Suivant : Compte de résultat')}</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>
        )}

        {/* STEP 2: INCOME STATEMENT */}
        {draft && workingSummary && activeStep === 'income' && (
          <div className="space-y-6">
            <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
              <div className="px-6 py-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="font-display text-lg font-bold text-[#10233F]">
                    {tr('Income Statement', 'Compte de résultat')} ({draft.label} · {hasDraftCurrency ? draft.currency : tr('No currency selected', 'Aucune devise')})
                  </h2>
                  <p className="text-xs text-slate-500">
                    {tr(
                      'Subtotals (Value Added, EBITDA, Operating Result, Profit Before Tax) calculate automatically when underlying lines are entered.',
                      'Les soldes intermédiaires (Valeur ajoutée, EBE/EBITDA, Résultat d’exploitation, RCAI) se calculent automatiquement dès que les lignes sont saisies.'
                    )}
                  </p>
                </div>
                <span className="text-xs font-mono text-slate-500">
                  {hasDraftCurrency
                    ? tr(`All amounts in ${draft.currency}`, `Tous les montants en ${draft.currency}`)
                    : tr('Select currency above', 'Sélectionnez une devise ci-dessus')}
                </span>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-slate-200 bg-[#F6F8FB] text-xs font-medium text-slate-600">
                      <th className="py-2.5 px-4">{tr('Income & Expense Line Item', 'Poste de produits et charges')}</th>
                      <th className="py-2.5 px-4 text-right">
                        {draft.label} ({hasDraftCurrency ? draft.currency : tr('No currency selected', 'Aucune devise')})
                      </th>
                      <th className="py-2.5 px-4 text-right">
                        {priorYearRecord ? `${priorYearRecord.label} (${priorYearRecord.currency || tr('No currency', 'Aucune devise')})` : tr('Prior Year', 'Exercice N-1')}
                      </th>
                      <th className="py-2.5 px-4 text-right">{tr('Input State', 'État de saisie')}</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr>
                      <td colSpan={4} className="py-2 px-4 bg-slate-50 text-xs font-semibold text-[#10233F]">
                        {tr('Revenue & Operating Income', 'Chiffre d’affaires & Produits d’exploitation')}
                      </td>
                    </tr>
                    {renderInputRow({
                      key: 'revenue',
                      label: tr('Annual Revenue (Turnover)', 'Chiffre d’affaires net (CA)'),
                      explanation: tr('Total net invoiced sales of goods and services excluding VAT.', 'Total des ventes nettes facturées de biens et services hors TVA.'),
                      required: 'Mandatory',
                      example: '2,400,000',
                    })}
                    {renderInputRow({
                      key: 'productionOrOperatingRevenue',
                      label: tr('Production Sold / Stored Production', 'Production vendue / stockée'),
                      explanation: tr('Operating production value if tracked separately from invoiced sales.', 'Production de l’exercice si suivie séparément des ventes facturées.'),
                      required: 'Optional',
                      example: '2,400,000',
                    })}
                    {renderInputRow({
                      key: 'otherOperatingIncome',
                      label: tr('Other Operating Income', 'Autres produits d’exploitation / Subventions'),
                      explanation: tr('Operating grants, ancillary fees, or secondary operating revenues.', 'Subventions d’exploitation, redevances ou produits annexes.'),
                      required: 'Optional',
                      example: '0',
                    })}

                    <tr>
                      <td colSpan={4} className="py-2 px-4 bg-slate-50 text-xs font-semibold text-[#10233F]">
                        {tr('Operating Expenses', 'Charges d’exploitation')}
                      </td>
                    </tr>
                    {renderInputRow({
                      key: 'purchases',
                      label: tr('Purchases & Cost of Goods Sold', 'Achats consommés & Coût des ventes'),
                      explanation: tr('Raw materials, merchandise, and direct subcontractor production costs.', 'Matières premières, marchandises et sous-traitance directe.'),
                      required: 'Mandatory',
                      example: '1,000,000',
                    })}
                    {renderInputRow({
                      key: 'externalExpenses',
                      label: tr('External Expenses', 'Autres achats et charges externes'),
                      explanation: tr('Rent, utilities, insurance, maintenance, marketing, and external services.', 'Loyers, énergie, assurances, entretien, honoraires et services externes.'),
                      required: 'Mandatory',
                      example: '320,000',
                    })}
                    {renderInputRow({
                      key: 'personnelCosts',
                      label: tr('Personnel Costs', 'Charges de personnel'),
                      explanation: tr('Gross salaries, employer social security contributions, and staff benefits.', 'Salaires bruts, charges sociales patronales et avantages.'),
                      required: 'Mandatory',
                      example: '720,000',
                    })}
                    {renderInputRow({
                      key: 'taxesAndDuties',
                      label: tr('Taxes and Duties (Operating)', 'Impôts, taxes et versements assimilés'),
                      explanation: tr('Non-income local business taxes, stamp duties, or operating levies.', 'Impôts locaux, CFE/CVAE et taxes d’exploitation hors impôt sur les bénéfices.'),
                      required: 'Optional',
                      example: '12,000',
                    })}
                    {renderInputRow({
                      key: 'otherOperatingExpenses',
                      label: tr('Other Operating Expenses', 'Autres charges de gestion courante'),
                      explanation: tr('Royalties, management fees, or miscellaneous operating charges.', 'Redevances, frais de gestion ou autres charges courantes.'),
                      required: 'Optional',
                      example: '0',
                    })}
                    {renderInputRow({
                      key: 'employeeHeadcount',
                      label: tr('Average Employee Headcount (FTE)', 'Effectif moyen (ETP)'),
                      explanation: tr('Used to compute Value Added per Employee and SME size tier.', 'Permet de calculer la valeur ajoutée par salarié et la catégorie d’entreprise.'),
                      required: 'Optional',
                      example: '34',
                    })}

                    <tr>
                      <td colSpan={4} className="py-2 px-4 bg-slate-50 text-xs font-semibold text-[#10233F]">
                        {tr('Operating Performance (Auto-Calculated Subtotals)', 'Performance opérationnelle (sous-totaux calculés)')}
                      </td>
                    </tr>
                    {renderSubtotalRow(
                      tr('Value Added (Revenue - Purchases - External Expenses)', 'Valeur ajoutée (CA - Achats - Charges externes)'),
                      workingSummary.valueAdded,
                      priorYearSummary?.valueAdded
                    )}
                    {renderSubtotalRow(
                      tr('EBITDA (Operating Cash Profitability)', 'EBE / EBITDA (Excédent brut d’exploitation)'),
                      workingSummary.ebitda,
                      priorYearSummary?.ebitda
                    )}
                    {renderInputRow({
                      key: 'depreciationAndProvisions',
                      label: tr('Depreciation, Amortization & Provisions', 'Dotations aux amortissements et provisions'),
                      explanation: tr('Non-cash annual wear-and-tear charge on fixed assets and operating provisions.', 'Charges annuelles calculées sur les immobilisations et risques d’exploitation.'),
                      required: 'Mandatory',
                      example: '170,000',
                    })}
                    {renderSubtotalRow(
                      tr('Operating Result / EBIT (EBITDA - Depreciation)', 'Résultat d’exploitation / EBIT'),
                      workingSummary.operatingResult,
                      priorYearSummary?.operatingResult
                    )}

                    <tr>
                      <td colSpan={4} className="py-2 px-4 bg-slate-50 text-xs font-semibold text-[#10233F]">
                        {tr('Financial & Net Result', 'Résultat financier & Résultat net')}
                      </td>
                    </tr>
                    {renderInputRow({
                      key: 'financialIncome',
                      label: tr('Financial Income', 'Produits financiers'),
                      explanation: tr('Interest earned on cash balances or financial investments.', 'Intérêts perçus sur placements de trésorerie ou participations.'),
                      required: 'Optional',
                      example: '2,000',
                    })}
                    {renderInputRow({
                      key: 'financialExpenses',
                      label: tr('Financial Expenses (Interest Paid)', 'Charges financières (intérêts payés)'),
                      explanation: tr('Interest and bank charges on loans, credit lines, and leases.', 'Intérêts d’emprunts, frais financiers et commissions bancaires.'),
                      required: 'Mandatory',
                      example: '36,000',
                    })}
                    {renderSubtotalRow(
                      tr('Profit Before Tax (EBIT + Fin. Income - Fin. Expenses)', 'Résultat courant avant impôts (RCAI)'),
                      workingSummary.profitBeforeTax,
                      priorYearSummary?.profitBeforeTax
                    )}
                    {renderInputRow({
                      key: 'incomeTax',
                      label: tr('Corporate Income Tax', 'Impôt sur les bénéfices'),
                      explanation: tr('Income tax expense for the reporting year.', 'Charge d’impôt sur les sociétés de l’exercice.'),
                      required: 'Optional',
                      example: '34,000',
                    })}
                    {renderSubtotalRow(
                      tr('Net Result (Auto-calculated or from Balance Sheet)', 'Résultat net (calculé ou repris du Bilan)'),
                      workingSummary.computedNetResult,
                      priorYearSummary?.computedNetResult,
                      true
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
              <button
                type="button"
                onClick={() => setActiveStep('bilan')}
                className="px-4 py-2 text-xs font-medium text-slate-700 border border-slate-200 rounded-lg hover:bg-slate-50"
              >
                {tr('Back to Balance Sheet', 'Retour au Bilan')}
              </button>
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => handleSaveDraft()}
                  className="px-4 py-2.5 text-xs font-medium text-[#10233F] border border-slate-300 rounded-lg hover:bg-slate-50"
                >
                  {tr('Save Draft', 'Enregistrer le brouillon')}
                </button>
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => handleSaveDraft(undefined, 'cashflow')}
                  className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium text-white bg-[#10233F] rounded-lg hover:bg-[#183256]"
                >
                  <span>{tr('Save & Next: Cash Flow Statement', 'Enregistrer & Suivant : Tableau des flux')}</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>
        )}

        {/* STEP 3: CASH FLOW STATEMENT */}
        {draft && workingSummary && activeStep === 'cashflow' && (
          <div className="space-y-6">
            {(workingSummary.operatingCashFlowComputed === null ||
              workingSummary.investingCashFlowComputed === null ||
              workingSummary.financingCashFlowComputed === null) && (
              <div className="rounded-xl border border-amber-200 bg-[#F6EFE2] p-4 flex items-start gap-3 text-xs text-[#10233F]">
                <AlertTriangle className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
                <div>
                  <div className="font-semibold">
                    {tr(`Cash Flow Reconciliation Notice (${draft.label})`, `Note de complétude des flux (${draft.label})`)}
                  </div>
                  <p className="mt-0.5 text-slate-700">
                    {tr(
                      'Missing sections remain explicitly incomplete and are never invented:',
                      'Les rubriques non renseignées restent explicitement incomplètes et ne sont jamais estimées :'
                    )}{' '}
                    {[
                      workingSummary.operatingCashFlowComputed === null ? tr('Operating Cash Flow', 'Flux d’exploitation') : null,
                      workingSummary.investingCashFlowComputed === null ? tr('Investing Cash Flow', 'Flux d’investissement') : null,
                      workingSummary.financingCashFlowComputed === null ? tr('Financing Cash Flow', 'Flux de financement') : null,
                      draft.cfads === null || draft.annualDebtService === null
                        ? tr('CFADS / Scheduled Debt Service (for DSCR)', 'CFADS / Service de la dette (pour DSCR)')
                        : null,
                    ]
                      .filter(Boolean)
                      .join(' · ')}
                    .
                  </p>
                </div>
              </div>
            )}

            <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
              <div className="px-6 py-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="font-display text-lg font-bold text-[#10233F]">
                    {tr('Cash Flow Statement', 'Tableau des flux de trésorerie')} ({draft.label} · {hasDraftCurrency ? draft.currency : tr('No currency selected', 'Aucune devise')})
                  </h2>
                  <p className="text-xs text-slate-500">
                    {tr(
                      'Cash movements across operating, investing, and financing activities plus debt service coverage inputs.',
                      'Flux de trésorerie liés à l’exploitation, l’investissement et le financement, ainsi que les données de couverture de dette.'
                    )}
                  </p>
                </div>
                <span className="text-xs font-mono text-slate-500">
                  {hasDraftCurrency
                    ? tr(`All amounts in ${draft.currency}`, `Tous les montants en ${draft.currency}`)
                    : tr('Select currency above', 'Sélectionnez une devise ci-dessus')}
                </span>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-slate-200 bg-[#F6F8FB] text-xs font-medium text-slate-600">
                      <th className="py-2.5 px-4">{tr('Cash Flow Line Item', 'Poste de flux de trésorerie')}</th>
                      <th className="py-2.5 px-4 text-right">
                        {draft.label} ({hasDraftCurrency ? draft.currency : tr('No currency selected', 'Aucune devise')})
                      </th>
                      <th className="py-2.5 px-4 text-right">
                        {priorYearRecord ? `${priorYearRecord.label} (${priorYearRecord.currency || tr('No currency', 'Aucune devise')})` : tr('Prior Year', 'Exercice N-1')}
                      </th>
                      <th className="py-2.5 px-4 text-right">{tr('Input State', 'État de saisie')}</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr>
                      <td colSpan={4} className="py-2 px-4 bg-slate-50 text-xs font-semibold text-[#10233F]">
                        {tr('Operating Activities & Debt Service Capacity', 'Activités opérationnelles & Capacité de remboursement')}
                      </td>
                    </tr>
                    {renderInputRow({
                      key: 'cashGeneratedFromOperations',
                      label: tr('Cash Generated from Operations (Optional breakdown)', 'Capacité d’autofinancement (détail optionnel)'),
                      explanation: tr('Operating cash profit before working capital changes.', 'Trésorerie générée par l’activité avant variation du BFR.'),
                      required: 'Optional',
                      example: '320,000',
                    })}
                    {renderInputRow({
                      key: 'workingCapitalChanges',
                      label: tr('Working Capital Changes (Optional breakdown)', 'Variation du BFR (détail optionnel)'),
                      explanation: tr('Cash impact of inventory, receivable, and payable swings (+/-).', 'Impact sur la trésorerie de la variation des stocks, créances et dettes (+/-).'),
                      required: 'Optional',
                      example: '-30,000',
                    })}
                    {renderInputRow({
                      key: 'operatingCashFlow',
                      label: tr('Operating Cash Flow (Direct Total)', 'Flux net de trésorerie d’exploitation'),
                      explanation: tr('Net cash generated by core operations after working capital.', 'Trésorerie nette générée par l’activité après variation du BFR.'),
                      required: 'Mandatory',
                      example: '290,000',
                    })}
                    {renderInputRow({
                      key: 'cfads',
                      label: tr('CFADS (Cash Available for Debt Service)', 'CFADS (Trésorerie disponible pour la dette)'),
                      explanation: tr('Net operating cash available to pay bank principal and interest (used for DSCR).', 'Flux disponible pour couvrir le capital et les intérêts des emprunts (calcul du DSCR).'),
                      required: 'Mandatory',
                      example: '270,000',
                    })}
                    {renderInputRow({
                      key: 'annualDebtService',
                      label: tr('Annual Scheduled Debt Service', 'Service annuel de la dette (annuités)'),
                      explanation: tr('Total principal repayments + interest due during the year (used for DSCR).', 'Total du principal remboursé et des intérêts dus sur l’exercice (calcul du DSCR).'),
                      required: 'Mandatory',
                      example: '180,000',
                    })}
                    {renderSubtotalRow(tr('Subtotal: Operating Cash Flow', 'Sous-total : Flux d’exploitation'), workingSummary.operatingCashFlowComputed, priorYearSummary?.operatingCashFlowComputed)}

                    <tr>
                      <td colSpan={4} className="py-2 px-4 bg-slate-50 text-xs font-semibold text-[#10233F]">
                        {tr('Investing Activities', 'Activités d’investissement')}
                      </td>
                    </tr>
                    {renderInputRow({
                      key: 'equipmentAcquisitions',
                      label: tr('Equipment & Capex Acquisitions (Optional breakdown)', 'Acquisitions d’immobilisations (détail optionnel)'),
                      explanation: tr('Capital spent acquiring machinery, property, or software.', 'Investissements matériels, immobiliers ou logiciels réalisés sur l’année.'),
                      required: 'Optional',
                      example: '220,000',
                    })}
                    {renderInputRow({
                      key: 'otherInvestments',
                      label: tr('Other Investments / Asset Disposals', 'Autres investissements / Cessions d’actifs'),
                      explanation: tr('Net proceeds or outlays on other non-current investments.', 'Encaissements de cessions ou autres mouvements d’actifs immobilisés.'),
                      required: 'Optional',
                      example: '0',
                    })}
                    {renderInputRow({
                      key: 'investingCashFlow',
                      label: tr('Investing Cash Flow (Direct Total, signed)', 'Flux net lié à l’investissement (total signé)'),
                      explanation: tr('Usually negative when investing in equipment or expansion.', 'Généralement négatif lors des phases d’équipement ou de croissance.'),
                      required: 'Mandatory',
                      example: '-180,000',
                    })}
                    {renderSubtotalRow(tr('Subtotal: Investment Cash Flow', 'Sous-total : Flux d’investissement'), workingSummary.investingCashFlowComputed, priorYearSummary?.investingCashFlowComputed)}

                    <tr>
                      <td colSpan={4} className="py-2 px-4 bg-slate-50 text-xs font-semibold text-[#10233F]">
                        {tr('Financing Activities', 'Activités de financement')}
                      </td>
                    </tr>
                    {renderInputRow({
                      key: 'newLoans',
                      label: tr('New Loans Drawn (Optional breakdown)', 'Nouveaux emprunts souscrits (optionnel)'),
                      explanation: tr('New bank or lease facilities received during the year.', 'Tirages sur nouveaux crédits bancaires ou financements au cours de l’exercice.'),
                      required: 'Optional',
                      example: '120,000',
                    })}
                    {renderInputRow({
                      key: 'loanRepayments',
                      label: tr('Loan Principal Repayments (Optional breakdown)', 'Remboursements d’emprunts en capital (optionnel)'),
                      explanation: tr('Scheduled principal repayments on existing debt.', 'Échéances en capital remboursées sur les dettes existantes.'),
                      required: 'Optional',
                      example: '150,000',
                    })}
                    {renderInputRow({
                      key: 'capitalContributions',
                      label: tr('Capital Contributions (Optional)', 'Apports en capital / Augmentations (optionnel)'),
                      explanation: tr('Fresh equity injected by shareholders.', 'Nouveaux apports en fonds propres réalisés par les associés.'),
                      required: 'Optional',
                      example: '0',
                    })}
                    {renderInputRow({
                      key: 'dividendsPaid',
                      label: tr('Dividends Paid (Optional)', 'Dividendes versés (optionnel)'),
                      explanation: tr('Cash distributed to shareholders during the period.', 'Dividendes distribués aux actionnaires durant l’exercice.'),
                      required: 'Optional',
                      example: '25,000',
                    })}
                    {renderInputRow({
                      key: 'financingCashFlow',
                      label: tr('Financing Cash Flow (Direct Total, signed)', 'Flux net lié au financement (total signé)'),
                      explanation: tr('Net cash from new loans/equity minus repayments and dividends.', 'Flux net des nouveaux emprunts/apports moins remboursements et dividendes.'),
                      required: 'Mandatory',
                      example: '-90,000',
                    })}
                    {renderSubtotalRow(tr('Subtotal: Financing Cash Flow', 'Sous-total : Flux de financement'), workingSummary.financingCashFlowComputed, priorYearSummary?.financingCashFlowComputed)}

                    <tr>
                      <td colSpan={4} className="py-2 px-4 bg-slate-50 text-xs font-semibold text-[#10233F]">
                        {tr('Cash Balance Reconciliation', 'Variation & Réconciliation de trésorerie')}
                      </td>
                    </tr>
                    {renderInputRow({
                      key: 'openingCashBalance',
                      label: tr('Opening Cash Balance', 'Trésorerie d’ouverture'),
                      explanation: tr('Cash held at the start of the financial year.', 'Trésorerie disponible au début de l’exercice.'),
                      required: 'Optional',
                      example: '130,000',
                    })}
                    {renderSubtotalRow(
                      tr('Net Change in Cash (Operating + Investing + Financing)', 'Variation nette de trésorerie'),
                      workingSummary.netChangeInCash,
                      priorYearSummary?.netChangeInCash
                    )}
                    {renderSubtotalRow(
                      tr('Closing Cash Balance', 'Trésorerie de clôture'),
                      workingSummary.closingCashBalance,
                      priorYearSummary?.closingCashBalance,
                      true
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
              <button
                type="button"
                onClick={() => setActiveStep('income')}
                className="px-4 py-2 text-xs font-medium text-slate-700 border border-slate-200 rounded-lg hover:bg-slate-50"
              >
                {tr('Back to Income Statement', 'Retour au Compte de résultat')}
              </button>
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => handleSaveDraft()}
                  className="px-4 py-2.5 text-xs font-medium text-[#10233F] border border-slate-300 rounded-lg hover:bg-slate-50"
                >
                  {tr('Save Draft', 'Enregistrer le brouillon')}
                </button>
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => handleSaveDraft('validated', 'analysis')}
                  className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium text-white bg-[#10233F] rounded-lg hover:bg-[#183256]"
                >
                  <span>{tr('Save & View Financial Analysis', 'Enregistrer & Voir l’analyse financière')}</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>
        )}

        {/* STEP 4: SEPARATE FINANCIAL ANALYSIS DASHBOARD */}
        {activeStep === 'analysis' && (
          <div className="space-y-6">
            {!workingSummary ? (
              <div className="bg-white border border-slate-200 rounded-2xl p-8 space-y-4">
                <div className="flex items-center gap-2 text-[#10233F] font-semibold">
                  <BarChart3 className="w-5 h-5" />
                  <span>
                    {tr(
                      `Insufficient Data for FY ${selectedYear} Financial Analysis`,
                      `Données insuffisantes pour l’analyse financière ${selectedYear}`
                    )}
                  </span>
                </div>
                <p className="text-sm text-slate-600">
                  {tr(
                    `No financial statements have been entered for FY ${selectedYear} yet. Complete your Balance Sheet and Income Statement to unlock liquidity, solvency, profitability, and DSCR diagnostics.`,
                    `Aucun état financier n’a encore été saisi pour ${selectedYear}. Complétez le Bilan et le Compte de résultat pour afficher les indicateurs de liquidité, solvabilité, rentabilité et DSCR.`
                  )}
                </p>
                <button
                  type="button"
                  onClick={() => startManualDraftForYear(selectedYear)}
                  className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium text-white bg-[#10233F] rounded-lg hover:bg-[#183256]"
                >
                  <span>{tr(`Enter FY ${selectedYear} Financial Data`, `Saisir les données ${selectedYear}`)}</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            ) : (
              <>
                <div className="rounded-xl border border-[#B89555]/50 bg-[#F6EFE2] px-4 py-3 text-xs text-[#10233F] flex flex-wrap items-center justify-between gap-2">
                  <span>
                    <strong>{tr('Preliminary automated analysis — not a bank credit decision.', 'Analyse automatisée préliminaire — ne constitue pas une décision d’octroi bancaire.')}</strong>{' '}
                    {tr(
                      'Liquidity, profitability, debt, and multi-period growth metrics below reflect only entered or verified figures; missing values stay blank.',
                      'Les indicateurs de liquidité, rentabilité, endettement et évolution ci-dessous reflètent uniquement les montants saisis ou vérifiés ; les données absentes restent vides.'
                    )}
                  </span>
                  <span className="font-mono font-semibold">{tr('Health Check & Multi-Year Spread', 'Synthèse & Comparatif pluriannuel')}</span>
                </div>

                {/* 6 Overview Cards */}
                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
                  {[
                    { label: `${tr('Revenue', 'Chiffre d’affaires')} (${draft?.label})`, value: formatCellMoney(draft?.revenue, workingSummary.currency) },
                    { label: tr('EBITDA', 'EBE / EBITDA'), value: formatCellMoney(workingSummary.ebitda, workingSummary.currency) },
                    { label: tr('Net Result', 'Résultat net'), value: formatCellMoney(workingSummary.computedNetResult, workingSummary.currency) },
                    { label: tr('Total Assets', 'Total Actif'), value: formatCellMoney(workingSummary.totalAssets, workingSummary.currency) },
                    { label: tr('Financial Debt', 'Dette financière'), value: formatCellMoney(workingSummary.totalFinancialDebt, workingSummary.currency) },
                    { label: tr('Cash Position', 'Trésorerie'), value: formatCellMoney(draft?.cashAndEquivalents, workingSummary.currency) },
                  ].map((card) => (
                    <div key={card.label} className="bg-white border border-slate-200 rounded-xl p-4">
                      <div className="text-xs text-slate-500 truncate">{card.label}</div>
                      <div className="mt-1.5 font-mono text-base font-bold text-[#10233F] tabular-nums">{card.value}</div>
                    </div>
                  ))}
                </div>

                {/* Multi-Year Evolution Charts (Currency-Isolated) */}
                {(() => {
                  const sameCurrencySummaries = isValidCurrencyCode(workingSummary.currency)
                    ? allSummaries.filter((s) => s.summary.currency === workingSummary.currency)
                    : [];
                  const otherCurrencyYears = allSummaries.filter(
                    (s) => isValidCurrencyCode(s.summary.currency) && s.summary.currency !== workingSummary.currency
                  );
                  if (!isValidCurrencyCode(workingSummary.currency)) {
                    return (
                      <CurrencyRequiredBanner
                        message={tr(
                          'Select a currency for this financial year before viewing multi-year charts.',
                          'Sélectionnez une devise pour cet exercice avant d’afficher les graphiques pluriannuels.'
                        )}
                      />
                    );
                  }
                  return (
                    <>
                      {otherCurrencyYears.length > 0 && (
                        <div className="p-4 rounded-xl border border-amber-200 bg-[#F6EFE2] text-xs text-[#10233F]">
                          <strong>{tr('Currency Separation:', 'Séparation des devises :')}</strong>{' '}
                          {tr('Multi-year comparison charts below display only periods recorded in', 'Les graphiques ci-dessous n’affichent que les exercices enregistrés en')}{' '}
                          <strong>{workingSummary.currency}</strong>.{' '}
                          {tr('Excluded periods in other currencies:', 'Exercices exclus car saisis dans une autre devise :')}{' '}
                          {otherCurrencyYears.map((o) => `${o.record.label} (${o.summary.currency})`).join(', ')}.{' '}
                          {tr('Amounts across different currencies are never combined.', 'Les montants de devises différentes ne sont jamais cumulés.')}
                        </div>
                      )}
                      {sameCurrencySummaries.length > 0 && (
                        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                          {/* Chart 1: Revenue, EBITDA & Net Profit Evolution */}
                          <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
                            <h2 className="font-display text-base font-semibold text-[#10233F]">
                              {tr('Revenue, EBITDA & Net Result Evolution', 'Évolution CA, EBE/EBITDA & Résultat net')} ({workingSummary.currency})
                            </h2>
                            <div className="space-y-3.5">
                              {(() => {
                                const maxVal = Math.max(
                                  1,
                                  ...sameCurrencySummaries.map((s) =>
                                    Math.max(
                                      Math.abs(s.record.revenue ?? 0),
                                      Math.abs(s.summary.ebitda ?? 0),
                                      Math.abs(s.summary.computedNetResult ?? 0)
                                    )
                                  )
                                );
                                return sameCurrencySummaries.map((s) => {
                                  const revPct = Math.round(((s.record.revenue ?? 0) / maxVal) * 100);
                                  const ebitdaPct = Math.round(((s.summary.ebitda ?? 0) / maxVal) * 100);
                                  const netPct = Math.max(0, Math.round(((s.summary.computedNetResult ?? 0) / maxVal) * 100));
                                  return (
                                    <div key={s.record.id} className="space-y-1.5">
                                      <div className="flex flex-wrap justify-between text-xs gap-2">
                                        <span className="font-mono font-semibold text-[#10233F]">{s.record.label}</span>
                                        <span className="font-mono tabular-nums text-slate-600">
                                          {tr('Rev', 'CA')} {formatCellMoney(s.record.revenue, s.summary.currency)} ·{' '}
                                          {tr('EBITDA', 'EBE')} {formatCellMoney(s.summary.ebitda, s.summary.currency)} ·{' '}
                                          {tr('Net', 'Rés. net')} {formatCellMoney(s.summary.computedNetResult, s.summary.currency)}
                                        </span>
                                      </div>
                                      <div className="space-y-1">
                                        <div className="h-2.5 bg-slate-100 rounded overflow-hidden">
                                          <div className="h-full bg-[#10233F]" style={{ width: `${Math.max(0, revPct)}%` }} />
                                        </div>
                                        <div className="h-2 bg-slate-100 rounded overflow-hidden">
                                          <div className="h-full bg-[#B89555]" style={{ width: `${Math.max(0, ebitdaPct)}%` }} />
                                        </div>
                                        <div className="h-1.5 bg-slate-100 rounded overflow-hidden">
                                          <div className="h-full bg-emerald-600" style={{ width: `${netPct}%` }} />
                                        </div>
                                      </div>
                                    </div>
                                  );
                                });
                              })()}
                            </div>
                            <div className="flex flex-wrap items-center gap-5 pt-2 text-xs text-slate-600">
                              <span className="inline-flex items-center gap-1.5"><span className="w-3 h-2 bg-[#10233F] rounded-sm" />{tr('Revenue', 'Chiffre d’affaires')}</span>
                              <span className="inline-flex items-center gap-1.5"><span className="w-3 h-2 bg-[#B89555] rounded-sm" />{tr('EBITDA', 'EBE / EBITDA')}</span>
                              <span className="inline-flex items-center gap-1.5"><span className="w-3 h-2 bg-emerald-600 rounded-sm" />{tr('Net Profit', 'Résultat net')}</span>
                            </div>
                          </div>

                          {/* Chart 2: Debt vs Equity & Cash-Flow Evolution */}
                          <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
                            <h2 className="font-display text-base font-semibold text-[#10233F]">
                              {tr('Debt vs. Equity & Operating Cash Flow', 'Dette vs Capitaux propres & Flux d’exploitation')} ({workingSummary.currency})
                            </h2>
                            <div className="space-y-3.5">
                              {(() => {
                                const maxVal = Math.max(
                                  1,
                                  ...sameCurrencySummaries.map((s) =>
                                    Math.max(
                                      Math.abs(s.summary.totalEquity ?? 0),
                                      Math.abs(s.summary.totalFinancialDebt ?? 0),
                                      Math.abs(s.summary.operatingCashFlowComputed ?? 0)
                                    )
                                  )
                                );
                                return sameCurrencySummaries.map((s) => {
                                  const eqPct = Math.max(0, Math.round(((s.summary.totalEquity ?? 0) / maxVal) * 100));
                                  const debtPct = Math.max(0, Math.round(((s.summary.totalFinancialDebt ?? 0) / maxVal) * 100));
                                  const ocfPct = Math.max(0, Math.round(((s.summary.operatingCashFlowComputed ?? 0) / maxVal) * 100));
                                  const rawDscr = s.summary.indicators.find((i) => i.key === 'dscr')?.formatted;
                                  const dscrVal = rawDscr && rawDscr !== 'Missing input' ? rawDscr : tr('Missing', 'Manquant');
                                  return (
                                    <div key={s.record.id} className="space-y-1.5">
                                      <div className="flex flex-wrap justify-between text-xs gap-2">
                                        <span className="font-mono font-semibold text-[#10233F]">{s.record.label} (DSCR {dscrVal})</span>
                                        <span className="font-mono tabular-nums text-slate-600">
                                          {tr('Eq', 'CP')} {formatCellMoney(s.summary.totalEquity, s.summary.currency)} ·{' '}
                                          {tr('Debt', 'Dette')} {formatCellMoney(s.summary.totalFinancialDebt, s.summary.currency)} ·{' '}
                                          {tr('OCF', 'Flux expl.')} {formatCellMoney(s.summary.operatingCashFlowComputed, s.summary.currency)}
                                        </span>
                                      </div>
                                      <div className="space-y-1">
                                        <div className="h-2.5 bg-slate-100 rounded overflow-hidden">
                                          <div className="h-full bg-emerald-700" style={{ width: `${eqPct}%` }} />
                                        </div>
                                        <div className="h-2 bg-slate-100 rounded overflow-hidden">
                                          <div className="h-full bg-[#10233F]" style={{ width: `${debtPct}%` }} />
                                        </div>
                                        <div className="h-1.5 bg-slate-100 rounded overflow-hidden">
                                          <div className="h-full bg-[#B89555]" style={{ width: `${ocfPct}%` }} />
                                        </div>
                                      </div>
                                    </div>
                                  );
                                });
                              })()}
                            </div>
                            <div className="flex flex-wrap items-center gap-5 pt-2 text-xs text-slate-600">
                              <span className="inline-flex items-center gap-1.5"><span className="w-3 h-2 bg-emerald-700 rounded-sm" />{tr('Equity', 'Capitaux propres')}</span>
                              <span className="inline-flex items-center gap-1.5"><span className="w-3 h-2 bg-[#10233F] rounded-sm" />{tr('Financial Debt', 'Dette financière')}</span>
                              <span className="inline-flex items-center gap-1.5"><span className="w-3 h-2 bg-[#B89555] rounded-sm" />{tr('Operating Cash Flow', 'Flux de trésorerie d’exploitation')}</span>
                            </div>
                          </div>
                        </div>
                      )}
                    </>
                  );
                })()}

                {/* Indicator Category Filter */}
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="inline-flex flex-wrap gap-1 p-1 bg-white border border-slate-200 rounded-xl">
                    {(
                      [
                        ['all', tr('All Ratios', 'Tous les ratios')],
                        ['liquidity', tr('Liquidity', 'Liquidité')],
                        ['solvency', tr('Solvency', 'Solvabilité')],
                        ['profitability', tr('Profitability', 'Rentabilité')],
                        ['cashflow_ops', tr('Cash Flow & Operations', 'Trésorerie & Exploitation')],
                      ] as const
                    ).map(([cat, lbl]) => (
                      <button
                        key={cat}
                        type="button"
                        onClick={() => setAnalysisCategory(cat)}
                        className={`px-3.5 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap ${
                          analysisCategory === cat ? 'bg-[#10233F] text-white' : 'text-slate-600 hover:text-[#10233F]'
                        }`}
                      >
                        {lbl}
                      </button>
                    ))}
                  </div>
                  <span className="text-xs text-slate-500">
                    {tr('Selected period:', 'Exercice sélectionné :')} {workingSummary.label}
                  </span>
                </div>

                {/* Calculated Indicator Cards */}
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {workingSummary.indicators
                    .filter((ind) => {
                      if (analysisCategory === 'all') return true;
                      if (analysisCategory === 'cashflow_ops') {
                        return ind.category === 'cash_flow' || ind.category === 'debt_service' || ind.category === 'operational';
                      }
                      return ind.category === analysisCategory;
                    })
                    .map(renderIndicatorCard)}
                </div>

                {/* Plain-Language Traceable Interpretations (strictly data-driven, never fabricated) */}
                <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
                  <div>
                    <h2 className="font-display text-lg font-bold text-[#10233F]">
                      {tr('Plain-Language Financial Interpretation', 'Lecture analytique en langage clair')} ({workingSummary.label})
                    </h2>
                    <p className="text-xs text-slate-500">
                      {tr(
                        'Observations are generated strictly from supplied financial figures; incomplete inputs do not produce synthetic scores.',
                        'Les observations sont générées exclusivement à partir des chiffres saisis ; les données incomplètes ne donnent lieu à aucun score artificiel.'
                      )}
                    </p>
                  </div>
                  {interpretations.length === 0 ? (
                    <div className="p-4 rounded-xl bg-[#F6F8FB] border border-slate-200 text-xs text-slate-600">
                      {tr(
                        'Enter complete Revenue, Debt, Cash Flow, and Balance Sheet items to generate multi-year financial interpretations.',
                        'Complétez le chiffre d’affaires, la dette, les flux de trésorerie et le bilan pour générer l’interprétation pluriannuelle.'
                      )}
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {interpretations.map((item) => (
                        <div key={item.id} className="p-4 rounded-xl bg-[#F6F8FB] border border-slate-200 space-y-1.5">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div className="text-sm font-semibold text-[#10233F]">
                              {item.category} · {item.title}
                            </div>
                            <StatusText
                              label={
                                item.severity === 'positive'
                                  ? tr('Strength', 'Point fort')
                                  : item.severity === 'caution'
                                    ? tr('Monitor', 'À surveiller')
                                    : tr('Review', 'Attention')
                              }
                              tone={item.severity === 'positive' ? 'success' : item.severity === 'caution' ? 'warning' : 'danger'}
                            />
                          </div>
                          <p className="text-xs text-slate-700 leading-relaxed">{item.message}</p>
                          <div className="text-[11px] font-mono text-slate-500">
                            {tr('Based on:', 'Fondé sur :')} {item.triggeredBy.join(' · ')}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </>
            )}
          </div>
        )}
      </div>
    </PortalLayout>
  );
};
