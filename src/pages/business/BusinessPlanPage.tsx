import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  Check,
  Download,
  ExternalLink,
  FileText,
  Globe,
  Printer,
  RefreshCw,
  Save,
  Share2,
  Trash2,
  Upload,
} from 'lucide-react';
import { CurrencyRequiredBanner, CurrencySelector, CurrencySwitchConfirmPanel } from '../../components/CurrencySelector.tsx';
import { PortalLayout } from '../../components/LayoutShell.tsx';
import { StatusText } from '../../components/UiPrimitives.tsx';
import { useLanguage } from '../../context/LanguageContext.tsx';
import { useWorkspace } from '../../context/WorkspaceContext.tsx';
import { computeFinancialYearSummary } from '../../services/diagnosticEngine.ts';
import { projectFiveYearForecast } from '../../services/financialMath.ts';
import type { BusinessPlanRecord, StrategicDiagnosticRecord } from '../../types/domain.ts';
import { ALL_PLATFORM_CURRENCIES, isValidCurrencyCode } from '../../utils/currencies.ts';
import { formatMoney, getStatusLabel } from '../../utils/localization.ts';

type BpTab = 'sections' | 'projections' | 'swot' | 'export' | 'sharing';

const SECTION_META: { key: keyof BusinessPlanRecord['sections']; titleEn: string; titleFr: string }[] = [
  { key: 'executiveSummary', titleEn: '01. Executive Summary', titleFr: '01. Résumé exécutif' },
  { key: 'companyOverview', titleEn: '02. Company Overview & Governance', titleFr: '02. Présentation & Gouvernance' },
  { key: 'productsAndServices', titleEn: '03. Products & Services', titleFr: '03. Produits & Services' },
  { key: 'marketAnalysis', titleEn: '04. Market Analysis', titleFr: '04. Analyse de marché' },
  { key: 'customerSegments', titleEn: '05. Customer Segments', titleFr: '05. Segments clients' },
  { key: 'competitorAnalysis', titleEn: '06. Competitor Analysis', titleFr: '06. Analyse concurrentielle' },
  { key: 'commercialStrategy', titleEn: '07. Commercial Strategy', titleFr: '07. Stratégie commerciale' },
  { key: 'operationalPlan', titleEn: '08. Operational & Supply Chain Plan', titleFr: '08. Plan opérationnel & chaîne d’approvisionnement' },
  { key: 'managementTeam', titleEn: '09. Management Team & HR', titleFr: '09. Équipe dirigeante & RH' },
  { key: 'investmentRequirements', titleEn: '10. Investment Requirements', titleFr: '10. Besoins d’investissement' },
  { key: 'sourcesAndUsesNarrative', titleEn: '11. Sources & Uses of Funds', titleFr: '11. Sources & Emplois des fonds' },
  { key: 'financialForecastsNarrative', titleEn: '12. Financial Forecasts Narrative', titleFr: '12. Prévisions financières' },
  { key: 'cashFlowNarrative', titleEn: '13. Cash Flow & Working Capital Plan', titleFr: '13. Trésorerie & BFR' },
  { key: 'profitabilityNarrative', titleEn: '14. Profitability & Break-Even Analysis', titleFr: '14. Rentabilité & Seuil de rentabilité' },
  { key: 'financingRequirementsNarrative', titleEn: '15. Financing Request & Repayment Plan', titleFr: '15. Demande de financement & Remboursement' },
  { key: 'riskAnalysis', titleEn: '16. Risk Factors & Mitigants', titleFr: '16. Facteurs de risque & Atténuation' },
  { key: 'implementationRoadmap', titleEn: '17. Implementation Roadmap', titleFr: '17. Feuille de route de mise en œuvre' },
];

