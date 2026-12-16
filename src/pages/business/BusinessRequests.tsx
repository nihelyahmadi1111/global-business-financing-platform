import React, { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  Activity,
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Building2,
  Check,
  CheckCircle2,
  Eye,
  FileText,
  GitBranch,
  Globe,
  Info,
  Landmark,
  Plus,
  ShieldAlert,
  ShieldCheck,
} from 'lucide-react';
import {
  CurrencyRequiredBanner,
  CurrencySelector,
  CurrencySwitchConfirmPanel,
} from '../../components/CurrencySelector.tsx';
import { DocumentPickerPanel } from '../../components/DocumentPickerPanel.tsx';
import { PortalLayout } from '../../components/LayoutShell.tsx';
import { ArchitecturalImage, PLATFORM_IMAGES } from '../../components/MediaVisuals.tsx';
import { getApplicationStatusTone, StatusText } from '../../components/UiPrimitives.tsx';
import {
  PLATFORM_FINANCING_DISCLAIMER,
  doesCountryMatchEligibility,
  doesProductMatchTaxonomy,
  getTaxonomyItemById,
} from '../../config/financingTaxonomy.ts';
import { useLanguage } from '../../context/LanguageContext.tsx';
import { useWorkspace } from '../../context/WorkspaceContext.tsx';
import { getDefaultCurrencyForCountry } from '../../data/countryConfig.ts';
import { resolveDocumentChecklist } from '../../data/documentRequirementsConfig.ts';
import { WORLD_COUNTRIES, findWorldCountry } from '../../data/worldCountries.ts';
import {
  INSTITUTION_TYPE_LABELS_FR,
  translateCanonicalDocStatus,
  translateDocCategory,
} from '../../i18n/portalCopy.ts';
import { trackEvent } from '../../services/analytics.ts';
import { computeFinancialYearSummary } from '../../services/diagnosticEngine.ts';
import { INSTITUTION_TYPE_LABELS } from '../../services/riskEngine.ts';
import type { FinancingType, VisibilityScope } from '../../types/domain.ts';
import type { GuaranteeProgramme } from '../../types/guarantees.ts';
import { ALL_PLATFORM_CURRENCIES, isValidCurrencyCode } from '../../utils/currencies.ts';
import {
  formatMoney,
  getFinancingTypeLabel,
  getStatusLabel,
} from '../../utils/localization.ts';

