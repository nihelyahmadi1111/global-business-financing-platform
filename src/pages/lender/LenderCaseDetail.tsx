import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowLeft,
  Check,
  Download,
  Edit3,
  FileUp,
  Lock,
  RefreshCw,
  Send,
  Shield,
  Sparkles,
  X,
} from 'lucide-react';
import { PortalLayout } from '../../components/LayoutShell.tsx';
import { DemoNoticeBanner, getApplicationStatusTone, StatusText } from '../../components/UiPrimitives.tsx';
import { useLanguage } from '../../context/LanguageContext.tsx';
import { useWorkspace } from '../../context/WorkspaceContext.tsx';
import {
  DOCUMENT_CENTRE_CATEGORIES,
  resolveDocumentChecklist,
  type DocumentCentreCategory,
} from '../../data/documentRequirementsConfig.ts';
import {
  COMPANY_SIZE_LABELS_FR,
  INSTITUTION_TYPE_LABELS_FR,
  translateCanonicalDocStatus,
  translateDocCategory,
  translateRoleLabel,
} from '../../i18n/portalCopy.ts';
import { COMPANY_SIZE_LABELS } from '../../services/companyClassification.ts';
import { computeFinancialYearSummary } from '../../services/diagnosticEngine.ts';
import { INSTITUTION_TYPE_LABELS } from '../../services/riskEngine.ts';
import {
  buildDemoMetricSeries,
  calculateFinancialRatios,
  reconcileSourcesUses,
} from '../../utils/financialCalculations.ts';
import {
  formatLocalizedDateTime,
  formatMoney,
  getFinancingTypeLabel,
  getStatusLabel,
} from '../../utils/localization.ts';
import type { CollateralBankAssessment, CreditDecision, ExtractedCandidate } from '../../types/domain.ts';
import type { BankGuaranteeReviewStatus } from '../../types/guarantees.ts';

type CaseTab = 'summary' | 'documents' | 'financials' | 'collateral' | 'risk' | 'guarantees' | 'interactions' | 'decision';

