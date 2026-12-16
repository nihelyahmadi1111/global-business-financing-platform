import React, { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import {
  Activity,
  ArrowLeft,
  ArrowRight,
  Building2,
  Check,
  CheckCircle2,
  Clock,
  Compass,
  FileCheck2,
  FileText,
  Info,
  Landmark,
  Layers,
  MessageSquare,
  Plus,
  Send,
  ShieldCheck,
  UserCheck,
} from 'lucide-react';
import { DocumentPickerPanel } from '../../components/DocumentPickerPanel.tsx';
import { PortalLayout, PublicLayout } from '../../components/LayoutShell.tsx';
import { EditorialPhoto } from '../../components/home/EditorialMedia.tsx';
import { useLanguage } from '../../context/LanguageContext.tsx';
import { useWorkspace } from '../../context/WorkspaceContext.tsx';
import { getDefaultCurrencyForCountry } from '../../data/countryConfig.ts';
import { HOME_IMAGES } from '../../data/homeImages.ts';
import { WORLD_COUNTRIES, findWorldCountry } from '../../data/worldCountries.ts';
import {
  ADVISORY_FINANCING_CATEGORIES,
  ADVISORY_PURPOSE_LABELS,
  buildAdvisoryAssessment,
  buildDefaultAdvisoryNextSteps,
  createDefaultQuestionnaire,
  matchAdvisorySolutions,
} from '../../services/advisoryEngine.ts';
import type {
  AdvisoryFinancingPurpose,
  CompanySizeCategory,
  FinancingAdvisoryCase,
  FinancingAdvisoryQuestionnaire,
} from '../../types/domain.ts';
import { ALL_PLATFORM_CURRENCIES } from '../../utils/currencies.ts';
import { formatMoney } from '../../utils/localization.ts';

const ADVISORY_DRAFT_STORAGE_KEY = 'gbfp_advisory_draft_v1';

const INDUSTRIES = [
  { id: 'Manufacturing', en: 'Manufacturing & Industrial', fr: 'Industrie & Fabrication' },
  { id: 'Technology', en: 'Technology & Software', fr: 'Technologie & Logiciels' },
  { id: 'Healthcare', en: 'Healthcare & Life Sciences', fr: 'Santé & Sciences de la vie' },
  { id: 'Logistics', en: 'Transport & Logistics', fr: 'Transport & Logistique' },
  { id: 'Retail & Trade', en: 'Wholesale, Retail & Trade', fr: 'Commerce & Distribution' },
  { id: 'Professional Services', en: 'Professional Services & Consulting', fr: 'Services professionnels & Conseil' },
  { id: 'Energy & Construction', en: 'Energy, Engineering & Construction', fr: 'Énergie, Ingénierie & Construction' },
  { id: 'Hospitality & Tourism', en: 'Hospitality & Tourism', fr: 'Hôtellerie & Tourisme' },
  { id: 'Other', en: 'Other Sector', fr: 'Autre secteur' },
];

const COLLATERAL_OPTIONS = [
  { id: 'equipment', en: 'Machinery or commercial vehicles', fr: 'Machines ou véhicules professionnels' },
  { id: 'real_estate', en: 'Commercial real estate / premises', fr: 'Immobilier professionnel / locaux' },
  { id: 'receivables', en: 'B2B customer invoices (receivables)', fr: 'Créances clients B2B (factures)' },
  { id: 'cash_deposit', en: 'Cash reserve or financial pledge', fr: 'Trésorerie ou nantissement financier' },
  { id: 'public_guarantee', en: 'Interest in public SME credit guarantees', fr: 'Intérêt pour une garantie publique PME' },
];

const PAGE_COPY = {
  en: {
    eyebrow: 'FINANCING ADVISORY',
    headline: 'Find the Right Financing for Your Business',
    subtitle:
      'From understanding your financing needs to identifying suitable financial institutions and preparing your application, receive guidance throughout your financing journey.',
    ctaStart: 'Get Financing Support',
    ctaWorkspace: 'Open My Advisory Workspace',
    ctaMarketplace: 'Explore Financing Marketplace',
    whatOffersTitle: 'What Financing Advisory Offers',
    whatOffersItems: [
      {
        title: 'Clear Needs Structuring',
        body: 'Translate a business objective into the exact financing structure, amount, currency, and tenor suited to your operating cycle.',
      },
      {
        title: 'Repayment & Financial Framing',
        body: 'Combine your business situation and Financial Diagnostic ratios before submitting requests to banks or leasing partners.',
      },
      {
        title: 'Readiness & Document Preparation',
        body: 'Assemble the exact financial statements, forecasts, and collateral summaries institutions require without wasted rounds.',
      },
      {
        title: 'Consultation & Follow-Up',
        body: 'Request advisory support, track recommendations, monitor advisor assignment honestly, and launch directly into the Marketplace.',
      },
    ],
    whoTitle: 'Who This Service Is For',
    whoItems: [
      'Growing SMEs comparing bank loans, leasing, factoring, or expansion capital before applying',
      'Management teams seeking an objective check on repayment headroom and missing documentation',
      'Exporters, manufacturers, and service companies preparing multi-bank or cross-border requests',
    ],
    processTitle: 'How the Advisory Process Works',
    processSteps: [
      { num: '01', title: 'Financing Needs Questionnaire', desc: 'Share company context, required amount, purpose, financial position, and collateral in three structured steps.' },
      { num: '02', title: 'Preliminary Advisory Assessment', desc: 'Review organized financing capacity framing, diagnostic ratios (when available), and required documents.' },
      { num: '03', title: 'Advisor Consultation & Next Steps', desc: 'Request an advisory review, log questions, and track assignment status and recommended preparation actions.' },
      { num: '04', title: 'Financing Solution Matching', desc: 'Map suitable mechanisms across 7 core categories and compare any configured institutional products.' },
      { num: '05', title: 'Application File & Documents', desc: 'Upload supporting documents into your Shared Document Centre and confirm file completeness.' },
      { num: '06', title: 'Marketplace Submission & Follow-Up', desc: 'Transfer your prepared dossier directly into Financing Requests to share selectively and track real responses.' },
    ],
    typesTitle: 'Types of Financing Needs Supported',
    docsOverviewTitle: 'Typical Information & Documents Prepared Later',
    docsOverviewNote:
      'You do not need to upload any document to start the questionnaire. Supporting files are collected progressively during preparation:',
    docsOverviewList: [
      'Recent annual financial statements (Balance Sheet & Income Statement, 2–3 years where available)',
      'Commercial register extract & basic legal company identification',
      'Project purpose, estimated budget, and 12–24 month cash-flow outlook',
      'Purpose-specific items where relevant (equipment quotes, B2B receivables aging, export contracts, or collateral overview)',
    ],
    questionnaireTitle: 'Financing Needs Questionnaire',
    questionnaireSubtitle:
      'Complete three concise steps so we can organize a preliminary assessment and match relevant financing categories.',
  },
  fr: {
    eyebrow: 'CONSEIL EN FINANCEMENT',
    headline: 'Trouvez le financement adapté à votre entreprise',
    subtitle:
      'De la compréhension de vos besoins de financement à l’identification des établissements financiers pertinents et à la préparation de votre dossier, bénéficiez d’un accompagnement tout au long de votre parcours.',
    ctaStart: 'Obtenir un accompagnement',
    ctaWorkspace: 'Ouvrir mon espace Conseil',
    ctaMarketplace: 'Explorer la Marketplace de financement',
    whatOffersTitle: 'Ce que propose le Conseil en financement',
    whatOffersItems: [
      {
        title: 'Structuration claire du besoin',
        body: 'Traduire un objectif opérationnel en montage financier adapté : instrument, montant, devise et durée cohérents avec votre cycle.',
      },
      {
        title: 'Cadrage de la capacité financière',
        body: 'Rapprocher votre situation économique et vos ratios de Diagnostic financier avant toute sollicitation bancaire.',
      },
      {
        title: 'Préparation documentaire ciblée',
        body: 'Réunir exactement les états financiers, prévisionnels et sûretés attendus par les établissements pour éviter les allers-retours.',
      },
      {
        title: 'Accompagnement & suivi continu',
        body: 'Demander une revue par un conseiller, suivre les recommandations et basculer directement vers la Marketplace.',
      },
    ],
    whoTitle: 'À qui s’adresse ce service ?',
    whoItems: [
      'Dirigeants de PME souhaitant comparer prêt, crédit-bail, affacturage ou capital avant de déposer une demande',
      'Équipes financières désirant vérifier leur capacité de remboursement et la complétude de leur dossier',
      'Entreprises exportatrices ou en développement préparant un financement ciblé ou multibanque',
    ],
    processTitle: 'Comment se déroule l’accompagnement',
    processSteps: [
      { num: '01', title: 'Questionnaire de besoins', desc: 'Renseignez profil, montant, objet du projet, contexte financier et garanties en trois étapes simples.' },
      { num: '02', title: 'Évaluation préliminaire', desc: 'Obtenez un cadrage structuré de votre besoin, de votre capacité indicative et des pièces à réunir.' },
      { num: '03', title: 'Appui d’un conseiller', desc: 'Sollicitez un accompagnement, suivez le statut d’affectation et échangez dans votre historique dédié.' },
      { num: '04', title: 'Mise en correspondance des solutions', desc: 'Identifiez les catégories pertinentes parmi 7 familles et les produits configurés correspondants.' },
      { num: '05', title: 'Préparation du dossier & pièces', desc: 'Importez vos justificatifs dans le Centre documentaire partagé et vérifiez chaque élément requis.' },
      { num: '06', title: 'Transmission & suivi Marketplace', desc: 'Transférez votre dossier préparé vers les Demandes de financement et suivez les réponses réelles.' },
    ],
    typesTitle: 'Types de besoins de financement couverts',
    docsOverviewTitle: 'Informations et justificatifs préparés dans un second temps',
    docsOverviewNote:
      'Aucun document n’est exigé pour démarrer le questionnaire. Les justificatifs sont rassemblés progressivement lors de la préparation :',
    docsOverviewList: [
      'Derniers états financiers annuels (Bilan et Compte de résultat sur 2 à 3 exercices si disponibles)',
      'Extrait du registre du commerce et identification juridique de la société',
      'Objet du projet, budget estimé et prévisionnel de trésorerie sur 12 à 24 mois',
      'Pièces spécifiques selon le besoin (devis matériel, balance âgée clients, contrats export ou liste de sûretés)',
    ],
    questionnaireTitle: 'Questionnaire de besoins de financement',
    questionnaireSubtitle:
      'Complétez trois étapes simples pour générer votre évaluation préliminaire et identifier les solutions adaptées.',
  },
} as const;

type AdvisoryViewMode = 'overview' | 'questionnaire' | 'workspace';
type WorkspaceTab = 'assessment' | 'advisor' | 'matching' | 'preparation';

export const FinancingAdvisoryPage: React.FC = () => {
  const { lang, tr } = useLanguage();
  const { workspace, publicMeta, session, activeUser, apiRequest, refreshWorkspace, toast } = useWorkspace();
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();

  const c = PAGE_COPY[lang];
  const heroPhoto = HOME_IMAGES['hero-7'];

  const isAuthenticated = Boolean(session && workspace);
  const canPersistWorkspace =
    isAuthenticated &&
    (workspace?.actor.accountType === 'business' ||
      workspace?.actor.accountType === 'partner' ||
      workspace?.actor.role === 'operations_admin');

  const viewParam = searchParams.get('view') as AdvisoryViewMode | null;
  const caseIdParam = searchParams.get('caseId') || '';

  const advisoryCases = workspace?.advisoryCases ?? [];
  const company = workspace?.companies[0];
  const latestCompanyFy = useMemo(() => {
    if (!workspace || !company) return null;
    return [...workspace.financialYears]
      .filter((fy) => fy.companyId === company.id)
      .sort((a, b) => b.fiscalYear - a.fiscalYear)[0] ?? null;
  }, [workspace, company]);

  const initialView: AdvisoryViewMode =
    viewParam === 'questionnaire' || viewParam === 'workspace' || viewParam === 'overview'
      ? viewParam
      : 'overview';

  const [viewMode, setViewMode] = useState<AdvisoryViewMode>(initialView);
  const [wizardStep, setWizardStep] = useState<1 | 2 | 3>(1);
  const [workspaceTab, setWorkspaceTab] = useState<WorkspaceTab>('assessment');
  const [selectedCaseId, setSelectedCaseId] = useState<string>(caseIdParam);
  const [visitorCase, setVisitorCase] = useState<FinancingAdvisoryCase | null>(() => {
    try {
      const saved = localStorage.getItem(ADVISORY_DRAFT_STORAGE_KEY);
      if (saved) return JSON.parse(saved) as FinancingAdvisoryCase;
    } catch {
      // ignore storage errors
    }
    return null;
  });

  const [questionnaire, setQuestionnaire] = useState<FinancingAdvisoryQuestionnaire>(() => {
    if (visitorCase?.questionnaire) return visitorCase.questionnaire;
    return createDefaultQuestionnaire({
      companyName: company?.legalName ?? '',
      country: company?.country ?? 'Switzerland',
      jurisdictionCode: company?.jurisdictionCode ?? 'CH',
      industry: company?.sector ?? 'Manufacturing',
      businessActivity: company?.businessSummary ?? '',
      companySize: company?.companySize ?? 'small',
      currency: company?.preferredCurrency || getDefaultCurrencyForCountry(company?.jurisdictionCode || 'CH') || 'CHF',
    });
  });

  const [savingCase, setSavingCase] = useState(false);
  const [requestingAdvisor, setRequestingAdvisor] = useState(false);
  const [consultationNotes, setConsultationNotes] = useState('');
  const [messageBody, setMessageBody] = useState('');
  const [sendingMessage, setSendingMessage] = useState(false);
  const [selectedPrepDocIds, setSelectedPrepDocIds] = useState<string[]>([]);
  const [attachingDocReqId, setAttachingDocReqId] = useState<string | null>(null);

  // Sync URL query params into view state
  useEffect(() => {
    if (viewParam === 'questionnaire' || viewParam === 'workspace' || viewParam === 'overview') {
      setViewMode(viewParam);
    }
    if (caseIdParam) {
      setSelectedCaseId(caseIdParam);
    }
  }, [viewParam, caseIdParam]);

  // Auto-select most recent advisory case or prefill company data when workspace loads
  useEffect(() => {
    if (!workspace) return;
    if (company && !questionnaire.companyName) {
      const existingAnnualDebt = (workspace.existingLoans ?? [])
        .filter((l) => l.companyId === company.id)
        .reduce((sum, l) => sum + (l.annualDebtService || 0), 0);

      setQuestionnaire((prev) => ({
        ...prev,
        companyName: prev.companyName || company.legalName,
        country: prev.country || company.country,
        jurisdictionCode: prev.jurisdictionCode || company.jurisdictionCode,
        industry: prev.industry || company.sector || 'Manufacturing',
        businessActivity: prev.businessActivity || company.businessSummary || '',
        companySize: prev.companySize || company.companySize || 'small',
        currency:
          prev.currency ||
          company.preferredCurrency ||
          getDefaultCurrencyForCountry(company.jurisdictionCode) ||
          'CHF',
        annualRevenueApprox:
          prev.annualRevenueApprox ?? company.annualTurnover ?? latestCompanyFy?.revenue ?? null,
        hasExistingCommitments: prev.hasExistingCommitments || existingAnnualDebt > 0,
        existingAnnualDebtService: prev.existingAnnualDebtService ?? (existingAnnualDebt > 0 ? existingAnnualDebt : null),
      }));
    }

    if (!selectedCaseId && advisoryCases.length > 0) {
      setSelectedCaseId(advisoryCases[0].id);
    }
  }, [workspace?.actor.organizationId, company?.id, advisoryCases.length]);

  // Auto-import visitor draft to backend when user signs in as business and navigates to workspace
  useEffect(() => {
    if (!canPersistWorkspace || !visitorCase || advisoryCases.length > 0 || savingCase) return;
    let cancelled = false;
    (async () => {
      try {
        const res = await apiRequest<{ advisoryCase: FinancingAdvisoryCase }>('/api/advisory', {
          method: 'POST',
          body: JSON.stringify({ questionnaire: visitorCase.questionnaire }),
        });
        if (!cancelled) {
          localStorage.removeItem(ADVISORY_DRAFT_STORAGE_KEY);
          setVisitorCase(null);
          setSelectedCaseId(res.advisoryCase.id);
          await refreshWorkspace();
          toast(
            tr(
              'Your saved advisory questionnaire was imported into your company workspace.',
              'Votre questionnaire enregistré a été importé dans votre espace entreprise.'
            ),
            'success'
          );
        }
      } catch {
        // leave local draft intact if save fails
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [canPersistWorkspace, visitorCase?.id, advisoryCases.length]);

  const activeCase: FinancingAdvisoryCase | null = useMemo(() => {
    if (canPersistWorkspace && advisoryCases.length > 0) {
      return advisoryCases.find((cItem) => cItem.id === selectedCaseId) ?? advisoryCases[0];
    }
    return visitorCase;
  }, [canPersistWorkspace, advisoryCases, selectedCaseId, visitorCase]);

  const availableProducts = workspace?.products ?? publicMeta?.products ?? [];

  const matchedSolutions = useMemo(() => {
    if (!activeCase) return [];
    return matchAdvisorySolutions(activeCase.questionnaire, activeCase.assessment, availableProducts);
  }, [activeCase, availableProducts]);

  const linkedApp = useMemo(() => {
    if (!activeCase?.linkedApplicationId || !workspace) return null;
    return workspace.applications.find((a) => a.id === activeCase.linkedApplicationId) ?? null;
  }, [activeCase?.linkedApplicationId, workspace]);

  const linkedOffers = useMemo(() => {
    if (!linkedApp || !workspace) return [];
    return workspace.offers.filter((o) => o.applicationId === linkedApp.id);
  }, [linkedApp?.id, workspace]);

  const linkedDecisions = useMemo(() => {
    if (!linkedApp || !workspace) return [];
    return workspace.decisions.filter((d) => d.applicationId === linkedApp.id);
  }, [linkedApp?.id, workspace]);

  const switchMode = (nextView: AdvisoryViewMode, extraCaseId?: string) => {
    setViewMode(nextView);
    const next = new URLSearchParams(searchParams);
    next.set('view', nextView);
    if (extraCaseId) next.set('caseId', extraCaseId);
    setSearchParams(next, { replace: true });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const toggleCollateralType = (label: string) => {
    setQuestionnaire((prev) => ({
      ...prev,
      collateralTypes: prev.collateralTypes.includes(label)
        ? prev.collateralTypes.filter((item) => item !== label)
        : [...prev.collateralTypes, label],
    }));
  };

  const handleSubmitQuestionnaire = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!questionnaire.companyName.trim()) {
      toast(tr('Please enter your company name.', 'Veuillez saisir le nom de votre entreprise.'), 'error');
      setWizardStep(1);
      return;
    }
    if (!questionnaire.requiredAmount || questionnaire.requiredAmount <= 0) {
      toast(tr('Please enter a required financing amount greater than zero.', 'Veuillez saisir un montant supérieur à zéro.'), 'error');
      setWizardStep(2);
      return;
    }

    if (canPersistWorkspace) {
      setSavingCase(true);
      try {
        const res = await apiRequest<{ advisoryCase: FinancingAdvisoryCase }>('/api/advisory', {
          method: 'POST',
          body: JSON.stringify({
            id: selectedCaseId || undefined,
            questionnaire,
          }),
        });
        setSelectedCaseId(res.advisoryCase.id);
        await refreshWorkspace();
        toast(
          tr(
            'Advisory assessment generated and saved to your workspace.',
            'Évaluation préliminaire générée et enregistrée dans votre espace.'
          ),
          'success'
        );
        setWorkspaceTab('assessment');
        switchMode('workspace', res.advisoryCase.id);
      } catch {
        // handled by context
      } finally {
        setSavingCase(false);
      }
      return;
    }

    // Public visitor preview (saved locally until company registers/signs in)
    const now = new Date().toISOString();
    const assessment = buildAdvisoryAssessment(questionnaire, null);
    const localDraft: FinancingAdvisoryCase = {
      id: `DRAFT-${Date.now()}`,
      organizationId: 'visitor',
      companyId: 'visitor',
      status: 'assessment_ready',
      advisorStatus: 'not_requested',
      questionnaire,
      assessment,
      recommendations: [],
      nextSteps: buildDefaultAdvisoryNextSteps(false),
      documentRequests: assessment.requiredDocuments
        .filter((d) => d.required)
        .map((d, idx) => ({
          id: `draft-doc-${idx}`,
          title: d.label_en,
          category: d.category,
          requestedBy: 'Advisory Preparation Checklist',
          status: 'requested',
          createdAt: now,
        })),
      communications: [],
      createdAt: now,
      updatedAt: now,
    };
    setVisitorCase(localDraft);
    try {
      localStorage.setItem(ADVISORY_DRAFT_STORAGE_KEY, JSON.stringify(localDraft));
    } catch {
      // ignore storage errors
    }
    setWorkspaceTab('assessment');
    switchMode('workspace');
  };

  const handleRequestConsultation = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeCase || !canPersistWorkspace) return;
    setRequestingAdvisor(true);
    try {
      await apiRequest(`/api/advisory/${activeCase.id}/request-consultation`, {
        method: 'POST',
        body: JSON.stringify({ notes: consultationNotes }),
      });
      setConsultationNotes('');
      await refreshWorkspace();
      toast(
        tr(
          'Consultation request submitted. Advisor assignment is now pending.',
          'Demande de consultation enregistrée. L’affectation d’un conseiller est en attente.'
        ),
        'success'
      );
    } catch {
      // handled
    } finally {
      setRequestingAdvisor(false);
    }
  };

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeCase || !canPersistWorkspace || !messageBody.trim()) return;
    setSendingMessage(true);
    try {
      await apiRequest(`/api/advisory/${activeCase.id}/communications`, {
        method: 'POST',
        body: JSON.stringify({ body: messageBody.trim() }),
      });
      setMessageBody('');
      await refreshWorkspace();
    } catch {
      // handled
    } finally {
      setSendingMessage(false);
    }
  };

  const handleLinkDocumentToChecklist = async (reqId: string, docId: string) => {
    if (!activeCase || !canPersistWorkspace || !docId) return;
    setAttachingDocReqId(reqId);
    try {
      await apiRequest(`/api/advisory/${activeCase.id}/documents/${reqId}`, {
        method: 'POST',
        body: JSON.stringify({ linkedDocumentId: docId }),
      });
      await refreshWorkspace();
      toast(
        tr('Document linked to advisory checklist.', 'Pièce associée à la liste préparatoire.'),
        'success'
      );
    } catch {
      // handled
    } finally {
      setAttachingDocReqId(null);
    }
  };

  const buildMarketplaceSubmitUrl = (taxonomyId?: string) => {
    if (!activeCase) return '/business/financing-requests?wizard=open';
    const timing =
      activeCase.questionnaire.desiredDurationMonths <= 18
        ? 'urgent'
        : activeCase.questionnaire.desiredDurationMonths <= 36
        ? '1_3_months'
        : '3_plus_months';
    const q = new URLSearchParams({
      wizard: 'open',
      advisoryId: activeCase.id,
      amount: String(activeCase.questionnaire.requiredAmount || ''),
      currency: activeCase.questionnaire.currency || 'CHF',
      timing,
      useLatestDiagnostic: '1',
    });
    if (taxonomyId) q.set('taxonomyId', taxonomyId);
    else if (activeCase.assessment.suggestedTaxonomyIds[0]) {
      q.set('taxonomyId', activeCase.assessment.suggestedTaxonomyIds[0]);
    }
    return `/business/financing-requests?${q.toString()}`;
  };

  const statusLabelForCase = (caseStatus: FinancingAdvisoryCase['status']) => {
    const map: Record<FinancingAdvisoryCase['status'], { en: string; fr: string }> = {
      draft: { en: 'Draft', fr: 'Brouillon' },
      assessment_ready: { en: 'Assessment Ready', fr: 'Évaluation prête' },
      advisor_requested: { en: 'Advisor Support Requested', fr: 'Conseiller sollicité' },
      in_preparation: { en: 'File In Preparation', fr: 'Dossier en préparation' },
      submitted_to_marketplace: { en: 'Submitted to Marketplace', fr: 'Transmis à la Marketplace' },
      closed: { en: 'Closed', fr: 'Clôturé' },
    };
    return map[caseStatus]?.[lang] ?? caseStatus;
  };

  const renderMainContent = () => (
    <div className="space-y-10">
      {/* Sub-navigation bar when signed in or active advisory session */}
      <div className="bg-white border border-[#E4DED2] rounded-[3px] px-5 py-3.5 flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => switchMode('overview')}
            className={`px-3.5 py-2 text-xs font-semibold rounded-[2px] transition-colors ${
              viewMode === 'overview'
                ? 'bg-[#10233F] text-white'
                : 'text-[#10233F] hover:bg-[#FAF8F3]'
            }`}
          >
            {tr('Service Overview', 'Présentation du service')}
          </button>
          <button
            type="button"
            onClick={() => {
              setWizardStep(1);
              switchMode('questionnaire');
            }}
            className={`px-3.5 py-2 text-xs font-semibold rounded-[2px] transition-colors ${
              viewMode === 'questionnaire'
                ? 'bg-[#10233F] text-white'
                : 'text-[#10233F] hover:bg-[#FAF8F3]'
            }`}
          >
            {tr('Financing Needs Questionnaire', 'Questionnaire de besoins')}
          </button>
          {activeCase && (
            <button
              type="button"
              onClick={() => switchMode('workspace', activeCase.id)}
              className={`px-3.5 py-2 text-xs font-semibold rounded-[2px] transition-colors ${
                viewMode === 'workspace'
                  ? 'bg-[#10233F] text-white'
                  : 'text-[#10233F] hover:bg-[#FAF8F3]'
              }`}
            >
              {tr('Advisory Workspace', 'Espace Conseil')} ({activeCase.id.startsWith('DRAFT-') ? tr('Preview', 'Aperçu') : activeCase.id})
            </button>
          )}
        </div>

        <div className="flex items-center gap-3">
          {canPersistWorkspace && advisoryCases.length > 1 && (
            <select
              value={activeCase?.id || ''}
              onChange={(e) => {
                setSelectedCaseId(e.target.value);
                switchMode('workspace', e.target.value);
              }}
              className="px-3 py-1.5 text-xs border border-[#E4DED2] rounded-[2px] bg-[#FAF8F3] text-[#10233F]"
            >
              {advisoryCases.map((ac) => (
                <option key={ac.id} value={ac.id}>
                  {ac.id} · {ac.questionnaire.currency} {ac.questionnaire.requiredAmount.toLocaleString()}
                </option>
              ))}
            </select>
          )}
          {activeCase && viewMode !== 'questionnaire' && (
            <button
              type="button"
              onClick={() => {
                setQuestionnaire(createDefaultQuestionnaire({
                  companyName: company?.legalName ?? '',
                  country: company?.country ?? 'Switzerland',
                  jurisdictionCode: company?.jurisdictionCode ?? 'CH',
                  industry: company?.sector ?? 'Manufacturing',
                  currency: company?.preferredCurrency || 'CHF',
                }));
                setSelectedCaseId('');
                setWizardStep(1);
                switchMode('questionnaire');
              }}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#A07F4F] hover:text-[#10233F]"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>{tr('New Advisory File', 'Nouveau dossier')}</span>
            </button>
          )}
        </div>
      </div>

      {/* VIEW 1: DEDICATED FINANCING ADVISORY OVERVIEW */}
      {viewMode === 'overview' && (
        <div className="space-y-12">
          {/* Overview Hero */}
          <section className="relative bg-[#10233F] text-white rounded-[3px] overflow-hidden">
            <div className="absolute inset-0 pointer-events-none">
              <EditorialPhoto
                src={heroPhoto.src}
                alt={lang === 'fr' ? heroPhoto.altFr : heroPhoto.alt}
                focalPoint={heroPhoto.focalPoint}
                className="w-full h-full"
                overlayClassName="bg-gradient-to-r from-[#0B192E]/94 via-[#10233F]/86 to-[#0B192E]/65"
              />
            </div>
            <div className="relative z-10 p-8 sm:p-12 lg:p-14 max-w-3xl space-y-6">
              <div className="small-caps-eyebrow text-xs text-[#D6B178]">{c.eyebrow}</div>
              <h1 className="font-display text-3xl sm:text-4xl lg:text-5xl font-medium text-[#FAF8F3] leading-[1.1] tracking-[-0.02em]">
                {c.headline}
              </h1>
              <p className="text-base sm:text-lg leading-relaxed text-slate-200">{c.subtitle}</p>
              <div className="pt-2 flex flex-wrap items-center gap-4">
                <button
                  type="button"
                  onClick={() => {
                    setWizardStep(1);
                    switchMode('questionnaire');
                  }}
                  className="inline-flex items-center gap-2.5 px-6 py-3.5 text-sm font-semibold text-[#10233F] bg-[#FAF8F3] rounded-[2px] hover:bg-white transition-colors"
                >
                  <span>{c.ctaStart}</span>
                  <ArrowRight className="w-4 h-4 text-[#A07F4F]" />
                </button>
                {activeCase && (
                  <button
                    type="button"
                    onClick={() => switchMode('workspace', activeCase.id)}
                    className="inline-flex items-center gap-2 px-5 py-3.5 text-sm font-medium text-[#FAF8F3] border border-white/40 rounded-[2px] hover:bg-white/10 transition-colors"
                  >
                    <span>{c.ctaWorkspace}</span>
                    <ArrowRight className="w-4 h-4 text-[#D6B178]" />
                  </button>
                )}
                <Link
                  to="/financing-solutions"
                  className="inline-flex items-center gap-2 px-5 py-3.5 text-sm font-medium text-[#FAF8F3] border border-white/25 rounded-[2px] hover:bg-white/10 transition-colors"
                >
                  <span>{c.ctaMarketplace}</span>
                </Link>
              </div>
            </div>
          </section>

          {/* What it offers & Who it is for */}
          <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <div className="lg:col-span-7 bg-white border border-[#E4DED2] rounded-[3px] p-7 sm:p-8 space-y-6">
              <h2 className="font-display text-2xl sm:text-3xl font-medium text-[#10233F]">
                {c.whatOffersTitle}
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                {c.whatOffersItems.map((item) => (
                  <div key={item.title} className="space-y-1.5 border-t border-[#E4DED2] pt-4">
                    <h3 className="font-display text-lg font-medium text-[#10233F]">{item.title}</h3>
                    <p className="text-sm text-[#1F2933]/80 leading-relaxed">{item.body}</p>
                  </div>
                ))}
              </div>
            </div>

            <div className="lg:col-span-5 bg-[#FAF8F3] border border-[#E4DED2] rounded-[3px] p-7 sm:p-8 space-y-5">
              <h2 className="font-display text-2xl font-medium text-[#10233F]">{c.whoTitle}</h2>
              <ul className="space-y-3.5 text-sm text-[#1F2933]/85 leading-relaxed">
                {c.whoItems.map((item) => (
                  <li key={item} className="flex items-start gap-3">
                    <CheckCircle2 className="w-4 h-4 text-[#A07F4F] shrink-0 mt-0.5" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
              <div className="pt-4 border-t border-[#E4DED2] text-xs text-[#1F2933]/75 leading-relaxed">
                {tr(
                  'Notice: Preliminary advisory support structures your company preparation and does not replace independent credit underwriting by financial institutions.',
                  'Mention importante : le conseil préliminaire structure la préparation de votre entreprise et ne remplace pas l’instruction crédit indépendante des établissements financiers.'
                )}
              </div>
            </div>
          </section>

          {/* How the Process Works */}
          <section className="bg-white border border-[#E4DED2] rounded-[3px] p-7 sm:p-9 space-y-6">
            <h2 className="font-display text-2xl sm:text-3xl font-medium text-[#10233F]">
              {c.processTitle}
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {c.processSteps.map((step) => (
                <div key={step.num} className="bg-[#FAF8F3] border border-[#E4DED2] rounded-[3px] p-5 space-y-2">
                  <div className="text-xs font-mono font-semibold text-[#A07F4F]">{step.num}</div>
                  <h3 className="font-display text-lg font-medium text-[#10233F]">{step.title}</h3>
                  <p className="text-xs sm:text-sm text-[#1F2933]/80 leading-relaxed">{step.desc}</p>
                </div>
              ))}
            </div>
          </section>

          {/* Supported Financing Types + Required Docs Overview */}
          <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <div className="lg:col-span-7 bg-white border border-[#E4DED2] rounded-[3px] p-7 sm:p-8 space-y-5">
              <h2 className="font-display text-2xl font-medium text-[#10233F]">{c.typesTitle}</h2>
              <div className="divide-y divide-[#E4DED2]">
                {ADVISORY_FINANCING_CATEGORIES.map((cat) => (
                  <div key={cat.id} className="py-3.5 first:pt-0 last:pb-0 flex items-start justify-between gap-4">
                    <div className="space-y-1">
                      <h3 className="text-sm font-semibold text-[#10233F]">
                        {lang === 'fr' ? cat.label_fr : cat.label_en}
                      </h3>
                      <p className="text-xs text-[#1F2933]/75 leading-relaxed">
                        {lang === 'fr' ? cat.summary_fr : cat.summary_en}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setQuestionnaire((prev) => ({ ...prev, financingPurpose: cat.purposes[0] }));
                        setWizardStep(2);
                        switchMode('questionnaire');
                      }}
                      className="text-xs font-semibold text-[#A07F4F] hover:text-[#10233F] whitespace-nowrap shrink-0 mt-0.5"
                    >
                      {tr('Select', 'Choisir')} →
                    </button>
                  </div>
                ))}
              </div>
            </div>

            <div className="lg:col-span-5 bg-[#FAF8F3] border border-[#E4DED2] rounded-[3px] p-7 sm:p-8 space-y-5">
              <h2 className="font-display text-2xl font-medium text-[#10233F]">{c.docsOverviewTitle}</h2>
              <p className="text-xs sm:text-sm text-[#1F2933]/80 leading-relaxed">{c.docsOverviewNote}</p>
              <ul className="space-y-3 text-xs sm:text-sm text-[#1F2933]/85">
                {c.docsOverviewList.map((doc) => (
                  <li key={doc} className="flex items-start gap-2.5">
                    <FileText className="w-4 h-4 text-[#A07F4F] shrink-0 mt-0.5" />
                    <span>{doc}</span>
                  </li>
                ))}
              </ul>
              <div className="pt-2">
                <button
                  type="button"
                  onClick={() => {
                    setWizardStep(1);
                    switchMode('questionnaire');
                  }}
                  className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 text-sm font-semibold text-white bg-[#10233F] rounded-[2px] hover:bg-[#142C4B] transition-colors"
                >
                  <span>{c.ctaStart}</span>
                  <ArrowRight className="w-4 h-4 text-[#D6B178]" />
                </button>
              </div>
            </div>
          </section>
        </div>
      )}

      {/* VIEW 2: MULTI-STEP FINANCING NEEDS QUESTIONNAIRE */}
      {viewMode === 'questionnaire' && (
        <section className="bg-white border border-[#E4DED2] rounded-[3px] p-6 sm:p-10 max-w-4xl mx-auto space-y-8">
          <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#E4DED2] pb-6">
            <div className="space-y-1.5">
              <div className="small-caps-eyebrow text-xs text-[#A07F4F]">{c.eyebrow}</div>
              <h1 className="font-display text-2xl sm:text-3xl font-medium text-[#10233F]">
                {c.questionnaireTitle}
              </h1>
              <p className="text-sm text-[#1F2933]/80">{c.questionnaireSubtitle}</p>
            </div>
            <div className="text-xs font-mono font-semibold text-[#10233F] bg-[#FAF8F3] border border-[#E4DED2] px-3 py-1.5 rounded-[2px]">
              {tr(`Step ${wizardStep} of 3`, `Étape ${wizardStep} sur 3`)}
            </div>
          </div>

          {/* Step progress tabs */}
          <div className="grid grid-cols-3 gap-2">
            {[
              { step: 1 as const, en: '1. Business Profile', fr: '1. Profil entreprise' },
              { step: 2 as const, en: '2. Financing Need', fr: '2. Besoin de financement' },
              { step: 3 as const, en: '3. Financial Context', fr: '3. Contexte financier' },
            ].map((item) => (
              <button
                key={item.step}
                type="button"
                onClick={() => setWizardStep(item.step)}
                className={`px-3 py-2.5 text-xs font-semibold rounded-[2px] border text-left transition-colors ${
                  wizardStep === item.step
                    ? 'bg-[#10233F] text-white border-[#10233F]'
                    : wizardStep > item.step
                    ? 'bg-[#FAF8F3] text-[#10233F] border-[#A07F4F]/50'
                    : 'bg-white text-[#1F2933]/65 border-[#E4DED2]'
                }`}
              >
                {lang === 'fr' ? item.fr : item.en}
              </button>
            ))}
          </div>

          <form onSubmit={handleSubmitQuestionnaire} className="space-y-6">
            {/* Step 1: Company Name & Country, Industry & Activity, Company Size */}
            {wizardStep === 1 && (
              <div className="space-y-5">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                  <div>
                    <label className="block text-xs font-semibold text-[#10233F] mb-1.5">
                      {tr('Company name *', 'Nom de l’entreprise *')}
                    </label>
                    <input
                      type="text"
                      required
                      value={questionnaire.companyName}
                      onChange={(e) => setQuestionnaire((p) => ({ ...p, companyName: e.target.value }))}
                      placeholder={tr('e.g., Alpine Precision SA', 'ex. Alpine Précision SA')}
                      className="w-full px-3.5 py-2.5 text-sm border border-[#E4DED2] rounded-[2px] bg-[#FAF8F3]/50 focus:bg-white focus:border-[#10233F] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#10233F] mb-1.5">
                      {tr('Country of registration / operation *', 'Pays d’immatriculation / d’activité *')}
                    </label>
                    <select
                      value={questionnaire.jurisdictionCode}
                      onChange={(e) => {
                        const chosen = findWorldCountry(e.target.value);
                        setQuestionnaire((p) => ({
                          ...p,
                          jurisdictionCode: e.target.value,
                          country: chosen?.name ?? p.country,
                          currency: getDefaultCurrencyForCountry(e.target.value) || p.currency,
                        }));
                      }}
                      className="w-full px-3.5 py-2.5 text-sm border border-[#E4DED2] rounded-[2px] bg-[#FAF8F3]/50 focus:bg-white focus:border-[#10233F] focus:outline-none"
                    >
                      {WORLD_COUNTRIES.map((country) => (
                        <option key={country.code} value={country.code}>
                          {country.name} ({country.code})
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                  <div>
                    <label className="block text-xs font-semibold text-[#10233F] mb-1.5">
                      {tr('Industry', 'Secteur d’activité')}
                    </label>
                    <select
                      value={questionnaire.industry}
                      onChange={(e) => setQuestionnaire((p) => ({ ...p, industry: e.target.value }))}
                      className="w-full px-3.5 py-2.5 text-sm border border-[#E4DED2] rounded-[2px] bg-[#FAF8F3]/50 focus:bg-white focus:border-[#10233F] focus:outline-none"
                    >
                      {INDUSTRIES.map((ind) => (
                        <option key={ind.id} value={ind.id}>
                          {lang === 'fr' ? ind.fr : ind.en}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-[#10233F] mb-1.5">
                      {tr('Company size', 'Taille de l’entreprise')}
                    </label>
                    <select
                      value={questionnaire.companySize}
                      onChange={(e) =>
                        setQuestionnaire((p) => ({ ...p, companySize: e.target.value as CompanySizeCategory }))
                      }
                      className="w-full px-3.5 py-2.5 text-sm border border-[#E4DED2] rounded-[2px] bg-[#FAF8F3]/50 focus:bg-white focus:border-[#10233F] focus:outline-none"
                    >
                      <option value="micro">{tr('Micro (< 10 staff)', 'Micro (< 10 salariés)')}</option>
                      <option value="small">{tr('Small (10–49 staff)', 'Petite (10–49 salariés)')}</option>
                      <option value="medium">{tr('Medium (50–249 staff)', 'Moyenne (50–249 salariés)')}</option>
                      <option value="large">{tr('Large (250+ staff)', 'Grande entreprise (250+)')}</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#10233F] mb-1.5">
                    {tr('Business activity description', 'Description de l’activité')}
                  </label>
                  <textarea
                    rows={3}
                    value={questionnaire.businessActivity}
                    onChange={(e) => setQuestionnaire((p) => ({ ...p, businessActivity: e.target.value }))}
                    placeholder={tr(
                      'Briefly describe your core products/services and primary B2B or B2C customers.',
                      'Décrivez brièvement vos produits/services principaux et votre clientèle.'
                    )}
                    className="w-full px-3.5 py-2.5 text-sm border border-[#E4DED2] rounded-[2px] bg-[#FAF8F3]/50 focus:bg-white focus:border-[#10233F] focus:outline-none"
                  />
                </div>
              </div>
            )}

            {/* Step 2: Purpose, Required Amount, Preferred Currency, Financing Duration */}
            {wizardStep === 2 && (
              <div className="space-y-6">
                <div>
                  <label className="block text-xs font-semibold text-[#10233F] mb-2.5">
                    {tr('Purpose of financing *', 'Objet principal du financement *')}
                  </label>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {(Object.keys(ADVISORY_PURPOSE_LABELS) as AdvisoryFinancingPurpose[]).map((key) => {
                      const opt = ADVISORY_PURPOSE_LABELS[key];
                      const selected = questionnaire.financingPurpose === key;
                      return (
                        <button
                          key={key}
                          type="button"
                          onClick={() => setQuestionnaire((p) => ({ ...p, financingPurpose: key }))}
                          className={`p-4 rounded-[3px] border text-left transition-colors ${
                            selected
                              ? 'border-[#10233F] bg-[#FAF8F3]'
                              : 'border-[#E4DED2] bg-white hover:border-[#10233F]/50'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-sm font-semibold text-[#10233F]">
                              {lang === 'fr' ? opt.fr : opt.en}
                            </span>
                            {selected && <Check className="w-4 h-4 text-[#A07F4F] shrink-0" />}
                          </div>
                          <p className="mt-1 text-xs text-[#1F2933]/75 leading-relaxed">
                            {lang === 'fr' ? opt.desc_fr : opt.desc_en}
                          </p>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
                  <div>
                    <label className="block text-xs font-semibold text-[#10233F] mb-1.5">
                      {tr('Required amount *', 'Montant souhaité *')}
                    </label>
                    <input
                      type="number"
                      min={1000}
                      step={1000}
                      required
                      value={questionnaire.requiredAmount || ''}
                      onChange={(e) =>
                        setQuestionnaire((p) => ({ ...p, requiredAmount: Number(e.target.value) || 0 }))
                      }
                      className="w-full px-3.5 py-2.5 text-sm border border-[#E4DED2] rounded-[2px] bg-[#FAF8F3]/50 focus:bg-white focus:border-[#10233F] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#10233F] mb-1.5">
                      {tr('Preferred currency *', 'Devise souhaitée *')}
                    </label>
                    <select
                      value={questionnaire.currency}
                      onChange={(e) => setQuestionnaire((p) => ({ ...p, currency: e.target.value }))}
                      className="w-full px-3.5 py-2.5 text-sm border border-[#E4DED2] rounded-[2px] bg-[#FAF8F3]/50 focus:bg-white focus:border-[#10233F] focus:outline-none"
                    >
                      {ALL_PLATFORM_CURRENCIES.map((cur) => (
                        <option key={cur.code} value={cur.code}>
                          {cur.code} — {cur.name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#10233F] mb-1.5">
                      {tr('Desired financing duration', 'Durée souhaitée')}
                    </label>
                    <select
                      value={questionnaire.desiredDurationMonths}
                      onChange={(e) =>
                        setQuestionnaire((p) => ({ ...p, desiredDurationMonths: Number(e.target.value) || 36 }))
                      }
                      className="w-full px-3.5 py-2.5 text-sm border border-[#E4DED2] rounded-[2px] bg-[#FAF8F3]/50 focus:bg-white focus:border-[#10233F] focus:outline-none"
                    >
                      <option value={6}>{tr('6 months (short-term)', '6 mois (court terme)')}</option>
                      <option value={12}>{tr('12 months', '12 mois')}</option>
                      <option value={24}>{tr('24 months (2 years)', '24 mois (2 ans)')}</option>
                      <option value={36}>{tr('36 months (3 years)', '36 mois (3 ans)')}</option>
                      <option value={60}>{tr('60 months (5 years)', '60 mois (5 ans)')}</option>
                      <option value={84}>{tr('84 months (7 years)', '84 mois (7 ans)')}</option>
                      <option value={120}>{tr('120+ months (10+ years)', '120+ mois (10+ ans)')}</option>
                    </select>
                  </div>
                </div>
              </div>
            )}

            {/* Step 3: Financial Situation, Existing Loans, Guarantees / Collateral, Additional Info */}
            {wizardStep === 3 && (
              <div className="space-y-6">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                  <div>
                    <label className="block text-xs font-semibold text-[#10233F] mb-1.5">
                      {tr('Current financial situation', 'Situation financière actuelle')}
                    </label>
                    <select
                      value={questionnaire.financialSituation}
                      onChange={(e) =>
                        setQuestionnaire((p) => ({
                          ...p,
                          financialSituation: e.target.value as FinancingAdvisoryQuestionnaire['financialSituation'],
                        }))
                      }
                      className="w-full px-3.5 py-2.5 text-sm border border-[#E4DED2] rounded-[2px] bg-[#FAF8F3]/50 focus:bg-white focus:border-[#10233F] focus:outline-none"
                    >
                      <option value="profitable_growing">
                        {tr('Profitable and expanding', 'Rentable et en croissance')}
                      </option>
                      <option value="profitable_stable">
                        {tr('Profitable with stable cash flow', 'Rentable avec trésorerie stable')}
                      </option>
                      <option value="tight_liquidity">
                        {tr('Sound business facing temporary liquidity strain', 'Activité saine avec tension ponctuelle de trésorerie')}
                      </option>
                      <option value="early_stage_investing">
                        {tr('Heavy investment / growth build-out phase', 'Phase d’investissement ou structuration')}
                      </option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-[#10233F] mb-1.5">
                      {tr('Approximate annual revenue (optional)', 'Chiffre d’affaires annuel approximatif (optionnel)')}
                    </label>
                    <input
                      type="number"
                      min={0}
                      value={questionnaire.annualRevenueApprox ?? ''}
                      onChange={(e) =>
                        setQuestionnaire((p) => ({
                          ...p,
                          annualRevenueApprox: e.target.value === '' ? null : Number(e.target.value),
                        }))
                      }
                      placeholder={tr(`in ${questionnaire.currency}`, `en ${questionnaire.currency}`)}
                      className="w-full px-3.5 py-2.5 text-sm border border-[#E4DED2] rounded-[2px] bg-[#FAF8F3]/50 focus:bg-white focus:border-[#10233F] focus:outline-none"
                    />
                  </div>
                </div>

                {/* Existing loans */}
                <div className="bg-[#FAF8F3] border border-[#E4DED2] rounded-[3px] p-5 space-y-4">
                  <label className="flex items-center gap-2.5 text-sm font-medium text-[#10233F] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={questionnaire.hasExistingCommitments}
                      onChange={(e) =>
                        setQuestionnaire((p) => ({ ...p, hasExistingCommitments: e.target.checked }))
                      }
                      className="rounded border-[#E4DED2]"
                    />
                    <span>
                      {tr(
                        'Our company currently holds existing loans, leases, or credit commitments',
                        'L’entreprise dispose actuellement de prêts, crédits-bails ou engagements financiers en cours'
                      )}
                    </span>
                  </label>
                  {questionnaire.hasExistingCommitments && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
                      <div>
                        <label className="block text-xs font-medium text-[#10233F] mb-1">
                          {tr('Summary of existing facilities', 'Résumé des engagements en cours')}
                        </label>
                        <input
                          type="text"
                          value={questionnaire.existingLoansSummary}
                          onChange={(e) =>
                            setQuestionnaire((p) => ({ ...p, existingLoansSummary: e.target.value }))
                          }
                          placeholder={tr('e.g., Equipment lease + working capital line', 'ex. Crédit-bail machines + ligne de crédit')}
                          className="w-full px-3 py-2 text-sm border border-[#E4DED2] rounded-[2px] bg-white"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-[#10233F] mb-1">
                          {tr('Approx. annual debt repayments (optional)', 'Échéances annuelles actuelles approx. (optionnel)')}
                        </label>
                        <input
                          type="number"
                          min={0}
                          value={questionnaire.existingAnnualDebtService ?? ''}
                          onChange={(e) =>
                            setQuestionnaire((p) => ({
                              ...p,
                              existingAnnualDebtService: e.target.value === '' ? null : Number(e.target.value),
                            }))
                          }
                          className="w-full px-3 py-2 text-sm border border-[#E4DED2] rounded-[2px] bg-white"
                        />
                      </div>
                    </div>
                  )}
                </div>

                {/* Available Guarantees / Collateral */}
                <div className="space-y-3">
                  <label className="block text-xs font-semibold text-[#10233F]">
                    {tr('Available guarantees or collateral (select all that apply)', 'Garanties ou sûretés mobilisables (plusieurs choix possibles)')}
                  </label>
                  <div className="flex flex-wrap gap-2">
                    {COLLATERAL_OPTIONS.map((opt) => {
                      const label = lang === 'fr' ? opt.fr : opt.en;
                      const active = questionnaire.collateralTypes.includes(opt.id);
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => toggleCollateralType(opt.id)}
                          className={`px-3 py-2 text-xs font-medium rounded-[2px] border transition-colors ${
                            active
                              ? 'bg-[#10233F] text-white border-[#10233F]'
                              : 'bg-white text-[#10233F] border-[#E4DED2] hover:border-[#10233F]'
                          }`}
                        >
                          {label}
                        </button>
                      );
                    })}
                  </div>
                  <input
                    type="text"
                    value={questionnaire.availableGuarantees}
                    onChange={(e) =>
                      setQuestionnaire((p) => ({ ...p, availableGuarantees: e.target.value }))
                    }
                    placeholder={tr(
                      'Optional details on asset value, collateral, or guarantee institution...',
                      'Précisions optionnelles sur les actifs, sûretés ou organismes de garantie...'
                    )}
                    className="w-full px-3.5 py-2.5 text-sm border border-[#E4DED2] rounded-[2px] bg-[#FAF8F3]/50 focus:bg-white focus:border-[#10233F] focus:outline-none"
                  />
                </div>

                {/* Additional project info */}
                <div>
                  <label className="block text-xs font-semibold text-[#10233F] mb-1.5">
                    {tr('Additional information about the project', 'Informations complémentaires sur le projet')}
                  </label>
                  <textarea
                    rows={3}
                    value={questionnaire.projectSummary}
                    onChange={(e) => setQuestionnaire((p) => ({ ...p, projectSummary: e.target.value }))}
                    placeholder={tr(
                      'Describe your timeline, expected return or expansion milestones, and any specific bank preferences.',
                      'Précisez le calendrier, l’impact attendu du projet et vos attentes vis-à-vis des établissements.'
                    )}
                    className="w-full px-3.5 py-2.5 text-sm border border-[#E4DED2] rounded-[2px] bg-[#FAF8F3]/50 focus:bg-white focus:border-[#10233F] focus:outline-none"
                  />
                </div>
              </div>
            )}

            {/* Wizard Navigation Footer */}
            <div className="pt-5 border-t border-[#E4DED2] flex flex-wrap items-center justify-between gap-4">
              {wizardStep > 1 ? (
                <button
                  type="button"
                  onClick={() => setWizardStep((s) => (s === 3 ? 2 : 1))}
                  className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold text-[#10233F] border border-[#E4DED2] rounded-[2px] hover:border-[#10233F]"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span>{tr('Previous Step', 'Étape précédente')}</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => switchMode('overview')}
                  className="text-xs font-medium text-[#1F2933]/70 hover:text-[#10233F]"
                >
                  ← {tr('Back to overview', 'Retour à la présentation')}
                </button>
              )}

              {wizardStep < 3 ? (
                <button
                  type="button"
                  onClick={() => setWizardStep((s) => (s === 1 ? 2 : 3))}
                  className="inline-flex items-center gap-2 px-6 py-3 text-sm font-semibold text-white bg-[#10233F] rounded-[2px] hover:bg-[#142C4B]"
                >
                  <span>{tr('Continue', 'Continuer')}</span>
                  <ArrowRight className="w-4 h-4 text-[#D6B178]" />
                </button>
              ) : (
                <button
                  type="submit"
                  disabled={savingCase}
                  className="inline-flex items-center gap-2 px-6 py-3 text-sm font-semibold text-white bg-[#10233F] rounded-[2px] hover:bg-[#142C4B] disabled:opacity-50"
                >
                  <CheckCircle2 className="w-4 h-4 text-[#D6B178]" />
                  <span>
                    {savingCase
                      ? tr('Generating Assessment...', 'Génération en cours...')
                      : tr('Generate Advisory Assessment', 'Générer mon évaluation Conseil')}
                  </span>
                </button>
              )}
            </div>
          </form>
        </section>
      )}

      {/* VIEW 3: STRUCTURED ADVISORY WORKSPACE */}
      {viewMode === 'workspace' && activeCase && (
        <div className="space-y-6">
          {/* Header summary */}
          <div className="bg-[#10233F] text-white rounded-[3px] p-6 sm:p-8 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
            <div className="space-y-2">
              <div className="text-xs font-mono text-[#D6B178]">
                {activeCase.id} · {statusLabelForCase(activeCase.status)}
              </div>
              <h1 className="font-display text-2xl sm:text-3xl font-medium text-[#FAF8F3]">
                {activeCase.questionnaire.companyName} —{' '}
                {ADVISORY_PURPOSE_LABELS[activeCase.questionnaire.financingPurpose][lang]}
              </h1>
              <p className="text-sm text-slate-300">
                {formatMoney(activeCase.questionnaire.requiredAmount, activeCase.questionnaire.currency, lang)} ·{' '}
                {activeCase.questionnaire.desiredDurationMonths} {tr('months', 'mois')} ·{' '}
                {activeCase.questionnaire.country}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => {
                  setQuestionnaire(activeCase.questionnaire);
                  setWizardStep(1);
                  switchMode('questionnaire');
                }}
                className="px-4 py-2.5 text-xs font-medium text-[#FAF8F3] border border-white/35 rounded-[2px] hover:bg-white/10"
              >
                {tr('Edit Answers', 'Modifier les réponses')}
              </button>
              {canPersistWorkspace ? (
                <Link
                  to={buildMarketplaceSubmitUrl()}
                  className="inline-flex items-center gap-2 px-5 py-2.5 text-xs font-semibold text-[#10233F] bg-[#FAF8F3] rounded-[2px] hover:bg-white"
                >
                  <span>{tr('Submit to Marketplace', 'Soumettre sur la Marketplace')}</span>
                  <ArrowRight className="w-3.5 h-3.5 text-[#A07F4F]" />
                </Link>
              ) : (
                <Link
                  to="/auth/sign-up?type=business&fromAdvisory=1"
                  className="inline-flex items-center gap-2 px-5 py-2.5 text-xs font-semibold text-[#10233F] bg-[#FAF8F3] rounded-[2px] hover:bg-white"
                >
                  <span>{tr('Save & Request Advisor', 'Enregistrer & Demander un conseiller')}</span>
                  <ArrowRight className="w-3.5 h-3.5 text-[#A07F4F]" />
                </Link>
              )}
            </div>
          </div>

          {/* Visitor registration prompt banner */}
          {!canPersistWorkspace && (
            <div className="bg-[#FAF8F3] border border-[#A07F4F] rounded-[3px] p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="space-y-1">
                <div className="text-xs font-semibold uppercase tracking-wider text-[#10233F]">
                  {tr('Preliminary Preview Mode', 'Mode aperçu préliminaire')}
                </div>
                <p className="text-sm text-[#1F2933]/85">
                  {tr(
                    'Create a free business account or sign in to save this advisory file, upload supporting documents, request an advisor consultation, and share with financial institutions.',
                    'Créez un compte entreprise gratuit ou connectez-vous pour sauvegarder ce dossier, déposer vos justificatifs, solliciter un conseiller et soumettre aux établissements.'
                  )}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                <Link
                  to="/auth/sign-in?fromAdvisory=1"
                  className="px-4 py-2 text-xs font-semibold text-[#10233F] border border-[#10233F] rounded-[2px] hover:bg-white"
                >
                  {tr('Sign in', 'Connexion')}
                </Link>
                <Link
                  to="/auth/sign-up?type=business&fromAdvisory=1"
                  className="px-4 py-2 text-xs font-semibold text-white bg-[#10233F] rounded-[2px] hover:bg-[#142C4B]"
                >
                  {tr('Create account', 'Créer un compte')}
                </Link>
              </div>
            </div>
          )}

          {/* 4-Stage Advisory Workspace Tabs */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-2 bg-white border border-[#E4DED2] p-2 rounded-[3px]">
            {[
              { id: 'assessment' as const, icon: Activity, en: 'Advisory Assessment', fr: 'Évaluation Conseil' },
              { id: 'advisor' as const, icon: UserCheck, en: 'Advisor Support', fr: 'Suivi Conseiller' },
              { id: 'matching' as const, icon: Layers, en: 'Solution Matching', fr: 'Solutions adaptées' },
              { id: 'preparation' as const, icon: FileCheck2, en: 'Application & Follow-Up', fr: 'Dossier & Suivi' },
            ].map((tab) => {
              const Icon = tab.icon;
              const active = workspaceTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setWorkspaceTab(tab.id)}
                  className={`flex items-center justify-center gap-2 px-3 py-2.5 text-xs font-semibold rounded-[2px] transition-colors ${
                    active
                      ? 'bg-[#10233F] text-white'
                      : 'text-[#10233F] hover:bg-[#FAF8F3]'
                  }`}
                >
                  <Icon className={`w-4 h-4 ${active ? 'text-[#D6B178]' : 'text-[#A07F4F]'}`} />
                  <span>{lang === 'fr' ? tab.fr : tab.en}</span>
                </button>
              );
            })}
          </div>

          {/* PANEL A: PRELIMINARY ADVISORY ASSESSMENT */}
          {workspaceTab === 'assessment' && (
            <div className="space-y-6">
              {/* Preliminary Disclaimer */}
              <div className="bg-white border border-[#E4DED2] border-t-2 border-t-[#A07F4F] rounded-[3px] p-5 flex items-start gap-3">
                <Info className="w-5 h-5 text-[#A07F4F] shrink-0 mt-0.5" />
                <div className="space-y-1">
                  <div className="text-xs font-semibold uppercase tracking-wider text-[#10233F]">
                    {tr('Preliminary Guidance vs. Formal Credit Decision', 'Orientation préliminaire vs Décision de crédit')}
                  </div>
                  <p className="text-sm text-[#1F2933]/85 leading-relaxed">
                    {lang === 'fr'
                      ? activeCase.assessment.preliminaryNotice_fr
                      : activeCase.assessment.preliminaryNotice_en}
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                {/* Summary KPIs & Diagnostic link */}
                <div className="lg:col-span-7 bg-white border border-[#E4DED2] rounded-[3px] p-6 sm:p-7 space-y-6">
                  <h2 className="font-display text-2xl font-medium text-[#10233F]">
                    {tr('Financial Position & Repayment Framing', 'Position financière & capacité de remboursement')}
                  </h2>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <div className="bg-[#FAF8F3] border border-[#E4DED2] rounded-[2px] p-4">
                      <div className="text-[11px] font-semibold uppercase tracking-wider text-[#A07F4F]">
                        {tr('Requested Facility', 'Montant sollicité')}
                      </div>
                      <div className="mt-1 font-display text-xl font-medium text-[#10233F]">
                        {formatMoney(activeCase.questionnaire.requiredAmount, activeCase.questionnaire.currency, lang)}
                      </div>
                      <div className="mt-0.5 text-xs text-[#1F2933]/70">
                        {activeCase.questionnaire.desiredDurationMonths} {tr('months target', 'mois visés')}
                      </div>
                    </div>

                    <div className="bg-[#FAF8F3] border border-[#E4DED2] rounded-[2px] p-4">
                      <div className="text-[11px] font-semibold uppercase tracking-wider text-[#A07F4F]">
                        {tr('Illustrative Annual Debt Service', 'Échéance annuelle indicative')}
                      </div>
                      <div className="mt-1 font-display text-xl font-medium text-[#10233F]">
                        {activeCase.assessment.estimatedAnnualPayment
                          ? `${formatMoney(activeCase.assessment.estimatedAnnualPayment, activeCase.questionnaire.currency, lang)}/yr`
                          : '—'}
                      </div>
                      <div className="mt-0.5 text-xs text-[#1F2933]/70">
                        {tr('Neutral 5.5% reference only', 'Repère neutre à 5,5 % uniquement')}
                      </div>
                    </div>

                    <div className="bg-[#FAF8F3] border border-[#E4DED2] rounded-[2px] p-4">
                      <div className="text-[11px] font-semibold uppercase tracking-wider text-[#A07F4F]">
                        {tr('Financial Diagnostic', 'Diagnostic financier')}
                      </div>
                      <div className="mt-1 font-display text-xl font-medium text-[#10233F]">
                        {activeCase.assessment.diagnosticLabel || tr('Not linked yet', 'Non lié')}
                      </div>
                      <div className="mt-0.5 text-xs text-[#1F2933]/70">
                        {activeCase.assessment.diagnosticDscr !== null && activeCase.assessment.diagnosticDscr !== undefined
                          ? `DSCR: ${activeCase.assessment.diagnosticDscr}x`
                          : tr('Optional detailed ratios', 'Ratios détaillés optionnels')}
                      </div>
                    </div>
                  </div>

                  {activeCase.assessment.diagnosticLabel && (
                    <div className="border border-[#E4DED2] rounded-[2px] p-4 bg-white grid grid-cols-2 sm:grid-cols-4 gap-4 text-xs">
                      <div>
                        <span className="text-[#1F2933]/65 block">{tr('Revenue', 'Chiffre d’affaires')}</span>
                        <span className="font-semibold text-[#10233F]">
                          {activeCase.assessment.diagnosticRevenue !== null && activeCase.assessment.diagnosticRevenue !== undefined
                            ? formatMoney(activeCase.assessment.diagnosticRevenue, activeCase.questionnaire.currency, lang)
                            : '—'}
                        </span>
                      </div>
                      <div>
                        <span className="text-[#1F2933]/65 block">EBITDA</span>
                        <span className="font-semibold text-[#10233F]">
                          {activeCase.assessment.diagnosticEbitda !== null && activeCase.assessment.diagnosticEbitda !== undefined
                            ? formatMoney(activeCase.assessment.diagnosticEbitda, activeCase.questionnaire.currency, lang)
                            : '—'}
                        </span>
                      </div>
                      <div>
                        <span className="text-[#1F2933]/65 block">CFADS</span>
                        <span className="font-semibold text-[#10233F]">
                          {activeCase.assessment.diagnosticCfads !== null && activeCase.assessment.diagnosticCfads !== undefined
                            ? formatMoney(activeCase.assessment.diagnosticCfads, activeCase.questionnaire.currency, lang)
                            : '—'}
                        </span>
                      </div>
                      <div>
                        <span className="text-[#1F2933]/65 block">{tr('Equity / Assets', 'Fonds propres / Bilan')}</span>
                        <span className="font-semibold text-[#10233F]">
                          {activeCase.assessment.diagnosticEquityToAssetsPct !== null && activeCase.assessment.diagnosticEquityToAssetsPct !== undefined
                            ? `${activeCase.assessment.diagnosticEquityToAssetsPct}%`
                            : '—'}
                        </span>
                      </div>
                    </div>
                  )}

                  <div className="space-y-2 border-t border-[#E4DED2] pt-4">
                    <h3 className="text-sm font-semibold text-[#10233F]">
                      {tr('Repayment Capacity Observations', 'Analyse de capacité de remboursement')}
                    </h3>
                    <p className="text-sm text-[#1F2933]/85 leading-relaxed">
                      {lang === 'fr'
                        ? activeCase.assessment.repaymentCapacitySummary_fr
                        : activeCase.assessment.repaymentCapacitySummary_en}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-3 pt-2">
                    <Link
                      to="/business/diagnostic"
                      className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-[#10233F] border border-[#10233F] rounded-[2px] hover:bg-[#10233F] hover:text-white transition-colors"
                    >
                      <Activity className="w-3.5 h-3.5" />
                      <span>{tr('Open Financial Diagnostic', 'Ouvrir le Diagnostic financier')}</span>
                    </Link>
                    <button
                      type="button"
                      onClick={() => setWorkspaceTab('matching')}
                      className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-[#10233F] rounded-[2px] hover:bg-[#142C4B]"
                    >
                      <span>{tr('View Matched Solutions', 'Voir les solutions adaptées')}</span>
                      <ArrowRight className="w-3.5 h-3.5 text-[#D6B178]" />
                    </button>
                  </div>
                </div>

                {/* Required Supporting Documents */}
                <div className="lg:col-span-5 bg-white border border-[#E4DED2] rounded-[3px] p-6 sm:p-7 space-y-4">
                  <h2 className="font-display text-xl font-medium text-[#10233F]">
                    {tr('Required Supporting Documents', 'Pièces justificatives requises')}
                  </h2>
                  <p className="text-xs text-[#1F2933]/75 leading-relaxed">
                    {tr(
                      'Checklist tailored to your selected financing purpose. Upload and verify items in Application & Follow-Up.',
                      'Liste adaptée à votre objet de financement. Importez vos pièces dans l’onglet Dossier & Suivi.'
                    )}
                  </p>
                  <ul className="divide-y divide-[#E4DED2]">
                    {activeCase.assessment.requiredDocuments.map((doc) => (
                      <li key={doc.key} className="py-3 first:pt-0 last:pb-0 space-y-1">
                        <div className="flex items-start justify-between gap-2">
                          <span className="text-xs font-semibold text-[#10233F]">
                            {lang === 'fr' ? doc.label_fr : doc.label_en}
                          </span>
                          <span className="text-[11px] font-medium text-[#A07F4F] shrink-0">
                            {doc.required ? tr('Core', 'Principal') : tr('Recommended', 'Utile')}
                          </span>
                        </div>
                        <div className="text-[11px] text-[#1F2933]/65">{doc.category}</div>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </div>
          )}

          {/* PANEL B: ADVISOR SUPPORT WORKFLOW */}
          {workspaceTab === 'advisor' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              <div className="lg:col-span-7 space-y-6">
                {/* Honest Advisor Assignment Card */}
                <div className="bg-white border border-[#E4DED2] rounded-[3px] p-6 sm:p-7 space-y-5">
                  <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E4DED2] pb-4">
                    <div className="space-y-1">
                      <div className="text-[11px] font-semibold uppercase tracking-wider text-[#A07F4F]">
                        {tr('Advisor Assignment Status', 'Statut d’accompagnement conseiller')}
                      </div>
                      <h2 className="font-display text-2xl font-medium text-[#10233F]">
                        {activeCase.advisorStatus === 'assigned'
                          ? activeCase.assignedAdvisorName || tr('Advisor Assigned', 'Conseiller affecté')
                          : activeCase.advisorStatus === 'pending_assignment'
                          ? tr('Pending Assignment', 'Affectation en attente')
                          : tr('Consultation Not Yet Requested', 'Consultation non encore demandée')}
                      </h2>
                    </div>
                    <Clock className="w-5 h-5 text-[#A07F4F]" />
                  </div>

                  {activeCase.advisorStatus === 'pending_assignment' && (
                    <div className="bg-[#FAF8F3] border border-[#E4DED2] rounded-[2px] p-4 text-sm text-[#1F2933]/85 leading-relaxed">
                      {tr(
                        'Your consultation request has been logged and is currently pending assignment of a qualified financing advisor. No automated or simulated advisor consultation is displayed. You can continue organizing your documents and financial file below.',
                        'Votre demande de consultation a bien été enregistrée et reste en attente d’affectation d’un conseiller qualifié. Aucune réponse simulée de conseiller n’est générée automatiquement. Vous pouvez poursuivre la préparation de votre dossier ci-dessous.'
                      )}
                    </div>
                  )}

                  {activeCase.advisorStatus === 'not_requested' && (
                    <form onSubmit={handleRequestConsultation} className="space-y-4">
                      <p className="text-sm text-[#1F2933]/85 leading-relaxed">
                        {tr(
                          'Request an advisory consultation to review your financing purpose, verify document readiness, and prepare your institutional submission.',
                          'Sollicitez un rendez-vous ou une revue Conseil pour valider la structuration de votre besoin, la complétude documentaire et la présentation bancaire.'
                        )}
                      </p>
                      <textarea
                        rows={3}
                        value={consultationNotes}
                        onChange={(e) => setConsultationNotes(e.target.value)}
                        placeholder={tr(
                          'Optional questions or timing notes for the advisor (e.g., preferred language, target bank relationship, or key concern)...',
                          'Questions ou précisions optionnelles pour le conseiller (langue souhaitée, banques actuelles, échéance clé)...'
                        )}
                        className="w-full px-3.5 py-2.5 text-sm border border-[#E4DED2] rounded-[2px] bg-[#FAF8F3]/50 focus:bg-white focus:border-[#10233F] focus:outline-none"
                      />
                      {canPersistWorkspace ? (
                        <button
                          type="submit"
                          disabled={requestingAdvisor}
                          className="inline-flex items-center gap-2 px-5 py-2.5 text-xs font-semibold text-white bg-[#10233F] rounded-[2px] hover:bg-[#142C4B] disabled:opacity-50"
                        >
                          <UserCheck className="w-4 h-4 text-[#D6B178]" />
                          <span>
                            {requestingAdvisor
                              ? tr('Submitting Request...', 'Envoi en cours...')
                              : tr('Request a Consultation', 'Demander une consultation')}
                          </span>
                        </button>
                      ) : (
                        <Link
                          to="/auth/sign-up?type=business&fromAdvisory=1"
                          className="inline-flex items-center gap-2 px-5 py-2.5 text-xs font-semibold text-white bg-[#10233F] rounded-[2px] hover:bg-[#142C4B]"
                        >
                          <span>{tr('Create Account to Request Consultation', 'Créer un compte pour demander une consultation')}</span>
                          <ArrowRight className="w-4 h-4 text-[#D6B178]" />
                        </Link>
                      )}
                    </form>
                  )}
                </div>

                {/* Communication History */}
                <div className="bg-white border border-[#E4DED2] rounded-[3px] p-6 sm:p-7 space-y-5">
                  <div className="flex items-center justify-between border-b border-[#E4DED2] pb-3">
                    <h3 className="font-display text-xl font-medium text-[#10233F] flex items-center gap-2">
                      <MessageSquare className="w-4 h-4 text-[#A07F4F]" />
                      <span>{tr('Communication History', 'Historique des échanges')}</span>
                    </h3>
                    <span className="text-xs text-[#1F2933]/65">
                      {activeCase.communications.length} {tr('entries', 'messages')}
                    </span>
                  </div>

                  {activeCase.communications.length === 0 ? (
                    <p className="text-xs text-[#1F2933]/70">
                      {tr(
                        'No messages logged yet on this advisory file.',
                        'Aucun échange enregistré pour le moment sur ce dossier Conseil.'
                      )}
                    </p>
                  ) : (
                    <div className="space-y-3 max-h-64 overflow-y-auto">
                      {activeCase.communications.map((msg) => (
                        <div key={msg.id} className="bg-[#FAF8F3] border border-[#E4DED2] rounded-[2px] p-3.5 space-y-1">
                          <div className="flex items-center justify-between text-xs">
                            <span className="font-semibold text-[#10233F]">
                              {msg.senderName} · <span className="font-normal text-[#A07F4F]">{msg.senderRole}</span>
                            </span>
                            <span className="text-[#1F2933]/55">{msg.createdAt.slice(0, 10)}</span>
                          </div>
                          <p className="text-sm text-[#1F2933]/85 leading-relaxed">{msg.body}</p>
                        </div>
                      ))}
                    </div>
                  )}

                  {canPersistWorkspace && (
                    <form onSubmit={handleSendMessage} className="flex gap-2 pt-2 border-t border-[#E4DED2]">
                      <input
                        type="text"
                        value={messageBody}
                        onChange={(e) => setMessageBody(e.target.value)}
                        placeholder={tr('Add a preparation note or question...', 'Ajouter une note ou question sur le dossier...')}
                        className="flex-1 px-3.5 py-2 text-sm border border-[#E4DED2] rounded-[2px] bg-[#FAF8F3]/40 focus:bg-white focus:border-[#10233F] focus:outline-none"
                      />
                      <button
                        type="submit"
                        disabled={sendingMessage || !messageBody.trim()}
                        className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#10233F] rounded-[2px] hover:bg-[#142C4B] disabled:opacity-40"
                      >
                        <Send className="w-3.5 h-3.5" />
                        <span>{tr('Post Note', 'Envoyer')}</span>
                      </button>
                    </form>
                  )}
                </div>
              </div>

              {/* Next Steps, Recommendations & Document Checklist */}
              <div className="lg:col-span-5 space-y-6">
                <div className="bg-white border border-[#E4DED2] rounded-[3px] p-6 space-y-4">
                  <h3 className="font-display text-xl font-medium text-[#10233F]">
                    {tr('Recommended Next Steps', 'Prochaines étapes recommandées')}
                  </h3>
                  <ul className="space-y-3">
                    {activeCase.nextSteps.map((step) => (
                      <li key={step.id} className="flex items-start gap-2.5 text-xs sm:text-sm">
                        <span
                          className={`mt-0.5 w-4 h-4 rounded-[2px] border flex items-center justify-center shrink-0 ${
                            step.completed
                              ? 'bg-[#10233F] border-[#10233F] text-white'
                              : 'border-[#E4DED2] bg-white'
                          }`}
                        >
                          {step.completed && <Check className="w-3 h-3" />}
                        </span>
                        <div className="space-y-1">
                          <div className={step.completed ? 'text-[#10233F] font-medium' : 'text-[#1F2933]/85'}>
                            {lang === 'fr' ? step.label_fr : step.label_en}
                          </div>
                          {step.linkTo && canPersistWorkspace && (
                            <Link to={step.linkTo} className="text-xs font-semibold text-[#A07F4F] hover:underline">
                              {tr('Open module →', 'Ouvrir le module →')}
                            </Link>
                          )}
                        </div>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="bg-[#FAF8F3] border border-[#E4DED2] rounded-[3px] p-6 space-y-4">
                  <h3 className="font-display text-xl font-medium text-[#10233F]">
                    {tr('Advisor Recommendations & Notes', 'Recommandations du conseiller')}
                  </h3>
                  {activeCase.recommendations.length === 0 ? (
                    <p className="text-xs text-[#1F2933]/75 leading-relaxed">
                      {tr(
                        'Recommendations appear here once an assigned advisor completes a review of your dossier.',
                        'Les recommandations détaillées s’afficheront ici lorsqu’un conseiller affecté aura examiné votre dossier.'
                      )}
                    </p>
                  ) : (
                    <div className="space-y-3">
                      {activeCase.recommendations.map((rec) => (
                        <div key={rec.id} className="bg-white border border-[#E4DED2] rounded-[2px] p-3.5 space-y-1">
                          <div className="text-xs font-semibold text-[#10233F]">{rec.title}</div>
                          <p className="text-xs text-[#1F2933]/80">{rec.body}</p>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Document Request Checklist Linking */}
                <div className="bg-white border border-[#E4DED2] rounded-[3px] p-6 space-y-4">
                  <h3 className="font-display text-xl font-medium text-[#10233F]">
                    {tr('Document Preparation Requests', 'Pièces demandées au dossier')}
                  </h3>
                  <div className="divide-y divide-[#E4DED2]">
                    {activeCase.documentRequests.map((reqItem) => (
                      <div key={reqItem.id} className="py-3 first:pt-0 last:pb-0 space-y-2">
                        <div className="flex items-start justify-between gap-2 text-xs">
                          <span className="font-medium text-[#10233F]">{reqItem.title}</span>
                          <span className="text-[11px] font-semibold text-[#A07F4F] shrink-0">
                            {reqItem.status === 'uploaded'
                              ? tr('Linked', 'Liée')
                              : reqItem.status === 'verified'
                              ? tr('Verified', 'Vérifiée')
                              : tr('Requested', 'Attendue')}
                          </span>
                        </div>
                        {canPersistWorkspace && (workspace?.documents ?? []).length > 0 && (
                          <select
                            disabled={attachingDocReqId === reqItem.id}
                            value={reqItem.linkedDocumentId || ''}
                            onChange={(e) => handleLinkDocumentToChecklist(reqItem.id, e.target.value)}
                            className="w-full px-2.5 py-1.5 text-xs border border-[#E4DED2] rounded-[2px] bg-[#FAF8F3]"
                          >
                            <option value="">
                              {tr('Link existing document from Document Centre...', 'Associer un document du Centre documentaire...')}
                            </option>
                            {(workspace?.documents ?? []).map((d) => (
                              <option key={d.id} value={d.id}>
                                {d.filename} ({d.category})
                              </option>
                            ))}
                          </select>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* PANEL C: FINANCING SOLUTION MATCHING */}
          {workspaceTab === 'matching' && (
            <div className="space-y-6">
              <div className="bg-white border border-[#E4DED2] border-t-2 border-t-[#10233F] rounded-[3px] p-5 flex items-start gap-3">
                <ShieldCheck className="w-5 h-5 text-[#A07F4F] shrink-0 mt-0.5" />
                <div className="space-y-1">
                  <div className="text-xs font-semibold uppercase tracking-wider text-[#10233F]">
                    {tr('Suggested Exploratory Matches vs. Confirmed Institutional Offers', 'Pistes exploratoires suggérées vs Offres confirmées')}
                  </div>
                  <p className="text-sm text-[#1F2933]/85 leading-relaxed">
                    {tr(
                      'Matches below map your financing profile against recognized financing mechanisms and real institution products currently configured on the platform. No indicative rate, partner endorsement, or approval probability is fabricated.',
                      'Les résultats ci-dessous orientent votre besoin vers les mécanismes reconnus et les produits d’établissements réellement configurés sur la plateforme. Aucun taux fictif, partenariat inventé ni probabilité d’accord n’est affiché.'
                    )}
                  </p>
                </div>
              </div>

              {/* Matched Instruments */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {matchedSolutions.map((match) => (
                  <div
                    key={match.taxonomyItem.id}
                    className="bg-white border border-[#E4DED2] rounded-[3px] p-6 sm:p-7 flex flex-col justify-between gap-5"
                  >
                    <div className="space-y-3">
                      <div className="flex items-center justify-between gap-2 text-xs">
                        <span className="font-semibold uppercase tracking-wider text-[#A07F4F]">
                          {lang === 'fr' ? match.categoryGroup.label_fr : match.categoryGroup.label_en}
                        </span>
                        <span className="text-[#1F2933]/65">
                          {lang === 'fr' ? match.taxonomyItem.nature_fr : match.taxonomyItem.nature}
                        </span>
                      </div>
                      <h3 className="font-display text-2xl font-medium text-[#10233F]">
                        {lang === 'fr' ? match.taxonomyItem.name_fr : match.taxonomyItem.name_en}
                      </h3>
                      <p className="text-sm text-[#1F2933]/85 leading-relaxed">
                        {lang === 'fr' ? match.taxonomyItem.plainExplanation_fr : match.taxonomyItem.plainExplanation_en}
                      </p>
                      <div className="bg-[#FAF8F3] border border-[#E4DED2] rounded-[2px] p-3.5 text-xs text-[#1F2933]/80 space-y-1">
                        <div className="font-semibold text-[#10233F]">
                          {tr('Typical Duration & Mechanism', 'Durée usuelle & Mécanisme')}
                        </div>
                        <div>{lang === 'fr' ? match.taxonomyItem.duration_fr : match.taxonomyItem.duration_en}</div>
                        <div>{lang === 'fr' ? match.taxonomyItem.mechanism_fr : match.taxonomyItem.mechanism_en}</div>
                      </div>

                      {/* Real configured institutional products (never fabricated) */}
                      <div className="pt-2 space-y-2">
                        <div className="text-xs font-semibold text-[#10233F]">
                          {tr('Configured Institutional Products', 'Produits d’établissements configurés')}
                        </div>
                        <p className="text-xs text-[#1F2933]/75">
                          {lang === 'fr' ? match.fitNote_fr : match.fitNote_en}
                        </p>
                        {match.configuredProducts.length > 0 && (
                          <ul className="divide-y divide-[#E4DED2] border border-[#E4DED2] rounded-[2px] bg-[#FAF8F3]/40">
                            {match.configuredProducts.map((prod) => (
                              <li key={prod.id} className="px-3.5 py-2.5 flex items-center justify-between gap-3 text-xs">
                                <div>
                                  <div className="font-semibold text-[#10233F]">{prod.lenderName}</div>
                                  <div className="text-[#1F2933]/75">{prod.name}</div>
                                </div>
                                <div className="text-right text-[#1F2933]/75 shrink-0">
                                  {prod.currencies.join(', ')} · {prod.minAmount.toLocaleString()}–{prod.maxAmount.toLocaleString()}
                                </div>
                              </li>
                            ))}
                          </ul>
                        )}
                      </div>
                    </div>

                    <div className="pt-3 border-t border-[#E4DED2] flex flex-wrap items-center justify-between gap-3">
                      <Link
                        to={`/solutions/${match.taxonomyItem.id}`}
                        className="text-xs font-semibold text-[#10233F] hover:text-[#A07F4F]"
                      >
                        {tr('Mechanism explainer →', 'Fiche détaillée →')}
                      </Link>
                      {canPersistWorkspace && (
                        <Link
                          to={buildMarketplaceSubmitUrl(match.taxonomyItem.id)}
                          className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#10233F] rounded-[2px] hover:bg-[#142C4B]"
                        >
                          <span>{tr('Prepare Application With This Solution', 'Préparer une demande')}</span>
                          <ArrowRight className="w-3.5 h-3.5 text-[#D6B178]" />
                        </Link>
                      )}
                    </div>
                  </div>
                ))}
              </div>

              {/* Overview of all 7 supported financing categories */}
              <div className="bg-white border border-[#E4DED2] rounded-[3px] p-6 sm:p-7 space-y-4">
                <h3 className="font-display text-xl font-medium text-[#10233F]">
                  {tr('All Financing Categories Reference', 'Référentiel complet des 7 catégories de financement')}
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                  {ADVISORY_FINANCING_CATEGORIES.map((cat) => {
                    const isHighlighted = matchedSolutions.some((m) => m.categoryGroup.id === cat.id);
                    return (
                      <Link
                        key={cat.id}
                        to={cat.routeTo}
                        className={`p-4 rounded-[2px] border transition-colors flex flex-col justify-between gap-2 ${
                          isHighlighted
                            ? 'bg-[#FAF8F3] border-[#10233F]'
                            : 'bg-white border-[#E4DED2] hover:border-[#10233F]'
                        }`}
                      >
                        <div className="space-y-1">
                          <div className="text-xs font-semibold text-[#10233F]">
                            {lang === 'fr' ? cat.label_fr : cat.label_en}
                          </div>
                          <p className="text-xs text-[#1F2933]/75 leading-relaxed">
                            {lang === 'fr' ? cat.summary_fr : cat.summary_en}
                          </p>
                        </div>
                        <span className="text-[11px] font-semibold text-[#A07F4F]">
                          {isHighlighted ? tr('Matched to need', 'Correspond au besoin') : tr('Explore →', 'Explorer →')}
                        </span>
                      </Link>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {/* PANEL D: APPLICATION PREPARATION & FOLLOW-UP */}
          {workspaceTab === 'preparation' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              <div className="lg:col-span-7 space-y-6">
                {/* Document Upload / Reuse */}
                {canPersistWorkspace ? (
                  <DocumentPickerPanel
                    title={tr('Prepare & Upload Supporting Documents', 'Préparer et importer vos pièces justificatives')}
                    selectedDocIds={selectedPrepDocIds}
                    onChangeSelected={setSelectedPrepDocIds}
                    applicationId={activeCase.linkedApplicationId || activeCase.id}
                    defaultCurrency={activeCase.questionnaire.currency || 'CHF'}
                  />
                ) : (
                  <div className="bg-white border border-[#E4DED2] rounded-[3px] p-6 space-y-3">
                    <h3 className="font-display text-xl font-medium text-[#10233F]">
                      {tr('Document Upload Requires a Company Account', 'L’envoi de documents nécessite un compte entreprise')}
                    </h3>
                    <p className="text-sm text-[#1F2933]/80">
                      {tr(
                        'Register or sign in to securely upload financial statements, business plans, and supporting documents into your private Document Centre.',
                        'Créez votre compte ou connectez-vous pour déposer en toute confidentialité vos états financiers et justificatifs dans votre Centre documentaire.'
                      )}
                    </p>
                  </div>
                )}

                {/* Complete Financing File Review Summary */}
                <div className="bg-white border border-[#E4DED2] rounded-[3px] p-6 sm:p-7 space-y-4">
                  <div className="flex items-center justify-between border-b border-[#E4DED2] pb-3">
                    <h3 className="font-display text-xl font-medium text-[#10233F]">
                      {tr('Financing File Summary', 'Synthèse du dossier de financement')}
                    </h3>
                    <Building2 className="w-4 h-4 text-[#A07F4F]" />
                  </div>
                  <dl className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                    <div>
                      <dt className="text-[#1F2933]/65">{tr('Company & Country', 'Entreprise & Pays')}</dt>
                      <dd className="font-semibold text-[#10233F] mt-0.5">
                        {activeCase.questionnaire.companyName} ({activeCase.questionnaire.country})
                      </dd>
                    </div>
                    <div>
                      <dt className="text-[#1F2933]/65">{tr('Financing Objective', 'Objet du financement')}</dt>
                      <dd className="font-semibold text-[#10233F] mt-0.5">
                        {ADVISORY_PURPOSE_LABELS[activeCase.questionnaire.financingPurpose][lang]}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-[#1F2933]/65">{tr('Amount & Duration', 'Montant & Durée')}</dt>
                      <dd className="font-semibold text-[#10233F] mt-0.5">
                        {formatMoney(activeCase.questionnaire.requiredAmount, activeCase.questionnaire.currency, lang)} ·{' '}
                        {activeCase.questionnaire.desiredDurationMonths} {tr('months', 'mois')}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-[#1F2933]/65">{tr('Advisor Support', 'Statut Conseiller')}</dt>
                      <dd className="font-semibold text-[#10233F] mt-0.5">
                        {activeCase.advisorStatus === 'pending_assignment'
                          ? tr('Pending Assignment', 'En attente d’affectation')
                          : activeCase.advisorStatus === 'assigned'
                          ? activeCase.assignedAdvisorName || tr('Assigned', 'Affecté')
                          : tr('Self-directed', 'Préparation autonome')}
                      </dd>
                    </div>
                  </dl>
                  {activeCase.questionnaire.projectSummary && (
                    <div className="pt-2 border-t border-[#E4DED2] text-xs text-[#1F2933]/80">
                      <span className="font-semibold text-[#10233F]">{tr('Project context: ', 'Contexte projet : ')}</span>
                      {activeCase.questionnaire.projectSummary}
                    </div>
                  )}
                </div>
              </div>

              {/* Submission & Live Application Follow-Up */}
              <div className="lg:col-span-5 space-y-6">
                <div className="bg-[#10233F] text-white rounded-[3px] p-6 sm:p-7 space-y-4">
                  <div className="text-xs font-semibold uppercase tracking-wider text-[#D6B178]">
                    {tr('Institution Submission', 'Transmission aux établissements')}
                  </div>
                  <h3 className="font-display text-2xl font-medium text-[#FAF8F3]">
                    {linkedApp
                      ? tr(`Linked Request: ${linkedApp.id}`, `Demande liée : ${linkedApp.id}`)
                      : tr('Ready to Submit via Marketplace', 'Prêt à soumettre via la Marketplace')}
                  </h3>
                  <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
                    {linkedApp
                      ? tr(
                          'Your advisory file is linked to an active Financing Marketplace request. Track bank reviews, access grants, document requests, and formal offers directly in your request detail view.',
                          'Votre dossier Conseil est rattaché à une demande active sur la Marketplace. Suivez les revues bancaires, partages d’accès et offres réelles dans le détail de la demande.'
                        )
                      : tr(
                          'Convert this prepared advisory dossier into a Financing Request to select specific institutions or publish selectively to the Marketplace with explicit consent.',
                          'Transformez ce dossier Conseil en Demande de financement pour cibler des établissements précis ou la Marketplace sous consentement explicite.'
                        )}
                  </p>

                  {canPersistWorkspace ? (
                    linkedApp ? (
                      <div className="space-y-3 pt-2">
                        <div className="bg-white/10 rounded-[2px] p-3.5 text-xs space-y-1.5">
                          <div className="flex justify-between">
                            <span className="text-slate-300">{tr('Request status', 'Statut de la demande')}</span>
                            <span className="font-semibold text-[#FAF8F3]">{linkedApp.status}</span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-slate-300">{tr('Real Offers Recorded', 'Offres enregistrées')}</span>
                            <span className="font-semibold text-[#FAF8F3]">{linkedOffers.length}</span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-slate-300">{tr('Decisions Recorded', 'Décisions enregistrées')}</span>
                            <span className="font-semibold text-[#FAF8F3]">{linkedDecisions.length}</span>
                          </div>
                        </div>
                        <Link
                          to={`/business/financing-requests/${linkedApp.id}`}
                          className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 text-xs font-semibold text-[#10233F] bg-[#FAF8F3] rounded-[2px] hover:bg-white"
                        >
                          <span>{tr('Track Application & Offers', 'Suivre la demande et les offres')}</span>
                          <ArrowRight className="w-4 h-4 text-[#A07F4F]" />
                        </Link>
                      </div>
                    ) : (
                      <div className="space-y-3 pt-2">
                        <button
                          type="button"
                          onClick={() => navigate(buildMarketplaceSubmitUrl())}
                          className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 text-xs font-semibold text-[#10233F] bg-[#FAF8F3] rounded-[2px] hover:bg-white"
                        >
                          <Landmark className="w-4 h-4 text-[#A07F4F]" />
                          <span>{tr('Submit to Financial Institutions', 'Soumettre aux établissements financiers')}</span>
                        </button>
                        <Link
                          to="/documents"
                          className="w-full inline-flex items-center justify-center gap-2 px-5 py-2.5 text-xs font-medium text-[#FAF8F3] border border-white/30 rounded-[2px] hover:bg-white/10"
                        >
                          <span>{tr('Manage All Documents', 'Gérer tous mes documents')}</span>
                        </Link>
                      </div>
                    )
                  ) : (
                    <Link
                      to="/auth/sign-up?type=business&fromAdvisory=1"
                      className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 text-xs font-semibold text-[#10233F] bg-[#FAF8F3] rounded-[2px] hover:bg-white"
                    >
                      <span>{tr('Create Business Account to Submit', 'Créer un compte pour transmettre')}</span>
                      <ArrowRight className="w-4 h-4 text-[#A07F4F]" />
                    </Link>
                  )}
                </div>

                {/* Progress & Notifications Link */}
                {canPersistWorkspace && (
                  <div className="bg-white border border-[#E4DED2] rounded-[3px] p-5 space-y-3">
                    <h4 className="text-xs font-semibold uppercase tracking-wider text-[#10233F]">
                      {tr('Complementary Preparation Modules', 'Modules complémentaires')}
                    </h4>
                    <div className="space-y-2 text-xs">
                      <Link to="/business/diagnostic" className="block font-medium text-[#10233F] hover:text-[#A07F4F]">
                        → {tr('Financial Diagnostic (Multi-year ratios)', 'Diagnostic financier (Ratios pluriannuels)')}
                      </Link>
                      <Link to="/business/business-plan" className="block font-medium text-[#10233F] hover:text-[#A07F4F]">
                        → {tr('Business Plan & Sources & Uses', 'Business Plan & Emplois / Ressources')}
                      </Link>
                      <Link to="/guarantees" className="block font-medium text-[#10233F] hover:text-[#A07F4F]">
                        → {tr('Guarantees & Collateral Explorer', 'Garanties & Sûretés')}
                      </Link>
                      <Link to="/notifications" className="block font-medium text-[#10233F] hover:text-[#A07F4F]">
                        → {tr('Notifications & Status Alerts', 'Notifications et alertes')}
                      </Link>
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );

  // Use PortalLayout when authenticated user explicitly opens workspace view
  if (canPersistWorkspace && viewMode === 'workspace') {
    return <PortalLayout portalType="shared">{renderMainContent()}</PortalLayout>;
  }

  return (
    <PublicLayout>
      <div className="max-w-[1280px] mx-auto px-6 py-10">{renderMainContent()}</div>
    </PublicLayout>
  );
};