export const BusinessRequests: React.FC = () => {
  const { workspace, activeUser, apiRequest, uploadDocument, toast } = useWorkspace();
  const { lang, tr } = useLanguage();
  const [searchParams, setSearchParams] = useSearchParams();

  const openParam = searchParams.get('wizard') === 'open';
  const editParam = searchParams.get('edit') || '';
  const targetOrgParam = searchParams.get('targetOrg') || '';
  const productParam = searchParams.get('product') || '';
  const taxonomyIdParam = searchParams.get('taxonomyId') || '';
  const amountParam = searchParams.get('amount') || '';
  const currencyParam = searchParams.get('currency') || '';
  const timingParam = searchParams.get('timing') || '';
  const useDiagParam = searchParams.get('useLatestDiagnostic') === '1';
  const advisoryIdParam = searchParams.get('advisoryId') || '';
  const selectedTaxonomy = taxonomyIdParam ? getTaxonomyItemById(taxonomyIdParam) : undefined;
  const rawTypeParam = searchParams.get('type') as FinancingType | null;
  const resolvedProductType: FinancingType =
    selectedTaxonomy?.mappedFinancingType ||
    rawTypeParam ||
    (productParam === 'invoice-financing'
      ? 'invoice_finance'
      : productParam === 'purchase-import' || productParam === 'working-capital'
      ? 'credit_line'
      : productParam === 'equipment-finance'
      ? 'equipment_finance'
      : 'equipment_finance');
  const typeParam: FinancingType = resolvedProductType;
  const projectIdParam = searchParams.get('projectId') || '';
  const queryFilter = (searchParams.get('q') || '').toLowerCase();

  const company = workspace?.companies[0];
  const linkedProject = projectIdParam
    ? (workspace?.investmentProjects ?? []).find((p) => p.id === projectIdParam)
    : undefined;
  const linkedAdvisory = advisoryIdParam
    ? (workspace?.advisoryCases ?? []).find((ac) => ac.id === advisoryIdParam)
    : undefined;
  const isCompanyIdentityVerified = Boolean(company?.registryVerified || company?.verificationStatus === 'demo_verified');

  const [wizardOpen, setWizardOpen] = useState(openParam || Boolean(editParam));
  const [editingId, setEditingId] = useState<string | null>(editParam || null);
  // Step 0 = Company Identity & Eligibility Verification (triggered ONLY when initiating financing)
  const [step, setStep] = useState<0 | 1 | 2>(isCompanyIdentityVerified ? 1 : 0);
  const [submitting, setSubmitting] = useState(false);
  const [previewMode, setPreviewMode] = useState<'teaser' | 'confidential'>('teaser');

  // Step 0: Official Company Identity & Registry Verification Fields
  const [verifyCountryCode, setVerifyCountryCode] = useState<string>(company?.jurisdictionCode || 'CH');
  const [verifyLegalName, setVerifyLegalName] = useState<string>(company?.legalName || '');
  const [verifyRegNumber, setVerifyRegNumber] = useState<string>(company?.registrationIdentifier || '');
  const [verifyLegalForm, setVerifyLegalForm] = useState<string>(company?.legalForm || 'SA / AG');
  const [verifyAddress, setVerifyAddress] = useState<string>(company?.address || '');
  const [verifyRepName, setVerifyRepName] = useState<string>(company?.contactName || activeUser?.fullName || '');
  const [verifyRepTitle, setVerifyRepTitle] = useState<string>(company?.representativePosition || 'Managing Director');
  const [verifyRepPhone, setVerifyRepPhone] = useState<string>(company?.contactPhone || '');
  const [verifyDocFile, setVerifyDocFile] = useState<File | null>(null);
  const [simulatedScenario, setSimulatedScenario] = useState<'verified' | 'mismatch' | 'pending_review' | 'unavailable'>('verified');
  const [verifyingIdentity, setVerifyingIdentity] = useState(false);
  const [verificationFeedback, setVerificationFeedback] = useState<{
    outcome: 'verified' | 'mismatch' | 'pending_review' | 'unavailable';
    registrySource: string;
    message: string;
  } | null>(null);

  const jurisdictions = workspace?.jurisdictions ?? [];
  const externalOrgs = (workspace?.organizations ?? []).filter(
    (o) => o.accountType === 'lender' || o.accountType === 'investor'
  );
  const latestCompanyFy = (workspace?.financialYears ?? [])
    .filter((f) => f.companyId === company?.id)
    .sort((a, b) => b.fiscalYear - a.fiscalYear)[0];
  const latestCompanySummary = latestCompanyFy ? computeFinancialYearSummary(latestCompanyFy) : null;
  const companyBusinessPlans = (workspace?.businessPlans ?? []).filter((b) => b.companyId === company?.id);
  const companyCollaterals = (workspace?.collaterals ?? []).filter(
    (c) => !c.companyId || c.companyId === company?.id
  );

  const [useLatestDiagnosticFlag, setUseLatestDiagnosticFlag] = useState<boolean>(
    useDiagParam && Boolean(latestCompanyFy)
  );
  const [linkedBusinessPlanId, setLinkedBusinessPlanId] = useState<string>('');
  const [selectedCollateralIds, setSelectedCollateralIds] = useState<string[]>([]);

  const [sharingMode, setSharingMode] = useState<'one_bank' | 'selected_institutions' | 'eligible_marketplace'>(
    targetOrgParam ? 'one_bank' : 'selected_institutions'
  );
  const [selectedTargetOrgIds, setSelectedTargetOrgIds] = useState<string[]>(
    targetOrgParam ? [targetOrgParam] : ['org-lender-helvetia']
  );

  // Step 2 Credit Need Fields (defaults cleanly from company country without hardcoding CHF)
  const [financingType, setFinancingType] = useState<FinancingType>(typeParam);
  const [amount, setAmount] = useState<string>('');
  const [currency, setCurrency] = useState<string>(
    company?.preferredCurrency || getDefaultCurrencyForCountry(company?.jurisdictionCode) || ''
  );
  const [pendingCurrencySwitch, setPendingCurrencySwitch] = useState<string | null>(null);
  const [purpose, setPurpose] = useState<string>('Automated machinery acquisition');
  const [desiredTermMonths, setDesiredTermMonths] = useState<number>(60);
  const [jurisdictionCode, setJurisdictionCode] = useState<string>(company?.jurisdictionCode || 'CH');
  const [targetDate, setTargetDate] = useState<string>('2026-12-31');
  const [projectTotalCost, setProjectTotalCost] = useState<string>('');
  const [ownFunds, setOwnFunds] = useState<string>('');
  const [collateralInfo, setCollateralInfo] = useState<string>('First charge on financed equipment / corporate guarantee');
  const [repaymentPlan, setRepaymentPlan] = useState<string>('Monthly installments from operating cash flow');
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [attachFile, setAttachFile] = useState<File | null>(null);
  const [selectedVaultDocIds, setSelectedVaultDocIds] = useState<string[]>([]);

  // Specialized leasing & factoring details
  const [assetCategory, setAssetCategory] = useState('5-Axis CNC Machinery');
  const [assetPrice, setAssetPrice] = useState<string>('');
  const [estimatedResidualValue, setEstimatedResidualValue] = useState<number>(0);
  const [secondHandLiquidity, setSecondHandLiquidity] = useState<'high' | 'medium' | 'low'>('high');

  const [totalReceivablesSubmitted, setTotalReceivablesSubmitted] = useState<string>('');
  const [numberOfDebtors, setNumberOfDebtors] = useState(14);
  const [topDebtorConcentrationPct, setTopDebtorConcentrationPct] = useState(18);
  const [disputedInvoicesAmount, setDisputedInvoicesAmount] = useState(0);

  // Optional Guarantee Interest attachment on Step 3
  const [guaranteeOptions, setGuaranteeOptions] = useState<GuaranteeProgramme[]>([]);
  const [guaranteeInterestEnabled, setGuaranteeInterestEnabled] = useState(false);
  const [selectedGuaranteeProgIds, setSelectedGuaranteeProgIds] = useState<string[]>([]);
  const [guaranteeShareConsent, setGuaranteeShareConsent] = useState(false);

  useEffect(() => {
    fetch('/api/guarantees/catalogue?includeDemo=true')
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (data && Array.isArray(data.programmes)) {
          setGuaranteeOptions(data.programmes as GuaranteeProgramme[]);
        }
      })
      .catch(() => {
        // optional enhancement
      });
  }, []);

  const hasCurrency = isValidCurrencyCode(currency);
  const numericAmount = amount.trim() === '' ? 0 : Math.max(0, Number(amount) || 0);
  const numericOwnFunds = ownFunds.trim() === '' ? 0 : Math.max(0, Number(ownFunds) || 0);
  const numericProjectTotalCost = projectTotalCost.trim() === '' ? numericAmount + numericOwnFunds : Math.max(0, Number(projectTotalCost) || 0);
  const hasEnteredRequestAmounts = numericAmount > 0 || numericOwnFunds > 0 || (assetPrice.trim() !== '' && Number(assetPrice) > 0) || (totalReceivablesSubmitted.trim() !== '' && Number(totalReceivablesSubmitted) > 0);

  const handleRequestCurrencyChange = (nextCurrency: string) => {
    if (nextCurrency === currency) return;
    if (hasCurrency && hasEnteredRequestAmounts) {
      setPendingCurrencySwitch(nextCurrency);
      return;
    }
    setCurrency(nextCurrency);
  };

  useEffect(() => {
    if (company) {
      setVerifyCountryCode((prev) => prev || company.jurisdictionCode || 'CH');
      setVerifyLegalName((prev) => prev || company.legalName);
      setVerifyRegNumber((prev) => prev || company.registrationIdentifier);
      setVerifyLegalForm((prev) => prev || company.legalForm || 'SA / AG');
      setVerifyAddress((prev) => prev || company.address || '');
      setVerifyRepName((prev) => prev || company.contactName);
      setVerifyRepTitle((prev) => prev || company.representativePosition || 'Managing Director');
      setVerifyRepPhone((prev) => prev || company.contactPhone || '');
      setCurrency((prev) => prev || company.preferredCurrency || getDefaultCurrencyForCountry(company.jurisdictionCode));
      if (!company.registryVerified && step !== 0) {
        setStep(0);
      }
    }
  }, [company?.id, company?.registryVerified]);

  useEffect(() => {
    if (openParam) {
      setWizardOpen(true);
      setStep(isCompanyIdentityVerified ? 1 : 0);
    }
    if (targetOrgParam) {
      setSharingMode('one_bank');
      setSelectedTargetOrgIds([targetOrgParam]);
    }
    if (!editParam && selectedTaxonomy) {
      setFinancingType(selectedTaxonomy.mappedFinancingType);
      setPurpose(
        lang === 'fr'
          ? `${selectedTaxonomy.name_fr} — ${selectedTaxonomy.purpose_fr}`
          : `${selectedTaxonomy.name_en} — ${selectedTaxonomy.purpose_en}`
      );
      if (timingParam === 'urgent') setDesiredTermMonths(12);
      else if (timingParam === '1_3_months') setDesiredTermMonths(24);
      else if (timingParam === '3_plus_months') setDesiredTermMonths(60);
      if (selectedTaxonomy.supportsBusinessPlanLink && companyBusinessPlans.length > 0) {
        setLinkedBusinessPlanId((prev) => prev || companyBusinessPlans[0].id);
      }
    }
    if (!editParam && amountParam && /^\d+(\.\d+)?$/.test(amountParam)) {
      setAmount(amountParam);
      setProjectTotalCost(amountParam);
    }
    if (!editParam && currencyParam && isValidCurrencyCode(currencyParam)) {
      setCurrency(currencyParam);
    }
    if (useDiagParam && latestCompanyFy) {
      setUseLatestDiagnosticFlag(true);
    }
    if (!editParam && productParam && !selectedTaxonomy) {
      setFinancingType(resolvedProductType);
      if (productParam === 'purchase-import') {
        setPurpose(
          lang === 'fr'
            ? 'Financement d’achats fournisseurs et d’importations'
            : 'Supplier purchase & international import financing'
        );
      } else if (productParam === 'invoice-financing') {
        setPurpose(
          lang === 'fr'
            ? 'Financement et mobilisation de factures clients'
            : 'Customer invoice / receivables financing'
        );
      } else if (productParam === 'working-capital') {
        setPurpose(
          lang === 'fr'
            ? 'Renforcement du fonds de roulement / ligne de crédit'
            : 'Working capital & operating credit facility'
        );
      } else if (productParam === 'equipment-finance') {
        setPurpose(
          lang === 'fr'
            ? 'Acquisition d’équipements et de matériel productif'
            : 'Automated machinery & equipment acquisition'
        );
      }
    }
    if (linkedProject && !editParam) {
      setJurisdictionCode(linkedProject.destinationCountryCode);
      setPurpose(
        `International expansion financing: ${linkedProject.title} (${linkedProject.destinationCountryCode}, ${linkedProject.industryId})`
      );
    }
    if (linkedAdvisory && !editParam) {
      if (linkedAdvisory.questionnaire.jurisdictionCode) {
        setJurisdictionCode(linkedAdvisory.questionnaire.jurisdictionCode);
      }
      if (linkedAdvisory.questionnaire.requiredAmount > 0 && !amountParam) {
        setAmount(String(linkedAdvisory.questionnaire.requiredAmount));
        setProjectTotalCost(String(linkedAdvisory.questionnaire.requiredAmount));
      }
      if (linkedAdvisory.questionnaire.currency && !currencyParam) {
        setCurrency(linkedAdvisory.questionnaire.currency);
      }
      if (linkedAdvisory.questionnaire.desiredDurationMonths && !timingParam) {
        setDesiredTermMonths(linkedAdvisory.questionnaire.desiredDurationMonths);
      }
      if (linkedAdvisory.questionnaire.projectSummary && !selectedTaxonomy) {
        setPurpose(linkedAdvisory.questionnaire.projectSummary.slice(0, 140));
      }
      if (linkedAdvisory.questionnaire.availableGuarantees) {
        setCollateralInfo(linkedAdvisory.questionnaire.availableGuarantees);
      }
    }
  }, [
    openParam,
    targetOrgParam,
    isCompanyIdentityVerified,
    linkedProject?.id,
    editParam,
    productParam,
    resolvedProductType,
    selectedTaxonomy?.id,
    amountParam,
    currencyParam,
    timingParam,
    useDiagParam,
    latestCompanyFy?.id,
    linkedAdvisory?.id,
    lang,
  ]);

  useEffect(() => {
    if (!editParam || !workspace) return;
    const draft = workspace.applications.find((a) => a.id === editParam && a.status === 'draft');
    if (draft) {
      setEditingId(draft.id);
      setWizardOpen(true);
      setStep(isCompanyIdentityVerified ? 2 : 0);
      setFinancingType(draft.financingType);
      setAmount(draft.amount ? String(draft.amount) : '');
      setCurrency(draft.currency || '');
      setPurpose(draft.purpose);
      setDesiredTermMonths(draft.desiredTermMonths);
      setJurisdictionCode(draft.jurisdictionCode);
      setTargetDate(draft.targetDate || '2026-12-31');
      setProjectTotalCost(draft.projectTotalCost ? String(draft.projectTotalCost) : '');
      setOwnFunds(draft.ownFunds ? String(draft.ownFunds) : '');
      setCollateralInfo(draft.collateralInfo || '');
      setRepaymentPlan(draft.repaymentOrEquityPlan || '');
      if (draft.assetLeaseDetails) {
        setAssetCategory(draft.assetLeaseDetails.assetCategory);
        setAssetPrice(String(draft.assetLeaseDetails.assetPrice || ''));
        setEstimatedResidualValue(draft.assetLeaseDetails.estimatedResidualValue || 0);
        setSecondHandLiquidity(draft.assetLeaseDetails.secondHandLiquidity);
      }
      if (draft.factoringDetails) {
        setTotalReceivablesSubmitted(String(draft.factoringDetails.totalReceivablesSubmitted || ''));
        setNumberOfDebtors(draft.factoringDetails.numberOfDebtors || 14);
        setTopDebtorConcentrationPct(draft.factoringDetails.topDebtorConcentrationPct || 18);
      }
      if (draft.visibilityScope === 'eligible_marketplace') {
        setSharingMode('eligible_marketplace');
        setSelectedTargetOrgIds([]);
      } else if (draft.selectedTargetOrgIds.length === 1) {
        setSharingMode('one_bank');
        setSelectedTargetOrgIds(draft.selectedTargetOrgIds);
      } else {
        setSharingMode('selected_institutions');
        setSelectedTargetOrgIds(draft.selectedTargetOrgIds);
      }
    }
  }, [editParam, workspace, isCompanyIdentityVerified]);

  const applications = (workspace?.applications ?? []).filter((a) => {
    if (!queryFilter) return true;
    return (
      a.id.toLowerCase().includes(queryFilter) ||
      a.purpose.toLowerCase().includes(queryFilter) ||
      a.currency.toLowerCase().includes(queryFilter)
    );
  });

  const resolvedVisibilityScope: VisibilityScope =
    sharingMode === 'eligible_marketplace' ? 'eligible_marketplace' : 'selected_institutions';

  const handleSelectSingleBank = (orgId: string) => setSelectedTargetOrgIds([orgId]);
  const handleToggleMultiBank = (orgId: string) =>
    setSelectedTargetOrgIds((prev) => (prev.includes(orgId) ? prev.filter((id) => id !== orgId) : [...prev, orgId]));

  const selectedVerifyCountry = findWorldCountry(verifyCountryCode) ?? WORLD_COUNTRIES[0];

  const handleVerifyCompanyIdentity = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!company) return;
    if (!verifyLegalName.trim() || !verifyRegNumber.trim() || !verifyAddress.trim() || !verifyRepName.trim()) {
      toast(
        tr(
          'Complete country, legal name, registration number, address, and legal representative name.',
          'Complétez le pays, la raison sociale, le numéro d’immatriculation, le siège et le représentant légal.'
        ),
        'error'
      );
      return;
    }

    setVerifyingIdentity(true);
    try {
      const regRes = await apiRequest<{
        verified: boolean;
        outcome: 'verified' | 'mismatch' | 'pending_review' | 'unavailable';
        registrySource: string;
        registrationIdentifier: string;
        country: string;
        jurisdictionCode: string;
        message: string;
      }>('/api/company/verify-registry', {
        method: 'POST',
        body: JSON.stringify({
          companyName: verifyLegalName.trim(),
          jurisdictionCode: selectedVerifyCountry.code,
          country: selectedVerifyCountry.name,
          registrationIdentifier: verifyRegNumber.trim(),
          simulatedScenario,
        }),
      });

      await apiRequest(`/api/company/${company.id}`, {
        method: 'PUT',
        body: JSON.stringify({
          legalName: verifyLegalName.trim(),
          registrationIdentifier: regRes.registrationIdentifier,
          country: selectedVerifyCountry.name,
          jurisdictionCode: selectedVerifyCountry.code,
          legalForm: verifyLegalForm.trim(),
          address: verifyAddress.trim(),
          contactName: verifyRepName.trim(),
          representativePosition: verifyRepTitle.trim(),
          contactPhone: verifyRepPhone.trim(),
        }),
      });

      await apiRequest(`/api/company/${company.id}/verify`, {
        method: 'POST',
        body: JSON.stringify({
          registryVerified: regRes.outcome === 'verified',
          emailVerified: true,
          registryOutcome: regRes.outcome,
        }),
      });

      if (verifyDocFile) {
        const fd = new FormData();
        fd.append('file', verifyDocFile);
        fd.append('category', 'Corporate Registry & Identity Extract');
        fd.append('reportingPeriod', 'FY 2026');
        fd.append('currency', currency || company.preferredCurrency || '');
        await uploadDocument(fd);
      }

      setJurisdictionCode(selectedVerifyCountry.code);
      setVerificationFeedback({
        outcome: regRes.outcome,
        registrySource: regRes.registrySource,
        message: regRes.message,
      });

      if (regRes.outcome === 'verified') {
        toast(
          tr(
            `Company identity verified via ${regRes.registrySource} (DEMO).`,
            `Identité de l’entreprise vérifiée via ${regRes.registrySource} (DÉMO).`
          ),
          'success'
        );
        setStep(1);
      } else {
        toast(regRes.message, 'info');
      }
    } catch {
      // handled
    } finally {
      setVerifyingIdentity(false);
    }
  };

  // Configurable Dynamic Document Checklist reconciled live against the Shared Document Centre
  const resolvedChecklist = resolveDocumentChecklist({
    rules: workspace?.documentRequirementRules ?? [],
    documents: workspace?.documents ?? [],
    financingType,
    countryCode: jurisdictionCode,
    institutionOrgId: selectedTargetOrgIds.length === 1 ? selectedTargetOrgIds[0] : undefined,
    applicationId: editingId || undefined,
  });

  const handleSubmit = async (asDraft: boolean) => {
    if (!isCompanyIdentityVerified && !asDraft) {
      toast(
        tr(
          'Complete Step 1 (Company Identity & Eligibility Verification) before submitting.',
          'Complétez l’étape 1 (Vérification d’identité de l’entreprise) avant de soumettre.'
        ),
        'error'
      );
      setStep(0);
      return;
    }
    if (!isValidCurrencyCode(currency)) {
      toast(
        tr(
          'Please select your currency before creating or submitting a financing request.',
          'Sélectionnez votre devise avant de créer ou soumettre une demande de financement.'
        ),
        'error'
      );
      return;
    }
    if (numericAmount <= 0 || !purpose.trim()) {
      toast(
        tr(
          'Enter a valid amount and purpose for your credit request.',
          'Saisissez un montant valide et l’objet de votre demande de crédit.'
        ),
        'error'
      );
      return;
    }
    if (sharingMode !== 'eligible_marketplace' && selectedTargetOrgIds.length === 0) {
      toast(
        tr(
          'Please select at least one institution or choose Option C (Open Marketplace).',
          'Sélectionnez au moins un établissement ou choisissez l’Option C (Place de marché).'
        ),
        'error'
      );
      setStep(1);
      return;
    }

    const totalCost = numericProjectTotalCost >= numericAmount ? numericProjectTotalCost : numericAmount + numericOwnFunds;
    const sources = [
      { label: 'Requested Financing Facility', amount: numericAmount, evidenceAttached: false },
      ...(numericOwnFunds > 0 ? [{ label: 'Borrower Own Contribution', amount: numericOwnFunds, evidenceAttached: Boolean(attachFile) }] : []),
    ];
    const uses = [{ label: purpose, amount: totalCost, evidenceAttached: Boolean(attachFile) }];

    setSubmitting(true);
    try {
      const selectedJur = jurisdictions.find((j) => j.code === jurisdictionCode);
      const worldJur = findWorldCountry(jurisdictionCode);
      const parsedAssetPrice = Number(assetPrice) || numericAmount;
      const parsedReceivables = Number(totalReceivablesSubmitted) || numericAmount;
      const linkedPlanObj = companyBusinessPlans.find((b) => b.id === linkedBusinessPlanId);
      const diagSummaryNote =
        useLatestDiagnosticFlag && latestCompanyFy && latestCompanySummary
          ? ` [Diagnostic ${latestCompanyFy.label} (${latestCompanyFy.currency}): EBITDA ${latestCompanySummary.ebitda ?? '—'}, Cash ${latestCompanyFy.cashAndEquivalents ?? '—'}]`
          : '';
      const planSummaryNote = linkedPlanObj ? ` [Linked Business Plan: ${linkedPlanObj.title} v${linkedPlanObj.version}]` : '';
      const res = await apiRequest<{ application: { id: string } }>('/api/applications', {
        method: 'POST',
        body: JSON.stringify({
          id: editingId || undefined,
          advisoryId: advisoryIdParam || undefined,
          financingType,
          amount: numericAmount,
          currency,
          purpose,
          desiredTermMonths,
          repaymentStructure: 'Monthly annuity (illustrative)',
          targetDate,
          operatingCountry: selectedJur?.countryName || worldJur?.name || company?.country || 'Switzerland',
          jurisdictionCode,
          projectTotalCost: totalCost,
          ownFunds: numericOwnFunds,
          collateralInfo: collateralInfo.trim() || undefined,
          linkedCollateralIds: selectedCollateralIds.length > 0 ? selectedCollateralIds : undefined,
          repaymentOrEquityPlan: `${repaymentPlan}${diagSummaryNote}${planSummaryNote}`,
          assetLeaseDetails:
            financingType === 'equipment_finance'
              ? {
                  assetCategory,
                  assetPrice: parsedAssetPrice,
                  estimatedResidualValue,
                  secondHandLiquidity,
                }
              : undefined,
          factoringDetails:
            financingType === 'invoice_finance'
              ? {
                  totalReceivablesSubmitted: parsedReceivables,
                  numberOfDebtors,
                  topDebtorConcentrationPct,
                  disputedInvoicesAmount,
                  duplicateInvoiceAlert: false,
                }
              : undefined,
          status: asDraft ? 'draft' : 'new',
          visibilityScope: resolvedVisibilityScope,
          selectedTargetOrgIds: sharingMode === 'eligible_marketplace' ? [] : selectedTargetOrgIds,
          sources,
          uses,
          guaranteeInterest: guaranteeInterestEnabled
            ? {
                enabled: true,
                candidateProgrammeIds: selectedGuaranteeProgIds,
                consentSharedWithBanks: guaranteeShareConsent,
              }
            : undefined,
        }),
      });

      if (attachFile) {
        const fd = new FormData();
        fd.append('file', attachFile);
        fd.append('applicationId', res.application.id);
        fd.append('category', 'Financial');
        fd.append('reportingPeriod', 'FY 2025');
        fd.append('currency', currency);
        if (selectedTargetOrgIds.length > 0) {
          fd.append('sharedWithOrgIds', JSON.stringify(selectedTargetOrgIds));
        }
        await uploadDocument(fd);
      }

      if (selectedVaultDocIds.length > 0) {
        await Promise.all(
          selectedVaultDocIds.map(async (docId) => {
            const existingDoc = (workspace?.documents ?? []).find((d) => d.id === docId);
            const nextLinks = Array.from(new Set([...(existingDoc?.linkedRequestIds ?? []), res.application.id]));
            const nextShared =
              sharingMode === 'eligible_marketplace'
                ? existingDoc?.sharedWithOrgIds ?? []
                : Array.from(new Set([...(existingDoc?.sharedWithOrgIds ?? []), ...selectedTargetOrgIds]));
            await apiRequest(`/api/documents/${docId}/sharing`, {
              method: 'PATCH',
              body: JSON.stringify({
                linkedRequestIds: nextLinks,
                sharedWithOrgIds: nextShared,
              }),
            });
          })
        );
      }

      if (!asDraft) {
        trackEvent('financing_request_submit', {
          financing_type: financingType,
          channel: sharingMode,
        });
      }
      toast(
        asDraft
          ? tr(`Saved draft ${res.application.id}.`, `Brouillon ${res.application.id} enregistré.`)
          : tr(
              `Request ${res.application.id} submitted with isolated per-institution participations.`,
              `Demande ${res.application.id} soumise avec participations isolées par établissement.`
            ),
        'success'
      );
      setWizardOpen(false);
      setEditingId(null);
      setSearchParams({});
      setStep(isCompanyIdentityVerified ? 1 : 0);
      setAttachFile(null);
      setSelectedVaultDocIds([]);
    } catch {
      // handled
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <PortalLayout portalType="business">
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="font-display text-2xl font-bold text-[#10233F]">
              {tr('Financing Requests', 'Demandes de financement')}
            </h1>
            <p className="mt-1 text-sm text-slate-600">
              {tr(
                'Company identity & official registry verification (Zefix/UID, RNE, or commercial register) is conducted here when initiating financing.',
                'La vérification d’identité et d’immatriculation officielle (Zefix/UID, RNE ou registre du commerce) est réalisée ici lors du lancement d’une demande.'
              )}
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              setEditingId(null);
              const nextOpen = !wizardOpen;
              setWizardOpen(nextOpen);
              if (nextOpen) {
                trackEvent('financing_request_start', { source: 'business_portal' });
              }
              setStep(isCompanyIdentityVerified ? 1 : 0);
            }}
            className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium text-white bg-[#10233F] rounded-lg hover:bg-[#183256] shrink-0 whitespace-nowrap"
          >
            <Plus className="w-4 h-4" />
            <span>
              {wizardOpen ? tr('Close form', 'Fermer le formulaire') : tr('Request Financing', 'Demander un financement')}
            </span>
          </button>
        </div>

        {/* Exact Platform Disclaimer */}
        <div className="rounded-xl border border-[#E4DED2] bg-white p-4 text-xs text-slate-700 flex items-start gap-2.5">
          <Info className="w-4 h-4 text-[#9C7A3E] shrink-0 mt-0.5" />
          <span>{PLATFORM_FINANCING_DISCLAIMER[lang]}</span>
        </div>

        {wizardOpen && (
          <div className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 space-y-6">
            {selectedTaxonomy && (
              <div className="bg-[#FAF8F3] border border-[#E4DED2] rounded-xl p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
                <div>
                  <span className="font-semibold text-[#10233F]">
                    {tr('Selected financing mechanism:', 'Mécanisme de financement sélectionné :')}{' '}
                    {lang === 'fr' ? selectedTaxonomy.name_fr : selectedTaxonomy.name_en}
                  </span>
                  <div className="text-slate-600 mt-0.5">
                    {lang === 'fr' ? selectedTaxonomy.purpose_fr : selectedTaxonomy.purpose_en}
                  </div>
                </div>
                <Link
                  to={`/business/financing/solutions/${selectedTaxonomy.id}`}
                  className="px-3 py-1.5 font-medium text-[#10233F] border border-slate-300 rounded-lg bg-white hover:bg-slate-50 shrink-0"
                >
                  {tr('View mechanism guide', 'Voir la fiche explicative')}
                </Link>
              </div>
            )}
            {linkedProject && (
              <div className="bg-[#FAFAF8] border border-[#A48449]/40 rounded-xl p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
                <div>
                  <span className="font-semibold text-[#102440]">
                    {tr('Linked Expansion Project:', 'Projet d’implantation associé :')} {linkedProject.title}
                  </span>
                  <div className="text-slate-600 mt-0.5">
                    {tr(
                      `Destination jurisdiction pre-filled (${linkedProject.destinationCountryCode}). Please select your financing currency explicitly on Step 3.`,
                      `Pays d’implantation prérempli (${linkedProject.destinationCountryCode}). Veuillez sélectionner explicitement votre devise à l’étape 3.`
                    )}
                  </div>
                </div>
                <Link
                  to={`/expansion/projects?highlight=${linkedProject.id}`}
                  className="px-3 py-1.5 font-medium text-[#102440] border border-slate-300 rounded-lg bg-white hover:bg-slate-50 shrink-0"
                >
                  {tr('View Project', 'Voir le projet')}
                </Link>
              </div>
            )}
            {/* Step Progress Indicator */}
            <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-200">
              <div className="flex flex-wrap items-center gap-4 text-xs">
                <button
                  type="button"
                  onClick={() => setStep(0)}
                  className={`inline-flex items-center gap-2 font-medium ${step === 0 ? 'text-[#10233F] font-semibold' : isCompanyIdentityVerified ? 'text-emerald-700' : 'text-slate-500'}`}
                >
                  <span className={`w-6 h-6 rounded-full inline-flex items-center justify-center text-[11px] ${step === 0 ? 'bg-[#10233F] text-white' : isCompanyIdentityVerified ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-100 text-slate-600'}`}>
                    1
                  </span>
                  <span>{tr('Company Verification', 'Vérification société')}</span>
                </button>
                <span className="text-slate-300">/</span>
                <button
                  type="button"
                  disabled={!isCompanyIdentityVerified}
                  onClick={() => isCompanyIdentityVerified && setStep(1)}
                  className={`inline-flex items-center gap-2 font-medium disabled:opacity-50 ${step === 1 ? 'text-[#10233F] font-semibold' : 'text-slate-500'}`}
                >
                  <span className={`w-6 h-6 rounded-full inline-flex items-center justify-center text-[11px] ${step === 1 ? 'bg-[#10233F] text-white' : 'bg-slate-100 text-slate-600'}`}>
                    2
                  </span>
                  <span>{tr('Submission Channel', 'Canal d’envoi')}</span>
                </button>
                <span className="text-slate-300">/</span>
                <button
                  type="button"
                  disabled={!isCompanyIdentityVerified}
                  onClick={() => isCompanyIdentityVerified && setStep(2)}
                  className={`inline-flex items-center gap-2 font-medium disabled:opacity-50 ${step === 2 ? 'text-[#10233F] font-semibold' : 'text-slate-500'}`}
                >
                  <span className={`w-6 h-6 rounded-full inline-flex items-center justify-center text-[11px] ${step === 2 ? 'bg-[#10233F] text-white' : 'bg-slate-100 text-slate-600'}`}>
                    3
                  </span>
                  <span>{tr('Financing Details', 'Détails du besoin')}</span>
                </button>
              </div>
              {isCompanyIdentityVerified && step !== 0 && (
                <button
                  type="button"
                  onClick={() => setStep(0)}
                  className="text-xs font-medium text-emerald-700 hover:underline inline-flex items-center gap-1"
                >
                  <ShieldCheck className="w-3.5 h-3.5" />
                  <span>
                    {tr('Identity Verified', 'Identité vérifiée')} ({company?.registrationIdentifier}) · {tr('Edit', 'Modifier')}
                  </span>
                </button>
              )}
            </div>

            {/* STEP 0: OFFICIAL COMPANY IDENTITY & ELIGIBILITY VERIFICATION */}
            {step === 0 && (
              <form onSubmit={handleVerifyCompanyIdentity} className="space-y-5">
                <div className="p-4 rounded-xl bg-[#F6F8FB] border border-slate-200 flex items-start gap-3">
                  <ShieldCheck className="w-5 h-5 text-[#10233F] shrink-0 mt-0.5" />
                  <div className="text-xs text-slate-700 space-y-1">
                    <div className="font-semibold text-[#10233F]">
                      {tr(
                        'Company Identity & Eligibility Verification (DEMO Architecture)',
                        'Vérification d’identité et d’éligibilité de l’entreprise (Architecture DÉMO)'
                      )}
                    </div>
                    <p>
                      {tr(
                        'Account creation required email confirmation only. Before sending a financing application to banks or lenders, confirm your official corporate registration details.',
                        'La création de compte n’a requis que la confirmation de l’e-mail. Avant d’envoyer une demande de financement aux banques ou prêteurs, confirmez vos coordonnées d’immatriculation officielles.'
                      )}
                      {selectedVerifyCountry.code === 'CH'
                        ? tr(
                            ' Swiss companies route to the Zefix / UID integration adapter (simulated DEMO mode active).',
                            ' Les entreprises suisses sont routées vers l’adaptateur Zefix / IDE (mode DÉMO simulé actif).'
                          )
                        : selectedVerifyCountry.code === 'TN'
                        ? tr(
                            ' Tunisian companies route to the RNE commercial registry adapter (simulated DEMO mode active).',
                            ' Les entreprises tunisiennes sont routées vers l’adaptateur RNE (mode DÉMO simulé actif).'
                          )
                        : tr(
                            ` Routing via commercial registry adapter for ${selectedVerifyCountry.name} (simulated DEMO mode active).`,
                            ` Routage via l’adaptateur du registre du commerce pour ${selectedVerifyCountry.name} (mode DÉMO simulé actif).`
                          )}
                    </p>
                  </div>
                </div>

                {verificationFeedback && verificationFeedback.outcome !== 'verified' && (
                  <div className="p-4 rounded-xl border border-amber-200 bg-[#F6EFE2] flex items-start gap-3 text-xs text-amber-950">
                    <AlertTriangle className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
                    <div>
                      <div className="font-semibold">{verificationFeedback.outcome.replace(/_/g, ' ').toUpperCase()} ({verificationFeedback.registrySource})</div>
                      <p className="mt-0.5">{verificationFeedback.message}</p>
                    </div>
                  </div>
                )}

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      {tr('Country / Jurisdiction *', 'Pays / Juridiction *')}
                    </label>
                    <select
                      value={verifyCountryCode}
                      onChange={(e) => setVerifyCountryCode(e.target.value)}
                      className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-lg bg-white"
                    >
                      {WORLD_COUNTRIES.map((c) => (
                        <option key={c.code} value={c.code}>
                          {c.name} ({c.code}) — {c.defaultCurrency}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      {selectedVerifyCountry.registrationIdLabel} *
                    </label>
                    <input
                      type="text"
                      required
                      value={verifyRegNumber}
                      onChange={(e) => setVerifyRegNumber(e.target.value)}
                      placeholder={
                        selectedVerifyCountry.code === 'CH'
                          ? 'CHE-104.882.910'
                          : selectedVerifyCountry.code === 'TN'
                          ? '1284920A / B0948122021'
                          : tr('Official registration ID', 'Numéro d’immatriculation officiel')
                      }
                      className="w-full px-3.5 py-2.5 text-sm font-mono border border-slate-200 rounded-lg"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div className="md:col-span-2">
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      {tr('Official Legal Company Name *', 'Raison sociale officielle *')}
                    </label>
                    <input
                      type="text"
                      required
                      value={verifyLegalName}
                      onChange={(e) => setVerifyLegalName(e.target.value)}
                      className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-lg"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      {tr('Legal Form *', 'Forme juridique *')}
                    </label>
                    <input
                      type="text"
                      required
                      value={verifyLegalForm}
                      onChange={(e) => setVerifyLegalForm(e.target.value)}
                      placeholder="SA / AG / SARL / SAS / LLC"
                      className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-lg"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    {tr('Registered Company Address *', 'Adresse du siège social *')}
                  </label>
                  <input
                    type="text"
                    required
                    value={verifyAddress}
                    onChange={(e) => setVerifyAddress(e.target.value)}
                    placeholder={tr('Street, postal code, city', 'Rue, code postal, ville')}
                    className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-lg"
                  />
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      {tr('Legal Representative Name *', 'Nom du représentant légal *')}
                    </label>
                    <input
                      type="text"
                      required
                      value={verifyRepName}
                      onChange={(e) => setVerifyRepName(e.target.value)}
                      className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-lg"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      {tr('Position / Title *', 'Fonction / Titre *')}
                    </label>
                    <input
                      type="text"
                      required
                      value={verifyRepTitle}
                      onChange={(e) => setVerifyRepTitle(e.target.value)}
                      className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-lg"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      {tr('Direct Phone', 'Téléphone direct')}
                    </label>
                    <input
                      type="text"
                      value={verifyRepPhone}
                      onChange={(e) => setVerifyRepPhone(e.target.value)}
                      placeholder="+41 44 000 00 00"
                      className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-lg"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="p-4 rounded-xl bg-[#F6F8FB] border border-slate-200 space-y-2">
                    <label className="block text-xs font-medium text-[#10233F]">
                      {tr('Official Company Document (Commercial Extract / ID)', 'Document officiel (Extrait Kbis / Registre / ID)')}
                    </label>
                    <input
                      type="file"
                      accept=".pdf,.png,.jpg,.jpeg"
                      onChange={(e) => setVerifyDocFile(e.target.files?.[0] ?? null)}
                      className="text-xs text-slate-600 w-full"
                    />
                    <p className="text-[11px] text-slate-500">
                      {tr(
                        'Stored securely in Document Vault and shared only with your consent.',
                        'Conservé en sécurité dans le coffre-fort et partagé uniquement avec votre consentement.'
                      )}
                    </p>
                  </div>

                  <div className="p-4 rounded-xl bg-[#F6F8FB] border border-slate-200 space-y-2">
                    <label className="block text-xs font-medium text-[#10233F]">
                      {tr('Simulated Registry Check Result (DEMO Mode)', 'Résultat simulé du registre (Mode DÉMO)')}
                    </label>
                    <select
                      value={simulatedScenario}
                      onChange={(e) => setSimulatedScenario(e.target.value as 'verified' | 'mismatch' | 'pending_review' | 'unavailable')}
                      className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg bg-white"
                    >
                      <option value="verified">
                        {tr(
                          `Verified Match (Simulated ${selectedVerifyCountry.code === 'CH' ? 'Zefix / UID' : selectedVerifyCountry.code === 'TN' ? 'RNE' : 'Registry'} Match)`,
                          `Correspondance vérifiée (Simulation ${selectedVerifyCountry.code === 'CH' ? 'Zefix / IDE' : selectedVerifyCountry.code === 'TN' ? 'RNE' : 'Registre'})`
                        )}
                      </option>
                      <option value="mismatch">{tr('Name / Number Mismatch (Simulated)', 'Écart nom / numéro (Simulation)')}</option>
                      <option value="pending_review">{tr('Pending Manual Verification (Simulated)', 'Vérification manuelle en attente (Simulation)')}</option>
                      <option value="unavailable">{tr('External Registry API Unavailable (DEMO Fallback)', 'API registre indisponible (Repli DÉMO)')}</option>
                    </select>
                  </div>
                </div>

                <div className="pt-3 border-t border-slate-200 flex items-center justify-between gap-3">
                  {isCompanyIdentityVerified ? (
                    <button
                      type="button"
                      onClick={() => setStep(1)}
                      className="text-xs font-medium text-slate-600 hover:underline"
                    >
                      {tr('Skip to submission channel', 'Passer au canal d’envoi')}
                    </button>
                  ) : (
                    <span className="text-xs text-slate-500 flex items-center gap-1.5">
                      <FileText className="w-3.5 h-3.5" />
                      {tr('Required prior to submitting financing applications', 'Requis avant de soumettre une demande de financement')}
                    </span>
                  )}
                  <button
                    type="submit"
                    disabled={verifyingIdentity}
                    className="inline-flex items-center gap-2 px-6 py-2.5 text-sm font-medium text-white bg-[#10233F] rounded-lg hover:bg-[#183256] disabled:opacity-50"
                  >
                    <ShieldCheck className="w-4 h-4" />
                    <span>
                      {verifyingIdentity
                        ? tr('Verifying (DEMO)...', 'Vérification (DÉMO)...')
                        : tr('Verify Company Identity (DEMO) & Continue', 'Vérifier l’identité (DÉMO) et continuer')}
                    </span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              </form>
            )}

            {step === 1 && (
              <div className="space-y-6">
                <div className="flex items-center gap-3">
                  <span className="w-8 h-8 rounded-full bg-[#10233F] text-white font-semibold text-sm inline-flex items-center justify-center shrink-0">
                    2
                  </span>
                  <div>
                    <h2 className="font-display text-xl font-bold text-[#10233F]">
                      {tr('Choose Submission Channel', 'Choisir le canal d’envoi')}
                    </h2>
                    <p className="text-sm text-slate-600">
                      {tr(
                        'Every institution evaluates your file independently and confidentially.',
                        'Chaque établissement évalue votre dossier de manière indépendante et confidentielle.'
                      )}
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                  <button
                    type="button"
                    onClick={() => setSharingMode('one_bank')}
                    className={`text-left rounded-xl border-2 p-5 transition-colors flex flex-col justify-between gap-4 ${
                      sharingMode === 'one_bank'
                        ? 'border-[#10233F] bg-[#F6F8FB]'
                        : 'border-slate-200 bg-white hover:border-slate-300'
                    }`}
                  >
                    <div>
                      <Landmark className="w-6 h-6 text-[#10233F]" />
                      <div className="mt-3 text-base font-semibold text-[#10233F]">
                        {tr('Option A · One Bank', 'Option A · Une seule banque')}
                      </div>
                      <p className="mt-1 text-xs text-slate-600">
                        {tr(
                          'Direct confidential submission to a single selected bank or financial partner.',
                          'Soumission confidentielle directe à une seule banque ou partenaire financier sélectionné.'
                        )}
                      </p>
                    </div>
                    <div className="h-24 rounded-lg overflow-hidden">
                      <ArchitecturalImage src={PLATFORM_IMAGES.bankFacade} alt={tr('Single bank', 'Banque unique')} className="w-full h-full object-cover" />
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => setSharingMode('selected_institutions')}
                    className={`text-left rounded-xl border-2 p-5 transition-colors flex flex-col justify-between gap-4 ${
                      sharingMode === 'selected_institutions'
                        ? 'border-[#10233F] bg-[#F6F8FB]'
                        : 'border-slate-200 bg-white hover:border-slate-300'
                    }`}
                  >
                    <div>
                      <Building2 className="w-6 h-6 text-[#10233F]" />
                      <div className="mt-3 text-base font-semibold text-[#10233F]">
                        {tr('Option B · Multiple Banks', 'Option B · Plusieurs banques')}
                      </div>
                      <p className="mt-1 text-xs text-slate-600">
                        {tr(
                          'Submit once, track each bank separately, and compare isolated offers.',
                          'Soumettez une seule fois, suivez chaque banque séparément et comparez les offres.'
                        )}
                      </p>
                    </div>
                    <div className="h-24 rounded-lg overflow-hidden">
                      <ArchitecturalImage src={PLATFORM_IMAGES.heroTower} alt={tr('Multiple banks', 'Plusieurs banques')} className="w-full h-full object-cover" />
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => setSharingMode('eligible_marketplace')}
                    className={`relative text-left rounded-xl border-2 p-5 transition-colors flex flex-col justify-between gap-4 ${
                      sharingMode === 'eligible_marketplace'
                        ? 'border-[#10233F] bg-[#F6F8FB]'
                        : 'border-slate-200 bg-white hover:border-slate-300'
                    }`}
                  >
                    <div>
                      <Globe className="w-6 h-6 text-[#10233F]" />
                      <div className="mt-3 text-base font-semibold text-[#10233F]">
                        {tr('Option C · Open Marketplace', 'Option C · Place de marché')}
                      </div>
                      <p className="mt-1 text-xs text-slate-600">
                        {tr(
                          'Publish an anonymized summary; approve each institution’s access request explicitly.',
                          'Publiez un résumé anonymisé et approuvez explicitement chaque demande d’accès.'
                        )}
                      </p>
                    </div>
                    <div className="h-24 rounded-lg overflow-hidden">
                      <ArchitecturalImage src={PLATFORM_IMAGES.companyCampus} alt={tr('Open marketplace', 'Place de marché')} className="w-full h-full object-cover" />
                    </div>
                  </button>
                </div>

                {sharingMode !== 'eligible_marketplace' && (
                  <div className="p-4 rounded-xl bg-[#F6F8FB] border border-slate-200 space-y-3">
                    <div className="text-xs font-semibold text-[#10233F]">
                      {sharingMode === 'one_bank'
                        ? tr('Select 1 participating institution', 'Sélectionner 1 établissement participant')
                        : tr('Select participating banks / leasing / PE institutions', 'Sélectionner les banques, sociétés de leasing ou investisseurs')}
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                      {externalOrgs.map((org) => {
                        const checked = selectedTargetOrgIds.includes(org.id);
                        const orgActiveProducts = (workspace?.products ?? []).filter(
                          (p) => p.lenderOrgId === org.id && p.active !== false
                        );
                        const matchingOrgProds = orgActiveProducts.filter((p) => {
                          const typeMatch = selectedTaxonomy
                            ? doesProductMatchTaxonomy(p, selectedTaxonomy.id)
                            : p.financingType === financingType;
                          const countryMatch =
                            !company?.jurisdictionCode ||
                            p.eligibleCountries.length === 0 ||
                            doesCountryMatchEligibility(p.eligibleCountries, company.jurisdictionCode);
                          return typeMatch && countryMatch;
                        });
                        return (
                          <button
                            key={org.id}
                            type="button"
                            onClick={() =>
                              sharingMode === 'one_bank' ? handleSelectSingleBank(org.id) : handleToggleMultiBank(org.id)
                            }
                            className={`flex items-start justify-between gap-2 px-3.5 py-2.5 rounded-lg border text-xs text-left ${
                              checked
                                ? 'border-[#10233F] bg-white text-[#10233F] font-semibold'
                                : 'border-slate-200 bg-white text-slate-600'
                            }`}
                          >
                            <div className="space-y-0.5 min-w-0">
                              <div className="truncate">{org.name}</div>
                              <div className="text-[11px] font-normal text-slate-500">
                                {org.institutionType
                                  ? lang === 'fr'
                                    ? INSTITUTION_TYPE_LABELS_FR[org.institutionType] ?? INSTITUTION_TYPE_LABELS[org.institutionType]
                                    : INSTITUTION_TYPE_LABELS[org.institutionType]
                                  : org.accountType}{' '}
                                · {org.primaryCurrency}
                              </div>
                              {matchingOrgProds.length > 0 ? (
                                <div className="text-[10px] font-medium text-emerald-800 truncate">
                                  ✓ {matchingOrgProds[0].name}
                                  {matchingOrgProds.length > 1 ? ` (+${matchingOrgProds.length - 1})` : ''}
                                </div>
                              ) : orgActiveProducts.length > 0 ? (
                                <div className="text-[10px] font-normal text-slate-400">
                                  {orgActiveProducts.length} {tr('configured product(s)', 'produit(s) configuré(s)')}
                                </div>
                              ) : null}
                            </div>
                            {checked && <Check className="w-4 h-4 text-[#10233F] shrink-0 mt-0.5" />}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                <div className="flex justify-between">
                  <button
                    type="button"
                    onClick={() => setStep(0)}
                    className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-slate-700 border border-slate-200 rounded-lg hover:bg-slate-50"
                  >
                    <ArrowLeft className="w-3.5 h-3.5" />
                    <span>{tr('Review Identity', 'Revoir l’identité')}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setStep(2)}
                    className="inline-flex items-center gap-2 px-6 py-2.5 text-sm font-medium text-white bg-[#10233F] rounded-lg hover:bg-[#183256]"
                  >
                    <span>{tr('Continue', 'Continuer')}</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            )}

            {step === 2 && (
              <div className="space-y-6">
                <div className="flex items-center gap-3">
                  <span className="w-8 h-8 rounded-full bg-[#10233F] text-white font-semibold text-sm inline-flex items-center justify-center shrink-0">
                    3
                  </span>
                  <div>
                    <h2 className="font-display text-xl font-bold text-[#10233F]">
                      {tr('Financing Details & Adapted Checklist', 'Détails du besoin & liste adaptée')}
                    </h2>
                    <p className="text-sm text-slate-600">
                      {tr(
                        'Document requirements adapt automatically based on credit type and company size.',
                        'Les pièces requises s’adaptent automatiquement selon le type de crédit et la taille de l’entreprise.'
                      )}
                    </p>
                  </div>
                </div>

                {!hasCurrency && (
                  <CurrencyRequiredBanner
                    message={tr(
                      'Please select a currency to start entering your financing request amount and budget.',
                      'Sélectionnez une devise pour saisir le montant et le budget de votre demande de financement.'
                    )}
                  />
                )}

                {pendingCurrencySwitch !== null && (
                  <CurrencySwitchConfirmPanel
                    fromCurrency={currency}
                    toCurrency={pendingCurrencySwitch}
                    onClearAndSwitch={() => {
                      setAmount('');
                      setOwnFunds('');
                      setProjectTotalCost('');
                      setAssetPrice('');
                      setTotalReceivablesSubmitted('');
                      setCurrency(pendingCurrencySwitch);
                      setPendingCurrencySwitch(null);
                    }}
                    onConfirmKeepNominal={() => {
                      setCurrency(pendingCurrencySwitch);
                      setPendingCurrencySwitch(null);
                    }}
                    onCancel={() => setPendingCurrencySwitch(null)}
                  />
                )}

                {hasCurrency &&
                  latestCompanyFy &&
                  isValidCurrencyCode(latestCompanyFy.currency) &&
                  latestCompanyFy.currency !== currency && (
                    <div className="p-4 rounded-xl border border-amber-200 bg-[#F6EFE2] text-xs text-[#10233F]">
                      <strong>{tr('Multi-Currency Notice:', 'Note multidevise :')}</strong>{' '}
                      {tr(
                        `Your latest financial statements (${latestCompanyFy.label}) are recorded in ${latestCompanyFy.currency}, while this financing request is denominated in ${currency}. Both currencies are stored explicitly without automatic FX conversion.`,
                        `Vos derniers états financiers (${latestCompanyFy.label}) sont enregistrés en ${latestCompanyFy.currency}, tandis que cette demande est libellée en ${currency}. Les deux devises sont conservées séparément sans conversion automatique.`
                      )}
                    </div>
                  )}

                <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                  <div className="lg:col-span-7 space-y-4">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <CurrencySelector
                          id="request-currency"
                          label={tr('Select your currency *', 'Sélectionnez votre devise *')}
                          value={currency}
                          currencies={ALL_PLATFORM_CURRENCIES}
                          onChange={handleRequestCurrencyChange}
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-[#102440] mb-1.5">
                          {tr('Amount required', 'Montant souhaité')} {hasCurrency ? `(${currency})` : ''} *
                        </label>
                        <input
                          type="number"
                          min={0}
                          disabled={!hasCurrency}
                          value={amount}
                          placeholder={
                            hasCurrency
                              ? tr(`Amount in ${currency}`, `Montant en ${currency}`)
                              : tr('Select currency first', 'Choisir la devise d’abord')
                          }
                          onChange={(e) => {
                            const raw = e.target.value;
                            setAmount(raw);
                            const val = Number(raw) || 0;
                            setProjectTotalCost(raw === '' ? '' : String(val + numericOwnFunds));
                          }}
                          className="w-full px-3.5 py-2 text-sm font-mono tabular-nums border border-slate-200 rounded-lg disabled:bg-slate-100 disabled:text-slate-500"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-xs font-medium text-slate-700 mb-1">
                          {tr('Credit / Financing Type', 'Type de crédit / financement')}
                        </label>
                        <select
                          value={financingType}
                          onChange={(e) => setFinancingType(e.target.value as FinancingType)}
                          className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-lg bg-white"
                        >
                          <option value="equipment_finance">{tr('Equipment purchase / Leasing', 'Acquisition d’équipement / Crédit-bail')}</option>
                          <option value="leasing">{tr('Leasing facility', 'Crédit-bail / Location financière')}</option>
                          <option value="debt_loan">{tr('Working capital / Investment loan', 'BFR / Prêt d’investissement')}</option>
                          <option value="credit_line">{tr('Revolving credit line / Trade finance', 'Ligne de crédit / Commerce international')}</option>
                          <option value="invoice_finance">{tr('Invoice finance', 'Financement de factures')}</option>
                          <option value="factoring">{tr('Factoring', 'Affacturage')}</option>
                          <option value="real_estate">{tr('Real estate / Property finance', 'Immobilier professionnel')}</option>
                          <option value="revenue_based">{tr('Revenue-based financing', 'Financement basé sur le chiffre d’affaires')}</option>
                          <option value="equity">{tr('Equity / Quasi-equity', 'Fonds propres / Quasi-fonds propres')}</option>
                        </select>
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-slate-700 mb-1">
                          {tr('Desired duration', 'Durée souhaitée')}
                        </label>
                        <select
                          value={desiredTermMonths}
                          onChange={(e) => setDesiredTermMonths(Number(e.target.value))}
                          className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-lg bg-white"
                        >
                          <option value={12}>{tr('1 year (12 months)', '1 an (12 mois)')}</option>
                          <option value={24}>{tr('2 years (24 months)', '2 ans (24 mois)')}</option>
                          <option value={36}>{tr('3 years (36 months)', '3 ans (36 mois)')}</option>
                          <option value={48}>{tr('4 years (48 months)', '4 ans (48 mois)')}</option>
                          <option value={60}>{tr('5 years (60 months)', '5 ans (60 mois)')}</option>
                          <option value={84}>{tr('7 years (84 months)', '7 ans (84 mois)')}</option>
                        </select>
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1">
                        {tr('Purpose *', 'Objet du financement *')}
                      </label>
                      <input
                        type="text"
                        value={purpose}
                        onChange={(e) => setPurpose(e.target.value)}
                        className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-lg"
                      />
                    </div>

                    {financingType === 'equipment_finance' && (
                      <div className="p-4 rounded-xl bg-[#F6F8FB] border border-slate-200 space-y-3 text-xs">
                        <div className="font-semibold text-[#10233F]">
                          {tr('Asset & Leasing Details', 'Détails de l’actif et du crédit-bail')}
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                          <input
                            type="text"
                            value={assetCategory}
                            onChange={(e) => setAssetCategory(e.target.value)}
                            placeholder={tr('Asset description', 'Description de l’équipement')}
                            className="px-2.5 py-1.5 border border-slate-200 rounded-lg bg-white"
                          />
                          <input
                            type="number"
                            disabled={!hasCurrency}
                            value={assetPrice}
                            onChange={(e) => setAssetPrice(e.target.value)}
                            placeholder={
                              hasCurrency
                                ? tr(`Asset price (${currency})`, `Prix de l’actif (${currency})`)
                                : tr('Select currency', 'Choisir devise')
                            }
                            className="px-2.5 py-1.5 font-mono border border-slate-200 rounded-lg bg-white disabled:bg-slate-100"
                          />
                          <select
                            value={secondHandLiquidity}
                            onChange={(e) => setSecondHandLiquidity(e.target.value as 'high' | 'medium' | 'low')}
                            className="px-2.5 py-1.5 border border-slate-200 rounded-lg bg-white"
                          >
                            <option value="high">{tr('High resale liquidity', 'Liquidité élevée à la revente')}</option>
                            <option value="medium">{tr('Medium resale liquidity', 'Liquidité moyenne à la revente')}</option>
                            <option value="low">{tr('Low / specialized asset', 'Actif spécialisé / liquidité faible')}</option>
                          </select>
                        </div>
                      </div>
                    )}

                    {financingType === 'invoice_finance' && (
                      <div className="p-4 rounded-xl bg-[#F6F8FB] border border-slate-200 space-y-3 text-xs">
                        <div className="font-semibold text-[#10233F]">
                          {tr('Receivables Pool Details', 'Détails du portefeuille de créances')}
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                          <div>
                            <label className="block text-slate-500 mb-0.5">
                              {tr('Receivables Pool', 'Portefeuille de créances')} {hasCurrency ? `(${currency})` : ''}
                            </label>
                            <input
                              type="number"
                              disabled={!hasCurrency}
                              value={totalReceivablesSubmitted}
                              onChange={(e) => setTotalReceivablesSubmitted(e.target.value)}
                              placeholder={hasCurrency ? currency : tr('Select currency', 'Choisir devise')}
                              className="w-full px-2.5 py-1.5 font-mono border border-slate-200 rounded-lg bg-white disabled:bg-slate-100"
                            />
                          </div>
                          <div>
                            <label className="block text-slate-500 mb-0.5">
                              {tr('Debtor Count', 'Nombre de débiteurs')}
                            </label>
                            <input
                              type="number"
                              value={numberOfDebtors}
                              onChange={(e) => setNumberOfDebtors(Number(e.target.value))}
                              className="w-full px-2.5 py-1.5 font-mono border border-slate-200 rounded-lg bg-white"
                            />
                          </div>
                          <div>
                            <label className="block text-slate-500 mb-0.5">
                              {tr('Top Debtor Conc. (%)', 'Conc. 1er débiteur (%)')}
                            </label>
                            <input
                              type="number"
                              value={topDebtorConcentrationPct}
                              onChange={(e) => setTopDebtorConcentrationPct(Number(e.target.value))}
                              className="w-full px-2.5 py-1.5 font-mono border border-slate-200 rounded-lg bg-white"
                            />
                          </div>
                        </div>
                      </div>
                    )}

                    <button
                      type="button"
                      onClick={() => setShowAdvanced((v) => !v)}
                      className="text-xs font-medium text-[#10233F] underline"
                    >
                      {showAdvanced
                        ? tr('Hide project cost, collateral & document fields', 'Masquer coût du projet, garanties et pièce')
                        : tr('+ Edit project cost, collateral, target date & document', '+ Préciser coût total, garanties, date cible et document')}
                    </button>

                    {showAdvanced && (
                      <div className="p-4 rounded-xl bg-[#F6F8FB] border border-slate-200 space-y-3">
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                          <div>
                            <label className="block text-xs font-medium text-slate-700 mb-1">
                              {tr('Total Project Cost', 'Coût total du projet')} {hasCurrency ? `(${currency})` : ''}
                            </label>
                            <input
                              type="number"
                              min={0}
                              disabled={!hasCurrency}
                              value={projectTotalCost}
                              onChange={(e) => setProjectTotalCost(e.target.value)}
                              className="w-full px-3 py-2 text-xs font-mono border border-slate-200 rounded-lg bg-white disabled:bg-slate-100"
                            />
                          </div>
                          <div>
                            <label className="block text-xs font-medium text-slate-700 mb-1">
                              {tr('Own Contribution', 'Apport personnel')} {hasCurrency ? `(${currency})` : ''}
                            </label>
                            <input
                              type="number"
                              min={0}
                              disabled={!hasCurrency}
                              value={ownFunds}
                              onChange={(e) => {
                                const raw = e.target.value;
                                setOwnFunds(raw);
                                const own = Number(raw) || 0;
                                setProjectTotalCost(String(numericAmount + own));
                              }}
                              className="w-full px-3 py-2 text-xs font-mono border border-slate-200 rounded-lg bg-white disabled:bg-slate-100"
                            />
                          </div>
                          <div>
                            <label className="block text-xs font-medium text-slate-700 mb-1">
                              {tr('Target Closing Date', 'Date de clôture souhaitée')}
                            </label>
                            <input
                              type="date"
                              value={targetDate}
                              onChange={(e) => setTargetDate(e.target.value)}
                              className="w-full px-3 py-2 text-xs font-mono border border-slate-200 rounded-lg bg-white"
                            />
                          </div>
                        </div>

                        <div>
                          <label className="block text-xs font-medium text-slate-700 mb-1">
                            {tr('Collateral / Security Proposed', 'Sûretés / garanties proposées')}
                          </label>
                          <input
                            type="text"
                            value={collateralInfo}
                            onChange={(e) => setCollateralInfo(e.target.value)}
                            className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg bg-white"
                          />
                        </div>

                        <div>
                          <label className="block text-xs font-medium text-slate-700 mb-1">
                            {tr('Upload New Financial Statement (PDF, XLSX, CSV)', 'Déposer un nouvel état financier (PDF, XLSX, CSV)')}
                          </label>
                          <input
                            type="file"
                            accept=".pdf,.xls,.xlsx,.csv,.png,.jpg,.jpeg"
                            onChange={(e) => setAttachFile(e.target.files?.[0] ?? null)}
                            className="text-xs text-slate-600"
                          />
                        </div>
                      </div>
                    )}

                    {/* Connected Workspace Context: Diagnostic + Business Plan + Collateral Register */}
                    <div className="p-4 rounded-xl bg-[#F6F8FB] border border-slate-200 space-y-4 text-xs">
                      <div className="font-semibold text-[#10233F]">
                        {tr('Connect your workspace data (optional)', 'Connecter vos données existantes (optionnel)')}
                      </div>

                      {/* 1. Use my latest diagnostic */}
                      {latestCompanyFy && latestCompanySummary ? (
                        <div className="p-3 rounded-lg bg-white border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                          <div className="space-y-0.5">
                            <div className="font-semibold text-[#10233F] inline-flex items-center gap-1.5">
                              <Activity className="w-3.5 h-3.5 text-[#9C7A3E]" />
                              <span>
                                {tr('Use my latest diagnostic', 'Utiliser mon dernier diagnostic')} ({latestCompanyFy.label} · {latestCompanyFy.currency})
                              </span>
                            </div>
                            <div className="text-[11px] text-slate-600">
                              {tr('Revenue:', 'CA :')}{' '}
                              {latestCompanyFy.revenue !== null
                                ? formatMoney(latestCompanyFy.revenue, latestCompanyFy.currency, activeUser?.preferredLocale)
                                : '—'}{' '}
                              · EBITDA:{' '}
                              {latestCompanySummary.ebitda !== null
                                ? formatMoney(latestCompanySummary.ebitda, latestCompanyFy.currency, activeUser?.preferredLocale)
                                : '—'}
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={() => {
                              const next = !useLatestDiagnosticFlag;
                              setUseLatestDiagnosticFlag(next);
                              if (next && !currency && isValidCurrencyCode(latestCompanyFy.currency)) {
                                setCurrency(latestCompanyFy.currency);
                              }
                            }}
                            className={`px-3 py-1.5 rounded-lg font-semibold border shrink-0 transition-colors ${
                              useLatestDiagnosticFlag
                                ? 'bg-[#10233F] text-white border-[#10233F]'
                                : 'bg-[#FAF8F3] text-[#10233F] border-[#E4DED2] hover:border-[#10233F]'
                            }`}
                          >
                            {useLatestDiagnosticFlag
                              ? tr('Diagnostic attached ✓', 'Diagnostic joint ✓')
                              : tr('Use my latest diagnostic', 'Utiliser mon dernier diagnostic')}
                          </button>
                        </div>
                      ) : (
                        <div className="p-3 rounded-lg bg-white border border-slate-200 flex items-center justify-between gap-2">
                          <span className="text-slate-600">
                            {tr('No financial diagnostic recorded yet.', 'Aucun diagnostic financier saisi pour le moment.')}
                          </span>
                          <Link to="/business/diagnostic" className="font-semibold text-[#10233F] underline shrink-0">
                            {tr('Open Diagnostic', 'Ouvrir le diagnostic')}
                          </Link>
                        </div>
                      )}

                      {/* 2. Link Business Plan */}
                      <div className="p-3 rounded-lg bg-white border border-slate-200 space-y-2">
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-semibold text-[#10233F] inline-flex items-center gap-1.5">
                            <BookOpen className="w-3.5 h-3.5 text-[#9C7A3E]" />
                            <span>{tr('Link Business Plan', 'Associer un Business Plan')}</span>
                          </span>
                          <Link to="/business/business-plan" className="text-[11px] font-semibold text-[#10233F] underline">
                            {tr('Edit Business Plan', 'Éditer le Business Plan')}
                          </Link>
                        </div>
                        {companyBusinessPlans.length > 0 ? (
                          <select
                            value={linkedBusinessPlanId}
                            onChange={(e) => setLinkedBusinessPlanId(e.target.value)}
                            className="w-full px-3 py-2 bg-[#F6F8FB] border border-slate-200 rounded-lg text-xs text-[#10233F]"
                          >
                            <option value="">{tr('None linked', 'Aucun Business Plan associé')}</option>
                            {companyBusinessPlans.map((bp) => (
                              <option key={bp.id} value={bp.id}>
                                {bp.title} (v{bp.version} · {bp.completionPct}%)
                              </option>
                            ))}
                          </select>
                        ) : (
                          <div className="text-[11px] text-slate-500">
                            {tr(
                              'No Business Plan created yet — useful for medium/long-term loans and equity.',
                              'Aucun Business Plan créé — recommandé pour les prêts moyen/long terme et les fonds propres.'
                            )}
                          </div>
                        )}
                      </div>

                      {/* 3. Security offered — Collateral Register selector */}
                      <div className="p-3 rounded-lg bg-white border border-slate-200 space-y-2">
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-semibold text-[#10233F] inline-flex items-center gap-1.5">
                            <Landmark className="w-3.5 h-3.5 text-[#9C7A3E]" />
                            <span>{tr('Security offered (Collateral Register)', 'Sûretés proposées (Registre des sûretés)')}</span>
                          </span>
                          <Link to="/business/collateral" className="text-[11px] font-semibold text-[#10233F] underline">
                            {tr('Manage assets', 'Gérer les sûretés')}
                          </Link>
                        </div>
                        {companyCollaterals.length > 0 ? (
                          <div className="space-y-1.5 max-h-36 overflow-y-auto">
                            {companyCollaterals.map((col) => {
                              const checked = selectedCollateralIds.includes(col.id);
                              const label = col.title || col.assetType;
                              return (
                                <label
                                  key={col.id}
                                  className="flex items-center justify-between gap-2 p-2 rounded-lg border border-slate-200 hover:border-[#10233F] cursor-pointer"
                                >
                                  <span className="flex items-center gap-2 min-w-0">
                                    <input
                                      type="checkbox"
                                      checked={checked}
                                      onChange={() => {
                                        const nextIds = checked
                                          ? selectedCollateralIds.filter((id) => id !== col.id)
                                          : [...selectedCollateralIds, col.id];
                                        setSelectedCollateralIds(nextIds);
                                        const summary = companyCollaterals
                                          .filter((c) => nextIds.includes(c.id))
                                          .map((c) => `${c.title || c.assetType} (${formatMoney(c.estimatedValue, c.currency, activeUser?.preferredLocale)})`)
                                          .join('; ');
                                        if (summary) setCollateralInfo(summary);
                                      }}
                                      className="rounded border-slate-300 text-[#10233F]"
                                    />
                                    <span className="truncate font-medium text-[#10233F]">{label}</span>
                                  </span>
                                  <span className="font-mono text-[11px] text-slate-600 shrink-0">
                                    {formatMoney(col.estimatedValue, col.currency, activeUser?.preferredLocale)}
                                  </span>
                                </label>
                              );
                            })}
                          </div>
                        ) : (
                          <div className="text-[11px] text-slate-500">
                            {tr('No assets registered yet in your Collateral Register.', 'Aucun actif enregistré dans votre registre des sûretés.')}
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Shared Document Centre Picker (reuse already uploaded files) */}
                    <DocumentPickerPanel
                      title={tr('Attach Existing Files from Shared Document Centre', 'Joindre des fichiers depuis le centre documentaire')}
                      selectedDocIds={selectedVaultDocIds}
                      onChangeSelected={setSelectedVaultDocIds}
                      defaultCategory="Financial"
                      applicationId={editingId || 'GENERAL-VAULT'}
                      sharedWithOrgIds={sharingMode === 'eligible_marketplace' ? [] : selectedTargetOrgIds}
                      defaultCurrency={currency || 'EUR'}
                    />

                    {/* Optional Guarantee Interest Panel */}
                    <div className="p-4 rounded-xl bg-[#FAFAF8] border border-slate-200 space-y-3 text-xs">
                      <label className="flex items-center gap-2 font-semibold text-[#10233F] cursor-pointer">
                        <input
                          type="checkbox"
                          checked={guaranteeInterestEnabled}
                          onChange={(e) => setGuaranteeInterestEnabled(e.target.checked)}
                          className="rounded border-slate-300 text-[#10233F]"
                        />
                        <span>
                          {tr(
                            'Optional: Attach Candidate Public / Export Guarantee Interest',
                            'Optionnel : joindre un intérêt pour une garantie publique ou export'
                          )}
                        </span>
                      </label>
                      {guaranteeInterestEnabled && (
                        <div className="space-y-3 pt-1">
                          <p className="text-[11px] text-slate-600">
                            {tr(
                              'Attaches separate self-reported guarantee checklists alongside this financing request. Does not imply eligibility or alter bank credit scoring.',
                              'Joint une liste déclarative de garanties candidates à cette demande. Ne préjuge pas de l’éligibilité et ne modifie pas le scoring bancaire.'
                            )}
                          </p>
                          <div className="max-h-40 overflow-y-auto space-y-1.5 border border-slate-200 rounded-lg bg-white p-2.5">
                            {guaranteeOptions
                              .filter((p) => p.countryCode === jurisdictionCode || p.isDemo)
                              .slice(0, 12)
                              .map((prog) => {
                                const checked = selectedGuaranteeProgIds.includes(prog.id);
                                return (
                                  <label key={prog.id} className="flex items-center justify-between gap-2 py-1 cursor-pointer">
                                    <span className="flex items-center gap-2">
                                      <input
                                        type="checkbox"
                                        checked={checked}
                                        onChange={() =>
                                          setSelectedGuaranteeProgIds((prev) =>
                                            prev.includes(prog.id)
                                              ? prev.filter((id) => id !== prog.id)
                                              : [...prev, prog.id]
                                          )
                                        }
                                        className="rounded border-slate-300 text-[#10233F]"
                                      />
                                      <span className="font-medium text-[#10233F]">{prog.name}</span>
                                    </span>
                                    <span className="font-mono text-[10px] text-slate-500">
                                      {prog.isDemo ? tr('DEMO · ', 'DÉMO · ') : ''}{prog.countryCode}
                                    </span>
                                  </label>
                                );
                              })}
                          </div>
                          <label className="flex items-start gap-2 cursor-pointer text-[11px] text-slate-700">
                            <input
                              type="checkbox"
                              checked={guaranteeShareConsent}
                              onChange={(e) => setGuaranteeShareConsent(e.target.checked)}
                              className="mt-0.5 rounded border-slate-300 text-[#10233F]"
                            />
                            <span>
                              {tr(
                                'I explicitly consent to share the selected candidate guarantee checklists with my selected bank(s) for review.',
                                'Je consens explicitement à partager les listes de garanties sélectionnées avec les banques choisies pour examen.'
                              )}
                            </span>
                          </label>
                        </div>
                      )}
                    </div>

                    {/* Complementary Modules Strip (Credit Insurance / Triangular / Due Diligence) */}
                    {(financingType === 'invoice_finance' ||
                      financingType === 'factoring' ||
                      financingType === 'credit_line' ||
                      financingType === 'equity' ||
                      selectedTaxonomy?.linksToTriangularFinancing ||
                      selectedTaxonomy?.linksToAcquisitionDueDiligence) && (
                      <div className="p-4 rounded-xl bg-white border border-[#E4DED2] space-y-2.5 text-xs">
                        <div className="font-semibold text-[#10233F]">
                          {tr('Complementary modules', 'Modules complémentaires')}
                        </div>
                        <div className="flex flex-wrap gap-2">
                          {(financingType === 'invoice_finance' ||
                            financingType === 'factoring' ||
                            financingType === 'credit_line') && (
                            <Link
                              to="/guarantees/trade-protection"
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#FAF8F3] border border-[#E4DED2] text-[#10233F] hover:border-[#10233F]"
                            >
                              <ShieldAlert className="w-3.5 h-3.5 text-[#9C7A3E]" />
                              <span>{tr('Explore Credit Insurance', 'Découvrir l’assurance-crédit')}</span>
                            </Link>
                          )}
                          {(financingType === 'factoring' || selectedTaxonomy?.linksToTriangularFinancing) && (
                            <Link
                              to="/collaboration/triangular-financing"
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#FAF8F3] border border-[#E4DED2] text-[#10233F] hover:border-[#10233F]"
                            >
                              <GitBranch className="w-3.5 h-3.5 text-[#9C7A3E]" />
                              <span>{tr('Triangular Financing', 'Financement triangulaire')}</span>
                            </Link>
                          )}
                          {(financingType === 'equity' || selectedTaxonomy?.linksToAcquisitionDueDiligence) && (
                            <Link
                              to="/growth?intent=due-diligence"
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#FAF8F3] border border-[#E4DED2] text-[#10233F] hover:border-[#10233F]"
                            >
                              <Building2 className="w-3.5 h-3.5 text-[#9C7A3E]" />
                              <span>{tr('Valuation & Due Diligence', 'Valorisation & Due diligence')}</span>
                            </Link>
                          )}
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Right Visibility & Dynamic Document Checklist */}
                  <div className="lg:col-span-5 bg-[#F6F8FB] border border-slate-200 rounded-xl p-5 space-y-4">
                    <div className="text-sm font-semibold text-[#10233F]">
                      {tr('Disclosure Preview & Adapted Checklist', 'Aperçu de confidentialité & liste adaptée')}
                    </div>

                    <div className="flex rounded-lg border border-slate-200 bg-white p-0.5 text-xs">
                      <button
                        type="button"
                        onClick={() => setPreviewMode('teaser')}
                        className={`flex-1 py-1.5 rounded-md font-medium inline-flex items-center justify-center gap-1 ${
                          previewMode === 'teaser' ? 'bg-[#10233F] text-white' : 'text-slate-600'
                        }`}
                      >
                        <Eye className="w-3.5 h-3.5" />
                        <span>{tr('Public Teaser', 'Aperçu anonyme')}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setPreviewMode('confidential')}
                        className={`flex-1 py-1.5 rounded-md font-medium ${
                          previewMode === 'confidential' ? 'bg-[#10233F] text-white' : 'text-slate-600'
                        }`}
                      >
                        {tr('Full File (With Consent)', 'Dossier complet (sur accord)')}
                      </button>
                    </div>

                    {previewMode === 'teaser' ? (
                      <div className="p-3.5 rounded-lg bg-white border border-slate-200 text-xs space-y-1">
                        <div className="text-[11px] font-medium text-amber-700">
                          {tr('Visible before consent (Anonymized)', 'Visible avant accord (anonymisé)')}
                        </div>
                        <div className="font-semibold text-[#10233F]">
                          {company?.sector || tr('Corporate', 'Entreprise')} ({company?.companySize?.toUpperCase() || tr('SME', 'PME')}, {jurisdictionCode})
                        </div>
                        <div className="font-mono text-[#10233F]">
                          {hasCurrency && numericAmount > 0
                            ? `${formatMoney(Math.round(numericAmount * 0.85), currency, activeUser?.preferredLocale)} – ${formatMoney(Math.round(numericAmount * 1.15), currency, activeUser?.preferredLocale)}`
                            : tr('Select currency & amount', 'Sélectionner devise et montant')}
                        </div>
                      </div>
                    ) : (
                      <div className="p-3.5 rounded-lg bg-white border border-emerald-200 text-xs space-y-1">
                        <div className="text-[11px] font-medium text-emerald-700">
                          {tr('Shared strictly with granted institutions', 'Partagé uniquement avec les établissements autorisés')}
                        </div>
                        <div className="font-semibold text-[#10233F]">{company?.legalName || tr('Your Legal Entity', 'Votre entité juridique')}</div>
                        <div className="font-mono text-[#10233F]">
                          {tr('Ask:', 'Besoin :')}{' '}
                          {hasCurrency && numericAmount > 0
                            ? formatMoney(numericAmount, currency, activeUser?.preferredLocale)
                            : tr('Select currency & amount', 'Sélectionner devise et montant')}
                        </div>
                        <div className="text-slate-600">{purpose}</div>
                      </div>
                    )}

                    <div className="space-y-2.5">
                      <div className="flex items-center justify-between gap-2">
                        <div className="text-xs font-semibold text-[#10233F]">
                          {resolvedChecklist.rule.title}
                        </div>
                        <span className="text-[11px] font-mono text-slate-600">
                          {resolvedChecklist.counts.requiredTotal} {tr('req', 'req.')} · {resolvedChecklist.counts.optionalTotal} {tr('opt', 'opt.')}
                        </span>
                      </div>
                      <div className="space-y-2">
                        {resolvedChecklist.rows.map((row) => (
                          <div
                            key={row.item.id}
                            className="flex items-start justify-between gap-2 p-2 rounded-lg bg-white border border-slate-200/80 text-xs"
                          >
                            <div className="flex items-start gap-2 min-w-0">
                              <CheckCircle2
                                className={`w-3.5 h-3.5 shrink-0 mt-0.5 ${
                                  row.status === 'accepted' || row.status === 'uploaded'
                                    ? 'text-emerald-700'
                                    : row.status === 'expired' || (row.status === 'missing' && row.item.required)
                                    ? 'text-amber-700'
                                    : 'text-slate-400'
                                }`}
                              />
                              <div className="min-w-0">
                                <div className="text-[#10233F] font-medium leading-snug">{row.item.label}</div>
                                <div className="text-[10px] text-slate-500 mt-0.5">
                                  {translateDocCategory(row.item.category, lang)} ·{' '}
                                  {row.item.required ? tr('Required', 'Requis') : tr('Optional', 'Optionnel')}
                                  {row.matchingDocuments.length > 0
                                    ? tr(
                                        ` · ${row.matchingDocuments.length} matched in Document Centre`,
                                        ` · ${row.matchingDocuments.length} trouvé(s) dans le coffre-fort`
                                      )
                                    : ''}
                                </div>
                              </div>
                            </div>
                            <StatusText
                              label={translateCanonicalDocStatus(row.status, lang)}
                              tone={getApplicationStatusTone(row.status)}
                            />
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>

                <div className="pt-4 border-t border-slate-200 flex flex-wrap items-center justify-between gap-3">
                  <button
                    type="button"
                    onClick={() => setStep(1)}
                    className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-slate-700 border border-slate-200 rounded-lg hover:bg-slate-50"
                  >
                    <ArrowLeft className="w-3.5 h-3.5" />
                    <span>{tr('Back', 'Retour')}</span>
                  </button>
                  <div className="flex items-center gap-3">
                    <button
                      type="button"
                      disabled={submitting || !hasCurrency}
                      onClick={() => handleSubmit(true)}
                      className="px-4 py-2.5 text-xs font-medium text-[#10233F] border border-slate-300 rounded-lg hover:bg-slate-50 disabled:opacity-50"
                    >
                      {tr('Save draft', 'Enregistrer brouillon')}
                    </button>
                    <button
                      type="button"
                      disabled={submitting || !hasCurrency}
                      onClick={() => handleSubmit(false)}
                      className="inline-flex items-center gap-2 px-6 py-2.5 text-sm font-medium text-white bg-[#10233F] rounded-lg hover:bg-[#183256] disabled:opacity-50"
                    >
                      <span>{submitting ? tr('Submitting...', 'Envoi en cours...') : tr('Submit Request', 'Soumettre la demande')}</span>
                      <ArrowRight className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Existing Requests Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {applications.map((app) => {
            const offersCount = (workspace?.offers ?? []).filter((o) => o.applicationId === app.id).length;
            const partCount = (workspace?.applicationParticipations ?? []).filter((p) => p.applicationId === app.id).length;
            return (
              <div key={app.id} className="bg-white border border-slate-200 rounded-xl overflow-hidden flex flex-col justify-between">
                <div>
                  <div className="h-32 overflow-hidden">
                    <ArchitecturalImage src={PLATFORM_IMAGES.companyCampus} alt={app.purpose} className="w-full h-full object-cover" />
                  </div>
                  <div className="p-5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-mono text-slate-500">{app.id}</span>
                      <StatusText label={getStatusLabel(app.status, lang)} tone={getApplicationStatusTone(app.status)} />
                    </div>
                    <div className="mt-2 font-mono text-xl font-bold text-[#10233F] tabular-nums">
                      {formatMoney(app.amount, app.currency, activeUser?.preferredLocale)}
                    </div>
                    <div className="mt-1 text-sm font-medium text-[#10233F]">
                      {getFinancingTypeLabel(app.financingType, lang)}
                    </div>
                    <div className="mt-1 text-xs text-slate-600 line-clamp-2">{app.purpose}</div>
                  </div>
                </div>
                <div className="px-5 py-3.5 bg-[#F6F8FB] border-t border-slate-100 flex items-center justify-between text-xs gap-2">
                  <span className="text-slate-600">
                    {partCount} {tr(partCount === 1 ? 'institution' : 'institutions', partCount === 1 ? 'établissement' : 'établissements')} ·{' '}
                    {offersCount} {tr(offersCount === 1 ? 'offer' : 'offers', offersCount === 1 ? 'offre' : 'offres')}
                  </span>
                  <div className="flex items-center gap-3">
                    {app.status === 'draft' && (
                      <Link to={`/business/financing-requests?edit=${app.id}`} className="font-semibold text-[#10233F] underline">
                        {tr('Edit draft', 'Modifier brouillon')}
                      </Link>
                    )}
                    <Link to={`/business/financing-requests/${app.id}`} className="inline-flex items-center gap-1 font-semibold text-[#10233F] hover:text-[#183256]">
                      <span>{tr('Track', 'Suivre')}</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </Link>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </PortalLayout>
  );
};
