import React, { useMemo } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Activity,
  ArrowRight,
  BookOpen,
  Building2,
  CheckCircle2,
  FileSpreadsheet,
  FileText,
  Globe,
  Lock,
  MessageSquare,
  Plus,
  ShieldCheck,
} from 'lucide-react';
import { PortalLayout } from '../../components/LayoutShell.tsx';
import { DashboardGuideCard } from '../../components/guide/DashboardGuideCard.tsx';
import { ArchitecturalImage, PLATFORM_IMAGES } from '../../components/MediaVisuals.tsx';
import { EmptyStateBlock, getApplicationStatusTone, StatusText } from '../../components/UiPrimitives.tsx';
import { useLanguage } from '../../context/LanguageContext.tsx';
import { useWorkspace } from '../../context/WorkspaceContext.tsx';
import { COMPANY_SIZE_LABELS_FR, INSTITUTION_TYPE_LABELS_FR } from '../../i18n/portalCopy.ts';
import { COMPANY_SIZE_LABELS } from '../../services/companyClassification.ts';
import { computeFinancialYearSummary } from '../../services/diagnosticEngine.ts';
import { INSTITUTION_TYPE_LABELS } from '../../services/riskEngine.ts';
import { isValidCurrencyCode } from '../../utils/currencies.ts';
import { formatMoney, getFinancingTypeLabel, getStatusLabel } from '../../utils/localization.ts';

