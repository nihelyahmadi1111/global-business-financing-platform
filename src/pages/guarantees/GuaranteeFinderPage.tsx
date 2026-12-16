import React, { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import {
  ChevronDown,
  ChevronRight,
  Compass,
  FolderPlus,
  Search,
} from 'lucide-react';
import { CurrencyRequiredBanner, CurrencySelector } from '../../components/CurrencySelector.tsx';
import {
  GuaranteeDemoBadge,
  GuaranteeOutcomeLabel,
  GuaranteeProgrammeStatusText,
  GuaranteesShell,
} from '../../components/guarantees/GuaranteesShell.tsx';
import { useLanguage } from '../../context/LanguageContext.tsx';
import { useWorkspace } from '../../context/WorkspaceContext.tsx';
import { useGuaranteesCatalogue } from '../../hooks/useGuaranteesCatalogue.ts';
import { computeFinancialYearSummary } from '../../services/diagnosticEngine.ts';
import type {
  EligibilityAssessment,
  EligibilityOutcome,
  GuidedCheckAnswers,
  ProgrammeEligibilityResult,
} from '../../types/guarantees.ts';
import { isValidCurrencyCode } from '../../utils/currencies.ts';

const SECTORS = [
  'Manufacturing & Precision Engineering',
  'Software, SaaS & IT Services',
  'Healthcare & MedTech',
  'Wholesale & International Trade',
  'Clean Energy & Environmental Tech',
  'Logistics & Supply Chain',
  'Construction & Infrastructure',
  'Professional & Business Services',
];

const SECTOR_LABELS_FR: Record<string, string> = {
  'Manufacturing & Precision Engineering': 'Industrie & Mécanique de précision',
  'Software, SaaS & IT Services': 'Logiciels, SaaS & Services IT',
  'Healthcare & MedTech': 'Santé & MedTech',
  'Wholesale & International Trade': 'Commerce de gros & Import-Export',
  'Clean Energy & Environmental Tech': 'Énergies propres & Écotechnologies',
  'Logistics & Supply Chain': 'Logistique & Supply Chain',
  'Construction & Infrastructure': 'Construction & Infrastructures',
  'Professional & Business Services': 'Services professionnels & Conseil',
};

const PURPOSES = [
  'equipment_acquisition',
  'working_capital',
  'export_working_capital',
  'innovation_r_and_d',
  'market_expansion',
  'working_capital_or_growth',
];

const PURPOSE_LABELS_FR: Record<string, string> = {
  equipment_acquisition: 'Acquisition d’équipements',
  working_capital: 'Besoin en fonds de roulement',
  export_working_capital: 'Fonds de roulement export',
  innovation_r_and_d: 'Innovation & R&D',
  market_expansion: 'Expansion commerciale / internationale',
  working_capital_or_growth: 'BFR ou financement de croissance',
};

export const GuaranteeFinderPage: React.FC = () => {
  const { lang, tr } = useLanguage();
  const [searchParams] = useSearchParams();
  const initialCountry = searchParams.get('country') || '';
  const navigate = useNavigate();
  const { session, workspace, apiRequest, toast } = useWorkspace();
  const { catalogue, includeDemo, setIncludeDemo, compareIds, toggleCompare } =
    useGuaranteesCatalogue();

  const company = workspace?.companies?.[0];
  const latestFy = useMemo(() => {
    if (!company || !workspace?.financialYears) return undefined;
    return [...workspace.financialYears]
      .filter((f) => f.companyId === company.id)
      .sort((a, b) => b.fiscalYear - a.fiscalYear)[0];
  }, [company, workspace?.financialYears]);

  const latestFySummary = useMemo(
    () => (latestFy ? computeFinancialYearSummary(latestFy) : null),
    [latestFy]
  );

  const [activeMode, setActiveMode] = useState<'guided' | 'browse'>('guided');
  const [browseQuery, setBrowseQuery] = useState('');
  const [browseCountry, setBrowseCountry] = useState(initialCountry);
  const [verifiedOnly, setVerifiedOnly] = useState(false);

  const [answers, setAnswers] = useState<GuidedCheckAnswers>({
    countryCode: initialCountry || company?.jurisdictionCode || 'CH',
    regionCode: '',
    companyAgeYears: company?.incorporationYear ? Math.max(0, 2026 - company.incorporationYear) : null,
    employees: company?.employeeCount ?? null,
    annualTurnover: company?.annualTurnover ?? latestFy?.revenue ?? null,
    balanceSheetTotal: company?.balanceSheetTotal ?? latestFySummary?.totalAssets ?? null,
    turnoverCurrency: '', // Never preselect CHF automatically
    sector: company?.sector || SECTORS[0],
    financingPurpose: 'equipment_acquisition',
    requestedAmount: null,
    requestedCurrency: '', // Never preselect CHF automatically
    termMonths: 48,
    exportSharePct: null,
    isWomanLed: null,
    isViableOrPositiveCashflow:
      latestFySummary && latestFySummary.ebitda !== null ? latestFySummary.ebitda > 0 : null,
    hasCollateralAvailable: null,
    hasExistingPublicGuarantee: null,
    linkedFinancingApplicationId: '',
  });

  useEffect(() => {
    if (!company) return;
    setAnswers((prev) => ({
      ...prev,
      countryCode: initialCountry || prev.countryCode || company.jurisdictionCode || 'CH',
      companyAgeYears:
        prev.companyAgeYears ??
        (company.incorporationYear ? Math.max(0, 2026 - company.incorporationYear) : null),
      employees: prev.employees ?? company.employeeCount ?? null,
      annualTurnover: prev.annualTurnover ?? company.annualTurnover ?? latestFy?.revenue ?? null,
      balanceSheetTotal: prev.balanceSheetTotal ?? company.balanceSheetTotal ?? latestFySummary?.totalAssets ?? null,
      sector: prev.sector || company.sector,
    }));
  }, [company?.id, latestFy?.id, latestFySummary?.totalAssets, initialCountry]);

  const [running, setRunning] = useState(false);
  const [assessment, setAssessment] = useState<EligibilityAssessment | null>(null);
  const [expandedRuleIds, setExpandedRuleIds] = useState<Record<string, boolean>>({});
  const [creatingForId, setCreatingForId] = useState<string | null>(null);
  const [compareBanner, setCompareBanner] = useState<string | null>(null);

  const regionOptions = useMemo(
    () => (catalogue?.regions ?? []).filter((r) => r.countryCode === answers.countryCode),
    [catalogue, answers.countryCode]
  );

  const prefillFromApplication = (appId: string) => {
    const app = (workspace?.applications ?? []).find((a) => a.id === appId);
    if (!app) {
      setAnswers((prev) => ({ ...prev, linkedFinancingApplicationId: '' }));
      return;
    }
    setAnswers((prev) => ({
      ...prev,
      linkedFinancingApplicationId: app.id,
      countryCode: app.jurisdictionCode || prev.countryCode,
      requestedAmount: app.amount,
      requestedCurrency: app.currency || prev.requestedCurrency,
      termMonths: app.desiredTermMonths || prev.termMonths,
    }));
  };

  const handleRunAssessment = async (e: React.FormEvent) => {
    e.preventDefault();
    setRunning(true);
    try {
      const res = await fetch('/api/guarantees/assessments', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(session?.token ? { Authorization: `Bearer ${session.token}` } : {}),
        },
        body: JSON.stringify({ answers, includeDemo }),
      });
      const json = (await res.json()) as { assessment?: EligibilityAssessment; error?: string };
      if (!res.ok || !json.assessment) {
        toast(json.error || tr('Unable to run eligibility assessment.', 'Impossible de lancer l’analyse d’éligibilité.'), 'error');
        return;
      }
      setAssessment(json.assessment);
      toast(
        tr(
          `Indicative check evaluated ${json.assessment.results.length} programmes.`,
          `L’analyse indicative a évalué ${json.assessment.results.length} programmes.`
        ),
        'info'
      );
    } catch {
      toast(tr('Unable to run eligibility assessment.', 'Impossible de lancer l’analyse d’éligibilité.'), 'error');
    } finally {
      setRunning(false);
    }
  };

  const handleStartChecklist = async (resItem: ProgrammeEligibilityResult) => {
    if (!session) {
      navigate('/auth/sign-in');
      return;
    }
    setCreatingForId(resItem.programmeId);
    try {
      const created = await apiRequest<{ guaranteeApplication: { id: string } }>('/api/guarantees/applications', {
        method: 'POST',
        body: JSON.stringify({
          programmeId: resItem.programmeId,
          linkedFinancingApplicationId: answers.linkedFinancingApplicationId || undefined,
          financingCurrency: isValidCurrencyCode(answers.requestedCurrency) ? answers.requestedCurrency : null,
          requestedFinancingAmount: answers.requestedAmount,
          notes: `Initiated from Guided Eligibility Check (${resItem.outcome}).`,
        }),
      });
      toast(tr('Created manual guarantee application checklist.', 'Dossier de garantie créé.'), 'success');
      navigate(`/guarantees/applications/${created.guaranteeApplication.id}`);
    } catch {
      // handled
    } finally {
      setCreatingForId(null);
    }
  };

  const handleToggleCompare = (progId: string) => {
    const out = toggleCompare(progId);
    if (!out.ok && out.reason) setCompareBanner(out.reason);
    else setCompareBanner(null);
  };

  const groupedResults = useMemo(() => {
    const groups: Record<EligibilityOutcome, ProgrammeEligibilityResult[]> = {
      'Potential Match': [],
      'Further Information Required': [],
      'Not Matching Current Criteria': [],
      'Not Currently Available': [],
    };
    if (!assessment) return groups;
    for (const r of assessment.results) {
      groups[r.outcome].push(r);
    }
    return groups;
  }, [assessment]);

  const browsedProgrammes = useMemo(() => {
    return (catalogue?.programmes ?? []).filter((p) => {
      if (browseCountry && p.countryCode !== browseCountry) return false;
      if (verifiedOnly && !p.isVerified) return false;
      if (browseQuery.trim()) {
        const q = browseQuery.toLowerCase();
        const inst = catalogue?.institutions.find((i) => i.id === p.institutionId);
        return (
          p.name.toLowerCase().includes(q) ||
          p.summary.toLowerCase().includes(q) ||
          (inst?.name.toLowerCase().includes(q) ?? false)
        );
      }
      return true;
    });
  }, [catalogue, browseCountry, verifiedOnly, browseQuery]);

  const hasCurrencyWarning =
    (answers.annualTurnover !== null && !isValidCurrencyCode(answers.turnoverCurrency)) ||
    (answers.requestedAmount !== null && !isValidCurrencyCode(answers.requestedCurrency));

  return (
    <GuaranteesShell
      title={tr('Guarantee Finder & 16-Question Guided Eligibility Check', 'Recherche de garanties & Test d’éligibilité (16 questions)')}
      subtitle={tr(
        'Run an indicative rule-by-rule assessment prefilled from your company profile, or browse catalogue programmes directly across 12 countries.',
        'Réalisez une pré-évaluation indicative règle par règle pré-remplie depuis votre profil entreprise, ou parcourez le catalogue sur 12 pays.'
      )}
      includeDemo={includeDemo}
      onToggleDemo={setIncludeDemo}
      compareCount={compareIds.length}
    >
      {compareBanner && (
        <div className="rounded-lg border border-amber-300 bg-[#F6EFE2] px-4 py-2.5 text-xs text-[#102440]">
          {compareBanner}
        </div>
      )}

      {/* Mode Switch */}
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => setActiveMode('guided')}
          className={`inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded-lg border ${
            activeMode === 'guided'
              ? 'bg-[#102440] text-white border-[#102440]'
              : 'bg-white text-[#102440] border-slate-200 hover:bg-slate-50'
          }`}
        >
          <Compass className="w-4 h-4" />
          <span>{tr('16-Question Guided Eligibility Check', 'Vérification guidée en 16 questions')}</span>
        </button>
        <button
          type="button"
          onClick={() => setActiveMode('browse')}
          className={`inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded-lg border ${
            activeMode === 'browse'
              ? 'bg-[#102440] text-white border-[#102440]'
              : 'bg-white text-[#102440] border-slate-200 hover:bg-slate-50'
          }`}
        >
          <Search className="w-4 h-4" />
          <span>{tr(`Browse All Catalogue Programmes (${browsedProgrammes.length})`, `Parcourir tout le catalogue (${browsedProgrammes.length})`)}</span>
        </button>
      </div>

      {activeMode === 'guided' ? (
        <div className="space-y-6">
          <form onSubmit={handleRunAssessment} className="bg-white border border-slate-200 rounded-xl p-6 space-y-6">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 pb-4 border-b border-slate-100">
              <div>
                <h2 className="font-display text-base font-semibold text-[#102440]">
                  {tr('Company & Financing Parameters (16 Questions)', 'Paramètres de l’entreprise & du financement (16 questions)')}
                </h2>
                <p className="text-xs text-slate-600 mt-0.5">
                  {tr(
                    'Leave unknown values blank—the engine treats missing criteria honestly as "Further Information Required" instead of zero.',
                    'Laissez les valeurs inconnues vides — le moteur traite les critères manquants comme « Informations complémentaires requises » et non comme zéro.'
                  )}
                </p>
              </div>
              {session && (workspace?.applications ?? []).length > 0 && (
                <div className="flex items-center gap-2">
                  <label className="text-xs text-slate-600 whitespace-nowrap">
                    {tr('Prefill from Financing Request:', 'Pré-remplir depuis une demande :')}
                  </label>
                  <select
                    value={answers.linkedFinancingApplicationId || ''}
                    onChange={(e) => prefillFromApplication(e.target.value)}
                    className="px-3 py-1.5 text-xs bg-white border border-slate-300 rounded-lg text-[#102440]"
                  >
                    <option value="">{tr('None (manual entry)', 'Aucune (saisie manuelle)')}</option>
                    {workspace!.applications.map((a) => (
                      <option key={a.id} value={a.id}>
                        {a.id} — {a.currency} {a.amount.toLocaleString()}
                      </option>
                    ))}
                  </select>
                </div>
              )}
            </div>

            {hasCurrencyWarning && (
              <CurrencyRequiredBanner
                message={tr(
                  'Select the matching currency for any entered turnover or financing amount—amounts without a currency cannot be compared against threshold caps.',
                  'Sélectionnez la devise correspondante pour tout chiffre d’affaires ou montant saisi — un montant sans devise ne peut pas être comparé aux plafonds.'
                )}
              />
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 text-xs">
              {/* Q1 Country */}
              <div>
                <label className="block font-medium text-slate-700 mb-1">{tr('1. Target Country', '1. Pays cible')}</label>
                <select
                  value={answers.countryCode}
                  onChange={(e) => setAnswers({ ...answers, countryCode: e.target.value, regionCode: '' })}
                  className="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg text-[#102440]"
                >
                  {(catalogue?.countries ?? []).map((c) => (
                    <option key={c.code} value={c.code}>
                      {c.code} — {c.name}
                    </option>
                  ))}
                </select>
              </div>

              {/* Q2 Canton / Region (conditional) */}
              <div>
                <label className="block font-medium text-slate-700 mb-1">
                  2.{' '}
                  {answers.countryCode === 'CH'
                    ? tr('Swiss Canton (for Cooperative Routing)', 'Canton suisse (orientation coopérative)')
                    : tr('Region / State (if applicable)', 'Région / État (si applicable)')}
                </label>
                {regionOptions.length > 0 ? (
                  <select
                    value={answers.regionCode}
                    onChange={(e) => setAnswers({ ...answers, regionCode: e.target.value })}
                    className="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg text-[#102440]"
                  >
                    <option value="">{tr('All regions / Not specified', 'Toutes régions / Non précisé')}</option>
                    {regionOptions.map((r) => (
                      <option key={r.id} value={r.code}>
                        {r.code} — {r.name}
                      </option>
                    ))}
                  </select>
                ) : (
                  <input
                    type="text"
                    value={answers.regionCode}
                    placeholder={tr('National / Not region-specific', 'National / Non régionalisé')}
                    onChange={(e) => setAnswers({ ...answers, regionCode: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                  />
                )}
              </div>

              {/* Q3 Company Age */}
              <div>
                <label className="block font-medium text-slate-700 mb-1">{tr('3. Company Age (Years)', '3. Ancienneté (années)')}</label>
                <input
                  type="number"
                  min={0}
                  value={answers.companyAgeYears ?? ''}
                  placeholder={tr('Unknown', 'Inconnu')}
                  onChange={(e) =>
                    setAnswers({
                      ...answers,
                      companyAgeYears: e.target.value === '' ? null : Number(e.target.value),
                    })
                  }
                  className="w-full px-3 py-2 font-mono border border-slate-300 rounded-lg"
                />
              </div>

              {/* Q4 Employees */}
              <div>
                <label className="block font-medium text-slate-700 mb-1">{tr('4. Full-Time Employees (FTE)', '4. Effectif temps plein (ETP)')}</label>
                <input
                  type="number"
                  min={0}
                  value={answers.employees ?? ''}
                  placeholder={tr('Unknown', 'Inconnu')}
                  onChange={(e) =>
                    setAnswers({
                      ...answers,
                      employees: e.target.value === '' ? null : Number(e.target.value),
                    })
                  }
                  className="w-full px-3 py-2 font-mono border border-slate-300 rounded-lg"
                />
              </div>

              {/* Q5 Annual Turnover + Q6 Currency */}
              <div>
                <label className="block font-medium text-slate-700 mb-1">{tr('5. Annual Turnover', '5. Chiffre d’affaires annuel')}</label>
                <input
                  type="number"
                  min={0}
                  value={answers.annualTurnover ?? ''}
                  placeholder={tr('Unknown', 'Inconnu')}
                  onChange={(e) =>
                    setAnswers({
                      ...answers,
                      annualTurnover: e.target.value === '' ? null : Number(e.target.value),
                    })
                  }
                  className="w-full px-3 py-2 font-mono border border-slate-300 rounded-lg"
                />
              </div>

              <div>
                <CurrencySelector
                  id="finder-turnover-currency"
                  label={tr('6. Turnover / Balance Currency', '6. Devise du CA / bilan')}
                  value={answers.turnoverCurrency}
                  onChange={(next) => setAnswers({ ...answers, turnoverCurrency: next })}
                />
              </div>

              {/* Q7 Balance Sheet Total */}
              <div>
                <label className="block font-medium text-slate-700 mb-1">{tr('7. Balance Sheet Total', '7. Total du bilan')}</label>
                <input
                  type="number"
                  min={0}
                  value={answers.balanceSheetTotal ?? ''}
                  placeholder={tr('Unknown', 'Inconnu')}
                  onChange={(e) =>
                    setAnswers({
                      ...answers,
                      balanceSheetTotal: e.target.value === '' ? null : Number(e.target.value),
                    })
                  }
                  className="w-full px-3 py-2 font-mono border border-slate-300 rounded-lg"
                />
              </div>

              {/* Q8 Sector */}
              <div>
                <label className="block font-medium text-slate-700 mb-1">{tr('8. Primary Sector', '8. Secteur principal')}</label>
                <select
                  value={answers.sector}
                  onChange={(e) => setAnswers({ ...answers, sector: e.target.value })}
                  className="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg text-[#102440]"
                >
                  {SECTORS.map((s) => (
                    <option key={s} value={s}>
                      {lang === 'fr' ? (SECTOR_LABELS_FR[s] ?? s) : s}
                    </option>
                  ))}
                </select>
              </div>

              {/* Q9 Financing Purpose */}
              <div>
                <label className="block font-medium text-slate-700 mb-1">{tr('9. Financing Purpose', '9. Objet du financement')}</label>
                <select
                  value={answers.financingPurpose}
                  onChange={(e) => setAnswers({ ...answers, financingPurpose: e.target.value })}
                  className="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg text-[#102440]"
                >
                  {PURPOSES.map((p) => (
                    <option key={p} value={p}>
                      {lang === 'fr' ? (PURPOSE_LABELS_FR[p] ?? p.replace(/_/g, ' ')) : p.replace(/_/g, ' ')}
                    </option>
                  ))}
                </select>
              </div>

              {/* Q10 Requested Amount + Q11 Currency */}
              <div>
                <label className="block font-medium text-slate-700 mb-1">{tr('10. Requested Loan Amount', '10. Montant de prêt souhaité')}</label>
                <input
                  type="number"
                  min={0}
                  value={answers.requestedAmount ?? ''}
                  placeholder={tr('Unknown', 'Inconnu')}
                  onChange={(e) =>
                    setAnswers({
                      ...answers,
                      requestedAmount: e.target.value === '' ? null : Number(e.target.value),
                    })
                  }
                  className="w-full px-3 py-2 font-mono border border-slate-300 rounded-lg"
                />
              </div>

              <div>
                <CurrencySelector
                  id="finder-requested-currency"
                  label={tr('11. Requested Facility Currency', '11. Devise du financement souhaité')}
                  value={answers.requestedCurrency}
                  onChange={(next) => setAnswers({ ...answers, requestedCurrency: next })}
                />
              </div>

              {/* Q12 Term */}
              <div>
                <label className="block font-medium text-slate-700 mb-1">{tr('12. Desired Term (Months)', '12. Durée souhaitée (mois)')}</label>
                <input
                  type="number"
                  min={1}
                  max={240}
                  value={answers.termMonths ?? ''}
                  placeholder={tr('Unknown', 'Inconnu')}
                  onChange={(e) =>
                    setAnswers({
                      ...answers,
                      termMonths: e.target.value === '' ? null : Number(e.target.value),
                    })
                  }
                  className="w-full px-3 py-2 font-mono border border-slate-300 rounded-lg"
                />
              </div>

              {/* Q13 Export Share */}
              <div>
                <label className="block font-medium text-slate-700 mb-1">{tr('13. Export Revenue Share (%)', '13. Part du CA à l’export (%)')}</label>
                <input
                  type="number"
                  min={0}
                  max={100}
                  value={answers.exportSharePct ?? ''}
                  placeholder={tr('Unknown', 'Inconnu')}
                  onChange={(e) =>
                    setAnswers({
                      ...answers,
                      exportSharePct: e.target.value === '' ? null : Number(e.target.value),
                    })
                  }
                  className="w-full px-3 py-2 font-mono border border-slate-300 rounded-lg"
                />
              </div>

              {/* Q14 Woman-Led */}
              <div>
                <label className="block font-medium text-slate-700 mb-1">{tr('14. Woman-Led Ownership / Governance?', '14. Dirigeante / Entreprise féminine ?')}</label>
                <select
                  value={answers.isWomanLed === null ? '' : String(answers.isWomanLed)}
                  onChange={(e) =>
                    setAnswers({
                      ...answers,
                      isWomanLed: e.target.value === '' ? null : e.target.value === 'true',
                    })
                  }
                  className="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg"
                >
                  <option value="">{tr('Not specified', 'Non précisé')}</option>
                  <option value="true">{tr('Yes', 'Oui')}</option>
                  <option value="false">{tr('No', 'Non')}</option>
                </select>
              </div>

              {/* Q15 Viability */}
              <div>
                <label className="block font-medium text-slate-700 mb-1">{tr('15. Profitable / Positive Cash Flow?', '15. Rentable / Flux de trésorerie positif ?')}</label>
                <select
                  value={answers.isViableOrPositiveCashflow === null ? '' : String(answers.isViableOrPositiveCashflow)}
                  onChange={(e) =>
                    setAnswers({
                      ...answers,
                      isViableOrPositiveCashflow: e.target.value === '' ? null : e.target.value === 'true',
                    })
                  }
                  className="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg"
                >
                  <option value="">{tr('Not specified', 'Non précisé')}</option>
                  <option value="true">{tr('Yes (positive operating EBITDA / viable)', 'Oui (EBE positif / activité viable)')}</option>
                  <option value="false">{tr('No / pre-revenue', 'Non / pré-revenu')}</option>
                </select>
              </div>

              {/* Q16 Collateral & Existing Guarantee */}
              <div>
                <label className="block font-medium text-slate-700 mb-1">{tr('16. Existing Public Guarantee / Collateral?', '16. Garantie publique déjà en cours ?')}</label>
                <select
                  value={answers.hasExistingPublicGuarantee === null ? '' : String(answers.hasExistingPublicGuarantee)}
                  onChange={(e) =>
                    setAnswers({
                      ...answers,
                      hasExistingPublicGuarantee: e.target.value === '' ? null : e.target.value === 'true',
                    })
                  }
                  className="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg"
                >
                  <option value="">{tr('Not specified', 'Non précisé')}</option>
                  <option value="false">{tr('No existing public guarantee', 'Aucune garantie publique existante')}</option>
                  <option value="true">{tr('Yes, already holds public guarantee', 'Oui, détient déjà une garantie publique')}</option>
                </select>
              </div>
            </div>

            <div className="pt-2 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100">
              <div className="text-xs text-slate-500">
                {tr(
                  'Outputs show only indicative categories ("Potential Match", "Further Information Required", "Not Matching Current Criteria", "Not Currently Available").',
                  'Les résultats affichent uniquement des catégories indicatives (« Éligibilité potentielle », « Informations complémentaires requises », « Hors critères actuels », « À confirmer »).'
                )}
              </div>
              <button
                type="submit"
                disabled={running}
                className="px-5 py-2.5 text-xs font-semibold text-white bg-[#102440] rounded-lg hover:bg-[#142C4B] disabled:opacity-50"
              >
                {running ? tr('Evaluating...', 'Évaluation...') : tr('Evaluate Indicative Match', 'Évaluer l’éligibilité indicative')}
              </button>
            </div>
          </form>

          {/* Grouped Results */}
          {assessment && (
            <div className="space-y-6">
              {(
                [
                  'Potential Match',
                  'Further Information Required',
                  'Not Matching Current Criteria',
                  'Not Currently Available',
                ] as EligibilityOutcome[]
              ).map((groupKey) => {
                const items = groupedResults[groupKey];
                if (items.length === 0) return null;
                return (
                  <div key={groupKey} className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
                    <div className="flex items-center justify-between">
                      <GuaranteeOutcomeLabel outcome={groupKey} />
                      <span className="text-xs font-mono text-slate-500">
                        {items.length} {tr('programme(s)', 'programme(s)')}
                      </span>
                    </div>

                    <div className="space-y-3">
                      {items.map((item) => {
                        const expanded = Boolean(expandedRuleIds[item.programmeId]);
                        const inCompare = compareIds.includes(item.programmeId);
                        return (
                          <div key={item.programmeId} className="border border-slate-200 rounded-lg p-4 space-y-3">
                            <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
                              <div className="space-y-1">
                                <div className="flex flex-wrap items-center gap-2">
                                  <Link
                                    to={`/guarantees/programmes/${item.programmeId}`}
                                    className="text-sm font-semibold text-[#102440] hover:underline"
                                  >
                                    {item.programmeName}
                                  </Link>
                                  <GuaranteeDemoBadge isDemo={item.isDemo} />
                                  <GuaranteeProgrammeStatusText status={item.status} />
                                </div>
                                <div className="text-xs text-slate-600">
                                  {item.institutionName} · {item.countryCode} · {tr('Verified:', 'Vérifié :')}{' '}
                                  <span className="font-mono">
                                    {item.lastVerifiedAt ? item.lastVerifiedAt.slice(0, 10) : tr('Requires Confirmation', 'À confirmer')}
                                  </span>
                                </div>
                                {item.routingNote && (
                                  <div className="text-xs text-[#102440] bg-[#FAFAF8] border border-slate-200 rounded px-2.5 py-1.5 mt-1">
                                    {item.routingNote}
                                  </div>
                                )}
                              </div>

                              <div className="flex flex-wrap items-center gap-2 shrink-0">
                                <button
                                  type="button"
                                  onClick={() =>
                                    setExpandedRuleIds((prev) => ({
                                      ...prev,
                                      [item.programmeId]: !prev[item.programmeId],
                                    }))
                                  }
                                  className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-[#102440] border border-slate-200 rounded-lg hover:bg-slate-50"
                                >
                                  {expanded ? <ChevronDown className="w-3.5 h-3.5" /> : <ChevronRight className="w-3.5 h-3.5" />}
                                  <span>{tr('Why this result', 'Détail des critères')}</span>
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleToggleCompare(item.programmeId)}
                                  className={`px-2.5 py-1.5 text-xs font-medium rounded-lg border ${
                                    inCompare
                                      ? 'bg-[#102440] text-white border-[#102440]'
                                      : 'bg-white text-[#102440] border-slate-200 hover:bg-slate-50'
                                  }`}
                                >
                                  {inCompare ? tr('In Compare', 'Comparé') : tr('+ Compare', '+ Comparer')}
                                </button>
                                {item.outcome !== 'Not Currently Available' &&
                                  (!session ||
                                    workspace?.actor.accountType === 'business' ||
                                    workspace?.actor.role === 'operations_admin') && (
                                    <button
                                      type="button"
                                      disabled={creatingForId === item.programmeId}
                                      onClick={() => handleStartChecklist(item)}
                                      className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium text-white bg-[#102440] rounded-lg hover:bg-[#142C4B] disabled:opacity-50"
                                    >
                                      <FolderPlus className="w-3.5 h-3.5" />
                                      <span>{creatingForId === item.programmeId ? tr('Saving...', 'Enregistrement...') : tr('Start Checklist', 'Créer un dossier')}</span>
                                    </button>
                                  )}
                              </div>
                            </div>

                            {expanded && (
                              <div className="pt-3 border-t border-slate-100 space-y-2">
                                <div className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                                  {tr('Rule-by-Rule Evaluation Breakdown', 'Analyse détaillée règle par règle')}
                                </div>
                                <div className="divide-y divide-slate-100 text-xs">
                                  {item.ruleBreakdown.map((rb) => (
                                    <div key={rb.ruleId} className="py-1.5 flex items-start justify-between gap-4">
                                      <div>
                                        <span className="font-medium text-[#102440]">{rb.label}</span>
                                        <div className="text-slate-600">{rb.detail}</div>
                                      </div>
                                      <span
                                        className={`font-mono text-[11px] font-semibold shrink-0 ${
                                          rb.status === 'PASS'
                                            ? 'text-emerald-700'
                                            : rb.status === 'FAIL'
                                            ? 'text-red-700'
                                            : 'text-amber-700'
                                        }`}
                                      >
                                        {rb.status}
                                      </span>
                                    </div>
                                  ))}
                                </div>
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      ) : (
        /* Browse Catalogue Mode */
        <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
          <div className="flex flex-wrap items-center gap-3">
            <input
              type="search"
              value={browseQuery}
              onChange={(e) => setBrowseQuery(e.target.value)}
              placeholder={tr('Search programme name or institution...', 'Rechercher un programme ou une institution...')}
              className="flex-1 min-w-[220px] px-3.5 py-2 text-xs border border-slate-300 rounded-lg"
            />
            <select
              value={browseCountry}
              onChange={(e) => setBrowseCountry(e.target.value)}
              className="px-3 py-2 text-xs bg-white border border-slate-300 rounded-lg"
            >
              <option value="">{tr('All 12 countries', 'Tous les 12 pays')}</option>
              {(catalogue?.countries ?? []).map((c) => (
                <option key={c.code} value={c.code}>
                  {c.code} — {c.name}
                </option>
              ))}
            </select>
            <label className="inline-flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={verifiedOnly}
                onChange={(e) => setVerifiedOnly(e.target.checked)}
                className="rounded border-slate-300 text-[#102440]"
              />
              <span>{tr('Verified active only', 'Actifs vérifiés uniquement')}</span>
            </label>
          </div>

          {browsedProgrammes.length === 0 ? (
            <p className="text-xs text-slate-500 py-6 text-center">
              {tr('No programmes match your current filters.', 'Aucun programme ne correspond à vos filtres.')}
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 text-slate-500">
                    <th className="py-2.5 pr-4 font-medium">{tr('Programme', 'Programme')}</th>
                    <th className="py-2.5 pr-4 font-medium">{tr('Country', 'Pays')}</th>
                    <th className="py-2.5 pr-4 font-medium">{tr('Status', 'Statut')}</th>
                    <th className="py-2.5 pr-4 font-medium">{tr('Coverage %', 'Couverture %')}</th>
                    <th className="py-2.5 pr-4 font-medium">{tr('Cap', 'Plafond')}</th>
                    <th className="py-2.5 text-right font-medium">{tr('Actions', 'Actions')}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {browsedProgrammes.map((p) => {
                    const inst = catalogue?.institutions.find((i) => i.id === p.institutionId);
                    const inCompare = compareIds.includes(p.id);
                    return (
                      <tr key={p.id} className="hover:bg-slate-50/70">
                        <td className="py-3 pr-4">
                          <div className="flex items-center gap-2">
                            <Link
                              to={`/guarantees/programmes/${p.id}`}
                              className="font-semibold text-[#102440] hover:underline"
                            >
                              {p.name}
                            </Link>
                            <GuaranteeDemoBadge isDemo={p.isDemo} />
                          </div>
                          <div className="text-[11px] text-slate-500">{inst?.name || p.institutionId}</div>
                        </td>
                        <td className="py-3 pr-4 font-mono">{p.countryCode}</td>
                        <td className="py-3 pr-4">
                          <GuaranteeProgrammeStatusText status={p.status} />
                        </td>
                        <td className="py-3 pr-4 font-mono tabular-nums">
                          {p.coveragePctMax !== null ? `${p.coveragePctMax}%` : tr('Requires Confirmation', 'À confirmer')}
                        </td>
                        <td className="py-3 pr-4 font-mono tabular-nums">
                          {p.capAmount !== null && p.currency
                            ? `${p.currency} ${p.capAmount.toLocaleString()}`
                            : tr('Requires Confirmation', 'À confirmer')}
                        </td>
                        <td className="py-3 text-right whitespace-nowrap space-x-2">
                          <button
                            type="button"
                            onClick={() => handleToggleCompare(p.id)}
                            className={`px-2.5 py-1 rounded border text-[11px] font-medium ${
                              inCompare
                                ? 'bg-[#102440] text-white border-[#102440]'
                                : 'bg-white text-[#102440] border-slate-300'
                            }`}
                          >
                            {inCompare ? tr('In Compare', 'Comparé') : tr('+ Compare', '+ Comparer')}
                          </button>
                          <Link
                            to={`/guarantees/programmes/${p.id}`}
                            className="inline-block px-2.5 py-1 rounded border border-slate-200 text-[11px] text-[#102440]"
                          >
                            {tr('Details', 'Détails')}
                          </Link>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </GuaranteesShell>
  );
};