export const LenderCaseDetail: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const { workspace, activeUser, activeOrg, session, apiRequest, uploadDocument, downloadDocument, refreshWorkspace, toast } =
    useWorkspace();
  const { lang, tr } = useLanguage();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const validTabs: CaseTab[] = [
    'summary',
    'documents',
    'financials',
    'collateral',
    'risk',
    'guarantees',
    'interactions',
    'decision',
  ];
  const paramTab = searchParams.get('tab') as CaseTab | null;
  const paramAction = searchParams.get('action');

  const [tab, setTab] = useState<CaseTab>(
    paramTab && validTabs.includes(paramTab)
      ? paramTab
      : paramAction === 'request-evidence'
      ? 'documents'
      : 'summary'
  );
  const [noteInput, setNoteInput] = useState('');
  const [strengthsInput, setStrengthsInput] = useState('');
  const [weaknessesInput, setWeaknessesInput] = useState('');
  const [recSummaryInput, setRecSummaryInput] = useState('');
  const [messageBody, setMessageBody] = useState('');
  const [docRequestOpen, setDocRequestOpen] = useState(paramAction === 'request-evidence');

  useEffect(() => {
    const nextTab = searchParams.get('tab') as CaseTab | null;
    const nextAction = searchParams.get('action');
    if (nextTab && validTabs.includes(nextTab)) {
      setTab(nextTab);
    } else if (nextAction === 'request-evidence') {
      setTab('documents');
    }
    if (nextAction === 'request-evidence') {
      setDocRequestOpen(true);
    }
  }, [searchParams]);
  const [docReqName, setDocReqName] = useState('Own_Contribution_Bank_Proof.pdf');
  const [docReqCategory, setDocReqCategory] = useState<DocumentCentreCategory>('Financial');
  const [docReqNote, setDocReqNote] = useState(
    lang === 'fr'
      ? 'Merci de déposer le justificatif bancaire de votre apport personnel.'
      : 'Please upload bank confirmation for own funds contribution.'
  );
  const [runningEval, setRunningEval] = useState(false);

  // Document upload & Gemini extraction state
  const [uploadFile, setUploadFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);
  const [extractingDocId, setExtractingDocId] = useState<string | null>(null);
  const [extractConsent, setExtractConsent] = useState<Record<string, boolean>>({});
  const [editingCand, setEditingCand] = useState<{ docId: string; cand: ExtractedCandidate } | null>(null);
  const [editValue, setEditValue] = useState('');
  const [overrideReason, setOverrideReason] = useState('');

  // Decision form state
  const [recommendation, setRecommendation] = useState<CreditDecision['recommendation']>('recommend_conditional');
  const [conditionsText, setConditionsText] = useState(
    lang === 'fr'
      ? 'Maintenir un DSCR minimum de 1,15x sur base CFADS\nVérifier l’apport en fonds propres avant déblocage'
      : 'Maintain minimum DSCR of 1.15x on CFADS basis\nVerify own equity contribution prior to drawdown'
  );
  const [rationale, setRationale] = useState(
    lang === 'fr'
      ? 'Flux de trésorerie d’exploitation stable et marge d’EBITDA supérieure à la médiane sectorielle, mis en balance avec le levier d’endettement.'
      : 'Stable operating cash flow and EBITDA margin above peer median, balanced against current leverage.'
  );
  const [createLoanOnApproval, setCreateLoanOnApproval] = useState(true);
  const [interestRatePct, setInterestRatePct] = useState(5.4);

  const application = workspace?.applications.find((a) => a.id === id);
  const company = workspace?.companies.find((c) => c.id === application?.companyId);
  const documents = (workspace?.documents ?? []).filter((d) => d.applicationId === id);
  const statements = (workspace?.financialStatements ?? []).filter((s) => s.applicationId === id);
  const metrics = (workspace?.financialMetrics ?? []).find((m) => m.companyId === application?.companyId);
  const financialYears = (workspace?.financialYears ?? [])
    .filter((fy) => fy.companyId === application?.companyId)
    .sort((a, b) => b.fiscalYear - a.fiscalYear);
  const latestFySummary = financialYears[0] ? computeFinancialYearSummary(financialYears[0]) : null;
  const su = (workspace?.sourcesUses ?? []).find((s) => s.applicationId === id);
  const prediction = (workspace?.predictions ?? []).find((p) => p.applicationId === id);
  const snapshot = (workspace?.featureSnapshots ?? []).find((fs) => fs.id === prediction?.featureSnapshotId);
  const messages = (workspace?.messages ?? []).filter((m) => m.applicationId === id);
  const decisions = (workspace?.decisions ?? []).filter((d) => d.applicationId === id);
  const internalNotes = (workspace?.lenderInternalNotes ?? []).filter((n) => n.applicationId === id);
  const bureauReport = (workspace?.creditBureauReports ?? []).find((b) => b.companyId === company?.id);
  const participation = (workspace?.applicationParticipations ?? []).find(
    (p) => p.applicationId === id && p.bankOrgId === activeOrg?.id
  );
  const instRiskEval = (workspace?.riskEvaluations ?? []).find(
    (r) => r.applicationId === id && r.institutionOrgId === activeOrg?.id
  );
  const caseGuaranteeApps = (workspace?.guaranteeApplications ?? []).filter(
    (ga) => ga.linkedFinancingApplicationId === id
  );
  const caseBankGuaranteeReviews = (workspace?.bankGuaranteeReviews ?? []).filter(
    (bgr) => bgr.financingApplicationId === id
  );
  const caseCollaterals = (workspace?.collaterals ?? []).filter(
    (c) => c.applicationId === id || (activeOrg?.id ? c.sharedWithOrgIds?.includes(activeOrg.id) : false)
  );
  const [selectedCollateralId, setSelectedCollateralId] = useState<string>(caseCollaterals[0]?.id || '');
  const [colStatus, setColStatus] = useState<CollateralBankAssessment['status']>('accepted_for_lending');
  const [colAssessedVal, setColAssessedVal] = useState<string>('');
  const [colHaircutPct, setColHaircutPct] = useState<string>('25');
  const [colMissingReq, setColMissingReq] = useState<string>('');
  const [colNotes, setColNotes] = useState<string>('');
  const [savingColAssess, setSavingColAssess] = useState(false);

  const [bgrStatus, setBgrStatus] = useState<BankGuaranteeReviewStatus>(
    caseBankGuaranteeReviews[0]?.reviewStatus || 'verified_by_bank'
  );
  const [bgrPct, setBgrPct] = useState<string>(
    caseBankGuaranteeReviews[0]?.confirmedCoveragePct !== null &&
      caseBankGuaranteeReviews[0]?.confirmedCoveragePct !== undefined
      ? String(caseBankGuaranteeReviews[0].confirmedCoveragePct)
      : ''
  );
  const [bgrCap, setBgrCap] = useState<string>(
    caseBankGuaranteeReviews[0]?.confirmedCapAmount !== null &&
      caseBankGuaranteeReviews[0]?.confirmedCapAmount !== undefined
      ? String(caseBankGuaranteeReviews[0].confirmedCapAmount)
      : ''
  );
  const [bgrCurrency, setBgrCurrency] = useState<string>(
    caseBankGuaranteeReviews[0]?.currency || application?.currency || ''
  );
  const [bgrNotes, setBgrNotes] = useState<string>(caseBankGuaranteeReviews[0]?.internalNotes || '');
  const [savingBgr, setSavingBgr] = useState(false);

  if (!application || !application.accessGrantedForViewer) {
    return (
      <PortalLayout portalType="lender">
        <div className="bg-white border border-slate-200 rounded-xl p-8 space-y-3">
          <h1 className="font-display text-lg font-semibold text-[#10233F]">
            {tr('Case not accessible', 'Dossier inaccessible')} ({id})
          </h1>
          <p className="text-sm text-slate-600">
            {tr(
              'Either this application does not exist or the business has not yet granted confidential access to your organization.',
              'Soit ce dossier n’existe pas, soit l’entreprise n’a pas encore accordé l’accès confidentiel à votre établissement.'
            )}
          </p>
          <Link to="/lender/opportunities" className="inline-block text-sm font-medium text-[#10233F] underline">
            {tr('Browse opportunities & request access', 'Parcourir les opportunités & demander l’accès')}
          </Link>
        </div>
      </PortalLayout>
    );
  }

  const instType = activeOrg?.institutionType || 'commercial_bank';
  const instLabel =
    lang === 'fr' ? INSTITUTION_TYPE_LABELS_FR[instType] ?? INSTITUTION_TYPE_LABELS[instType] : INSTITUTION_TYPE_LABELS[instType];
  const sizeLabel = (sz: keyof typeof COMPANY_SIZE_LABELS) =>
    lang === 'fr' ? COMPANY_SIZE_LABELS_FR[sz] ?? COMPANY_SIZE_LABELS[sz] : COMPANY_SIZE_LABELS[sz];

  const translateCandidateStatus = (s: string) => {
    if (lang === 'en') return s.replace(/_/g, ' ');
    const map: Record<string, string> = {
      pending_review: 'En attente de validation',
      validated: 'Validé',
      edited: 'Corrigé',
      rejected: 'Rejeté',
    };
    return map[s] ?? s.replace(/_/g, ' ');
  };

  const translateCollateralStatus = (s: string) => {
    if (lang === 'en') return s.replace(/_/g, ' ');
    const map: Record<string, string> = {
      pending_review: 'En attente de revue banque',
      accepted_for_lending: 'Accepté en garantie',
      additional_evidence_required: 'Justificatif complémentaire requis',
      declined: 'Refusé comme sûreté',
    };
    return map[s] ?? s.replace(/_/g, ' ');
  };

  const translateGuaranteeReviewStatus = (s: string) => {
    if (lang === 'en') return s.replace(/_/g, ' ');
    const map: Record<string, string> = {
      pending_review: 'En attente de revue banque',
      verified_by_bank: 'Vérifié par la banque',
      conditional: 'Sous réserve de lettre d’accord',
      insufficient_coverage: 'Couverture insuffisante',
      not_applicable: 'Non applicable',
    };
    return map[s] ?? s.replace(/_/g, ' ');
  };

  const translateDecisionStatus = (s: string) => {
    if (lang === 'en') return s.replace(/_/g, ' ');
    const map: Record<string, string> = {
      submitted_recommendation: 'Recommandation soumise',
      approved: 'Approuvé',
      declined: 'Refusé',
    };
    return map[s] ?? s.replace(/_/g, ' ');
  };

  const stmtItems = statements[0]?.items ?? [];
  const valOf = (k: string) => stmtItems.find((i) => i.key === k)?.value ?? null;
  const computedRatios = calculateFinancialRatios({
    revenue: valOf('revenue') ?? metrics?.revenue ?? null,
    ebitda: valOf('ebitda') ?? metrics?.ebitda ?? null,
    currentAssets: valOf('currentAssets'),
    currentLiabilities: valOf('currentLiabilities'),
    interestBearingDebt: valOf('interestBearingDebt'),
    totalEquity: valOf('totalEquity'),
    cashFlowAvailableForDebtService: valOf('cfads'),
    scheduledPrincipalAndInterest: valOf('scheduledDebtService'),
    operatingCashFlow: valOf('operatingCashFlow') ?? metrics?.operatingCashFlow ?? null,
    currency: application.currency,
    reportingPeriod: statements[0]?.reportingPeriod ?? 'FY 2025',
  });

  const metricSeries = metrics ? buildDemoMetricSeries(metrics) : [];

  const handleStartReview = async () => {
    await apiRequest(`/api/applications/${application.id}`, {
      method: 'PATCH',
      body: JSON.stringify({ status: 'under_review', note: 'Started underwriting review.' }),
    });
    toast(tr('Case moved to Under review (audit logged).', 'Dossier passé « En cours d’examen » (journalisé).'), 'success');
  };

  const handleAssignOfficer = async (officerName: string) => {
    await apiRequest(`/api/applications/${application.id}`, {
      method: 'PATCH',
      body: JSON.stringify({ assignedOfficerName: officerName }),
    });
    toast(tr(`Assigned to ${officerName}.`, `Affecté à ${officerName}.`), 'success');
  };

  const handleRunInstEvaluation = async () => {
    setRunningEval(true);
    try {
      await apiRequest('/api/risk/multi-evaluate', {
        method: 'POST',
        body: JSON.stringify({
          applicationId: application.id,
          analystComments: `Evaluated via ${instLabel} methodology on case ${application.id}.`,
        }),
      });
      toast(
        tr(
          `Completed ${instLabel} risk assessment for ${company?.legalName ?? application.id}.`,
          `Évaluation des risques (${instLabel}) finalisée pour ${company?.legalName ?? application.id}.`
        ),
        'success'
      );
    } catch {
      // handled
    } finally {
      setRunningEval(false);
    }
  };

  const handleAddNote = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!noteInput.trim() && !strengthsInput.trim() && !weaknessesInput.trim() && !recSummaryInput.trim()) {
      toast(
        tr(
          'Enter an internal note, strength, weakness, or recommendation summary.',
          'Saisissez une note interne, un point fort, un point de vigilance ou une synthèse.'
        ),
        'error'
      );
      return;
    }
    try {
      await apiRequest(`/api/applications/${application.id}/internal-notes`, {
        method: 'POST',
        body: JSON.stringify({
          note: noteInput.trim(),
          strengths: strengthsInput.trim() || undefined,
          weaknesses: weaknessesInput.trim() || undefined,
          recommendationSummary: recSummaryInput.trim() || undefined,
        }),
      });
      setNoteInput('');
      setStrengthsInput('');
      setWeaknessesInput('');
      setRecSummaryInput('');
      toast(
        tr(
          'Private internal note saved strictly for your lender organization.',
          'Note interne privée enregistrée exclusivement pour votre établissement.'
        ),
        'success'
      );
    } catch {
      // handled
    }
  };

  const handleRequestDocsSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await apiRequest(`/api/applications/${application.id}/request-documents`, {
      method: 'POST',
      body: JSON.stringify({
        documentName: docReqName,
        category: docReqCategory,
        note: docReqNote,
      }),
    });
    setDocRequestOpen(false);
    toast(
      tr('Document request sent to borrower and status updated.', 'Demande de pièce transmise à l’entreprise et statut mis à jour.'),
      'success'
    );
  };

  const handleUploadAndExtract = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!uploadFile) {
      toast(
        tr('Choose a PDF, XLS/XLSX, CSV, or image document first.', 'Sélectionnez d’abord un fichier PDF, XLS/XLSX, CSV ou image.'),
        'error'
      );
      return;
    }
    setUploading(true);
    try {
      const fd = new FormData();
      fd.append('file', uploadFile);
      fd.append('applicationId', application.id);
      fd.append('category', 'Financial Statements');
      fd.append('reportingPeriod', 'FY 2025');
      fd.append('currency', application.currency);
      const uploaded = await uploadDocument(fd);
      setUploadFile(null);
      toast(
        tr(
          `Uploaded ${uploaded.document.filename}. Click "Run Gemini Extraction" to extract candidate fields.`,
          `${uploaded.document.filename} déposé. Cliquez sur « Lancer l’extraction IA » pour extraire les champs candidats.`
        ),
        'success'
      );
    } catch {
      // handled
    } finally {
      setUploading(false);
    }
  };

  const handleRunGeminiExtract = async (docId: string) => {
    if (!extractConsent[docId]) {
      toast(
        tr(
          'Please confirm consent before sending this document for AI extraction.',
          'Veuillez confirmer le consentement avant d’envoyer ce document à l’extraction IA.'
        ),
        'error'
      );
      return;
    }
    setExtractingDocId(docId);
    try {
      const res = await apiRequest<{ document: { extractedCandidates: ExtractedCandidate[] }; modelUsed: string }>(
        `/api/documents/${docId}/extract`,
        {
          method: 'POST',
          body: JSON.stringify({ consentConfirmed: true }),
        }
      );
      toast(
        tr(
          `Extracted ${res.document.extractedCandidates.length} candidate fields (${res.modelUsed}). Review and validate each item below.`,
          `${res.document.extractedCandidates.length} champ(s) candidat(s) extrait(s) (${res.modelUsed}). Vérifiez et validez chaque ligne ci-dessous.`
        ),
        'success'
      );
    } catch {
      // error toast already displayed by apiRequest with exact server message
    } finally {
      setExtractingDocId(null);
    }
  };

  const handleReviewCandidate = async (
    docId: string,
    candId: string,
    action: 'validated' | 'edited' | 'rejected'
  ) => {
    if (action === 'edited' && !overrideReason.trim()) {
      toast(
        tr(
          'Please enter an analyst override reason before saving an edited value.',
          'Veuillez saisir un motif de correction analyste avant d’enregistrer.'
        ),
        'error'
      );
      return;
    }
    const parsedNum = editValue !== '' && !Number.isNaN(Number(editValue)) ? Number(editValue) : editValue;
    await apiRequest(`/api/documents/${docId}/candidates/${candId}/review`, {
      method: 'POST',
      body: JSON.stringify({
        action,
        editedValue: action === 'edited' ? parsedNum : undefined,
        overrideReason: action === 'edited' ? overrideReason : undefined,
      }),
    });
    setEditingCand(null);
    setOverrideReason('');
    toast(
      tr(
        `Candidate marked ${action} and logged.`,
        `Champ marqué « ${translateCandidateStatus(action)} » et journalisé.`
      ),
      'success'
    );
  };

  const handleDecisionSubmit = async (decisionStatus: CreditDecision['decisionStatus']) => {
    try {
      const res = await apiRequest<{ loan?: { id: string } | null }>(`/api/applications/${application.id}/decision`, {
        method: 'POST',
        body: JSON.stringify({
          recommendation,
          decisionStatus,
          conditions: conditionsText.split('\n').map((s) => s.trim()).filter(Boolean),
          rationale,
          createLoanIfApproved: decisionStatus === 'approved' && createLoanOnApproval,
          interestRatePct,
        }),
      });
      toast(
        res.loan
          ? tr(
              `Decision approved and separate Loan entity ${res.loan.id} created in portfolio.`,
              `Décision approuvée et ligne de prêt ${res.loan.id} créée dans le portefeuille.`
            )
          : tr(
              `Decision (${decisionStatus}) recorded and audit logged.`,
              `Décision (${translateDecisionStatus(decisionStatus)}) enregistrée et journalisée.`
            ),
        'success'
      );
    } catch {
      // role-gate error handled via toast
    }
  };

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!messageBody.trim()) return;
    await apiRequest('/api/messages', {
      method: 'POST',
      body: JSON.stringify({
        applicationId: application.id,
        threadSubject: `${application.id} · Underwriting Inquiry`,
        recipientOrgId: application.organizationId,
        body: messageBody,
      }),
    });
    setMessageBody('');
    toast(tr('Message sent to borrower organization.', 'Message envoyé à l’entreprise.'), 'success');
  };

  const suCheck = su ? reconcileSourcesUses(su.sources, su.uses) : null;

  return (
    <PortalLayout portalType="lender">
      <div className="space-y-6">
        {/* Header & Action Bar */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <Link
              to="/lender/applications"
              className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 hover:text-[#10233F]"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>{tr('Applications inbox', 'Boîte de réception des dossiers')}</span>
            </Link>
            <div className="mt-2 flex flex-wrap items-center gap-3">
              <h1 className="font-display text-2xl font-bold text-[#10233F]">
                {application.id} · {company?.legalName ?? tr('Borrower', 'Emprunteur')}
              </h1>
              <StatusText
                label={getStatusLabel(participation?.underwritingStatus || participation?.reviewStatus || application.status, lang)}
                tone={getApplicationStatusTone(participation?.underwritingStatus || participation?.reviewStatus || application.status)}
              />
              <StatusText label={instLabel} tone="info" />
            </div>
            <p className="mt-1 text-sm text-slate-600">
              {formatMoney(application.amount, application.currency, activeUser?.preferredLocale)} ·{' '}
              {getFinancingTypeLabel(application.financingType, lang)} · {application.desiredTermMonths}{' '}
              {tr('months (illustrative)', 'mois (indicatif)')} · {application.operatingCountry}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={handleStartReview}
              className="px-3 py-2 text-xs font-medium text-[#10233F] bg-white border border-slate-300 rounded-lg hover:bg-slate-50 whitespace-nowrap shrink-0"
            >
              {tr('Start review', 'Démarrer l’instruction')}
            </button>
            <select
              id="case-assign-analyst"
              name="assignedOfficer"
              aria-label={tr('Assign analyst', 'Affecter un analyste')}
              value={participation?.assignedOfficerName || application.assignedOfficerName || 'Unassigned'}
              onChange={(e) => handleAssignOfficer(e.target.value)}
              className="px-3 py-2 text-xs font-medium text-[#10233F] bg-white border border-slate-300 rounded-lg shrink-0"
            >
              <option value="Marc Zbinden">{tr('Analyst:', 'Analyste :')} Marc Zbinden</option>
              <option value="Nadia Keller">{tr('Analyst:', 'Analyste :')} Nadia Keller</option>
              <option value="Marcus Vance">{tr('Analyst:', 'Analyste :')} Marcus Vance</option>
              <option value="Claire Martin">{tr('Analyst:', 'Analyste :')} Claire Martin</option>
              <option value="Unassigned">{tr('Unassigned', 'Non assigné')}</option>
            </select>
            <button
              type="button"
              onClick={() => setDocRequestOpen(true)}
              className="px-3 py-2 text-xs font-medium text-[#10233F] bg-white border border-slate-300 rounded-lg hover:bg-slate-50 whitespace-nowrap shrink-0"
            >
              {tr('Request documents', 'Demander des pièces')}
            </button>
            <button
              type="button"
              onClick={() => navigate(`/lender/financial-analysis?appId=${application.id}`)}
              className="px-3 py-2 text-xs font-medium text-white bg-[#10233F] rounded-lg hover:bg-[#183256] whitespace-nowrap shrink-0"
            >
              {tr('Open financial analysis', 'Ouvrir l’analyse financière')}
            </button>
          </div>
        </div>

        <DemoNoticeBanner
          text={tr(
            `Isolated Institution Workspace (${activeOrg?.name || 'Institution'} · ${instLabel}): Internal notes, credit bureau summaries, risk scores, collateral assessments, and recommendations belong strictly to your institution and are hidden from competing lenders.`,
            `Espace établissement cloisonné (${activeOrg?.name || 'Établissement'} · ${instLabel}) : les notes internes, données bureau, scores de risque, expertises de sûretés et recommandations appartiennent strictement à votre établissement.`
          )}
        />

        {/* Case Tabs */}
        <div className="border-b border-slate-200 flex overflow-x-auto gap-6">
          {(
            [
              ['summary', tr('Summary', 'Synthèse')],
              ['documents', `${tr('Documents', 'Documents')} (${documents.length})`],
              ['financials', tr('Financials', 'États financiers')],
              ['collateral', `${tr('Collateral', 'Sûretés')} (${caseCollaterals.length})`],
              [
                'risk',
                `${tr('Risk', 'Risque')} (${instRiskEval?.overallScore !== null && instRiskEval?.overallScore !== undefined ? `${instRiskEval.overallScore}/100` : tr('Eval', 'Éval.')})`,
              ],
              ['guarantees', `${tr('Guarantees', 'Garanties')} (${caseGuaranteeApps.length})`],
              ['interactions', tr('Interactions', 'Échanges')],
              ['decision', tr('Decision & Offer', 'Décision & Offre')],
            ] as const
          ).map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => setTab(key)}
              className={`pb-3 text-sm font-medium whitespace-nowrap shrink-0 border-b-2 transition-colors ${
                tab === key
                  ? 'border-[#10233F] text-[#10233F]'
                  : 'border-transparent text-slate-500 hover:text-[#10233F]'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        {/* TAB 1: SUMMARY */}
        {tab === 'summary' && (
          <div className="space-y-6">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-6 space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h2 className="font-display text-base font-semibold text-[#10233F]">
                    {tr('Company & Request Overview (Fictional Demo Record)', 'Présentation entreprise & demande (données de démonstration)')}
                  </h2>
                  {company && (
                    <StatusText
                      label={`${sizeLabel(company.companySize)} · ${company.sizeClassificationStatus.replace(/_/g, ' ')}`}
                      tone={company.sizeClassificationStatus === 'ambiguous_review_required' ? 'warning' : 'success'}
                    />
                  )}
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 text-sm pt-2 border-t border-slate-100">
                  <div>
                    <div className="text-xs text-slate-500">{tr('Legal Entity', 'Raison sociale')}</div>
                    <div className="font-medium text-[#10233F]">{company?.legalName}</div>
                  </div>
                  <div>
                    <div className="text-xs text-slate-500">{tr('Registration ID', 'Identifiant légal')}</div>
                    <div className="font-mono text-xs text-[#10233F]">{company?.registrationIdentifier}</div>
                  </div>
                  <div>
                    <div className="text-xs text-slate-500">{tr('Country / Sector', 'Pays / Secteur')}</div>
                    <div className="text-[#10233F]">{company?.country} · {company?.sector}</div>
                  </div>
                  <div>
                    <div className="text-xs text-slate-500">{tr('Incorporation / Employees', 'Création / Effectif')}</div>
                    <div className="text-[#10233F]">
                      {company?.incorporationYear} · {company?.employeeCount ?? company?.employeeRange} {tr('staff', 'salariés')}
                    </div>
                  </div>
                  <div>
                    <div className="text-xs text-slate-500">{tr('Turnover / Balance Sheet', 'Chiffre d’affaires / Bilan')}</div>
                    <div className="font-mono text-xs text-[#10233F]">
                      {company?.annualTurnover
                        ? formatMoney(company.annualTurnover, company.preferredCurrency, activeUser?.preferredLocale)
                        : company?.revenueRange}
                    </div>
                  </div>
                  <div>
                    <div className="text-xs text-slate-500">{tr('Primary Contact', 'Contact principal')}</div>
                    <div className="text-xs text-[#10233F]">{company?.contactName} ({company?.contactEmail})</div>
                  </div>
                </div>

                <div className="pt-4 border-t border-slate-100 grid grid-cols-2 sm:grid-cols-4 gap-4 text-sm">
                  <div>
                    <div className="text-xs text-slate-500">{tr('Requested Financing', 'Montant demandé')}</div>
                    <div className="font-mono font-semibold text-[#10233F] tabular-nums">
                      {formatMoney(application.amount, application.currency, activeUser?.preferredLocale)}
                    </div>
                  </div>
                  <div>
                    <div className="text-xs text-slate-500">{tr('Total Project Cost', 'Coût total du projet')}</div>
                    <div className="font-mono font-semibold text-[#10233F] tabular-nums">
                      {formatMoney(application.projectTotalCost, application.currency, activeUser?.preferredLocale)}
                    </div>
                  </div>
                  <div>
                    <div className="text-xs text-slate-500">{tr('Own Contribution', 'Apport personnel')}</div>
                    <div className="font-mono font-semibold text-[#10233F] tabular-nums">
                      {formatMoney(application.ownFunds, application.currency, activeUser?.preferredLocale)}
                    </div>
                  </div>
                  <div>
                    <div className="text-xs text-slate-500">{tr('Illustrative Term', 'Durée indicative')}</div>
                    <div className="font-mono text-[#10233F]">
                      {application.desiredTermMonths} {tr('months', 'mois')}
                    </div>
                  </div>
                </div>

                <div className="pt-3 border-t border-slate-100 text-xs text-slate-600 space-y-1.5">
                  <div>
                    <span className="font-semibold text-[#10233F]">{tr('Repayment source:', 'Source de remboursement :')}</span>{' '}
                    {application.repaymentOrEquityPlan}
                  </div>
                  {application.collateralInfo && (
                    <div>
                      <span className="font-semibold text-[#10233F]">{tr('Collateral / Security:', 'Sûretés / Garanties :')}</span>{' '}
                      {application.collateralInfo}
                    </div>
                  )}
                  {application.flaggedReason && (
                    <div className="p-2.5 rounded-lg bg-[#F6EFE2] border border-amber-300 text-[#10233F] font-medium">
                      {tr('Operations Admin Flag:', 'Signalement Opérations :')} {application.flaggedReason}
                    </div>
                  )}
                </div>

                {/* Institution-Specific Contextual Exposure Block */}
                {(application.assetLeaseDetails || instType === 'leasing') && (
                  <div className="p-4 rounded-lg bg-[#F6F8FB] border border-slate-200 space-y-2">
                    <div className="text-xs font-semibold text-[#10233F]">
                      {tr('Asset & Leasing Evaluation Parameters', 'Paramètres d’évaluation Actif & Crédit-bail')}
                    </div>
                    {application.assetLeaseDetails ? (
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                        <div>
                          <div className="text-slate-500">{tr('Financed Asset', 'Bien financé')}</div>
                          <div className="font-medium text-[#10233F]">{application.assetLeaseDetails.assetCategory}</div>
                        </div>
                        <div>
                          <div className="text-slate-500">{tr('Asset Price', 'Prix du bien')}</div>
                          <div className="font-mono font-semibold text-[#10233F]">
                            {formatMoney(application.assetLeaseDetails.assetPrice, application.currency, activeUser?.preferredLocale)}
                          </div>
                        </div>
                        <div>
                          <div className="text-slate-500">{tr('Est. Residual Value', 'Valeur résiduelle est.')}</div>
                          <div className="font-mono font-semibold text-[#10233F]">
                            {formatMoney(application.assetLeaseDetails.estimatedResidualValue, application.currency, activeUser?.preferredLocale)} (
                            {Math.round((application.assetLeaseDetails.estimatedResidualValue / Math.max(1, application.assetLeaseDetails.assetPrice)) * 100)}%)
                          </div>
                        </div>
                        <div>
                          <div className="text-slate-500">{tr('Second-Hand Liquidity', 'Liquidité marché secondaire')}</div>
                          <div className="font-semibold capitalize text-[#10233F]">{application.assetLeaseDetails.secondHandLiquidity}</div>
                        </div>
                      </div>
                    ) : (
                      <div className="text-xs text-slate-500">
                        {tr(
                          'No asset schedule attached — request machinery proforma or valuation appraisal.',
                          'Aucun état des équipements joint — demandez le devis proforma ou l’expertise.'
                        )}
                      </div>
                    )}
                  </div>
                )}

                {(application.factoringDetails || instType === 'factoring') && (
                  <div className="p-4 rounded-lg bg-[#F6F8FB] border border-slate-200 space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-semibold text-[#10233F]">
                        {tr('Factoring & Receivables Assignment Parameters', 'Paramètres d’affacturage & cession de créances')}
                      </span>
                      {application.factoringDetails?.duplicateInvoiceAlert && (
                        <span className="inline-flex items-center gap-1 text-xs font-semibold text-red-700">
                          <AlertTriangle className="w-3.5 h-3.5" /> {tr('Duplicate invoice risk flag', 'Alerte doublon de facture')}
                        </span>
                      )}
                    </div>
                    {application.factoringDetails ? (
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                        <div>
                          <div className="text-slate-500">{tr('Submitted Receivables', 'Créances cédées')}</div>
                          <div className="font-mono font-semibold text-[#10233F]">
                            {formatMoney(application.factoringDetails.totalReceivablesSubmitted, application.currency, activeUser?.preferredLocale)}
                          </div>
                        </div>
                        <div>
                          <div className="text-slate-500">{tr('Assigned Debtors', 'Débiteurs cédés')}</div>
                          <div className="font-mono font-semibold text-[#10233F]">
                            {application.factoringDetails.numberOfDebtors} {tr('buyers', 'clients')}
                          </div>
                        </div>
                        <div>
                          <div className="text-slate-500">{tr('Top Debtor Concentration', 'Concentration 1er débiteur')}</div>
                          <div className={`font-mono font-semibold ${application.factoringDetails.topDebtorConcentrationPct > 40 ? 'text-amber-700' : 'text-[#10233F]'}`}>
                            {application.factoringDetails.topDebtorConcentrationPct}%
                          </div>
                        </div>
                        <div>
                          <div className="text-slate-500">{tr('Disputed Invoices', 'Factures litigieuses')}</div>
                          <div className="font-mono font-semibold text-[#10233F]">
                            {formatMoney(application.factoringDetails.disputedInvoicesAmount, application.currency, activeUser?.preferredLocale)}
                          </div>
                        </div>
                      </div>
                    ) : (
                      <div className="text-xs text-slate-500">
                        {tr('No debtor aging schedule uploaded yet.', 'Aucune balance âgée clients déposée pour le moment.')}
                      </div>
                    )}
                  </div>
                )}

                {instType === 'development_bank' && (
                  <div className="p-4 rounded-lg bg-[#F6F8FB] border border-slate-200 space-y-1.5 text-xs">
                    <div className="font-semibold text-[#10233F]">
                      {tr('Development Mandate & Socio-Economic Overlay', 'Mandat de développement & impact socio-économique')}
                    </div>
                    <div className="text-slate-600">
                      {tr('Current staff:', 'Effectif actuel :')}{' '}
                      <strong className="text-[#10233F]">
                        {company?.employeeCount} {tr('employees', 'salariés')}
                      </strong>{' '}
                      · {tr('Expected project revenue:', 'CA prévisionnel du projet :')}{' '}
                      <strong className="font-mono text-[#10233F]">
                        {application.expectedProjectRevenue
                          ? formatMoney(application.expectedProjectRevenue, application.currency, activeUser?.preferredLocale)
                          : tr('Not specified', 'Non précisé')}
                      </strong>
                      .{' '}
                      {tr(
                        'Development assessment incorporates configurable 10–15% employment & regional additionality weight.',
                        'L’instruction intègre une pondération configurable de 10–15 % sur l’emploi et l’additionnalité territoriale.'
                      )}
                    </div>
                  </div>
                )}
              </div>

              <div className="lg:col-span-5 space-y-6">
                {/* Credit Bureau Informational Feed Card */}
                <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-3">
                  <div className="flex items-center justify-between">
                    <h2 className="font-display text-base font-semibold text-[#10233F]">
                      {tr('Credit Bureau Exposure Feed', 'Flux bureau de crédit')}
                    </h2>
                    <StatusText label={tr('DEMO · Informational Only', 'DÉMO · Informatif uniquement')} tone="neutral" />
                  </div>
                  {bureauReport ? (
                    <div className="space-y-3 text-xs">
                      <div className="text-slate-500">
                        {tr('Source:', 'Source :')} <strong className="text-[#10233F]">{bureauReport.providerName}</strong> ({bureauReport.reportingDate})
                      </div>
                      <div className="grid grid-cols-3 gap-2">
                        <div className="p-2.5 rounded-lg bg-[#F6F8FB] border border-slate-200">
                          <div className="text-[11px] text-slate-500">{tr('12m Incidents', 'Incidents 12m')}</div>
                          <div className="mt-0.5 font-mono text-base font-bold text-[#10233F] tabular-nums">
                            {bureauReport.paymentIncidents12m}
                          </div>
                        </div>
                        <div className="p-2.5 rounded-lg bg-[#F6F8FB] border border-slate-200">
                          <div className="text-[11px] text-slate-500">{tr('Commitments', 'Engagements')}</div>
                          <div className="mt-0.5 font-mono text-base font-bold text-[#10233F] tabular-nums">
                            {bureauReport.activeCreditCommitmentsCount}
                          </div>
                        </div>
                        <div className="p-2.5 rounded-lg bg-[#F6F8FB] border border-slate-200">
                          <div className="text-[11px] text-slate-500">{tr('Reported Debt', 'Encours déclaré')}</div>
                          <div className="mt-0.5 font-mono text-xs font-bold text-[#10233F] tabular-nums">
                            {formatMoney(bureauReport.outstandingReportedExposures, bureauReport.currency, activeUser?.preferredLocale)}
                          </div>
                        </div>
                      </div>
                      <p className="text-slate-600">{bureauReport.paymentHistorySummary}</p>
                      <p className="text-[11px] text-slate-500 italic">
                        {tr(
                          'Credit bureau feeds serve strictly as informational inputs and never generate automated credit rejections or standalone lending decisions.',
                          'Les flux bureau de crédit servent uniquement d’éléments d’information et ne génèrent jamais de refus automatisé ni de décision autonome.'
                        )}
                      </p>
                    </div>
                  ) : (
                    <p className="text-xs text-slate-500">
                      {tr(
                        'No external bureau exposure feed linked in demo scope (treated cleanly as unverified / missing external bureau data).',
                        'Aucun flux externe connecté en environnement démo (traité comme donnée bureau externe non vérifiée).'
                      )}
                    </p>
                  )}
                </div>

                {/* Underwriting Checklist & Private Internal Notes */}
                <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
                  <div className="flex items-center justify-between">
                    <h2 className="font-display text-base font-semibold text-[#10233F]">
                      {tr('Underwriting Task Checklist', 'Liste de contrôle d’instruction')}
                    </h2>
                  </div>
                  <div className="space-y-2.5 text-xs">
                    {[
                      {
                        label: tr('Access grant verified for active lender organization', 'Accès confidentiel vérifié pour l’établissement'),
                        done: true,
                      },
                      {
                        label: tr('Historical financial statements uploaded & balanced', 'États financiers historiques déposés & équilibrés'),
                        done: documents.some((d) => d.status === 'validated') || financialYears.length > 0,
                      },
                      {
                        label: tr('Sources & Uses reconciled', 'Plan de financement (emplois / ressources) équilibré'),
                        done: suCheck?.isReconciled ?? true,
                      },
                      {
                        label: tr('Institution risk methodology evaluation logged', 'Évaluation du risque selon méthodologie enregistrée'),
                        done: Boolean(instRiskEval),
                      },
                      {
                        label: tr('Credit committee decision recorded', 'Décision du comité de crédit enregistrée'),
                        done: decisions.some((d) => d.decisionStatus === 'approved' || d.decisionStatus === 'declined'),
                      },
                    ].map((task) => (
                      <div key={task.label} className="flex items-center justify-between py-2 border-b border-slate-100 last:border-b-0">
                        <span className="text-slate-700">{task.label}</span>
                        <StatusText
                          label={task.done ? tr('Complete', 'Fait') : tr('Open', 'À faire')}
                          tone={task.done ? 'success' : 'warning'}
                        />
                      </div>
                    ))}
                  </div>

                  <div className="pt-3 border-t border-slate-100 space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-semibold text-[#10233F] flex items-center gap-1.5">
                        <Lock className="w-3.5 h-3.5 text-[#B89555]" />
                        <span>{tr('Internal Credit Notes', 'Notes internes crédit')}</span>
                      </span>
                      <span className="text-[11px] font-medium text-emerald-800 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded">
                        {tr(`Private to ${activeOrg?.name} only`, `Privé à ${activeOrg?.name}`)}
                      </span>
                    </div>

                    {internalNotes.length > 0 && (
                      <div className="space-y-2 max-h-48 overflow-y-auto">
                        {internalNotes.map((n) => (
                          <div key={n.id} className="p-3 rounded-lg bg-[#F6F8FB] border border-slate-200 text-xs space-y-1">
                            <div className="flex justify-between text-slate-500">
                              <span className="font-semibold text-[#10233F]">
                                {n.authorName} ({translateRoleLabel(n.authorRole, lang)})
                              </span>
                              <span className="tabular-nums">
                                {formatLocalizedDateTime(n.createdAt, activeUser?.preferredDateFormat, activeUser?.preferredTimeZone)}
                              </span>
                            </div>
                            {n.note && <p className="text-slate-700">{n.note}</p>}
                            {n.strengths && (
                              <p className="text-emerald-800">
                                <span className="font-semibold">{tr('Strengths:', 'Points forts :')}</span> {n.strengths}
                              </p>
                            )}
                            {n.weaknesses && (
                              <p className="text-amber-800">
                                <span className="font-semibold">{tr('Weaknesses:', 'Points de vigilance :')}</span> {n.weaknesses}
                              </p>
                            )}
                            {n.recommendationSummary && (
                              <p className="text-[#10233F]">
                                <span className="font-semibold">{tr('Summary:', 'Synthèse :')}</span> {n.recommendationSummary}
                              </p>
                            )}
                          </div>
                        ))}
                      </div>
                    )}

                    <form onSubmit={handleAddNote} className="space-y-2">
                      <input
                        id="case-internal-note"
                        name="note"
                        type="text"
                        aria-label={tr('Private analyst observation', 'Observation interne analyste')}
                        value={noteInput}
                        onChange={(e) => setNoteInput(e.target.value)}
                        placeholder={tr(
                          'Private analyst observation (hidden from borrower & other banks)...',
                          'Observation interne analyste (masquée à l’entreprise et aux autres banques)...'
                        )}
                        className="w-full px-3 py-1.5 text-xs border border-slate-200 rounded-lg"
                      />
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        <input
                          id="case-note-strengths"
                          name="strengths"
                          type="text"
                          aria-label={tr('Key strengths', 'Points forts')}
                          value={strengthsInput}
                          onChange={(e) => setStrengthsInput(e.target.value)}
                          placeholder={tr('Key strengths (optional)', 'Points forts (optionnel)')}
                          className="px-3 py-1.5 text-xs border border-slate-200 rounded-lg"
                        />
                        <input
                          id="case-note-weaknesses"
                          name="weaknesses"
                          type="text"
                          aria-label={tr('Key weaknesses or risks', 'Faiblesses ou risques')}
                          value={weaknessesInput}
                          onChange={(e) => setWeaknessesInput(e.target.value)}
                          placeholder={tr('Key weaknesses / risks (optional)', 'Faiblesses / risques (optionnel)')}
                          className="px-3 py-1.5 text-xs border border-slate-200 rounded-lg"
                        />
                      </div>
                      <div className="flex gap-2">
                        <input
                          id="case-note-rec-summary"
                          name="recommendationSummary"
                          type="text"
                          aria-label={tr('Underwriting recommendation summary', 'Synthèse recommandation crédit')}
                          value={recSummaryInput}
                          onChange={(e) => setRecSummaryInput(e.target.value)}
                          placeholder={tr('Underwriting recommendation summary (optional)', 'Synthèse recommandation crédit (optionnel)')}
                          className="flex-1 px-3 py-1.5 text-xs border border-slate-200 rounded-lg"
                        />
                        <button
                          type="submit"
                          className="px-3 py-1.5 text-xs font-medium text-white bg-[#10233F] rounded-lg hover:bg-[#183256] shrink-0"
                        >
                          {tr('Save note', 'Enregistrer')}
                        </button>
                      </div>
                    </form>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* TAB 2: DOCUMENTS & GEMINI DOCUMENT INTELLIGENCE */}
        {tab === 'documents' && (() => {
          const lenderChecklist = resolveDocumentChecklist({
            rules: workspace?.documentRequirementRules ?? [],
            documents,
            financingType: application.financingType,
            countryCode: company?.jurisdictionCode || application.operatingCountry || 'ALL',
            institutionOrgId: activeOrg?.id,
            applicationId: application.id,
          });
          return (
          <div className="space-y-6">
            {/* Institution Document Checklist Reconciliation */}
            <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="font-display text-base font-semibold text-[#10233F]">
                      {tr('Institution Document Checklist', 'Checklist documentaire de l’établissement')}
                    </h2>
                    <span className="px-2 py-0.5 rounded bg-[#FAF8F3] border border-[#E4DED2] text-[11px] font-medium text-[#10233F]">
                      {lenderChecklist.rule.title}
                    </span>
                  </div>
                  <p className="text-xs text-slate-600 mt-1">
                    {tr(
                      `${lenderChecklist.counts.accepted + lenderChecklist.counts.uploaded + lenderChecklist.counts.awaitingReview} submitted · ${lenderChecklist.counts.missing} missing · ${lenderChecklist.counts.requiredTotal} required items`,
                      `${lenderChecklist.counts.accepted + lenderChecklist.counts.uploaded + lenderChecklist.counts.awaitingReview} déposé(s) · ${lenderChecklist.counts.missing} manquant(s) · ${lenderChecklist.counts.requiredTotal} pièce(s) obligatoire(s)`
                    )}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <Link
                    to="/admin/methodology?tab=documents"
                    className="px-3 py-1.5 text-xs font-medium text-[#10233F] border border-slate-200 rounded-lg hover:bg-slate-50"
                  >
                    {tr('Configure checklist rules', 'Configurer les règles')}
                  </Link>
                  <button
                    type="button"
                    onClick={() => setDocRequestOpen(true)}
                    className="px-3 py-1.5 text-xs font-semibold text-white bg-[#10233F] rounded-lg hover:bg-[#183256]"
                  >
                    {tr('Request missing document', 'Demander une pièce')}
                  </button>
                </div>
              </div>

              <div className="divide-y divide-slate-100 border border-slate-200 rounded-xl overflow-hidden text-xs">
                {lenderChecklist.rows.map((row) => (
                  <div
                    key={row.item.id}
                    className="px-4 py-3 bg-[#FAFAF8] flex flex-col sm:flex-row sm:items-center justify-between gap-2.5"
                  >
                    <div className="space-y-0.5">
                      <div className="font-medium text-[#10233F]">{row.item.label}</div>
                      <div className="text-[11px] text-slate-500">
                        {translateDocCategory(row.item.category, lang)} ·{' '}
                        {row.item.required ? tr('Required', 'Obligatoire') : tr('Optional', 'Optionnel')}
                        {row.matchingDocuments.length > 0 &&
                          ` · ${row.matchingDocuments.map((m) => m.filename).join(', ')}`}
                      </div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <StatusText
                        label={translateCanonicalDocStatus(row.status, lang)}
                        tone={
                          row.status === 'accepted'
                            ? 'success'
                            : row.status === 'missing' || row.status === 'expired'
                            ? 'danger'
                            : 'warning'
                        }
                      />
                      {(row.status === 'missing' || row.status === 'expired') && (
                        <button
                          type="button"
                          onClick={() => {
                            setDocReqName(row.item.label);
                            setDocReqCategory(row.item.category);
                            setDocReqNote(
                              lang === 'fr'
                                ? `Merci de bien vouloir déposer dans votre espace : ${row.item.label}.`
                                : `Please upload the following checklist item for underwriting: ${row.item.label}.`
                            );
                            setDocRequestOpen(true);
                          }}
                          className="px-2.5 py-1 text-[11px] font-medium text-[#10233F] bg-white border border-slate-300 rounded-lg hover:bg-slate-50"
                        >
                          {tr('Request item', 'Demander')}
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h2 className="font-display text-base font-semibold text-[#10233F]">
                    {tr('Document Intelligence & Analyst Validation', 'Analyse documentaire & Validation analyste')}
                  </h2>
                  <p className="text-xs text-slate-600">
                    {tr(
                      'Upload PDF, XLS/XLSX, CSV, or images for server-side Gemini extraction. Extracted candidates are never auto-approved; an analyst must validate, edit with override reason, or reject every field.',
                      'Déposez des fichiers PDF, XLS/XLSX, CSV ou images pour l’extraction IA côté serveur. Les valeurs extraites ne sont jamais validées automatiquement : l’analyste doit valider, corriger avec motif ou rejeter chaque champ.'
                    )}
                  </p>
                </div>
              </div>

              <form onSubmit={handleUploadAndExtract} className="flex flex-col sm:flex-row sm:items-center gap-3 pt-2 border-t border-slate-100">
                <input
                  type="file"
                  accept=".pdf,.xls,.xlsx,.csv,.png,.jpg,.jpeg,.webp"
                  onChange={(e) => setUploadFile(e.target.files?.[0] ?? null)}
                  className="text-xs text-slate-600 file:mr-3 file:py-1.5 file:px-3 file:rounded-lg file:border file:border-slate-200 file:text-xs file:font-medium file:bg-[#F6F8FB]"
                />
                <button
                  type="submit"
                  disabled={uploading}
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-[#10233F] rounded-lg hover:bg-[#183256] disabled:opacity-50"
                >
                  <FileUp className="w-3.5 h-3.5" />
                  <span>{uploading ? tr('Uploading...', 'Envoi...') : tr('Upload file to case', 'Joindre au dossier')}</span>
                </button>
              </form>
            </div>

            {documents.map((doc) => (
              <div key={doc.id} className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
                <div className="flex flex-wrap items-start justify-between gap-4 pb-3 border-b border-slate-100">
                  <div>
                    <div className="flex items-center gap-2.5">
                      <span className="font-semibold text-sm text-[#10233F]">{doc.filename}</span>
                      <StatusText label={getStatusLabel(doc.status, lang)} tone={getApplicationStatusTone(doc.status)} />
                    </div>
                    <div className="mt-1 text-xs text-slate-500">
                      {translateDocCategory(doc.category, lang)} · {tr('Period:', 'Période :')} {doc.reportingPeriod} ·{' '}
                      {tr('Currency:', 'Devise :')} {doc.currency}
                      {doc.checksum ? ` · ${tr('Checksum:', 'Empreinte :')} ${doc.checksum}` : ''}
                    </div>
                    {doc.balanceSheetCheckNote && (
                      <div className="mt-1.5 text-xs text-emerald-700">{doc.balanceSheetCheckNote}</div>
                    )}
                    {doc.reviewNotes && (
                      <div className="mt-1.5 text-xs text-amber-700">{doc.reviewNotes}</div>
                    )}
                  </div>

                  <div className="flex flex-col sm:items-end gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      {doc.status !== 'missing' && doc.status !== 'additional_info_required' && (
                        <button
                          type="button"
                          onClick={() => downloadDocument(doc.id, doc.filename)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#10233F] border border-slate-200 rounded-lg hover:bg-slate-50"
                        >
                          <Download className="w-3.5 h-3.5" />
                          <span>{tr('Download', 'Télécharger')}</span>
                        </button>
                      )}
                      {doc.sizeBytes > 0 && (
                        <button
                          type="button"
                          disabled={extractingDocId === doc.id || !extractConsent[doc.id]}
                          onClick={() => handleRunGeminiExtract(doc.id)}
                          className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-medium text-[#10233F] border border-slate-300 rounded-lg hover:bg-slate-50 disabled:opacity-50"
                        >
                          <Sparkles className="w-3.5 h-3.5 text-[#B89555]" />
                          <span>
                            {extractingDocId === doc.id
                              ? tr('Extracting...', 'Extraction...')
                              : tr('Run Gemini Extraction', 'Lancer l’extraction IA')}
                          </span>
                        </button>
                      )}
                    </div>
                    {doc.sizeBytes > 0 && (
                      <label className="inline-flex items-center gap-1.5 text-[11px] text-slate-600 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={Boolean(extractConsent[doc.id])}
                          onChange={(e) =>
                            setExtractConsent((prev) => ({ ...prev, [doc.id]: e.target.checked }))
                          }
                        />
                        <span>
                          {tr(
                            'Confirm AI extraction consent (human validation required)',
                            'Confirmer le consentement d’extraction IA (validation humaine obligatoire)'
                          )}
                        </span>
                      </label>
                    )}
                  </div>
                </div>

                {doc.extractedCandidates.length > 0 && (() => {
                  const reviewedCount = doc.extractedCandidates.filter(
                    (c) => c.reviewStatus === 'validated' || c.reviewStatus === 'edited' || c.reviewStatus === 'rejected'
                  ).length;
                  const pendingCount = doc.extractedCandidates.length - reviewedCount;
                  return (
                  <div className="space-y-2">
                    <div
                      role="status"
                      aria-live="polite"
                      className="text-xs text-slate-600 bg-slate-50 border border-slate-200 rounded-md px-3 py-1.5 flex flex-wrap items-center justify-between gap-2"
                    >
                      <span>
                        {tr(
                          `${reviewedCount} of ${doc.extractedCandidates.length} extracted field(s) reviewed · ${pendingCount} pending human analyst verification.`,
                          `${reviewedCount} sur ${doc.extractedCandidates.length} champ(s) extrait(s) vérifié(s) · ${pendingCount} en attente de validation analyste.`
                        )}
                      </span>
                      {activeUser?.aiCalibrationCompletedAt ? (
                        <span className="text-[11px] font-medium text-emerald-700">
                          {tr('EU AI Act Art. 14 Analyst Calibrated', 'Analyste calibré (UE AI Act Art. 14)')}
                        </span>
                      ) : (
                        <button
                          type="button"
                          onClick={async () => {
                            try {
                              await apiRequest('/api/training/ai-calibration', {
                                method: 'POST',
                                body: JSON.stringify({
                                  exactMatchDecision: 'validated',
                                  ocrShiftDecision: 'edited',
                                  ocrShiftOverrideReason:
                                    'Verified OCR separator correction against audited financial statement note',
                                  hallucinatedRatioDecision: 'rejected',
                                }),
                              });
                              toast(
                                tr(
                                  'EU AI Act 3-candidate calibration completed — live reviews unlocked.',
                                  'Calibration UE AI Act (3 cas) validée — revues actives débloquées.'
                                ),
                                'success'
                              );
                            } catch {
                              // handled
                            }
                          }}
                          className="px-2.5 py-1 text-[11px] font-semibold text-white bg-amber-700 rounded hover:bg-amber-800"
                        >
                          {tr('Complete EU AI Act Calibration', 'Valider la calibration UE AI Act')}
                        </button>
                      )}
                    </div>
                    <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse text-xs">
                      <thead>
                        <tr className="border-b border-slate-200 text-slate-500">
                          <th scope="col" className="py-2 pr-3">{tr('Field', 'Champ')}</th>
                          <th scope="col" className="py-2 px-3 text-right">{tr('Candidate Value', 'Valeur extraite')}</th>
                          <th scope="col" className="py-2 px-3">{tr('Source Lineage', 'Traçabilité source')}</th>
                          <th scope="col" className="py-2 px-3">{tr('Period', 'Période')}</th>
                          <th scope="col" className="py-2 px-3 text-right">{tr('Confidence', 'Confiance')}</th>
                          <th scope="col" className="py-2 px-3">{tr('Review Status', 'Statut de revue')}</th>
                          <th scope="col" className="py-2 pl-3 text-right">{tr('Analyst Action', 'Action analyste')}</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {doc.extractedCandidates.map((cand) => (
                          <tr key={cand.id}>
                            <td className="py-2.5 pr-3 font-medium text-[#10233F]">{cand.label}</td>
                            <td className="py-2.5 px-3 text-right font-mono tabular-nums font-semibold text-[#10233F]">
                              {cand.value === null
                                ? tr('Needs review (null)', 'À vérifier (vide)')
                                : typeof cand.value === 'number'
                                ? formatMoney(cand.value, cand.currency || doc.currency, activeUser?.preferredLocale)
                                : cand.value}
                            </td>
                            <td className="py-2.5 px-3 text-slate-600">
                              {cand.sourceFilename} · {cand.sourceLocation}
                            </td>
                            <td className="py-2.5 px-3 text-slate-600">{cand.reportingPeriod || '—'}</td>
                            <td className="py-2.5 px-3 text-right font-mono tabular-nums">
                              {Math.round(cand.confidence * 100)}%
                            </td>
                            <td className="py-2.5 px-3">
                              <StatusText
                                label={translateCandidateStatus(cand.reviewStatus)}
                                tone={
                                  cand.reviewStatus === 'validated' || cand.reviewStatus === 'edited'
                                    ? 'success'
                                    : cand.reviewStatus === 'rejected'
                                    ? 'danger'
                                    : 'warning'
                                }
                              />
                              {cand.analystOverrideReason && (
                                <div className="text-[11px] text-slate-500">
                                  {tr('Note:', 'Motif :')} {cand.analystOverrideReason}
                                </div>
                              )}
                            </td>
                            <td className="py-2.5 pl-3 text-right whitespace-nowrap space-x-1">
                              <button
                                type="button"
                                aria-label={tr(`Validate ${cand.label}`, `Valider ${cand.label}`)}
                                onClick={() => handleReviewCandidate(doc.id, cand.id, 'validated')}
                                title={tr('Validate candidate', 'Valider la valeur')}
                                className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-medium text-emerald-800 border border-emerald-200 rounded hover:bg-emerald-50"
                              >
                                <Check className="w-3 h-3" />
                                <span>{tr('Validate', 'Valider')}</span>
                              </button>
                              <button
                                type="button"
                                aria-label={tr(`Edit ${cand.label}`, `Corriger ${cand.label}`)}
                                onClick={() => {
                                  setEditingCand({ docId: doc.id, cand });
                                  setEditValue(cand.value === null ? '' : String(cand.value));
                                }}
                                className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-medium text-[#10233F] border border-slate-200 rounded hover:bg-slate-50"
                              >
                                <Edit3 className="w-3 h-3" />
                                <span>{tr('Edit', 'Corriger')}</span>
                              </button>
                              <button
                                type="button"
                                aria-label={tr(`Reject ${cand.label}`, `Rejeter ${cand.label}`)}
                                onClick={() => handleReviewCandidate(doc.id, cand.id, 'rejected')}
                                className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-medium text-red-700 border border-red-200 rounded hover:bg-red-50"
                              >
                                <X className="w-3 h-3" />
                                <span>{tr('Reject', 'Rejeter')}</span>
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                    </div>
                  </div>
                  );
                })()}
              </div>
            ))}
          </div>
          );
        })()}

        {/* TAB 3: FINANCIALS */}
        {tab === 'financials' && (
          <div className="space-y-6">
            {latestFySummary ? (
              <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-100">
                  <div>
                    <h2 className="font-display text-base font-semibold text-[#10233F]">
                      {tr(
                        `Multi-Year Verified Financial Diagnostic (${latestFySummary.label} · ${latestFySummary.currency})`,
                        `Diagnostic financier pluriannuel vérifié (${latestFySummary.label} · ${latestFySummary.currency})`
                      )}
                    </h2>
                    <p className="text-xs text-slate-500">
                      {tr('Balance check:', 'Contrôle d’équilibre du bilan :')}{' '}
                      {latestFySummary.balanceSheetBalanced === true
                        ? tr('Assets = Equity + Liabilities balanced', 'Actif = Passif équilibré')
                        : latestFySummary.balanceSheetDifference !== null
                        ? `${tr('Difference', 'Écart')} ${formatMoney(latestFySummary.balanceSheetDifference, latestFySummary.currency, activeUser?.preferredLocale)}`
                        : tr('Incomplete balance sheet totals', 'Totaux du bilan incomplets')}
                    </p>
                  </div>
                  <Link
                    to={`/lender/financial-analysis?appId=${application.id}`}
                    className="text-xs font-medium text-[#10233F] underline"
                  >
                    {tr('Open full deterministic spread & simulator', 'Ouvrir l’analyse financière complète & le simulateur')}
                  </Link>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                  {latestFySummary.indicators.slice(0, 8).map((ind) => (
                    <div key={ind.key} className="p-3.5 rounded-lg bg-[#F6F8FB] border border-slate-200">
                      <div className="text-slate-500">{ind.label}</div>
                      <div className="mt-1 font-mono text-base font-bold text-[#10233F] tabular-nums">
                        {ind.formatted}
                      </div>
                      <div className="mt-0.5 text-[11px] text-slate-500 line-clamp-1">{ind.formula}</div>
                    </div>
                  ))}
                </div>

                {financialYears.length > 1 && (
                  <div className="overflow-x-auto pt-2">
                    <table className="w-full text-left border-collapse text-xs">
                      <thead>
                        <tr className="border-b border-slate-200 text-slate-500">
                          <th className="py-2 pr-3">{tr('Fiscal Year', 'Exercice')}</th>
                          <th className="py-2 px-3 text-right">{tr('Revenue', 'Chiffre d’affaires')}</th>
                          <th className="py-2 px-3 text-right">{tr('EBITDA', 'EBE / EBITDA')}</th>
                          <th className="py-2 px-3 text-right">{tr('Total Assets', 'Total bilan')}</th>
                          <th className="py-2 px-3 text-right">{tr('Equity', 'Capitaux propres')}</th>
                          <th className="py-2 px-3 text-right">{tr('Financial Debt', 'Dette financière')}</th>
                          <th className="py-2 pl-3 text-right">DSCR</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 font-mono tabular-nums">
                        {financialYears.map((fy) => {
                          const s = computeFinancialYearSummary(fy);
                          const dscrInd = s.indicators.find((i) => i.key === 'dscr');
                          return (
                            <tr key={fy.id}>
                              <td className="py-2 pr-3 font-sans font-semibold text-[#10233F]">{fy.label}</td>
                              <td className="py-2 px-3 text-right">{formatMoney(fy.revenue, fy.currency, activeUser?.preferredLocale)}</td>
                              <td className="py-2 px-3 text-right">{formatMoney(s.ebitda, fy.currency, activeUser?.preferredLocale)}</td>
                              <td className="py-2 px-3 text-right">{formatMoney(s.totalAssets, fy.currency, activeUser?.preferredLocale)}</td>
                              <td className="py-2 px-3 text-right">{formatMoney(s.totalEquity, fy.currency, activeUser?.preferredLocale)}</td>
                              <td className="py-2 px-3 text-right">{formatMoney(s.totalFinancialDebt, fy.currency, activeUser?.preferredLocale)}</td>
                              <td className="py-2 pl-3 text-right font-semibold text-[#10233F]">{dscrInd?.formatted ?? '—'}</td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                {computedRatios.map((r) => (
                  <div key={r.key} className="bg-white border border-slate-200 rounded-xl p-5">
                    <div className="text-xs text-slate-500">{r.label} ({r.reportingPeriod})</div>
                    <div className="mt-1.5 font-mono text-2xl font-bold text-[#10233F] tabular-nums">
                      {r.formatted}
                    </div>
                    <div className="mt-1 text-[11px] text-slate-500">{r.formula}</div>
                    {r.warnings.length > 0 && (
                      <div className="mt-1.5 text-[11px] text-amber-700">{r.warnings[0]}</div>
                    )}
                  </div>
                ))}
              </div>
            )}

            {financialYears.length === 0 && metricSeries.length > 0 && (
              <div className="bg-white border border-slate-200 rounded-xl p-6">
                <div className="flex items-center justify-between pb-4 border-b border-slate-100">
                  <h2 className="font-display text-base font-semibold text-[#10233F]">
                    {tr(`Illustrative Operating Trend (${metricSeries[0].currency})`, `Tendance opérationnelle indicative (${metricSeries[0].currency})`)}
                  </h2>
                  <Link
                    to={`/lender/financial-analysis?appId=${application.id}`}
                    className="text-xs font-medium text-[#10233F] underline"
                  >
                    {tr('Open full deterministic analysis & repayment simulator', 'Ouvrir l’analyse complète & le simulateur d’échéancier')}
                  </Link>
                </div>
                <div className="mt-4 grid grid-cols-1 sm:grid-cols-3 gap-4">
                  {metricSeries.map((m) => (
                    <div key={m.id} className="p-4 rounded-lg bg-[#F6F8FB] border border-slate-200">
                      <div className="text-xs font-semibold text-[#10233F]">{m.reportingPeriod}</div>
                      <div className="mt-2 space-y-1 text-xs">
                        <div className="flex justify-between">
                          <span className="text-slate-500">{tr('Revenue', 'Chiffre d’affaires')}</span>
                          <span className="font-mono font-medium tabular-nums">{formatMoney(m.revenue, m.currency, activeUser?.preferredLocale)}</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-slate-500">{tr('EBITDA', 'EBE / EBITDA')}</span>
                          <span className="font-mono font-medium tabular-nums">{formatMoney(m.ebitda, m.currency, activeUser?.preferredLocale)}</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-slate-500">{tr('Operating Cash Flow', 'Flux de trésorerie d’exploitation')}</span>
                          <span className="font-mono font-medium tabular-nums">{formatMoney(m.operatingCashFlow, m.currency, activeUser?.preferredLocale)}</span>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {/* TAB 4: INSTITUTION-SPECIFIC RISK EVALUATION */}
        {tab === 'risk' && (
          <div className="space-y-6">
            <DemoNoticeBanner
              tone="warning"
              text={tr(
                `Institution-Specific Risk Methodology (${instLabel}): Methodologies vary by institution type and company size. Scores support human analysts and Credit Committee and never automate binding credit rejections.`,
                `Méthodologie de risque propre à l’établissement (${instLabel}) : les critères varient selon le type d’établissement et la taille d’entreprise. Les scores éclairent les analystes et le Comité de crédit sans jamais automatiser de refus.`
              )}
            />

            <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-slate-100">
                <div>
                  <div className="text-xs font-medium text-[#9C7A3E]">
                    {activeOrg?.name} · {tr(`${instLabel} Evaluation`, `Évaluation ${instLabel}`)}
                  </div>
                  <div className="mt-1 font-display text-2xl font-bold text-[#10233F]">
                    {instRiskEval
                      ? instRiskEval.overallScore !== null
                        ? `${instRiskEval.overallScore}/100 · ${instRiskEval.riskClass} ${tr('Risk', 'Risque')}`
                        : `${instRiskEval.riskClass}`
                      : tr('No institution-specific evaluation recorded yet', 'Aucune évaluation enregistrée pour cet établissement')}
                  </div>
                  {instRiskEval && (
                    <div className="text-xs text-slate-600 mt-1">
                      {instRiskEval.recommendation} · {tr('Delegation:', 'Délégation :')} {instRiskEval.delegationLevel.replace(/_/g, ' ')} · Version {instRiskEval.methodologyVersion}
                    </div>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    disabled={runningEval}
                    onClick={handleRunInstEvaluation}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-[#10233F] bg-[#F6F8FB] border border-slate-300 rounded-lg hover:bg-slate-100 disabled:opacity-50"
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                    <span>{runningEval ? tr('Evaluating...', 'Calcul...') : tr('Run / Refresh Institution Score', 'Calculer / actualiser le score')}</span>
                  </button>
                  <Link
                    to={`/lender/risk?appId=${application.id}`}
                    className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-[#10233F] rounded-lg hover:bg-[#183256]"
                  >
                    <Shield className="w-3.5 h-3.5" />
                    <span>{tr('Open Full Risk & Report Workbench', 'Ouvrir l’atelier risques & rapport')}</span>
                  </Link>
                </div>
              </div>

              {instRiskEval && (
                <>
                  {instRiskEval.thresholdWarnings.length > 0 && (
                    <div className="p-3.5 rounded-lg bg-[#F6EFE2] border border-amber-300 text-xs space-y-1">
                      <div className="font-semibold text-[#10233F]">{tr('Threshold & Policy Alerts', 'Alertes seuils & politique crédit')}</div>
                      {instRiskEval.thresholdWarnings.map((w) => (
                        <div key={w} className="text-amber-900">• {w}</div>
                      ))}
                    </div>
                  )}

                  {instRiskEval.expectedLoss && (
                    <div className="p-3.5 rounded-lg bg-[#F6F8FB] border border-slate-200 flex flex-wrap items-center justify-between gap-4 text-xs">
                      <div>
                        <span className="font-semibold text-[#10233F]">
                          {tr('Illustrative Expected Loss (EL = PD × LGD × EAD):', 'Perte attendue indicative (EL = PD × LGD × EAD) :')}
                        </span>{' '}
                        PD {instRiskEval.expectedLoss.pdPct}% × LGD {instRiskEval.expectedLoss.lgdPct}% ×{' '}
                        {formatMoney(instRiskEval.expectedLoss.eadAmount, instRiskEval.expectedLoss.currency, activeUser?.preferredLocale)}
                      </div>
                      <span className="font-mono font-bold text-[#10233F] tabular-nums">
                        {formatMoney(instRiskEval.expectedLoss.expectedLossAmount, instRiskEval.expectedLoss.currency, activeUser?.preferredLocale)}{' '}
                        ({tr('Illustrative', 'Indicatif')})
                      </span>
                    </div>
                  )}

                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse text-xs">
                      <thead>
                        <tr className="border-b border-slate-200 bg-[#F6F8FB] text-slate-600">
                          <th className="py-2 px-3">{tr('Criterion', 'Critère')}</th>
                          <th className="py-2 px-3">{tr('Input Summary', 'Données retenues')}</th>
                          <th className="py-2 px-3 text-right">{tr('Score', 'Note')}</th>
                          <th className="py-2 px-3 text-right">{tr('Weight', 'Poids')}</th>
                          <th className="py-2 px-3 text-right">{tr('Weighted Contribution', 'Contribution pondérée')}</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {instRiskEval.breakdown.map((b) => (
                          <tr key={b.criterionKey}>
                            <td className="py-2.5 px-3 font-medium text-[#10233F]">
                              <div>{b.label}</div>
                              <div className="text-[11px] text-slate-500 font-normal">{b.explanation}</div>
                            </td>
                            <td className="py-2.5 px-3 text-slate-600">{b.rawInputSummary}</td>
                            <td className="py-2.5 px-3 text-right font-mono tabular-nums">
                              {b.criterionScore0to100 !== null ? `${b.criterionScore0to100}/100` : 'N/A'}
                            </td>
                            <td className="py-2.5 px-3 text-right font-mono tabular-nums">{b.weightPct}%</td>
                            <td className="py-2.5 px-3 text-right font-mono font-semibold text-[#10233F] tabular-nums">
                              {b.weightedContribution.toFixed(1)} pts
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </>
              )}

              {/* Legacy Point-in-Time Heuristic Snapshot Context */}
              {prediction && (
                <div className="pt-4 border-t border-slate-100 space-y-2 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-[#10233F]">
                      {tr('FeatureSnapshot Heuristic Reference', 'Référence heuristique FeatureSnapshot')}
                    </span>
                    <span className="font-mono text-slate-500">
                      {snapshot?.id ?? tr('Unsaved', 'Non enregistré')} · {prediction.riskBand} ({prediction.illustrativePdPct}%{' '}
                      {tr('illustrative PD', 'PD indicative')})
                    </span>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {/* TAB 5: INTERACTIONS */}
        {tab === 'interactions' && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
              <h2 className="font-display text-base font-semibold text-[#10233F]">
                {tr('Status & Event Timeline', 'Historique des statuts & événements')}
              </h2>
              <div className="space-y-3">
                {application.statusHistory.map((h, idx) => (
                  <div key={idx} className="pb-3 border-b border-slate-100 last:border-b-0 text-xs">
                    <div className="flex items-center justify-between">
                      <span className="font-semibold text-[#10233F]">
                        {getStatusLabel(h.status, lang)} · {h.changedBy}
                      </span>
                      <span className="text-slate-500 tabular-nums">
                        {formatLocalizedDateTime(h.changedAt, activeUser?.preferredDateFormat, activeUser?.preferredTimeZone)}
                      </span>
                    </div>
                    {h.note && <p className="mt-1 text-slate-600">{h.note}</p>}
                  </div>
                ))}
              </div>
            </div>

            <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
              <h2 className="font-display text-base font-semibold text-[#10233F]">
                {tr('Borrower Messages', 'Messagerie entreprise')}
              </h2>
              <div className="space-y-3 max-h-64 overflow-y-auto">
                {messages.length === 0 ? (
                  <p className="text-xs text-slate-500">{tr('No messages exchanged yet.', 'Aucun message échangé pour l’instant.')}</p>
                ) : (
                  messages.map((m) => (
                    <div key={m.id} className="p-3 rounded-lg bg-[#F6F8FB] border border-slate-200 text-xs">
                      <div className="flex justify-between text-slate-500">
                        <span className="font-semibold text-[#10233F]">{m.senderName}</span>
                        <span>{formatLocalizedDateTime(m.sentAt, activeUser?.preferredDateFormat, activeUser?.preferredTimeZone)}</span>
                      </div>
                      <p className="mt-1 text-slate-700">{m.body}</p>
                    </div>
                  ))
                )}
              </div>
              <form onSubmit={handleSendMessage} className="flex gap-2">
                <input
                  type="text"
                  value={messageBody}
                  onChange={(e) => setMessageBody(e.target.value)}
                  placeholder={tr('Send message to borrower...', 'Envoyer un message à l’entreprise...')}
                  className="flex-1 px-3 py-2 text-xs border border-slate-200 rounded-lg"
                />
                <button
                  type="submit"
                  className="inline-flex items-center gap-1 px-3.5 py-2 text-xs font-medium text-white bg-[#10233F] rounded-lg"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>{tr('Send', 'Envoyer')}</span>
                </button>
              </form>
            </div>
          </div>
        )}

        {/* COLLATERAL UNDERWRITING TAB (Isolated bank assessments + shared asset docs) */}
        {tab === 'collateral' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-6 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="font-display text-base font-semibold text-[#10233F]">
                  {tr('Shared Borrower Collateral & Security Assets', 'Sûretés & actifs nantis partagés')} ({caseCollaterals.length})
                </h2>
                <StatusText label={tr('Distinct from Credit Guarantees', 'Distinct des garanties financières')} tone="info" />
              </div>
              <p className="text-xs text-slate-600">
                {tr(
                  `Physical and financial assets pledged by the borrower and explicitly shared with ${activeOrg?.name}. Your haircut and collateral assessment remain strictly private to your institution.`,
                  `Actifs corporels et financiers proposés en sûreté par l’entreprise et partagés avec ${activeOrg?.name}. Votre décote et votre évaluation restent strictement confidentielles.`
                )}
              </p>

              {caseCollaterals.length === 0 ? (
                <div className="p-6 rounded-lg bg-[#F6F8FB] border border-slate-200 text-xs text-slate-500">
                  {tr(
                    'No collateral assets have been linked or shared with your institution for this case yet.',
                    'Aucun actif ou sûreté n’a encore été rattaché ou partagé avec votre établissement pour ce dossier.'
                  )}
                </div>
              ) : (
                <div className="space-y-3">
                  {caseCollaterals.map((col) => {
                    const docIds = Array.from(new Set([...(col.documentIds ?? []), ...(col.valuationDocumentIds ?? [])]));
                    const attachedDocs = (workspace?.documents ?? []).filter((d) => docIds.includes(d.id));
                    const myAssess = (col.bankAssessments ?? []).find((a) => a.bankOrgId === activeOrg?.id);
                    const isSelected = (selectedCollateralId || caseCollaterals[0]?.id) === col.id;
                    return (
                      <div
                        key={col.id}
                        className={`border rounded-xl p-4 space-y-3 transition-colors ${
                          isSelected ? 'border-[#10233F] bg-[#FAFAF8]' : 'border-slate-200 bg-white'
                        }`}
                      >
                        <div className="flex items-start justify-between gap-3">
                          <div>
                            <div className="text-xs text-slate-500 capitalize">
                              {col.assetCategory || col.assetType} · {col.lienPriority}
                            </div>
                            <h3 className="font-display text-sm font-semibold text-[#10233F]">
                              {col.title || col.assetType}
                            </h3>
                            <p className="text-xs text-slate-600 mt-0.5">{col.description}</p>
                          </div>
                          <div className="text-right shrink-0">
                            <div className="font-mono text-sm font-bold text-[#10233F]">
                              {formatMoney(col.estimatedValue, col.currency, activeUser?.preferredLocale)}
                            </div>
                            <div className="text-[11px] text-slate-500">{col.valuationBasis}</div>
                          </div>
                        </div>

                        <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-200/80 text-xs">
                          <div className="flex flex-wrap items-center gap-2">
                            {attachedDocs.length === 0 ? (
                              <span className="inline-flex items-center gap-1 text-amber-700 font-medium">
                                <AlertTriangle className="w-3.5 h-3.5" /> {tr('Missing ownership / valuation docs', 'Justificatifs de propriété / expertise manquants')}
                              </span>
                            ) : (
                              attachedDocs.map((d) => (
                                <button
                                  key={d.id}
                                  type="button"
                                  onClick={() => downloadDocument(d.id, d.filename)}
                                  className="inline-flex items-center gap-1 px-2 py-1 rounded border border-slate-200 bg-white text-[#10233F] hover:bg-slate-50"
                                >
                                  <Download className="w-3 h-3" />
                                  <span>{d.filename}</span>
                                </button>
                              ))
                            )}
                          </div>
                          <button
                            type="button"
                            onClick={() => {
                              setSelectedCollateralId(col.id);
                              setColStatus(myAssess?.status || 'accepted_for_lending');
                              setColAssessedVal(myAssess?.assessedValue !== undefined && myAssess?.assessedValue !== null ? String(myAssess.assessedValue) : String(col.estimatedValue));
                              setColHaircutPct(myAssess?.haircutPct !== undefined && myAssess?.haircutPct !== null ? String(myAssess.haircutPct) : '25');
                              setColMissingReq(myAssess?.missingEvidenceRequest || '');
                              setColNotes(myAssess?.notes || '');
                            }}
                            className="text-xs font-semibold text-[#10233F] underline"
                          >
                            {tr('Assess asset', 'Évaluer la sûreté')}
                          </button>
                        </div>

                        {myAssess && (
                          <div className="p-2.5 rounded-lg bg-white border border-slate-200 text-xs space-y-1">
                            <div className="flex justify-between font-semibold text-[#10233F]">
                              <span>
                                {tr('Your Bank Assessment:', 'Votre évaluation banque :')} {translateCollateralStatus(myAssess.status)}
                              </span>
                              <span className="font-mono">
                                {myAssess.assessedValue !== null
                                  ? formatMoney(myAssess.assessedValue, myAssess.currency, activeUser?.preferredLocale)
                                  : '—'}
                                {myAssess.haircutPct !== null ? ` · ${tr('Haircut', 'Décote')} ${myAssess.haircutPct}%` : ''}
                              </span>
                            </div>
                            {myAssess.missingEvidenceRequest && (
                              <div className="text-amber-700">
                                {tr('Evidence requested:', 'Justificatif demandé :')} {myAssess.missingEvidenceRequest}
                              </div>
                            )}
                            {myAssess.notes && <div className="text-slate-600">{myAssess.notes}</div>}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            <form
              onSubmit={async (e) => {
                e.preventDefault();
                const targetId = selectedCollateralId || caseCollaterals[0]?.id;
                if (!targetId) {
                  toast(tr('Select a shared collateral asset first.', 'Sélectionnez d’abord une sûreté partagée.'), 'error');
                  return;
                }
                setSavingColAssess(true);
                try {
                  await apiRequest(`/api/collaterals/${targetId}/bank-assessment`, {
                    method: 'POST',
                    body: JSON.stringify({
                      status: colStatus,
                      assessedValue: colAssessedVal.trim() === '' ? null : Number(colAssessedVal),
                      haircutPct: colHaircutPct.trim() === '' ? null : Number(colHaircutPct),
                      missingEvidenceRequest: colMissingReq.trim() || undefined,
                      notes: colNotes.trim(),
                    }),
                  });
                  await refreshWorkspace();
                  toast(tr('Saved bank-isolated collateral assessment.', 'Évaluation de sûreté enregistrée (cloisonnée banque).'), 'success');
                } catch {
                  // handled
                } finally {
                  setSavingColAssess(false);
                }
              }}
              className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-6 space-y-4 text-xs"
            >
              <h3 className="font-display text-base font-semibold text-[#10233F]">
                {tr('Bank Collateral Underwriting Assessment', 'Évaluation bancaire de la sûreté')}
              </h3>
              <div>
                <label className="block font-medium text-slate-700 mb-1">{tr('Selected Asset', 'Actif sélectionné')}</label>
                <select
                  value={selectedCollateralId || caseCollaterals[0]?.id || ''}
                  onChange={(e) => setSelectedCollateralId(e.target.value)}
                  className="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg"
                >
                  {caseCollaterals.length === 0 ? (
                    <option value="">{tr('No shared collateral available', 'Aucune sûreté partagée disponible')}</option>
                  ) : (
                    caseCollaterals.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.title || c.assetType} ({formatMoney(c.estimatedValue, c.currency, activeUser?.preferredLocale)})
                      </option>
                    ))
                  )}
                </select>
              </div>
              <div>
                <label className="block font-medium text-slate-700 mb-1">{tr('Bank Collateral Decision', 'Avis sur la sûreté')}</label>
                <select
                  value={colStatus}
                  onChange={(e) => setColStatus(e.target.value as CollateralBankAssessment['status'])}
                  className="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg"
                >
                  <option value="pending_review">{tr('Pending Bank Review', 'En attente de revue banque')}</option>
                  <option value="accepted_for_lending">{tr('Accepted for Lending', 'Accepté en garantie')}</option>
                  <option value="additional_evidence_required">{tr('Additional Evidence Required', 'Justificatif complémentaire requis')}</option>
                  <option value="declined">{tr('Declined as Bank Security', 'Refusé comme sûreté')}</option>
                </select>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-medium text-slate-700 mb-1">{tr('Assessed Bank Value', 'Valeur retenue banque')}</label>
                  <input
                    type="number"
                    min={0}
                    value={colAssessedVal}
                    placeholder={tr('e.g. 420000', 'ex. 420000')}
                    onChange={(e) => setColAssessedVal(e.target.value)}
                    className="w-full px-3 py-2 font-mono border border-slate-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block font-medium text-slate-700 mb-1">{tr('Valuation Haircut (%)', 'Décote appliquée (%)')}</label>
                  <input
                    type="number"
                    min={0}
                    max={100}
                    value={colHaircutPct}
                    onChange={(e) => setColHaircutPct(e.target.value)}
                    className="w-full px-3 py-2 font-mono border border-slate-300 rounded-lg"
                  />
                </div>
              </div>
              {colStatus === 'additional_evidence_required' && (
                <div>
                  <label className="block font-medium text-slate-700 mb-1">
                    {tr('Missing Evidence Request (Sent to Borrower)', 'Justificatif demandé (transmis à l’entreprise)')}
                  </label>
                  <input
                    type="text"
                    value={colMissingReq}
                    onChange={(e) => setColMissingReq(e.target.value)}
                    placeholder={tr(
                      'e.g. Upload independent surveyor valuation dated within 6 months',
                      'ex. Déposer une expertise indépendante datée de moins de 6 mois'
                    )}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                  />
                </div>
              )}
              <div>
                <label className="block font-medium text-slate-700 mb-1">{tr('Bank-Internal Collateral Notes', 'Notes internes sur la sûreté')}</label>
                <textarea
                  rows={3}
                  value={colNotes}
                  onChange={(e) => setColNotes(e.target.value)}
                  placeholder={tr(
                    'Private collateral valuation notes strictly visible to your bank...',
                    'Notes privées d’expertise visibles uniquement par votre établissement...'
                  )}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                />
              </div>
              <button
                type="submit"
                disabled={savingColAssess || caseCollaterals.length === 0}
                className="w-full px-4 py-2.5 font-semibold text-white bg-[#10233F] rounded-lg hover:bg-[#183256] disabled:opacity-50"
              >
                {savingColAssess ? tr('Saving...', 'Enregistrement...') : tr('Save Bank Collateral Assessment', 'Enregistrer l’évaluation de sûreté')}
              </button>
            </form>
          </div>
        )}

        {/* GUARANTEES & RISK MITIGATION TAB (Isolated; never modifies ML credit risk score) */}
        {tab === 'guarantees' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-6 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="font-display text-base font-semibold text-[#10233F]">
                  {tr('Risk Mitigation (Unverified Until Bank Review)', 'Couverture des risques (non vérifiée avant revue banque)')}
                </h2>
                <StatusText label={tr('ML Risk Score Unchanged', 'Score de risque inchangé')} tone="info" />
              </div>
              <p className="text-xs text-slate-600">
                {tr(
                  'Candidate guarantee checklists shared by the borrower with explicit consent. Recording a bank guarantee review records collateral/mitigation findings for your institution only and does not alter the baseline ML risk score.',
                  'Dossiers de garantie partagés par l’entreprise avec consentement explicite. L’enregistrement d’une revue banque reste strictement cloisonné à votre établissement et ne modifie pas le score de risque initial.'
                )}
              </p>

              {caseGuaranteeApps.length === 0 ? (
                <p className="text-xs text-slate-500 py-4">
                  {tr(
                    'No consent-shared guarantee checklists are linked to this financing request.',
                    'Aucun dossier de garantie partagé n’est rattaché à cette demande de financement.'
                  )}
                </p>
              ) : (
                <div className="space-y-3">
                  {caseGuaranteeApps.map((ga) => (
                    <div key={ga.id} className="border border-slate-200 rounded-lg p-4 space-y-1.5 text-xs">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-semibold text-[#10233F]">{ga.programmeName}</span>
                        <span className="font-mono text-[11px] text-slate-600">
                          {ga.isDemo ? tr('DEMO · ', 'DÉMO · ') : ''}{ga.countryCode}
                        </span>
                      </div>
                      <div className="text-slate-600">
                        {ga.institutionName} · {tr('Borrower status', 'Statut déclaré')} ({ga.statusReportingLabel}):{' '}
                        <strong className="text-[#10233F]">{ga.manualStatus.replace(/_/g, ' ')}</strong>
                      </div>
                      {ga.estimatedCoveredAmount !== null && ga.financingCurrency && (
                        <div className="font-mono text-[#10233F]">
                          {tr('Indicative Borrower Estimate:', 'Estimation indicative emprunteur :')}{' '}
                          {tr('Covered', 'Couvert')} {formatMoney(ga.estimatedCoveredAmount, ga.financingCurrency, activeUser?.preferredLocale)} ·{' '}
                          {tr('Uncovered', 'Non couvert')} {ga.estimatedUncoveredAmount !== null && ga.estimatedUncoveredAmount !== undefined ? formatMoney(ga.estimatedUncoveredAmount, ga.financingCurrency, activeUser?.preferredLocale) : '—'}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}

              {caseBankGuaranteeReviews.length > 0 && (
                <div className="pt-4 border-t border-slate-200 space-y-2">
                  <div className="text-xs font-semibold text-[#10233F]">
                    {tr('Recorded Bank Guarantee Reviews', 'Revues de garantie enregistrées')}
                  </div>
                  {caseBankGuaranteeReviews.map((rev) => (
                    <div key={rev.id} className="p-3 rounded-lg bg-[#F6F8FB] border border-slate-200 text-xs space-y-1">
                      <div className="flex justify-between font-semibold text-[#10233F]">
                        <span>{translateGuaranteeReviewStatus(rev.reviewStatus)}</span>
                        <span className="font-mono">
                          {rev.confirmedCoveragePct !== null ? `${rev.confirmedCoveragePct}%` : tr('No %', 'Sans %')}
                          {rev.confirmedCapAmount !== null
                            ? ` · ${tr('Cap', 'Plafond')} ${formatMoney(rev.confirmedCapAmount, rev.currency || application.currency, activeUser?.preferredLocale)}`
                            : ''}
                        </span>
                      </div>
                      {rev.internalNotes && <p className="text-slate-700">{rev.internalNotes}</p>}
                      <div className="text-[11px] text-slate-500">
                        {rev.reviewedBy} · {rev.reviewedAt.slice(0, 10)}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <form
              onSubmit={async (e) => {
                e.preventDefault();
                setSavingBgr(true);
                try {
                  await apiRequest('/api/guarantees/bank/reviews', {
                    method: 'POST',
                    body: JSON.stringify({
                      financingApplicationId: application.id,
                      guaranteeApplicationId: caseGuaranteeApps[0]?.id,
                      reviewStatus: bgrStatus,
                      confirmedCoveragePct: bgrPct.trim() === '' ? null : Number(bgrPct),
                      confirmedCapAmount: bgrCap.trim() === '' ? null : Number(bgrCap),
                      currency: bgrCurrency || application.currency,
                      internalNotes: bgrNotes,
                    }),
                  });
                  toast(
                    tr('Saved bank guarantee review (ML risk score untouched).', 'Revue de garantie enregistrée (score de risque inchangé).'),
                    'success'
                  );
                } catch {
                  // handled
                } finally {
                  setSavingBgr(false);
                }
              }}
              className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-6 space-y-4 text-xs"
            >
              <h3 className="font-display text-base font-semibold text-[#10233F]">
                {tr('Record Bank Guarantee Review', 'Enregistrer une revue de garantie')}
              </h3>
              <div>
                <label className="block font-medium text-slate-700 mb-1">{tr('Bank Review Outcome', 'Décision de revue banque')}</label>
                <select
                  value={bgrStatus}
                  onChange={(e) => setBgrStatus(e.target.value as BankGuaranteeReviewStatus)}
                  className="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg"
                >
                  <option value="pending_review">{tr('Pending Bank Review', 'En attente de revue banque')}</option>
                  <option value="verified_by_bank">{tr('Verified by Bank', 'Vérifié par la banque')}</option>
                  <option value="conditional">{tr('Conditional on Institution Letter', 'Sous réserve de lettre d’accord')}</option>
                  <option value="insufficient_coverage">{tr('Insufficient Coverage', 'Couverture insuffisante')}</option>
                  <option value="not_applicable">{tr('Not Applicable', 'Non applicable')}</option>
                </select>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-medium text-slate-700 mb-1">{tr('Confirmed Coverage %', 'Quotité confirmée (%)')}</label>
                  <input
                    type="number"
                    min={0}
                    max={100}
                    value={bgrPct}
                    placeholder={tr('e.g. 70', 'ex. 70')}
                    onChange={(e) => setBgrPct(e.target.value)}
                    className="w-full px-3 py-2 font-mono border border-slate-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block font-medium text-slate-700 mb-1">
                    {tr('Confirmed Cap', 'Plafond confirmé')} ({bgrCurrency || application.currency})
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={bgrCap}
                    placeholder={tr('Optional', 'Optionnel')}
                    onChange={(e) => setBgrCap(e.target.value)}
                    className="w-full px-3 py-2 font-mono border border-slate-300 rounded-lg"
                  />
                </div>
              </div>
              <div>
                <label className="block font-medium text-slate-700 mb-1">{tr('Bank Internal Guarantee Notes', 'Notes internes sur la garantie')}</label>
                <textarea
                  rows={3}
                  value={bgrNotes}
                  onChange={(e) => setBgrNotes(e.target.value)}
                  placeholder={tr(
                    'Private underwriter notes strictly visible to your lender org...',
                    'Notes privées d’analyse visibles uniquement par votre établissement...'
                  )}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                />
              </div>
              <button
                type="submit"
                disabled={savingBgr}
                className="w-full px-4 py-2.5 font-semibold text-white bg-[#10233F] rounded-lg hover:bg-[#183256] disabled:opacity-50"
              >
                {savingBgr ? tr('Saving...', 'Enregistrement...') : tr('Save Bank Guarantee Review', 'Enregistrer la revue de garantie')}
              </button>
            </form>
          </div>
        )}

        {/* TAB 6: DECISION & INDICATIVE OFFER */}
        {tab === 'decision' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-6 space-y-5">
              <div className="flex items-center justify-between">
                <h2 className="font-display text-base font-semibold text-[#10233F]">
                  {tr('Credit Recommendation, Offer & Decision (Role-Gated)', 'Recommandation, Offre indicative & Décision (contrôlée par rôle)')}
                </h2>
                <span className="text-xs font-mono text-slate-500">
                  {tr('Active role:', 'Rôle actif :')} {translateRoleLabel(session?.role ?? 'guest', lang)}
                </span>
              </div>
              <p className="text-xs text-slate-600">
                {tr(
                  'Analysts may send non-binding indicative offers and submit recommendations; final Approval or Decline requires Credit Committee, Risk Officer, or Operations Admin role (enforced on server).',
                  'Les analystes peuvent transmettre des offres indicatives non engageantes et soumettre des recommandations ; l’accord final ou le refus requiert le rôle Comité de crédit, Responsable risques ou Administrateur opérations (contrôlé côté serveur).'
                )}
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">{tr('Recommendation', 'Recommandation')}</label>
                  <select
                    value={recommendation}
                    onChange={(e) => setRecommendation(e.target.value as CreditDecision['recommendation'])}
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white"
                  >
                    <option value="recommend_approve">{tr('Recommend Approve', 'Avis favorable')}</option>
                    <option value="recommend_conditional">{tr('Recommend Conditional Approval', 'Avis favorable sous conditions')}</option>
                    <option value="recommend_decline">{tr('Recommend Decline', 'Avis défavorable')}</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">{tr('Illustrative Facility Rate (%)', 'Taux indicatif proposé (%)')}</label>
                  <input
                    type="number"
                    step="0.1"
                    value={interestRatePct}
                    onChange={(e) => setInterestRatePct(Number(e.target.value))}
                    className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-slate-200 rounded-lg"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  {tr('Conditions Precedent / Covenants (one per line)', 'Conditions suspensives / Covenants (une par ligne)')}
                </label>
                <textarea
                  rows={3}
                  value={conditionsText}
                  onChange={(e) => setConditionsText(e.target.value)}
                  className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">{tr('Credit Decision Rationale', 'Motif de la décision crédit')}</label>
                <textarea
                  rows={3}
                  value={rationale}
                  onChange={(e) => setRationale(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
                />
              </div>

              <label className="flex items-center gap-2 text-xs text-slate-700">
                <input
                  type="checkbox"
                  checked={createLoanOnApproval}
                  onChange={(e) => setCreateLoanOnApproval(e.target.checked)}
                />
                <span>
                  {tr(
                    'Upon final Credit Committee approval, create a separate Loan entity in Portfolio Monitoring',
                    'En cas d’accord final du Comité, créer une ligne de prêt distincte dans le suivi de portefeuille'
                  )}
                </span>
              </label>

              <div className="flex flex-wrap items-center gap-3 pt-2">
                <button
                  type="button"
                  onClick={async () => {
                    await apiRequest('/api/offers', {
                      method: 'POST',
                      body: JSON.stringify({
                        applicationId: application.id,
                        interestRatePct,
                        durationMonths: application.desiredTermMonths,
                        conditions: conditionsText.split('\n').filter(Boolean).join(' · '),
                      }),
                    });
                    toast(
                      tr(
                        `Indicative offer (${interestRatePct}%) sent to ${company?.legalName ?? 'company'}.`,
                        `Offre indicative (${interestRatePct} %) envoyée à ${company?.legalName ?? 'l’entreprise'}.`
                      ),
                      'success'
                    );
                  }}
                  className="px-4 py-2 text-xs font-medium text-[#10233F] bg-[#F6F8FB] border border-slate-300 rounded-lg hover:bg-slate-100"
                >
                  {tr(`Send indicative offer (${interestRatePct}%)`, `Envoyer offre indicative (${interestRatePct} %)`)}
                </button>
                <button
                  type="button"
                  onClick={() => handleDecisionSubmit('submitted_recommendation')}
                  className="px-4 py-2 text-xs font-medium text-[#10233F] border border-slate-300 rounded-lg hover:bg-slate-50"
                >
                  {tr('Submit recommendation', 'Soumettre la recommandation')}
                </button>
                <button
                  type="button"
                  onClick={() => handleDecisionSubmit('approved')}
                  className="px-4 py-2 text-xs font-medium text-white bg-[#10233F] rounded-lg hover:bg-[#183256]"
                >
                  {tr('Record approval (Committee)', 'Enregistrer l’accord (Comité)')}
                </button>
                <button
                  type="button"
                  onClick={() => handleDecisionSubmit('declined')}
                  className="px-4 py-2 text-xs font-medium text-red-700 border border-red-200 rounded-lg hover:bg-red-50"
                >
                  {tr('Record decline (Committee)', 'Enregistrer le refus (Comité)')}
                </button>
              </div>
            </div>

            <div className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-6 space-y-4">
              <h3 className="font-display text-base font-semibold text-[#10233F]">
                {tr('Recorded Institution Decision History', 'Historique des décisions de l’établissement')}
              </h3>
              {decisions.length === 0 ? (
                <p className="text-xs text-slate-500">
                  {tr('No decision records yet for this institution.', 'Aucune décision enregistrée pour cet établissement.')}
                </p>
              ) : (
                <div className="space-y-3">
                  {decisions.map((d) => (
                    <div key={d.id} className="p-3.5 rounded-lg bg-[#F6F8FB] border border-slate-200 text-xs space-y-1.5">
                      <div className="flex justify-between font-semibold text-[#10233F]">
                        <span>{translateDecisionStatus(d.decisionStatus)}</span>
                        <span>{d.approverName} ({translateRoleLabel(d.approverRole, lang)})</span>
                      </div>
                      <p className="text-slate-700">{d.rationale}</p>
                      <div className="text-[11px] text-slate-500 tabular-nums">
                        {formatLocalizedDateTime(d.decidedAt, activeUser?.preferredDateFormat, activeUser?.preferredTimeZone)}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* Request Documents Modal */}
        {docRequestOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4" role="dialog" aria-modal="true">
            <form onSubmit={handleRequestDocsSubmit} className="bg-white border border-slate-200 rounded-xl max-w-md w-full p-6 space-y-4 shadow-xl">
              <h3 className="font-display text-lg font-semibold text-[#10233F]">
                {tr('Request Missing Document', 'Demander une pièce justificative')}
              </h3>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">{tr('Document Name', 'Intitulé du document')}</label>
                <input
                  type="text"
                  value={docReqName}
                  onChange={(e) => setDocReqName(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">{tr('Checklist Category', 'Catégorie')}</label>
                <select
                  value={docReqCategory}
                  onChange={(e) => setDocReqCategory(e.target.value as DocumentCentreCategory)}
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white"
                >
                  {DOCUMENT_CENTRE_CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {translateDocCategory(c, lang)}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">{tr('Request Note', 'Message à l’entreprise')}</label>
                <textarea
                  rows={3}
                  value={docReqNote}
                  onChange={(e) => setDocReqNote(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
                />
              </div>
              <div className="flex justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setDocRequestOpen(false)}
                  className="px-4 py-2 text-xs font-medium text-slate-700 border border-slate-200 rounded-lg"
                >
                  {tr('Cancel', 'Annuler')}
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 text-xs font-medium text-white bg-[#10233F] rounded-lg"
                >
                  {tr('Send request', 'Envoyer la demande')}
                </button>
              </div>
            </form>
          </div>
        )}

        {/* Edit Extracted Candidate Modal */}
        {editingCand && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4" role="dialog" aria-modal="true">
            <div className="bg-white border border-slate-200 rounded-xl max-w-md w-full p-6 space-y-4 shadow-xl">
              <h3 className="font-display text-base font-semibold text-[#10233F]">
                {tr('Override Extracted Candidate', 'Corriger la valeur extraite')} · {editingCand.cand.label}
              </h3>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">{tr('Corrected Value', 'Valeur corrigée')}</label>
                <input
                  type="text"
                  value={editValue}
                  onChange={(e) => setEditValue(e.target.value)}
                  className="w-full px-3 py-2 text-sm font-mono border border-slate-200 rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">{tr('Analyst Override Reason *', 'Motif de correction analyste *')}</label>
                <input
                  type="text"
                  value={overrideReason}
                  onChange={(e) => setOverrideReason(e.target.value)}
                  placeholder={tr('e.g., Adjusted per footnote 4 audited accounts', 'ex. Ajusté selon l’annexe 4 des comptes audités')}
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
                />
              </div>
              <div className="flex justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setEditingCand(null)}
                  className="px-4 py-2 text-xs font-medium text-slate-700 border border-slate-200 rounded-lg"
                >
                  {tr('Cancel', 'Annuler')}
                </button>
                <button
                  type="button"
                  onClick={() => handleReviewCandidate(editingCand.docId, editingCand.cand.id, 'edited')}
                  className="px-4 py-2 text-xs font-medium text-white bg-[#10233F] rounded-lg"
                >
                  {tr('Save analyst override', 'Enregistrer la correction')}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </PortalLayout>
  );
};