export const BusinessDashboard: React.FC = () => {
  const { workspace, activeUser, apiRequest, toast } = useWorkspace();
  const { lang, tr } = useLanguage();
  const navigate = useNavigate();

  const company = workspace?.companies[0];
  const applications = workspace?.applications ?? [];
  const participations = workspace?.applicationParticipations ?? [];
  const offers = workspace?.offers ?? [];
  const businessPlan = (workspace?.businessPlans ?? []).find((b) => b.companyId === company?.id);
  const accessRequests = (workspace?.accessRequests ?? []).filter(
    (ar) => applications.some((a) => a.id === ar.applicationId) && ar.status === 'pending'
  );
  const docsMissing = (workspace?.documents ?? []).filter(
    (d) => d.status === 'missing' || d.status === 'additional_info_required'
  );

  const companyYears = useMemo(() => {
    if (!company) return [];
    return (workspace?.financialYears ?? [])
      .filter((f) => f.companyId === company.id)
      .sort((a, b) => b.fiscalYear - a.fiscalYear);
  }, [workspace?.financialYears, company]);

  const latestFy = companyYears[0] || null;
  const latestSummary = useMemo(() => (latestFy ? computeFinancialYearSummary(latestFy) : null), [latestFy]);

  const isRegistryVerified = Boolean(company?.registryVerified || company?.verificationStatus === 'demo_verified');
  const isEmailVerified = Boolean(company?.emailVerified || company?.verificationStatus === 'demo_verified');
  const cur = latestSummary?.currency || company?.preferredCurrency || '';

  const companySizeLabel = (size: string) =>
    lang === 'fr'
      ? COMPANY_SIZE_LABELS_FR[size] ?? COMPANY_SIZE_LABELS[size as keyof typeof COMPANY_SIZE_LABELS] ?? size
      : COMPANY_SIZE_LABELS[size as keyof typeof COMPANY_SIZE_LABELS] ?? size;

  const instTypeLabel = (t: string) =>
    lang === 'fr'
      ? INSTITUTION_TYPE_LABELS_FR[t] ?? INSTITUTION_TYPE_LABELS[t as keyof typeof INSTITUTION_TYPE_LABELS] ?? t
      : INSTITUTION_TYPE_LABELS[t as keyof typeof INSTITUTION_TYPE_LABELS] ?? t;

  // 4-Milestone Readiness Tracker (Part 10)
  const milestones = useMemo(() => {
    const profileDetail =
      company && company.legalName && company.country && company.sector
        ? `${company.country} · ${company.sector}`
        : null;
    const profileReady = profileDetail !== null;
    const statementsReady = Boolean(
      latestSummary &&
        (latestSummary.totalAssets !== null || latestSummary.ebitda !== null || latestFy?.revenue !== null)
    );
    const planReady = Boolean(businessPlan && businessPlan.completionPct >= 50);
    const financingReady = Boolean(isRegistryVerified && applications.length > 0);
    const list = [
      {
        key: 'profile',
        label: tr('1. Company Profile', '1. Profil entreprise'),
        done: profileReady,
        detail: profileDetail ?? tr('Add sector & size details', 'Renseigner secteur et taille'),
        to: '/business/profile',
      },
      {
        key: 'statements',
        label: tr('2. Financial Statements', '2. États financiers'),
        done: statementsReady,
        detail: statementsReady
          ? tr(`${companyYears.length} FY recorded (${latestFy?.label ?? ''})`, `${companyYears.length} exercice(s) saisi(s) (${latestFy?.label ?? ''})`)
          : tr('Enter Balance Sheet & Income Statement', 'Saisir le Bilan et le Compte de résultat'),
        to: '/business/diagnostic',
      },
      {
        key: 'plan',
        label: tr('3. Business Plan', '3. Business Plan'),
        done: planReady,
        detail: tr(`${businessPlan?.completionPct ?? 0}% complete`, `${businessPlan?.completionPct ?? 0}% complété`),
        to: '/business/business-plan',
      },
      {
        key: 'financing',
        label: tr('4. Financing Application', '4. Demande de financement'),
        done: financingReady,
        detail:
          applications.length > 0
            ? tr(`${applications.length} active request(s)`, `${applications.length} demande(s) active(s)`)
            : tr('Verify identity at request', 'Vérification d’identité lors du dépôt'),
        to: '/business/financing-requests?wizard=open',
      },
    ];
    const completedCount = list.filter((m) => m.done).length;
    return { list, pct: Math.round((completedCount / list.length) * 100) };
  }, [company, latestSummary, latestFy, companyYears.length, businessPlan, isRegistryVerified, applications.length, lang]);

  // Dynamic Next Recommended Action (Part 10)
  const nextAction = useMemo(() => {
    if (accessRequests.length > 0) {
      return {
        title: tr(
          `Review ${accessRequests.length} institution access request${accessRequests.length > 1 ? 's' : ''}`,
          `Examiner ${accessRequests.length} demande${accessRequests.length > 1 ? 's' : ''} d’accès d’établissement`
        ),
        description: tr(
          'A lender or investor has requested access to your supporting financial records. Approve or decline below.',
          'Un établissement prêteur ou investisseur a demandé l’accès à vos pièces financières. Approuvez ou refusez ci-dessous.'
        ),
        ctaLabel: tr('Review access below', 'Gérer l’accès ci-dessous'),
        to: '/business/financing-requests',
      };
    }
    if (!latestFy || (latestSummary?.totalAssets === null && latestSummary?.ebitda === null)) {
      return {
        title: tr(
          'Enter your financial statements to unlock ratios & bank readiness',
          'Saisissez vos états financiers pour débloquer vos ratios et la préparation bancaire'
        ),
        description: tr(
          'Complete your Balance Sheet, Income Statement, and Cash Flow for your current financial year.',
          'Complétez votre Bilan, Compte de résultat et Tableau des flux pour votre exercice en cours.'
        ),
        ctaLabel: tr('Open Financial Diagnostic', 'Ouvrir le diagnostic financier'),
        to: '/business/diagnostic',
      };
    }
    if (latestSummary?.balanceSheetBalanced === false) {
      const absDiff = Math.abs(latestSummary.balanceSheetDifference as number);
      const diffFormatted = isValidCurrencyCode(cur)
        ? formatMoney(absDiff, cur, activeUser?.preferredLocale)
        : absDiff.toLocaleString();
      return {
        title: tr(
          `Reconcile your ${latestFy.label} Balance Sheet discrepancy`,
          `Rapprochez l’écart de votre Bilan (${latestFy.label})`
        ),
        description: tr(
          `Total Assets and Total Equity & Liabilities currently differ by ${diffFormatted}.`,
          `Le Total Actif et le Total Passif présentent actuellement un écart de ${diffFormatted}.`
        ),
        ctaLabel: tr('Review Balance Sheet inputs', 'Vérifier les lignes du Bilan'),
        to: '/business/diagnostic',
      };
    }
    if (docsMissing.length > 0) {
      return {
        title: tr(
          `Upload ${docsMissing.length} requested supporting document${docsMissing.length > 1 ? 's' : ''}`,
          `Importer ${docsMissing.length} justificatif${docsMissing.length > 1 ? 's' : ''} demandé${docsMissing.length > 1 ? 's' : ''}`
        ),
        description: docsMissing[0].filename,
        ctaLabel: tr('Go to Document Vault', 'Ouvrir le Coffre documentaire'),
        to: '/documents',
      };
    }
    if ((businessPlan?.completionPct ?? 0) < 50) {
      return {
        title: tr(
          'Build your structured Business Plan & 5-year forecast',
          'Construisez votre Business Plan structuré et prévisionnel à 5 ans'
        ),
        description: tr(
          'Your financial diagnostic figures sync automatically into the executive business plan narrative.',
          'Les données de votre diagnostic financier s’intègrent automatiquement dans votre dossier prévisionnel.'
        ),
        ctaLabel: tr('Open Business Plan', 'Ouvrir le Business Plan'),
        to: '/business/business-plan',
      };
    }
    if (!isRegistryVerified || applications.length === 0) {
      return {
        title: tr('Ready to apply for financing', 'Prêt à déposer une demande de financement'),
        description: tr(
          'When you initiate a credit request, we will verify your official company registration and submit directly to selected banks or the marketplace.',
          'Lors de votre demande, nous vérifions l’immatriculation officielle de votre entreprise et transmettons le dossier aux établissements sélectionnés.'
        ),
        ctaLabel: tr('Start Financing Request', 'Démarrer une demande de financement'),
        to: '/business/financing-requests?wizard=open',
      };
    }
    return {
      title: tr('Track active institutional reviews & compare offers', 'Suivre les analyses en cours et comparer les offres'),
      description: tr(
        'Review per-bank assessment stages, answer institution questions, or select your preferred financing offer.',
        'Suivez l’avancement par établissement, répondez aux demandes de précisions ou sélectionnez votre offre.'
      ),
      ctaLabel: tr('Manage Financing Requests', 'Gérer les demandes de financement'),
      to: '/business/financing-requests',
    };
  }, [accessRequests.length, latestFy, latestSummary, cur, docsMissing, businessPlan?.completionPct, isRegistryVerified, applications.length, activeUser?.preferredLocale, lang]);

  const handleSelectOffer = async (offerId: string) => {
    try {
      await apiRequest(`/api/offers/${offerId}/select`, { method: 'POST' });
      toast(tr('Preferred financing offer selected.', 'Offre de financement sélectionnée.'), 'success');
    } catch {
      // handled
    }
  };

  const handleQuickRespondAccess = async (requestId: string, decision: 'approved' | 'rejected') => {
    try {
      await apiRequest(`/api/access-requests/${requestId}/respond`, {
        method: 'POST',
        body: JSON.stringify({ decision }),
      });
      toast(
        decision === 'approved'
          ? tr('Access request approved.', 'Demande d’accès approuvée.')
          : tr('Access request declined.', 'Demande d’accès refusée.'),
        'success'
      );
    } catch {
      // handled
    }
  };

  const dscrInd = latestSummary?.indicators.find((i) => i.key === 'dscr');

  const workspaceTiles = [
    {
      to: '/business/profile',
      title: tr('Company Profile', 'Profil entreprise'),
      desc: tr(
        'Country, sector, employees, authorized advisors & classification.',
        'Pays, secteur, effectifs, conseillers habilités et taille d’entreprise.'
      ),
      icon: Building2,
    },
    {
      to: '/business/diagnostic',
      title: tr('Financial Diagnostic', 'Diagnostic financier'),
      desc: tr(
        'Guided Balance Sheet, Income Statement, Cash Flow & calculated ratios.',
        'Saisie guidée Bilan, Compte de résultat, Flux de trésorerie et ratios.'
      ),
      icon: Activity,
    },
    {
      to: '/business/business-plan',
      title: tr('Business Plan', 'Business Plan'),
      desc: tr(
        'Structured 17-section narrative, 5-year projections & PDF export.',
        'Dossier structuré en 17 sections, prévisionnel 5 ans et export PDF.'
      ),
      icon: BookOpen,
    },
    {
      to: '/business/financing-requests?wizard=open',
      title: tr('Financing Requests', 'Demandes de financement'),
      desc: tr(
        'Verify legal identity, select banks or marketplace & track status.',
        'Vérification légale, sélection des banques et suivi de chaque dossier.'
      ),
      icon: FileText,
    },
    {
      to: '/documents',
      title: tr('Document Vault', 'Coffre documentaire'),
      desc: tr(
        'Upload financial statements, legal deeds & tax filings securely.',
        'Importez vos liasses fiscales, bilans, statuts et pièces en toute sécurité.'
      ),
      icon: FileSpreadsheet,
    },
    {
      to: '/business/marketplace',
      title: tr('Banks & Products', 'Banques & Solutions'),
      desc: tr(
        'Explore participating lenders, product structures & indicative terms.',
        'Découvrez les établissements partenaires, produits et conditions indicatives.'
      ),
      icon: Globe,
    },
    {
      to: '/messages',
      title: tr('Messages', 'Messages'),
      desc: tr(
        'Direct encrypted threads with relationship managers & advisors.',
        'Échanges directs avec les chargés d’affaires et conseillers.'
      ),
      icon: MessageSquare,
    },
  ];

  return (
    <PortalLayout portalType="business">
      <div className="space-y-6">
        {/* Visual Company Header Card */}
        <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden grid grid-cols-1 lg:grid-cols-12 items-stretch">
          <div className="lg:col-span-4 h-44 lg:h-auto">
            <ArchitecturalImage
              src={PLATFORM_IMAGES.companyCampus}
              alt={company?.legalName ?? tr('Company workspace', 'Espace entreprise')}
              className="w-full h-full object-cover"
            />
          </div>
          <div className="lg:col-span-8 p-6 flex flex-col justify-between gap-4">
            <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
              <div>
                <h1 className="font-display text-2xl font-bold text-[#10233F]">
                  {company?.legalName ?? tr('Company Workspace', 'Espace entreprise')}
                </h1>
                <p className="mt-1 text-sm text-slate-600">
                  {company
                    ? `${company.country || tr('Country not set', 'Pays non renseigné')}${
                        company.registrationIdentifier
                          ? ` · ${tr('Reg', 'Immat.')} ${company.registrationIdentifier}`
                          : tr(' · Registration collected at financing application', ' · Immatriculation recueillie lors de la demande')
                      } · ${companySizeLabel(company.companySize)}${isValidCurrencyCode(cur) ? ` (${cur})` : ''}`
                    : tr(
                        'Prepare your financial statements, business plan, and financing requests.',
                        'Préparez vos états financiers, votre business plan et vos demandes de financement.'
                      )}
                </p>
              </div>
              <Link
                to="/business/financing-requests?wizard=open"
                className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium text-white bg-[#10233F] rounded-lg hover:bg-[#183256] whitespace-nowrap shrink-0"
              >
                <Plus className="w-4 h-4" />
                <span>{tr('Request Financing', 'Demander un financement')}</span>
              </Link>
            </div>

            <div className="pt-4 border-t border-slate-100 flex flex-wrap items-center justify-between gap-4">
              <div className="flex flex-wrap items-center gap-4 text-xs">
                <span className={`inline-flex items-center gap-1.5 font-medium ${isEmailVerified ? 'text-emerald-700' : 'text-amber-700'}`}>
                  <CheckCircle2 className="w-4 h-4" />
                  <span>
                    {isEmailVerified
                      ? tr('Account email verified', 'Adresse e-mail vérifiée')
                      : tr('Email verification pending', 'Vérification d’e-mail en attente')}
                  </span>
                </span>
                <span className={`inline-flex items-center gap-1.5 font-medium ${isRegistryVerified ? 'text-emerald-700' : 'text-slate-600'}`}>
                  <ShieldCheck className="w-4 h-4" />
                  <span>
                    {isRegistryVerified
                      ? tr('Company identity verified (DEMO)', 'Identité de l’entreprise vérifiée (DÉMO)')
                      : tr('Company identity verified upon first financing request', 'Identité vérifiée lors de la première demande')}
                  </span>
                </span>
              </div>

              <div className="flex items-center gap-5 text-xs">
                <div>
                  <span className="text-slate-500">{tr('Requests:', 'Demandes :')} </span>
                  <span className="font-mono font-semibold text-[#10233F]">{applications.length}</span>
                </div>
                <div>
                  <span className="text-slate-500">{tr('Bank Tracks:', 'Suivis bancaires :')} </span>
                  <span className="font-mono font-semibold text-[#10233F]">{participations.length}</span>
                </div>
                <div>
                  <span className="text-slate-500">{tr('Plan:', 'Plan :')} </span>
                  <span className="font-mono font-semibold text-[#9C7A3E]">{businessPlan?.completionPct ?? 0}%</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Guided Navigation Card */}
        <DashboardGuideCard portalRole="business" />

        {/* 4-Milestone Readiness & Next Recommended Action */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="lg:col-span-7 bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
            <div className="flex items-center justify-between gap-3">
              <div>
                <h2 className="font-display text-base font-semibold text-[#10233F]">
                  {tr('Financing Readiness Progress', 'Préparation au financement')}
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  {tr('Complete each stage at your own pace before submitting to lenders.', 'Complétez chaque étape à votre rythme avant soumission aux établissements.')}
                </p>
              </div>
              <span className="font-mono text-sm font-bold text-[#10233F]">{milestones.pct}%</span>
            </div>

            <div className="h-2 w-full bg-slate-100 rounded-full overflow-hidden">
              <div
                className="h-full bg-[#10233F] transition-all duration-300"
                style={{ width: `${milestones.pct}%` }}
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
              {milestones.list.map((m) => (
                <Link
                  key={m.key}
                  to={m.to}
                  className="p-3 rounded-xl border border-slate-200 hover:border-[#10233F] bg-[#F6F8FB] hover:bg-white transition-colors flex items-start gap-2.5"
                >
                  <CheckCircle2
                    className={`w-4 h-4 shrink-0 mt-0.5 ${m.done ? 'text-emerald-700' : 'text-slate-400'}`}
                  />
                  <div className="min-w-0">
                    <div className="text-xs font-semibold text-[#10233F]">{m.label}</div>
                    <div className="text-[11px] text-slate-600 truncate mt-0.5">{m.detail}</div>
                  </div>
                </Link>
              ))}
            </div>
          </div>

          <div className="lg:col-span-5 bg-[#10233F] text-white rounded-2xl p-6 flex flex-col justify-between gap-4">
            <div>
              <div className="text-xs font-semibold text-[#B89555]">{tr('Next Recommended Action', 'Prochaine action recommandée')}</div>
              <h2 className="mt-1.5 font-display text-lg font-bold text-white leading-snug">{nextAction.title}</h2>
              <p className="mt-2 text-xs text-slate-300 leading-relaxed">{nextAction.description}</p>
            </div>
            <div className="pt-2">
              <Link
                to={nextAction.to}
                className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold text-[#10233F] bg-white rounded-lg hover:bg-slate-100 transition-colors"
              >
                <span>{nextAction.ctaLabel}</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          </div>
        </div>

        {/* 6 Financial Diagnostic KPI Cards */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
          {[
            {
              label: tr(`Revenue (${latestFy?.label ?? 'FY'})`, `Chiffre d’affaires (${latestFy?.label ?? 'Ex.'})`),
              value:
                latestFy?.revenue !== null && latestFy?.revenue !== undefined
                  ? formatMoney(latestFy.revenue, cur, activeUser?.preferredLocale)
                  : tr('Missing', 'Manquant'),
            },
            {
              label: tr('EBITDA', 'EBE / EBITDA'),
              value:
                latestSummary?.ebitda !== null && latestSummary?.ebitda !== undefined
                  ? formatMoney(latestSummary.ebitda, cur, activeUser?.preferredLocale)
                  : tr('Missing', 'Manquant'),
            },
            {
              label: tr('Net Profit', 'Résultat net'),
              value:
                latestSummary?.computedNetResult !== null && latestSummary?.computedNetResult !== undefined
                  ? formatMoney(latestSummary.computedNetResult, cur, activeUser?.preferredLocale)
                  : tr('Missing', 'Manquant'),
            },
            {
              label: tr('Total Financial Debt', 'Dette financière totale'),
              value:
                latestSummary?.totalFinancialDebt !== null && latestSummary?.totalFinancialDebt !== undefined
                  ? formatMoney(latestSummary.totalFinancialDebt, cur, activeUser?.preferredLocale)
                  : tr('Missing', 'Manquant'),
            },
            {
              label: tr('Available Cash', 'Trésorerie disponible'),
              value:
                latestFy?.cashAndEquivalents !== null && latestFy?.cashAndEquivalents !== undefined
                  ? formatMoney(latestFy.cashAndEquivalents, cur, activeUser?.preferredLocale)
                  : tr('Missing', 'Manquant'),
            },
            {
              label: tr('Debt Coverage (DSCR)', 'Couverture de dette (DSCR)'),
              value: dscrInd?.formatted && dscrInd.formatted !== 'Missing input' ? dscrInd.formatted : tr('Missing', 'Manquant'),
            },
          ].map((k) => (
            <div key={k.label} className="bg-white border border-slate-200 rounded-xl p-4">
              <div className="text-[11px] text-slate-500 truncate">{k.label}</div>
              <div className="mt-1.5 font-mono text-base font-bold text-[#10233F] tabular-nums">{k.value}</div>
            </div>
          ))}
        </div>

        {/* Clear Action Grid */}
        <div className="space-y-3">
          <h2 className="font-display text-base font-semibold text-[#10233F]">{tr('Company Workspace Modules', 'Modules de l’espace entreprise')}</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {workspaceTiles.map((tile) => {
              const Icon = tile.icon;
              return (
                <Link
                  key={tile.to}
                  to={tile.to}
                  className="bg-white border border-slate-200 rounded-xl p-5 hover:border-[#10233F] transition-colors flex flex-col justify-between gap-3"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="text-sm font-semibold text-[#10233F]">{tile.title}</div>
                    <Icon className="w-4 h-4 text-[#9C7A3E] shrink-0" />
                  </div>
                  <p className="text-xs text-slate-600 leading-relaxed">{tile.desc}</p>
                </Link>
              );
            })}
          </div>
        </div>

        {/* Pending Consent Actions */}
        {accessRequests.length > 0 && (
          <div className="bg-white border border-slate-200 rounded-xl p-5">
            <div className="flex items-center gap-2 pb-3 border-b border-slate-100">
              <Lock className="w-4 h-4 text-[#2563EB]" />
              <h2 className="font-display text-base font-semibold text-[#10233F]">
                {tr(`Access Requests (${accessRequests.length})`, `Demandes d’accès (${accessRequests.length})`)}
              </h2>
            </div>
            <div className="divide-y divide-slate-100">
              {accessRequests.map((ar) => (
                <div key={ar.id} className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <div className="text-sm font-semibold text-[#10233F]">
                      {ar.requesterOrgName} · <span className="font-mono text-xs text-slate-500">{ar.applicationId}</span>
                    </div>
                    <div className="text-xs text-slate-500 mt-0.5">{ar.requestedCategories.join(', ')}</div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => handleQuickRespondAccess(ar.id, 'rejected')}
                      className="px-3 py-1.5 text-xs font-medium text-red-700 border border-red-200 rounded-lg hover:bg-red-50"
                    >
                      {tr('Decline', 'Refuser')}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleQuickRespondAccess(ar.id, 'approved')}
                      className="px-3.5 py-1.5 text-xs font-medium text-white bg-[#10233F] rounded-lg hover:bg-[#183256]"
                    >
                      {tr('Approve access', 'Autoriser l’accès')}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Compare and Choose Offers */}
        {offers.length > 0 && (
          <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
              <div>
                <h2 className="font-display text-base font-semibold text-[#10233F]">
                  {tr('Compare Financing Offers', 'Comparer les offres de financement')}
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  {tr('Review illustrative rates, durations, and total cost side-by-side.', 'Comparez les taux indicatifs, durées et coûts totaux côte à côte.')}
                </p>
              </div>
              <span className="text-xs font-mono text-slate-500">{offers.length} {tr('offers', 'offres')}</span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 bg-[#F6F8FB] text-xs font-medium text-slate-600">
                    <th className="py-3 px-4">{tr('Institution', 'Établissement')}</th>
                    <th className="py-3 px-4">{tr('Request', 'Demande')}</th>
                    <th className="py-3 px-4">{tr('Interest Rate', 'Taux d’intérêt')}</th>
                    <th className="py-3 px-4">{tr('Duration', 'Durée')}</th>
                    <th className="py-3 px-4 text-right">{tr('Total Cost', 'Coût total')}</th>
                    <th className="py-3 px-4 text-right">{tr('Action', 'Action')}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-sm">
                  {offers.map((offer) => (
                    <tr key={offer.id} className="hover:bg-slate-50/70">
                      <td className="py-3 px-4 font-medium text-[#10233F]">{offer.lenderName}</td>
                      <td className="py-3 px-4 font-mono text-xs text-slate-500">{offer.applicationId}</td>
                      <td className="py-3 px-4 font-mono tabular-nums">{offer.interestRatePct}%</td>
                      <td className="py-3 px-4 text-xs text-slate-600">{offer.durationMonths} {tr('months', 'mois')}</td>
                      <td className="py-3 px-4 text-right font-mono font-medium tabular-nums text-[#10233F]">
                        {formatMoney(offer.totalCost, offer.currency, activeUser?.preferredLocale)}
                      </td>
                      <td className="py-3 px-4 text-right">
                        {offer.status === 'selected' ? (
                          <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700">
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            {tr('Selected', 'Sélectionnée')}
                          </span>
                        ) : (
                          <button
                            type="button"
                            onClick={() => handleSelectOffer(offer.id)}
                            className="px-3.5 py-1.5 text-xs font-medium text-white bg-[#10233F] rounded-lg hover:bg-[#183256]"
                          >
                            {tr('Select offer', 'Choisir cette offre')}
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Financing Requests Cards */}
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-lg font-semibold text-[#10233F]">
              {tr('Your Financing Requests & Per-Bank Tracking', 'Vos demandes de financement & suivi par établissement')}
            </h2>
            <Link to="/business/financing-requests" className="text-xs font-medium text-[#10233F] hover:underline">
              {tr('Manage all', 'Tout gérer')}
            </Link>
          </div>
          {applications.length === 0 ? (
            <EmptyStateBlock
              title={tr('No financing requests yet', 'Aucune demande de financement pour le moment')}
              description={tr(
                'When ready, verify your official company identity and submit a structured request to one bank, selected institutions, or the marketplace.',
                'Lorsque votre dossier est prêt, vérifiez votre immatriculation officielle et soumettez votre demande à une banque, plusieurs établissements ou la place de marché.'
              )}
              actionLabel={tr('Start Financing Request', 'Démarrer une demande')}
              onAction={() => navigate('/business/financing-requests?wizard=open')}
            />
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {applications.map((app) => {
                const appParts = participations.filter((p) => p.applicationId === app.id);
                return (
                  <div key={app.id} className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col justify-between gap-4">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <div className="text-xs font-mono text-slate-500">
                          {app.id} · {getFinancingTypeLabel(app.financingType, lang)}
                        </div>
                        <div className="mt-1 font-mono text-xl font-bold text-[#10233F] tabular-nums">
                          {formatMoney(app.amount, app.currency, activeUser?.preferredLocale)}
                        </div>
                        <div className="mt-1 text-sm text-slate-600">{app.purpose}</div>
                      </div>
                      <StatusText label={getStatusLabel(app.status, lang)} tone={getApplicationStatusTone(app.status)} />
                    </div>
                    {appParts.length > 0 && (
                      <div className="text-xs text-slate-600 space-y-1 pt-2 border-t border-slate-100">
                        <div className="font-medium text-[#10233F]">
                          {tr(`Participating Institutions (${appParts.length}):`, `Établissements participants (${appParts.length}) :`)}
                        </div>
                        {appParts.map((p) => (
                          <div key={p.id} className="flex justify-between">
                            <span>
                              {p.bankOrgName} ({instTypeLabel(p.institutionType)})
                            </span>
                            <span className="font-mono text-[#10233F]">{getStatusLabel(p.reviewStatus, lang)}</span>
                          </div>
                        ))}
                      </div>
                    )}
                    <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
                      <span>
                        {app.operatingCountry} · {app.desiredTermMonths} {tr('months', 'mois')}
                      </span>
                      <Link
                        to={`/business/financing-requests/${app.id}`}
                        className="inline-flex items-center gap-1 font-medium text-[#10233F] hover:text-[#2563EB]"
                      >
                        <span>{tr('Open tracker', 'Ouvrir le suivi')}</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </Link>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {docsMissing.length > 0 && (
          <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <FileText className="w-5 h-5 text-amber-700" />
              <div>
                <div className="text-sm font-semibold text-[#10233F]">
                  {tr(
                    `${docsMissing.length} requested document${docsMissing.length > 1 ? 's' : ''}`,
                    `${docsMissing.length} document${docsMissing.length > 1 ? 's' : ''} demandé${docsMissing.length > 1 ? 's' : ''}`
                  )}
                </div>
                <div className="text-xs text-slate-600">{docsMissing[0].filename}</div>
              </div>
            </div>
            <Link
              to="/documents"
              className="px-4 py-2 text-xs font-medium text-white bg-[#10233F] rounded-lg hover:bg-[#183256]"
            >
              {tr('Upload in Document Vault', 'Importer dans le Coffre documentaire')}
            </Link>
          </div>
        )}
      </div>
    </PortalLayout>
  );
};