export const BusinessPlanPage: React.FC = () => {
  const { workspace, apiRequest, toast } = useWorkspace();
  const { lang, tr } = useLanguage();
  const [searchParams] = useSearchParams();
  const projectIdParam = searchParams.get('projectId') || '';
  const tabParam = (searchParams.get('tab') as BpTab | null) || null;
  const isPartner = workspace?.actor.accountType === 'partner';
  const portalType = isPartner ? 'partner' : 'business';
  const companies = workspace?.companies ?? [];
  const externalInstitutions = (workspace?.organizations ?? []).filter(
    (o) => o.accountType === 'lender' || o.accountType === 'investor'
  );
  const linkedProject = projectIdParam
    ? (workspace?.investmentProjects ?? []).find((p) => p.id === projectIdParam)
    : undefined;

  const [selectedCompanyId, setSelectedCompanyId] = useState<string>('');
  const [tab, setTab] = useState<BpTab>(
    tabParam && ['sections', 'projections', 'swot', 'export', 'sharing'].includes(tabParam)
      ? tabParam
      : 'sections'
  );
  const [activeSectionKey, setActiveSectionKey] = useState<keyof BusinessPlanRecord['sections']>('executiveSummary');
  const [plan, setPlan] = useState<BusinessPlanRecord | null>(null);
  const [saving, setSaving] = useState(false);
  const [printPreviewOpen, setPrintPreviewOpen] = useState(false);
  const [shareTargetIds, setShareTargetIds] = useState<string[]>([]);
  const [pendingCurrencySwitch, setPendingCurrencySwitch] = useState<string | null>(null);
  const loadedPlanKeyRef = useRef<string>('');

  // Embedded Strategic & SWOT state (unified under Business Plan)
  const [stratForm, setStratForm] = useState<StrategicDiagnosticRecord | null>(null);
  const [savingStrat, setSavingStrat] = useState(false);
  const [newSwotQuad, setNewSwotQuad] = useState<'strength' | 'weakness' | 'opportunity' | 'threat'>('strength');
  const [newSwotText, setNewSwotText] = useState('');
  const [newActionObj, setNewActionObj] = useState('');

  useEffect(() => {
    if (tabParam && ['sections', 'projections', 'swot', 'export', 'sharing'].includes(tabParam)) {
      setTab(tabParam);
    }
  }, [tabParam]);

  useEffect(() => {
    if (linkedProject && companies.some((c) => c.id === linkedProject.companyId)) {
      setSelectedCompanyId(linkedProject.companyId);
      return;
    }
    if (!selectedCompanyId && companies.length > 0) setSelectedCompanyId(companies[0].id);
  }, [companies, selectedCompanyId, linkedProject]);

  const activeCompany = companies.find((c) => c.id === selectedCompanyId) || companies[0];
  const existingPlan = activeCompany
    ? (workspace?.businessPlans ?? []).find((b) => b.companyId === activeCompany.id)
    : undefined;

  useEffect(() => {
    if (!activeCompany) return;
    const planKey = `${activeCompany.id}:${existingPlan?.id ?? 'new'}:${existingPlan?.version ?? 0}`;
    if (loadedPlanKeyRef.current === planKey) return;
    loadedPlanKeyRef.current = planKey;
    if (existingPlan) {
      setPlan(JSON.parse(JSON.stringify(existingPlan)));
    } else {
      setPlan({
        id: `bp-${activeCompany.id}`,
        companyId: activeCompany.id,
        organizationId: activeCompany.organizationId,
        title: linkedProject
          ? `${activeCompany.legalName} — ${linkedProject.title}`
          : `${activeCompany.legalName} — Multi-Year Strategic & Financing Business Plan`,
        version: 1,
        currency: '',
        completionPct: 25,
        lastUpdated: new Date().toISOString(),
        venturePlanSourceUrl: 'https://ventureplan.ai.studio/',
        sections: {
          executiveSummary: linkedProject
            ? `${activeCompany.legalName} (${activeCompany.country}, ${activeCompany.sector}) is planning an international expansion project "${linkedProject.title}" in ${linkedProject.destinationCountryCode}.`
            : `${activeCompany.legalName} (${activeCompany.country}, ${activeCompany.sector}) is structuring a 5-year expansion and modernization financing plan.`,
          companyOverview: `${activeCompany.legalName}, established ${activeCompany.incorporationYear}, registration ${activeCompany.registrationIdentifier}.`,
          productsAndServices: '',
          marketAnalysis: linkedProject
            ? `Destination market focus: ${linkedProject.destinationCountryCode}${linkedProject.destinationRegion ? ` (${linkedProject.destinationRegion})` : ''} · Industry: ${linkedProject.industryId}${linkedProject.subSector ? ` (${linkedProject.subSector})` : ''}.`
            : '',
          customerSegments: '',
          competitorAnalysis: '',
          commercialStrategy: '',
          operationalPlan: '',
          managementTeam: `Led by ${activeCompany.contactName} (${activeCompany.representativePosition || 'Executive Director'}).`,
          investmentRequirements: linkedProject?.costEstimateSnapshot
            ? `Target establishment & 6-month launch capital requirement estimated at ${formatMoney(linkedProject.costEstimateSnapshot.estimatedTotalEstablishmentNeed, linkedProject.costEstimateSnapshot.currency)} (${linkedProject.costEstimateSnapshot.employeeCount} FTEs, ${linkedProject.costEstimateSnapshot.premisesType}). Select currency below before transferring numerical projections.`
            : '',
          sourcesAndUsesNarrative: '',
          financialForecastsNarrative: '',
          cashFlowNarrative: '',
          profitabilityNarrative: '',
          financingRequirementsNarrative: '',
          riskAnalysis: '',
          implementationRoadmap: '',
        },
        projectionInputs: {
          baseRevenue: 0,
          annualRevenueGrowthPct: 9,
          operatingExpenseRatioPct: 72,
          personnelCostRatioPct: 22,
          plannedCapexTotal: 0,
          requestedFinancingAmount: 0,
          ownContributionAmount: 0,
          financingDurationYears: 5,
          assumedInterestRatePct: 4.5,
          taxRatePct: 18,
        },
        sharedWith: [],
      });
    }
    setPendingCurrencySwitch(null);
  }, [activeCompany, existingPlan]);

  const existingStrategic = activeCompany
    ? (workspace?.strategicDiagnostics ?? []).find((s) => s.companyId === activeCompany.id)
    : undefined;

  useEffect(() => {
    if (!activeCompany) return;
    if (existingStrategic) {
      setStratForm(JSON.parse(JSON.stringify(existingStrategic)) as StrategicDiagnosticRecord);
    } else {
      setStratForm({
        companyId: activeCompany.id,
        updatedAt: new Date().toISOString(),
        strategicPositioning: {
          marketPosition: '',
          mainCompetitors: '',
          customerSegments: '',
          competitiveAdvantages: '',
          marketChallenges: '',
          growthOpportunities: '',
        },
        hrDiagnostic: {
          managementCount: 3,
          technicalStaffCount: 10,
          adminStaffCount: 4,
          annualPersonnelCost: 0,
          trainingNeeds: '',
          recruitmentPlans: '',
        },
        technicalDiagnostic: {
          installedCapacityLabel: '',
          actualProductionLabel: '',
          equipmentUtilizationPct: 75,
          productionGaps: '',
          plannedEquipmentInvestments: '',
        },
        swot: [],
        actionPlan: [],
        profitabilityStudy: {
          projectName: 'Expansion Investment',
          investmentAmount: 0,
          currency: '',
          expectedAnnualCashFlows: [0, 0, 0, 0, 0],
          discountRatePct: 8,
          fixedCostsAnnual: 0,
          variableCostRatioPct: 58,
        },
        valuationIndicative: {
          methodology: 'Indicative EV / EBITDA Multiple',
          ebitdaMultiple: 5.5,
          goodwillEstimate: 0,
          netDebtAdjustment: 0,
          notes: 'Planning benchmark only.',
        },
        scenarios: [],
      });
    }
  }, [activeCompany?.id, existingStrategic?.updatedAt]);

  const hasValidCurrency = Boolean(plan && isValidCurrencyCode(plan.currency));

  const hasEnteredProjectionAmounts = useMemo(() => {
    if (!plan) return false;
    const p = plan.projectionInputs;
    return (
      p.baseRevenue > 0 ||
      p.plannedCapexTotal > 0 ||
      p.requestedFinancingAmount > 0 ||
      p.ownContributionAmount > 0
    );
  }, [plan]);

  const handleRequestPlanCurrencyChange = (nextCurrency: string) => {
    if (!plan || nextCurrency === plan.currency) return;
    if (isValidCurrencyCode(plan.currency) && hasEnteredProjectionAmounts) {
      setPendingCurrencySwitch(nextCurrency);
      return;
    }
    setPlan({ ...plan, currency: nextCurrency });
    setPendingCurrencySwitch(null);
  };

  // 5-Year Deterministic Projection Rows (strictly gated on currency selection)
  const forecastRows = useMemo(() => {
    if (!plan || !isValidCurrencyCode(plan.currency)) return [];
    const inp = plan.projectionInputs;
    return projectFiveYearForecast({
      baseRevenue: inp.baseRevenue,
      annualRevenueGrowthPct: inp.annualRevenueGrowthPct,
      operatingExpenseRatioPct: inp.operatingExpenseRatioPct,
      plannedCapexTotal: inp.plannedCapexTotal,
      requestedFinancingAmount: inp.requestedFinancingAmount,
      financingDurationYears: inp.financingDurationYears,
      assumedInterestRatePct: inp.assumedInterestRatePct,
      taxRatePct: inp.taxRatePct,
      years: 5,
    }).map((r) => ({
      yearLabel: tr(`Year ${r.yearIndex}`, `Année ${r.yearIndex}`),
      revenue: r.revenue,
      ebitda: r.ebitda,
      netIncome: r.netIncome,
      cfads: r.cfads,
      debtService: r.debtService,
      dscr: r.dscr,
    }));
  }, [plan, lang]);

  const handleSyncFromDiagnostic = () => {
    if (!plan || !activeCompany) return;
    const latestFy = (workspace?.financialYears ?? [])
      .filter((f) => f.companyId === activeCompany.id)
      .sort((a, b) => b.fiscalYear - a.fiscalYear)[0];
    const strat = (workspace?.strategicDiagnostics ?? []).find((s) => s.companyId === activeCompany.id);
    const summary = latestFy ? computeFinancialYearSummary(latestFy) : null;

    const sameCurrency =
      Boolean(latestFy?.currency) &&
      isValidCurrencyCode(plan.currency) &&
      latestFy?.currency === plan.currency;

    setPlan({
      ...plan,
      projectionInputs: {
        ...plan.projectionInputs,
        baseRevenue: sameCurrency ? (latestFy?.revenue ?? plan.projectionInputs.baseRevenue) : plan.projectionInputs.baseRevenue,
      },
      sections: {
        ...plan.sections,
        companyOverview: `${activeCompany.legalName} (${activeCompany.legalForm || 'Corporate'}, Reg ${activeCompany.registrationIdentifier}, ${activeCompany.country}). Segment: ${activeCompany.companySize.toUpperCase()} (${activeCompany.employeeCount} FTE).`,
        marketAnalysis: strat?.strategicPositioning.marketPosition || plan.sections.marketAnalysis,
        customerSegments: strat?.strategicPositioning.customerSegments || plan.sections.customerSegments,
        competitorAnalysis: strat?.strategicPositioning.mainCompetitors || plan.sections.competitorAnalysis,
        financialForecastsNarrative: summary
          ? `Baseline ${summary.label} (${summary.currency}) turnover of ${formatMoney(latestFy?.revenue ?? 0, summary.currency)} with EBITDA of ${formatMoney(summary.ebitda ?? 0, summary.currency)} and Equity ${formatMoney(summary.totalEquity ?? 0, summary.currency)}.`
          : plan.sections.financialForecastsNarrative,
      },
    });
    if (latestFy && plan.currency && latestFy.currency !== plan.currency) {
      toast(
        tr(
          `Synced profile & narratives. Base revenue was NOT copied because statements are in ${latestFy.currency} while this plan is in ${plan.currency}.`,
          `Profil et textes synchronisés. Le chiffre d’affaires de base n’a PAS été copié car les états financiers sont en ${latestFy.currency} et ce plan est en ${plan.currency}.`
        ),
        'info'
      );
    } else if (latestFy && !plan.currency) {
      toast(
        tr(
          `Synced profile & narratives. Select your business plan currency before syncing monetary revenue from ${latestFy.currency} statements.`,
          `Profil et textes synchronisés. Choisissez la devise du plan d’affaires avant d’importer le chiffre d’affaires en ${latestFy.currency}.`
        ),
        'info'
      );
    } else {
      toast(
        tr(
          'Synced baseline financials, company profile, and strategic positioning into Business Plan.',
          'Données financières, profil d’entreprise et positionnement stratégique synchronisés.'
        ),
        'success'
      );
    }
  };

  const handleApplyLinkedProject = () => {
    if (!plan || !linkedProject) return;
    const costNote = linkedProject.costEstimateSnapshot
      ? ` Estimated initial establishment & 6-month operating capital: ${formatMoney(linkedProject.costEstimateSnapshot.estimatedTotalEstablishmentNeed, linkedProject.costEstimateSnapshot.currency)} (${linkedProject.costEstimateSnapshot.employeeCount} FTEs, ${linkedProject.costEstimateSnapshot.premisesType}).`
      : '';
    setPlan({
      ...plan,
      sections: {
        ...plan.sections,
        executiveSummary: `${plan.sections.executiveSummary ? `${plan.sections.executiveSummary}\n\n` : ''}International Expansion Project: ${linkedProject.title} (${linkedProject.destinationCountryCode}, status: ${linkedProject.status}).${costNote}`,
        marketAnalysis: `${plan.sections.marketAnalysis ? `${plan.sections.marketAnalysis}\n\n` : ''}Target expansion destination: ${linkedProject.destinationCountryCode}${linkedProject.destinationRegion ? ` (${linkedProject.destinationRegion})` : ''} · Sector: ${linkedProject.industryId}${linkedProject.subSector ? ` — ${linkedProject.subSector}` : ''}.${linkedProject.savedComparisonNote ? ` Comparison note: ${linkedProject.savedComparisonNote}` : ''}`,
        investmentRequirements: `${plan.sections.investmentRequirements ? `${plan.sections.investmentRequirements}\n\n` : ''}Expansion project "${linkedProject.title}" (${linkedProject.objectiveId}).${costNote} Confirm your selected currency before entering numerical projections.`,
      },
    });
    toast(
      tr(
        `Added "${linkedProject.title}" expansion context into Business Plan narratives.`,
        `Contexte d’implantation « ${linkedProject.title} » ajouté aux sections du plan d’affaires.`
      ),
      'success'
    );
  };

  const handleSave = async () => {
    if (!plan) return;
    if (hasEnteredProjectionAmounts && !isValidCurrencyCode(plan.currency)) {
      toast(
        tr(
          'Select your currency before saving Business Plan financial projections.',
          'Sélectionnez votre devise avant d’enregistrer les projections financières.'
        ),
        'error'
      );
      return;
    }
    setSaving(true);
    try {
      const res = await apiRequest<{ businessPlan: BusinessPlanRecord }>('/api/business-plans', {
        method: 'PUT',
        body: JSON.stringify(plan),
      });
      loadedPlanKeyRef.current = `${res.businessPlan.companyId}:${res.businessPlan.id}:${res.businessPlan.version}`;
      setPlan(res.businessPlan);
      toast(
        tr(
          `Saved Business Plan (${res.businessPlan.completionPct}% complete, v${res.businessPlan.version}${res.businessPlan.currency ? `, ${res.businessPlan.currency}` : ''}).`,
          `Plan d’affaires enregistré (${res.businessPlan.completionPct}% complété, v${res.businessPlan.version}${res.businessPlan.currency ? `, ${res.businessPlan.currency}` : ''}).`
        ),
        'success'
      );
    } catch {
      // handled
    } finally {
      setSaving(false);
    }
  };

  const handleExportJson = () => {
    if (!plan) return;
    const blob = new Blob([JSON.stringify(plan, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${plan.companyId}_business_plan_v${plan.version}.json`;
    a.click();
    URL.revokeObjectURL(url);
    toast(tr('Business Plan exported to JSON.', 'Plan d’affaires exporté au format JSON.'), 'success');
  };

  const handleImportJson = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !plan) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result));
        if (!parsed.sections || typeof parsed.sections !== 'object') {
          toast(tr('Invalid Business Plan JSON format (missing sections object).', 'Format JSON invalide (objet sections manquant).'), 'error');
          return;
        }
        setPlan({
          ...plan,
          title: parsed.title || plan.title,
          sections: { ...plan.sections, ...parsed.sections },
          projectionInputs: parsed.projectionInputs
            ? { ...plan.projectionInputs, ...parsed.projectionInputs }
            : plan.projectionInputs,
        });
        toast(tr('Imported Business Plan JSON cleanly. Click Save Plan to persist.', 'JSON importé. Cliquez sur Enregistrer le plan pour sauvegarder.'), 'success');
      } catch {
        toast(tr('Could not parse JSON file.', 'Impossible d’analyser le fichier JSON.'), 'error');
      }
    };
    reader.readAsText(file);
  };

  const handleSharePlan = async () => {
    if (!plan || shareTargetIds.length === 0) {
      toast(tr('Select at least one bank or investor to share with.', 'Sélectionnez au moins une banque ou un investisseur.'), 'error');
      return;
    }
    try {
      const res = await apiRequest<{ businessPlan: BusinessPlanRecord }>(`/api/business-plans/${plan.id}/share`, {
        method: 'POST',
        body: JSON.stringify({ targetOrgIds: shareTargetIds }),
      });
      setPlan(res.businessPlan);
      setShareTargetIds([]);
      toast(tr('Business Plan shared with selected institutions (consent-logged).', 'Plan d’affaires partagé avec les établissements sélectionnés.'), 'success');
    } catch {
      // handled
    }
  };

  const handleRevokeShare = async (orgId: string) => {
    if (!plan) return;
    try {
      const res = await apiRequest<{ businessPlan: BusinessPlanRecord }>(`/api/business-plans/${plan.id}/revoke`, {
        method: 'POST',
        body: JSON.stringify({ orgId }),
      });
      setPlan(res.businessPlan);
      toast(tr('Business Plan sharing revoked.', 'Partage du plan d’affaires révoqué.'), 'success');
    } catch {
      // handled
    }
  };

  if (!activeCompany || !plan) {
    return (
      <PortalLayout portalType={portalType}>
        <div className="bg-white border border-slate-200 rounded-xl p-8 text-sm text-slate-600">
          No company record attached to this workspace.
        </div>
      </PortalLayout>
    );
  }

  const filledCount = SECTION_META.filter((s) => (plan.sections[s.key] || '').trim().length > 15).length;

  return (
    <PortalLayout portalType={portalType}>
      <div className="space-y-6">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <h1 className="font-display text-2xl font-bold text-[#10233F]">
              {tr('Integrated Business Plan Builder', 'Constructeur de plan d’affaires intégré')}
            </h1>
            <p className="mt-1 text-sm text-slate-600">
              {activeCompany.legalName} · {tr('Version', 'Version')} {plan.version} · {filledCount}/17{' '}
              {tr('structured sections completed', 'sections structurées complétées')} ·{' '}
              {hasValidCurrency
                ? tr(`Currency: ${plan.currency}`, `Devise : ${plan.currency}`)
                : tr('No currency selected', 'Aucune devise sélectionnée')}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2.5">
            <CurrencySelector
              id="bp-header-currency"
              label={tr('Select your currency', 'Sélectionnez votre devise')}
              value={plan.currency}
              currencies={ALL_PLATFORM_CURRENCIES}
              onChange={handleRequestPlanCurrencyChange}
              compact
            />
            {companies.length > 1 && (
              <select
                value={activeCompany.id}
                onChange={(e) => setSelectedCompanyId(e.target.value)}
                className="px-3 py-2 text-xs font-medium border border-slate-300 rounded-lg bg-white text-[#10233F]"
              >
                {companies.map((c) => (
                  <option key={c.id} value={c.id}>{c.legalName}</option>
                ))}
              </select>
            )}
            <button
              type="button"
              onClick={handleSyncFromDiagnostic}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-[#10233F] bg-white border border-slate-300 rounded-lg hover:bg-slate-50 whitespace-nowrap"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>{tr('Sync Diagnostic Data', 'Synchroniser le diagnostic')}</span>
            </button>
            <button
              type="button"
              disabled={saving}
              onClick={handleSave}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-[#10233F] rounded-lg hover:bg-[#183256] disabled:opacity-50 whitespace-nowrap"
            >
              <Save className="w-3.5 h-3.5" />
              <span>{saving ? tr('Saving...', 'Enregistrement...') : tr('Save Plan', 'Enregistrer le plan')}</span>
            </button>
          </div>
        </div>

        {linkedProject && (
          <div className="bg-white border border-[#A48449]/40 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-start gap-3">
              <Globe className="w-4 h-4 text-[#A48449] shrink-0 mt-0.5" />
              <div className="text-xs">
                <div className="font-semibold text-[#102440]">
                  {tr('Linked International Expansion Project:', 'Projet d’implantation internationale lié :')} {linkedProject.title}
                </div>
                <p className="text-slate-600 mt-0.5">
                  {tr('Destination:', 'Destination :')} {linkedProject.destinationCountryCode} · {tr('Status:', 'Statut :')} {linkedProject.status}.{' '}
                  {tr(
                    'Select your Business Plan currency explicitly before saving projections.',
                    'Sélectionnez explicitement la devise de votre plan d’affaires avant d’enregistrer les prévisions.'
                  )}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={handleApplyLinkedProject}
                className="px-3 py-1.5 text-xs font-semibold text-white bg-[#102440] rounded-lg hover:bg-[#183256]"
              >
                {tr('Import Project Context', 'Importer le contexte projet')}
              </button>
              <Link
                to={`/expansion/projects?highlight=${linkedProject.id}`}
                className="px-3 py-1.5 text-xs font-medium text-[#102440] border border-slate-300 rounded-lg hover:bg-slate-50"
              >
                {tr('Back to Project', 'Retour au projet')}
              </Link>
            </div>
          </div>
        )}

        {/* Sub-tabs */}
        <div className="border-b border-slate-200 flex overflow-x-auto gap-6">
          {(
            [
              ['sections', tr('17-Section Narrative Builder', 'Rédaction en 17 sections')],
              ['projections', tr('5-Year Financial Projections & DSCR', 'Prévisions financières 5 ans & DSCR')],
              ['swot', tr(`Strategic Positioning & SWOT (${stratForm?.swot.length ?? 0})`, `Positionnement stratégique & SWOT (${stratForm?.swot.length ?? 0})`)],
              ['export', tr('Export, Print PDF & VenturePlan', 'Export, PDF & VenturePlan')],
              ['sharing', tr(`Permissioned Sharing (${plan.sharedWith.filter((s) => s.status === 'active').length})`, `Partage contrôlé (${plan.sharedWith.filter((s) => s.status === 'active').length})`)],
            ] as const
          ).map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => setTab(key)}
              className={`pb-3 text-sm font-medium whitespace-nowrap border-b-2 transition-colors ${
                tab === key ? 'border-[#10233F] text-[#10233F]' : 'border-transparent text-slate-500 hover:text-[#10233F]'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        {/* TAB 1: 17 SECTIONS */}
        {tab === 'sections' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-4 bg-white border border-slate-200 rounded-xl p-4 space-y-1 max-h-[540px] overflow-y-auto">
              {SECTION_META.map((sec) => {
                const done = (plan.sections[sec.key] || '').trim().length > 15;
                const title = lang === 'fr' ? sec.titleFr : sec.titleEn;
                return (
                  <button
                    key={sec.key}
                    type="button"
                    onClick={() => setActiveSectionKey(sec.key)}
                    className={`w-full text-left px-3 py-2 rounded-lg text-xs flex items-center justify-between gap-2 transition-colors ${
                      activeSectionKey === sec.key
                        ? 'bg-[#10233F] text-white font-medium'
                        : 'text-slate-700 hover:bg-[#F6F8FB]'
                    }`}
                  >
                    <span className="truncate">{title}</span>
                    {done && (
                      <Check
                        className={`w-3.5 h-3.5 shrink-0 ${activeSectionKey === sec.key ? 'text-[#B89555]' : 'text-emerald-600'}`}
                      />
                    )}
                  </button>
                );
              })}
            </div>

            <div className="lg:col-span-8 bg-white border border-slate-200 rounded-xl p-6 space-y-4">
              <div>
                <label className="block text-xs text-slate-500 mb-1">
                  {tr('Business Plan Document Title', 'Titre du document de plan d’affaires')}
                </label>
                <input
                  type="text"
                  value={plan.title}
                  onChange={(e) => setPlan({ ...plan, title: e.target.value })}
                  className="w-full px-3.5 py-2 text-sm font-semibold text-[#10233F] border border-slate-200 rounded-lg"
                />
              </div>
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="text-sm font-semibold text-[#10233F]">
                    {(() => {
                      const sec = SECTION_META.find((s) => s.key === activeSectionKey);
                      return sec ? (lang === 'fr' ? sec.titleFr : sec.titleEn) : '';
                    })()}
                  </label>
                  <span className="text-xs font-mono text-slate-500">
                    {(plan.sections[activeSectionKey] || '').length} {tr('chars', 'car.')}
                  </span>
                </div>
                <textarea
                  rows={14}
                  value={plan.sections[activeSectionKey] || ''}
                  onChange={(e) =>
                    setPlan({
                      ...plan,
                      sections: { ...plan.sections, [activeSectionKey]: e.target.value },
                    })
                  }
                  placeholder={tr(
                    'Write concrete commercial, operational, or financial details for this section...',
                    'Rédigez des éléments commerciaux, opérationnels ou financiers concrets pour cette section...'
                  )}
                  className="w-full px-3.5 py-3 text-sm leading-relaxed border border-slate-200 rounded-lg"
                />
              </div>
            </div>
          </div>
        )}

        {/* Currency Switch Confirmation Modal/Banner */}
        {pendingCurrencySwitch !== null && (
          <CurrencySwitchConfirmPanel
            fromCurrency={plan.currency}
            toCurrency={pendingCurrencySwitch}
            onClearAndSwitch={() => {
              setPlan({
                ...plan,
                currency: pendingCurrencySwitch,
                projectionInputs: {
                  ...plan.projectionInputs,
                  baseRevenue: 0,
                  plannedCapexTotal: 0,
                  requestedFinancingAmount: 0,
                  ownContributionAmount: 0,
                },
              });
              setPendingCurrencySwitch(null);
            }}
            onConfirmKeepNominal={() => {
              setPlan({ ...plan, currency: pendingCurrencySwitch });
              setPendingCurrencySwitch(null);
            }}
            onCancel={() => setPendingCurrencySwitch(null)}
          />
        )}

        {/* TAB 2: 5-YEAR PROJECTIONS */}
        {tab === 'projections' && (
          <div className="space-y-6">
            {!hasValidCurrency && (
              <CurrencyRequiredBanner
                message={tr(
                  'Please select a currency to start using 5-year financial projections.',
                  'Sélectionnez une devise pour activer les prévisions financières sur 5 ans.'
                )}
              />
            )}
            <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 className="font-display text-base font-semibold text-[#10233F]">
                  {tr('Financial Projection Drivers', 'Hypothèses de prévision financière')} (
                  {hasValidCurrency ? plan.currency : tr('Currency required', 'Devise requise')})
                </h2>
                <span className="text-xs text-slate-500">
                  {tr('Source record currency:', 'Devise source du dossier :')}{' '}
                  {hasValidCurrency ? plan.currency : tr('Not selected', 'Non sélectionnée')}
                </span>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 text-xs">
                {(
                  [
                    ['baseRevenue', tr(`Base Annual Revenue (${hasValidCurrency ? plan.currency : 'Currency'})`, `CA annuel de base (${hasValidCurrency ? plan.currency : 'Devise'})`)],
                    ['annualRevenueGrowthPct', tr('Revenue Growth (% / yr)', 'Croissance CA (% / an)')],
                    ['operatingExpenseRatioPct', tr('Operating Expense (%)', 'Charges d’exploitation (%)')],
                    ['plannedCapexTotal', tr(`Total Planned Capex (${hasValidCurrency ? plan.currency : 'Currency'})`, `Investissements prévus (${hasValidCurrency ? plan.currency : 'Devise'})`)],
                    ['requestedFinancingAmount', tr(`Requested Debt Facility (${hasValidCurrency ? plan.currency : 'Currency'})`, `Financement demandé (${hasValidCurrency ? plan.currency : 'Devise'})`)],
                    ['ownContributionAmount', tr(`Own Contribution (${hasValidCurrency ? plan.currency : 'Currency'})`, `Apport personnel (${hasValidCurrency ? plan.currency : 'Devise'})`)],
                    ['financingDurationYears', tr('Financing Tenor (Yrs)', 'Durée du prêt (ans)')],
                    ['assumedInterestRatePct', tr('Interest Rate (%)', 'Taux d’intérêt (%)')],
                    ['taxRatePct', tr('Corporate Tax (%)', 'Impôt sur les sociétés (%)')],
                    ['personnelCostRatioPct', tr('Personnel Share (%)', 'Part masse salariale (%)')],
                  ] as const
                ).map(([k, lbl]) => (
                  <div key={k}>
                    <label className="block text-slate-600 mb-1">{lbl}</label>
                    <input
                      type="number"
                      step="0.5"
                      disabled={!hasValidCurrency}
                      value={plan.projectionInputs[k]}
                      onChange={(e) =>
                        setPlan({
                          ...plan,
                          projectionInputs: { ...plan.projectionInputs, [k]: Number(e.target.value) },
                        })
                      }
                      className="w-full px-2.5 py-1.5 font-mono tabular-nums border border-slate-200 rounded-lg disabled:bg-slate-100 disabled:text-slate-400"
                    />
                  </div>
                ))}
              </div>
            </div>

            <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
              <div className="px-6 py-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2">
                <h2 className="font-display text-base font-semibold text-[#10233F]">
                  {tr('5-Year Projected P&L, Cash Flow & Debt Service Coverage (Illustrative)', 'Compte de résultat, flux & DSCR prévisionnels à 5 ans (illustratif)')}
                </h2>
                <span className="text-xs font-mono text-slate-600">
                  {hasValidCurrency
                    ? `${tr('Sources:', 'Ressources :')} ${formatMoney(plan.projectionInputs.requestedFinancingAmount + plan.projectionInputs.ownContributionAmount, plan.currency)} (${tr('Capex:', 'Invest. :')} ${formatMoney(plan.projectionInputs.plannedCapexTotal, plan.currency)})`
                    : tr('Select a currency to compute projections', 'Sélectionnez une devise pour calculer les prévisions')}
                </span>
              </div>
              {!hasValidCurrency ? (
                <div className="p-6 text-xs text-slate-600">
                  {tr(
                    '5-year financial projections are disabled until a currency is selected above.',
                    'Les prévisions financières sur 5 ans restent désactivées tant qu’aucune devise n’est choisie.'
                  )}
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="border-b border-slate-200 bg-[#F6F8FB] text-slate-600">
                        <th className="py-3 px-4">{tr('Projected Metric', 'Indicateur prévisionnel')} ({plan.currency})</th>
                        {forecastRows.map((r) => (
                          <th key={r.yearLabel} className="py-3 px-4 text-right font-mono">{r.yearLabel}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      <tr>
                        <td className="py-2.5 px-4 font-medium text-[#10233F]">{tr('Projected Revenue', 'Chiffre d’affaires prévisionnel')}</td>
                        {forecastRows.map((r) => (
                          <td key={r.yearLabel} className="py-2.5 px-4 text-right font-mono tabular-nums">{formatMoney(r.revenue, plan.currency)}</td>
                        ))}
                      </tr>
                      <tr>
                        <td className="py-2.5 px-4 font-medium text-[#10233F]">{tr('Projected EBITDA', 'EBITDA prévisionnel')}</td>
                        {forecastRows.map((r) => (
                          <td key={r.yearLabel} className="py-2.5 px-4 text-right font-mono tabular-nums">{formatMoney(r.ebitda, plan.currency)}</td>
                        ))}
                      </tr>
                      <tr>
                        <td className="py-2.5 px-4 font-medium text-[#10233F]">{tr('Projected Net Income', 'Résultat net prévisionnel')}</td>
                        {forecastRows.map((r) => (
                          <td key={r.yearLabel} className="py-2.5 px-4 text-right font-mono tabular-nums">{formatMoney(r.netIncome, plan.currency)}</td>
                        ))}
                      </tr>
                      <tr>
                        <td className="py-2.5 px-4 font-medium text-[#10233F]">CFADS</td>
                        {forecastRows.map((r) => (
                          <td key={r.yearLabel} className="py-2.5 px-4 text-right font-mono tabular-nums">{formatMoney(r.cfads, plan.currency)}</td>
                        ))}
                      </tr>
                      <tr>
                        <td className="py-2.5 px-4 font-medium text-[#10233F]">{tr('Scheduled Debt Service', 'Service de la dette')}</td>
                        {forecastRows.map((r) => (
                          <td key={r.yearLabel} className="py-2.5 px-4 text-right font-mono tabular-nums">{formatMoney(r.debtService, plan.currency)}</td>
                        ))}
                      </tr>
                      <tr className="bg-[#F6F8FB]">
                        <td className="py-2.5 px-4 font-semibold text-[#10233F]">{tr('Projected DSCR (CFADS / Debt Service)', 'DSCR prévisionnel (CFADS / Service de la dette)')}</td>
                        {forecastRows.map((r) => (
                          <td
                            key={r.yearLabel}
                            className={`py-2.5 px-4 text-right font-mono font-bold tabular-nums ${
                              r.dscr !== null && r.dscr >= 1.25 ? 'text-emerald-700' : 'text-amber-700'
                            }`}
                          >
                            {r.dscr !== null ? `${r.dscr.toFixed(2)}x` : tr('N/A', 'N/D')}
                          </td>
                        ))}
                      </tr>
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        )}

        {/* TAB: STRATEGIC POSITIONING & INTERACTIVE SWOT (Merged into Business Plan) */}
        {tab === 'swot' && stratForm && (
          <div className="space-y-6">
            <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-100">
                <div>
                  <h2 className="font-display text-base font-semibold text-[#10233F]">
                    {tr('Strategic Positioning, SWOT & Action Plan', 'Positionnement stratégique, SWOT & Plan d’action')}
                  </h2>
                  <p className="text-xs text-slate-500 mt-0.5">
                    {tr(
                      'Unified inside Business Plan so market analysis, competitive positioning, and SWOT remain consistent across your financing dossier.',
                      'Unifié dans le plan d’affaires afin que l’analyse de marché, le positionnement et le SWOT restent cohérents dans tout votre dossier.'
                    )}
                  </p>
                </div>
                <button
                  type="button"
                  disabled={savingStrat}
                  onClick={async () => {
                    setSavingStrat(true);
                    try {
                      await apiRequest(`/api/diagnostics/strategic/${activeCompany.id}`, {
                        method: 'PUT',
                        body: JSON.stringify(stratForm),
                      });
                      toast(tr('Saved Strategic Positioning, SWOT & Action Plan.', 'Positionnement stratégique, SWOT et plan d’action enregistrés.'), 'success');
                    } catch {
                      // handled
                    } finally {
                      setSavingStrat(false);
                    }
                  }}
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-[#10233F] rounded-lg hover:bg-[#183256] disabled:opacity-50"
                >
                  <Save className="w-3.5 h-3.5" />
                  <span>{savingStrat ? tr('Saving...', 'Enregistrement...') : tr('Save SWOT & Strategy', 'Enregistrer SWOT & stratégie')}</span>
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 text-xs">
                {(
                  [
                    ['marketPosition', tr('Market Position', 'Positionnement marché')],
                    ['mainCompetitors', tr('Main Competitors', 'Principaux concurrents')],
                    ['customerSegments', tr('Customer Segments', 'Segments clients')],
                    ['competitiveAdvantages', tr('Competitive Advantages', 'Avantages concurrentiels')],
                    ['marketChallenges', tr('Key Market Challenges', 'Défis majeurs du marché')],
                    ['growthOpportunities', tr('Growth Opportunities', 'Opportunités de croissance')],
                  ] as const
                ).map(([k, lbl]) => (
                  <div key={k}>
                    <label className="block font-medium text-slate-700 mb-1">{lbl}</label>
                    <textarea
                      rows={3}
                      value={stratForm.strategicPositioning[k]}
                      onChange={(e) =>
                        setStratForm({
                          ...stratForm,
                          strategicPositioning: { ...stratForm.strategicPositioning, [k]: e.target.value },
                        })
                      }
                      className="w-full px-3 py-2 border border-slate-200 rounded-lg text-xs"
                    />
                  </div>
                ))}
              </div>
            </div>

            <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h3 className="font-display text-base font-semibold text-[#10233F]">
                  {tr('Interactive SWOT Matrix', 'Matrice SWOT interactive')}
                </h3>
                <div className="flex flex-wrap items-center gap-2">
                  <select
                    value={newSwotQuad}
                    onChange={(e) => setNewSwotQuad(e.target.value as typeof newSwotQuad)}
                    className="px-2.5 py-1.5 text-xs border border-slate-200 rounded-lg bg-white"
                  >
                    <option value="strength">{tr('Strength', 'Force')}</option>
                    <option value="weakness">{tr('Weakness', 'Faiblesse')}</option>
                    <option value="opportunity">{tr('Opportunity', 'Opportunité')}</option>
                    <option value="threat">{tr('Threat', 'Menace')}</option>
                  </select>
                  <input
                    type="text"
                    value={newSwotText}
                    onChange={(e) => setNewSwotText(e.target.value)}
                    placeholder={tr('Add SWOT factor...', 'Ajouter un élément SWOT...')}
                    className="px-3 py-1.5 text-xs border border-slate-200 rounded-lg w-64"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      if (!newSwotText.trim()) return;
                      setStratForm({
                        ...stratForm,
                        swot: [
                          ...stratForm.swot,
                          { id: `swot-${Date.now()}`, quadrant: newSwotQuad, text: newSwotText.trim() },
                        ],
                      });
                      setNewSwotText('');
                    }}
                    className="px-3 py-1.5 text-xs font-medium text-white bg-[#10233F] rounded-lg"
                  >
                    {tr('Add Factor', 'Ajouter')}
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {(
                  [
                    ['strength', tr('Strengths (Internal Positive)', 'Forces (atouts internes)'), 'bg-emerald-50/50 border-emerald-200'],
                    ['weakness', tr('Weaknesses (Internal Constraints)', 'Faiblesses (contraintes internes)'), 'bg-amber-50/50 border-amber-200'],
                    ['opportunity', tr('Opportunities (External Growth)', 'Opportunités (croissance externe)'), 'bg-blue-50/50 border-blue-200'],
                    ['threat', tr('Threats (External Risks)', 'Menaces (risques externes)'), 'bg-red-50/50 border-red-200'],
                  ] as const
                ).map(([quad, title, cls]) => {
                  const items = stratForm.swot.filter((s) => s.quadrant === quad);
                  return (
                    <div key={quad} className={`rounded-xl border p-4 space-y-2.5 ${cls}`}>
                      <div className="text-xs font-semibold text-[#10233F]">{title}</div>
                      {items.length === 0 ? (
                        <p className="text-xs text-slate-500">{tr('No items added.', 'Aucun élément ajouté.')}</p>
                      ) : (
                        <ul className="space-y-1.5 text-xs text-slate-700">
                          {items.map((item) => (
                            <li
                              key={item.id}
                              className="flex items-start justify-between gap-2 bg-white/80 rounded-lg px-3 py-2 border border-slate-200/70"
                            >
                              <span>{item.text}</span>
                              <button
                                type="button"
                                onClick={() =>
                                  setStratForm({
                                    ...stratForm,
                                    swot: stratForm.swot.filter((x) => x.id !== item.id),
                                  })
                                }
                                className="text-slate-400 hover:text-red-700 shrink-0"
                                title={tr('Remove item', 'Supprimer')}
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="font-display text-base font-semibold text-[#10233F]">
                  {tr('Strategic Action Plan', 'Plan d’action stratégique')}
                </h3>
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    value={newActionObj}
                    onChange={(e) => setNewActionObj(e.target.value)}
                    placeholder={tr('Add action initiative...', 'Ajouter une initiative...')}
                    className="px-3 py-1.5 text-xs border border-slate-200 rounded-lg w-64"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      if (!newActionObj.trim()) return;
                      setStratForm({
                        ...stratForm,
                        actionPlan: [
                          ...stratForm.actionPlan,
                          {
                            id: `act-${Date.now()}`,
                            objective: newActionObj.trim(),
                            action: 'Tracked inside Business Plan roadmap',
                            owner: 'Executive Team',
                            deadline: '2026-12-31',
                            expectedResult: 'Improved financial resilience',
                            status: 'planned',
                          },
                        ],
                      });
                      setNewActionObj('');
                    }}
                    className="px-3 py-1.5 text-xs font-medium text-white bg-[#10233F] rounded-lg"
                  >
                    {tr('Add Action', 'Ajouter une action')}
                  </button>
                </div>
              </div>
              <div className="divide-y divide-slate-100 text-xs">
                {stratForm.actionPlan.length === 0 ? (
                  <p className="text-slate-500 py-2">{tr('No action initiatives added yet.', 'Aucune initiative ajoutée pour le moment.')}</p>
                ) : (
                  stratForm.actionPlan.map((act) => (
                    <div key={act.id} className="py-2.5 flex items-center justify-between gap-3">
                      <div>
                        <div className="font-semibold text-[#10233F]">{act.objective}</div>
                        <div className="text-slate-500">{act.owner} · {tr('Due', 'Échéance')} {act.deadline}</div>
                      </div>
                      <select
                        value={act.status}
                        onChange={(e) =>
                          setStratForm({
                            ...stratForm,
                            actionPlan: stratForm.actionPlan.map((x) =>
                              x.id === act.id ? { ...x, status: e.target.value as typeof act.status } : x
                            ),
                          })
                        }
                        className="px-2.5 py-1 text-xs border border-slate-200 rounded-lg bg-white"
                      >
                        <option value="planned">{tr('Planned', 'Planifiée')}</option>
                        <option value="in_progress">{tr('In Progress', 'En cours')}</option>
                        <option value="completed">{tr('Completed', 'Terminée')}</option>
                      </select>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        )}

        {/* TAB 3: EXPORT, PRINT PDF & VENTUREPLAN */}
        {tab === 'export' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-6 bg-white border border-slate-200 rounded-xl p-6 space-y-4">
              <h2 className="font-display text-base font-semibold text-[#10233F]">
                {tr('Document Export & JSON Import', 'Export documentaire & import JSON')}
              </h2>
              <p className="text-xs text-slate-600 leading-relaxed">
                {tr(
                  'Download your structured 17-section Business Plan and 5-year forecast as machine-readable JSON or open a formatted institutional print / PDF layout.',
                  'Téléchargez votre plan d’affaires structuré en 17 sections et vos prévisions à 5 ans au format JSON ou ouvrez une vue d’impression PDF.'
                )}
              </p>
              <div className="flex flex-wrap gap-3">
                <button
                  type="button"
                  onClick={handleExportJson}
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-[#10233F] rounded-lg hover:bg-[#183256]"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>{tr('Export JSON', 'Exporter en JSON')}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setPrintPreviewOpen(true)}
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-[#10233F] border border-slate-300 rounded-lg hover:bg-slate-50"
                >
                  <Printer className="w-3.5 h-3.5" />
                  <span>{tr('Preview Printable / PDF Report', 'Aperçu imprimable / PDF')}</span>
                </button>
                <label className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-[#10233F] border border-slate-300 rounded-lg hover:bg-slate-50 cursor-pointer">
                  <Upload className="w-3.5 h-3.5" />
                  <span>{tr('Import Business Plan JSON', 'Importer un plan JSON')}</span>
                  <input type="file" accept=".json,application/json" className="hidden" onChange={handleImportJson} />
                </label>
              </div>
            </div>

            <div className="lg:col-span-6 bg-white border border-slate-200 rounded-xl p-6 space-y-4">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h2 className="font-display text-base font-semibold text-[#10233F]">
                    {tr('VenturePlan Companion Workspace', 'Espace compagnon VenturePlan')}
                  </h2>
                  <p className="text-xs text-slate-600 mt-1">
                    {tr(
                      'Draft or refine strategic narratives externally in VenturePlan, then export JSON or paste sections back into your verified financing workspace.',
                      'Rédigez ou affinez vos sections stratégiques dans VenturePlan, puis réimportez le JSON dans votre dossier de financement.'
                    )}
                  </p>
                </div>
                <FileText className="w-5 h-5 text-[#9C7A3E] shrink-0" />
              </div>
              <div className="p-3.5 rounded-lg bg-[#F6F8FB] border border-slate-200 text-xs text-slate-600">
                {tr('External endpoint:', 'Lien externe :')}{' '}
                <span className="font-mono text-[#10233F]">https://ventureplan.ai.studio/</span>
              </div>
              <a
                href="https://ventureplan.ai.studio/"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-[#10233F] border border-slate-300 rounded-lg hover:bg-slate-50"
              >
                <span>{tr('Open VenturePlan in new tab', 'Ouvrir VenturePlan dans un nouvel onglet')}</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            </div>
          </div>
        )}

        {/* TAB 4: PERMISSIONED SHARING */}
        {tab === 'sharing' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-6 space-y-4">
              <h2 className="font-display text-base font-semibold text-[#10233F]">
                {tr('Active Sharing Grants', 'Autorisations de partage actives')}
              </h2>
              {plan.sharedWith.length === 0 ? (
                <p className="text-xs text-slate-500">
                  {tr('Not yet shared with any external institutions.', 'Non encore partagé avec un établissement externe.')}
                </p>
              ) : (
                <div className="divide-y divide-slate-100">
                  {plan.sharedWith.map((sh) => (
                    <div key={sh.orgId} className="py-3 flex items-center justify-between gap-3 text-xs">
                      <div>
                        <div className="font-semibold text-[#10233F]">{sh.orgName}</div>
                        <div className="text-slate-500">
                          {sh.audienceType} · {tr('Shared', 'Partagé le')} {sh.sharedAt.slice(0, 10)}
                        </div>
                      </div>
                      <div className="flex items-center gap-3">
                        <StatusText label={getStatusLabel(sh.status, lang)} tone={sh.status === 'active' ? 'success' : 'danger'} />
                        {sh.status === 'active' && !isPartner && (
                          <button
                            type="button"
                            onClick={() => handleRevokeShare(sh.orgId)}
                            className="px-3 py-1 text-xs font-medium text-red-700 border border-red-200 rounded-lg hover:bg-red-50"
                          >
                            {tr('Revoke', 'Révoquer')}
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-6 space-y-4">
              <h2 className="font-display text-base font-semibold text-[#10233F] flex items-center gap-2">
                <Share2 className="w-4 h-4 text-[#2563EB]" />
                <span>{tr('Share with One Bank, Several Banks, or Investors', 'Partager avec une banque, plusieurs banques ou des investisseurs')}</span>
              </h2>
              {isPartner ? (
                <p className="text-xs text-amber-800">
                  {tr(
                    'As an authorized Chartered Accountant / Advisor, you can prepare and update client Business Plans, while external bank/investor sharing permissions remain controlled strictly by the Company Owner.',
                    'En tant qu’expert-comptable ou conseiller autorisé, vous pouvez préparer et mettre à jour les plans d’affaires clients ; les droits de partage externe restent sous le contrôle du dirigeant.'
                  )}
                </p>
              ) : (
                <>
                  <div className="space-y-2 max-h-56 overflow-y-auto">
                    {externalInstitutions.map((org) => {
                      const checked = shareTargetIds.includes(org.id);
                      return (
                        <label key={org.id} className="flex items-center justify-between px-3 py-2 rounded-lg border border-slate-200 text-xs cursor-pointer">
                          <span>{org.name} ({org.country})</span>
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() =>
                              setShareTargetIds((prev) =>
                                checked ? prev.filter((x) => x !== org.id) : [...prev, org.id]
                              )
                            }
                          />
                        </label>
                      );
                    })}
                  </div>
                  <button
                    type="button"
                    onClick={handleSharePlan}
                    className="w-full px-4 py-2 text-xs font-medium text-white bg-[#10233F] rounded-lg hover:bg-[#183256]"
                  >
                    {tr('Grant Access to Selected Recipients', 'Autoriser l’accès aux destinataires sélectionnés')}
                  </button>
                </>
              )}
            </div>
          </div>
        )}

        {/* Printable Cover & TOC Modal */}
        {printPreviewOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4 overflow-y-auto" role="dialog" aria-modal="true">
            <div className="bg-white border border-slate-200 rounded-xl max-w-3xl w-full p-8 space-y-5 max-h-[90vh] overflow-y-auto">
              <div className="flex items-center justify-between pb-4 border-b border-slate-200">
                <div>
                  <div className="text-xs text-[#9C7A3E] font-medium">
                    {tr('Printable Business Plan Preview', 'Aperçu imprimable du plan d’affaires')} ·{' '}
                    {tr('Currency:', 'Devise :')} {hasValidCurrency ? plan.currency : tr('No currency selected', 'Aucune devise sélectionnée')}
                  </div>
                  <h2 className="font-display text-xl font-bold text-[#10233F]">{plan.title}</h2>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => window.print()}
                    className="px-3.5 py-1.5 text-xs font-medium text-white bg-[#10233F] rounded-lg"
                  >
                    {tr('Print / Save PDF', 'Imprimer / Enregistrer PDF')}
                  </button>
                  <button
                    type="button"
                    onClick={() => setPrintPreviewOpen(false)}
                    className="px-3.5 py-1.5 text-xs font-medium text-slate-600 border border-slate-200 rounded-lg"
                  >
                    {tr('Close', 'Fermer')}
                  </button>
                </div>
              </div>
              {hasValidCurrency && forecastRows.length > 0 && (
                <div className="border border-slate-200 rounded-lg overflow-hidden">
                  <div className="px-4 py-2 bg-[#F6F8FB] border-b border-slate-200 text-xs font-semibold text-[#10233F]">
                    {tr('5-Year Financial Projections', 'Prévisions financières à 5 ans')} ({plan.currency})
                  </div>
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="border-b border-slate-200 text-slate-500">
                        <th className="py-2 px-3">{tr('Metric', 'Indicateur')}</th>
                        {forecastRows.map((r) => (
                          <th key={r.yearLabel} className="py-2 px-3 text-right font-mono">{r.yearLabel}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 font-mono tabular-nums">
                      <tr>
                        <td className="py-1.5 px-3 font-sans font-medium">{tr('Revenue', 'Chiffre d’affaires')}</td>
                        {forecastRows.map((r) => <td key={r.yearLabel} className="py-1.5 px-3 text-right">{formatMoney(r.revenue, plan.currency)}</td>)}
                      </tr>
                      <tr>
                        <td className="py-1.5 px-3 font-sans font-medium">EBITDA</td>
                        {forecastRows.map((r) => <td key={r.yearLabel} className="py-1.5 px-3 text-right">{formatMoney(r.ebitda, plan.currency)}</td>)}
                      </tr>
                      <tr>
                        <td className="py-1.5 px-3 font-sans font-medium">DSCR</td>
                        {forecastRows.map((r) => <td key={r.yearLabel} className="py-1.5 px-3 text-right">{r.dscr !== null ? `${r.dscr.toFixed(2)}x` : tr('N/A', 'N/D')}</td>)}
                      </tr>
                    </tbody>
                  </table>
                </div>
              )}
              <div className="space-y-4 text-xs">
                {SECTION_META.map((sec) => (
                  <div key={sec.key} className="pb-3 border-b border-slate-100">
                    <div className="font-semibold text-[#10233F]">{lang === 'fr' ? sec.titleFr : sec.titleEn}</div>
                    <p className="mt-1 text-slate-700 leading-relaxed whitespace-pre-wrap">
                      {plan.sections[sec.key] || tr('Section pending completion.', 'Section à compléter.')}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>
    </PortalLayout>
  );
};
