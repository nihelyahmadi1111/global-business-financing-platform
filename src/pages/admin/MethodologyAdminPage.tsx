import React, { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  AlertTriangle,
  Briefcase,
  CheckCircle2,
  Copy,
  Edit3,
  FileText,
  History,
  PauseCircle,
  PlayCircle,
  Plus,
  Save,
  Scale,
  SlidersHorizontal,
  Trash2,
} from 'lucide-react';
import { PortalLayout } from '../../components/LayoutShell.tsx';
import { DemoNoticeBanner, StatusText } from '../../components/UiPrimitives.tsx';
import {
  FINANCING_TAXONOMY_ITEMS,
  MISSING_PROVIDER_INFO_TEXT,
  PLATFORM_FINANCING_DISCLAIMER,
  getTaxonomyItemById,
} from '../../config/financingTaxonomy.ts';
import { useLanguage } from '../../context/LanguageContext.tsx';
import { useWorkspace } from '../../context/WorkspaceContext.tsx';
import { PRIORITY_12_COUNTRIES } from '../../data/countryConfig.ts';
import {
  BASELINE_DOCUMENT_RULES,
  DOCUMENT_CENTRE_CATEGORIES,
} from '../../data/documentRequirementsConfig.ts';
import { WORLD_COUNTRIES } from '../../data/worldCountries.ts';
import {
  COMPANY_SIZE_LABELS_FR,
  INSTITUTION_TYPE_LABELS_FR,
  translateDocCategory,
} from '../../i18n/portalCopy.ts';
import { COMPANY_SIZE_LABELS } from '../../services/companyClassification.ts';
import { INSTITUTION_TYPE_LABELS } from '../../services/riskEngine.ts';
import type {
  ClassificationThresholdRule,
  CompanySizeCategory,
  DocumentCentreCategory,
  DocumentRequirementRule,
  FinancingProduct,
  FinancingType,
  RiskMethodologyProfile,
} from '../../types/domain.ts';
import { ALL_PLATFORM_CURRENCIES } from '../../utils/currencies.ts';
import { FINANCING_TYPE_LABELS, formatLocalizedDateTime, getFinancingTypeLabel } from '../../utils/localization.ts';

type AdminConfigTab = 'products' | 'documents' | 'methodologies' | 'classification';

const SIZE_TIERS: CompanySizeCategory[] = ['micro', 'small', 'medium', 'large'];
const PRODUCT_CURRENCY_OPTIONS = Array.from(
  new Set([...ALL_PLATFORM_CURRENCIES.map((c) => c.code), 'PLN', 'CZK', 'DKK'])
);

export const MethodologyAdminPage: React.FC = () => {
  const { workspace, activeUser, apiRequest, toast } = useWorkspace();
  const { lang, tr } = useLanguage();
  const [searchParams, setSearchParams] = useSearchParams();
  const paramTab = searchParams.get('tab') as AdminConfigTab | null;
  const [tab, setTab] = useState<AdminConfigTab>(
    paramTab && ['products', 'documents', 'methodologies', 'classification'].includes(paramTab)
      ? paramTab
      : 'methodologies'
  );
  const [activeSize, setActiveSize] = useState<CompanySizeCategory>('small');

  useEffect(() => {
    const nextTab = searchParams.get('tab') as AdminConfigTab | null;
    if (nextTab && ['products', 'documents', 'methodologies', 'classification'].includes(nextTab)) {
      setTab(nextTab);
    } else if (!nextTab) {
      setTab('methodologies');
    }
  }, [searchParams]);

  const selectTab = (next: AdminConfigTab) => {
    setTab(next);
    const nextSp = new URLSearchParams(searchParams);
    if (next === 'methodologies') {
      nextSp.delete('tab');
    } else {
      nextSp.set('tab', next);
    }
    setSearchParams(nextSp, { replace: true });
  };

  const getInstLabel = (instType: string) =>
    lang === 'fr'
      ? ((INSTITUTION_TYPE_LABELS_FR as Record<string, string>)[instType] ??
         (INSTITUTION_TYPE_LABELS as Record<string, string>)[instType] ??
         instType)
      : ((INSTITUTION_TYPE_LABELS as Record<string, string>)[instType] ?? instType);

  const getSizeLabel = (size: CompanySizeCategory) =>
    lang === 'fr' ? (COMPANY_SIZE_LABELS_FR[size] ?? COMPANY_SIZE_LABELS[size] ?? size) : (COMPANY_SIZE_LABELS[size] ?? size);

  const getApprovalLabel = (status: string) => {
    if (lang === 'en') return status.replace(/_/g, ' ');
    const map: Record<string, string> = {
      demo_template: 'modèle démo',
      institution_approved: 'approuvé établissement',
      draft: 'brouillon',
    };
    return map[status] ?? status.replace(/_/g, ' ');
  };

  const profiles = workspace?.riskMethodologyProfiles ?? [];
  const rules = workspace?.classificationRules ?? [];
  const companies = workspace?.companies ?? [];
  const classHistory = workspace?.classificationHistory ?? [];

  const canEditMethodologies = ['operations_admin', 'institution_admin', 'risk_officer'].includes(
    workspace?.actor.role || ''
  );
  const canEditRules = workspace?.actor.role === 'operations_admin';
  const canOverrideSize = ['operations_admin', 'institution_admin', 'credit_committee', 'risk_officer'].includes(
    workspace?.actor.role || ''
  );

  const [selectedProfileId, setSelectedProfileId] = useState(profiles[0]?.id || '');
  const [draftProfile, setDraftProfile] = useState<RiskMethodologyProfile | null>(null);
  const [savingProfile, setSavingProfile] = useState(false);

  const [selectedRuleCountry, setSelectedRuleCountry] = useState(rules[0]?.countryCode || 'CH');
  const [draftRule, setDraftRule] = useState<ClassificationThresholdRule | null>(null);
  const [savingRule, setSavingRule] = useState(false);

  const [overrideCompanyId, setOverrideCompanyId] = useState(companies[0]?.id || 'comp-alpine');
  const [overrideNewSize, setOverrideNewSize] = useState<CompanySizeCategory>('small');
  const [overrideReason, setOverrideReason] = useState('');
  const [savingOverride, setSavingOverride] = useState(false);

  const docRules = workspace?.documentRequirementRules ?? BASELINE_DOCUMENT_RULES;
  const [draftDocRules, setDraftDocRules] = useState<DocumentRequirementRule[]>(() =>
    JSON.parse(JSON.stringify(docRules)) as DocumentRequirementRule[]
  );
  const [selectedDocRuleId, setSelectedDocRuleId] = useState<string>(docRules[0]?.id || '');
  const [savingDocRules, setSavingDocRules] = useState(false);

  const isAdminActor = workspace?.actor.role === 'operations_admin';
  const isLenderOrInvestorActor =
    workspace?.actor.accountType === 'lender' || workspace?.actor.accountType === 'investor';
  const canEditDocRules =
    isAdminActor ||
    workspace?.actor.accountType === 'lender' ||
    ['operations_admin', 'institution_admin', 'risk_officer', 'credit_committee'].includes(
      workspace?.actor.role || ''
    );

  // My Financing Products CRUD state
  const canManageProducts = isAdminActor || isLenderOrInvestorActor;
  const allProducts = workspace?.products ?? [];
  const institutionOrgs = useMemo(
    () =>
      (workspace?.organizations ?? []).filter(
        (o) => o.accountType === 'lender' || o.accountType === 'investor'
      ),
    [workspace?.organizations]
  );

  const [editingProductId, setEditingProductId] = useState<string | null>(null);
  const [prodOrgId, setProdOrgId] = useState<string>(workspace?.actor.organizationId || '');
  const [prodName, setProdName] = useState('');
  const [prodFinancingType, setProdFinancingType] = useState<FinancingType>('debt_loan');
  const [prodTaxonomyIds, setProdTaxonomyIds] = useState<string[]>([]);
  const [prodCountries, setProdCountries] = useState<string[]>([]);
  const [prodCurrencies, setProdCurrencies] = useState<string[]>(['CHF', 'EUR']);
  const [prodMinAmount, setProdMinAmount] = useState<string>('');
  const [prodMaxAmount, setProdMaxAmount] = useState<string>('');
  const [prodTermRange, setProdTermRange] = useState<string>('');
  const [prodSummary, setProdSummary] = useState<string>('');
  const [prodActive, setProdActive] = useState<boolean>(true);
  const [showAllTaxonomy, setShowAllTaxonomy] = useState<boolean>(false);
  const [extraCountryToAdd, setExtraCountryToAdd] = useState<string>('');
  const [savingProduct, setSavingProduct] = useState<boolean>(false);
  const [confirmDeleteProdId, setConfirmDeleteProdId] = useState<string | null>(null);

  useEffect(() => {
    if (!editingProductId && workspace?.actor.organizationId) {
      if (isAdminActor) {
        setProdOrgId((prev) => prev || institutionOrgs[0]?.id || workspace.actor.organizationId);
      } else {
        setProdOrgId(workspace.actor.organizationId);
      }
    }
  }, [editingProductId, institutionOrgs, isAdminActor, workspace?.actor.organizationId]);

  const ownProducts = useMemo(() => {
    if (isAdminActor) return allProducts;
    return allProducts.filter((p) => p.lenderOrgId === workspace?.actor.organizationId);
  }, [allProducts, isAdminActor, workspace?.actor.organizationId]);

  const otherMarketplaceProducts = useMemo(() => {
    if (isAdminActor) return [];
    return allProducts.filter(
      (p) => p.lenderOrgId !== workspace?.actor.organizationId && p.active !== false
    );
  }, [allProducts, isAdminActor, workspace?.actor.organizationId]);

  const matchingTaxonomyItems = useMemo(() => {
    if (showAllTaxonomy) return FINANCING_TAXONOMY_ITEMS;
    return FINANCING_TAXONOMY_ITEMS.filter((item) => item.mappedFinancingType === prodFinancingType);
  }, [prodFinancingType, showAllTaxonomy]);

  const resetProductForm = () => {
    setEditingProductId(null);
    setProdOrgId(
      isAdminActor
        ? institutionOrgs[0]?.id || workspace?.actor.organizationId || ''
        : workspace?.actor.organizationId || ''
    );
    setProdName('');
    setProdFinancingType('debt_loan');
    setProdTaxonomyIds([]);
    setProdCountries([]);
    setProdCurrencies(['CHF', 'EUR']);
    setProdMinAmount('');
    setProdMaxAmount('');
    setProdTermRange('');
    setProdSummary('');
    setProdActive(true);
    setShowAllTaxonomy(false);
    setExtraCountryToAdd('');
  };

  const loadProductIntoForm = (prod: FinancingProduct) => {
    setEditingProductId(prod.id);
    setProdOrgId(prod.lenderOrgId);
    setProdName(prod.name);
    setProdFinancingType(prod.financingType);
    setProdTaxonomyIds(prod.eligibleTaxonomyIds ?? []);
    setProdCountries(prod.eligibleCountries);
    setProdCurrencies(prod.currencies);
    setProdMinAmount(prod.minAmount > 0 ? String(prod.minAmount) : '');
    setProdMaxAmount(prod.maxAmount > 0 ? String(prod.maxAmount) : '');
    setProdTermRange(prod.indicativeTermRange ?? '');
    setProdSummary(prod.summary ?? '');
    setProdActive(prod.active !== false);
    setShowAllTaxonomy(
      Boolean(
        prod.eligibleTaxonomyIds?.some(
          (tid) => getTaxonomyItemById(tid)?.mappedFinancingType !== prod.financingType
        )
      )
    );
  };

  const toggleProdCountry = (code: string) => {
    if (code === 'ALL') {
      setProdCountries((prev) => (prev.includes('ALL') ? [] : ['ALL']));
      return;
    }
    setProdCountries((prev) => {
      const withoutAll = prev.filter((c) => c !== 'ALL');
      return withoutAll.includes(code)
        ? withoutAll.filter((c) => c !== code)
        : [...withoutAll, code];
    });
  };

  const toggleProdCurrency = (code: string) => {
    setProdCurrencies((prev) =>
      prev.includes(code) ? prev.filter((c) => c !== code) : [...prev, code]
    );
  };

  const toggleProdTaxonomy = (tid: string) => {
    setProdTaxonomyIds((prev) =>
      prev.includes(tid) ? prev.filter((x) => x !== tid) : [...prev, tid]
    );
  };

  const handleSaveProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!prodName.trim()) {
      toast(
        tr('Please enter a product name.', 'Veuillez saisir un nom de produit.'),
        'error'
      );
      return;
    }
    const minVal = prodMinAmount.trim() ? Number(prodMinAmount) : 0;
    const maxVal = prodMaxAmount.trim() ? Number(prodMaxAmount) : 0;
    if (Number.isNaN(minVal) || Number.isNaN(maxVal) || minVal < 0 || maxVal < 0) {
      toast(
        tr('Minimum and maximum amounts must be valid positive numbers.', 'Les montants minimum et maximum doivent être valides et positifs.'),
        'error'
      );
      return;
    }
    if (maxVal > 0 && minVal > maxVal) {
      toast(
        tr('Minimum amount cannot exceed maximum amount.', 'Le montant minimum ne peut pas dépasser le montant maximum.'),
        'error'
      );
      return;
    }

    setSavingProduct(true);
    try {
      const payload = {
        lenderOrgId: prodOrgId,
        name: prodName.trim(),
        financingType: prodFinancingType,
        eligibleTaxonomyIds: prodTaxonomyIds,
        eligibleCountries: prodCountries,
        currencies: prodCurrencies,
        minAmount: minVal,
        maxAmount: maxVal,
        indicativeTermRange: prodTermRange.trim(),
        summary: prodSummary.trim(),
        active: prodActive,
      };
      if (editingProductId) {
        await apiRequest(`/api/products/${editingProductId}`, {
          method: 'PUT',
          body: JSON.stringify(payload),
        });
        toast(
          tr(`Updated product "${prodName.trim()}".`, `Produit « ${prodName.trim()} » mis à jour.`),
          'success'
        );
      } else {
        await apiRequest('/api/products', {
          method: 'POST',
          body: JSON.stringify(payload),
        });
        toast(
          tr(`Added product "${prodName.trim()}" to marketplace & solution matching.`, `Produit « ${prodName.trim()} » ajouté à la place de marché et aux fiches financement.`),
          'success'
        );
      }
      resetProductForm();
    } catch {
      // toast handled by apiRequest
    } finally {
      setSavingProduct(false);
    }
  };

  const handleToggleProductActive = async (prod: FinancingProduct) => {
    const nextActive = prod.active === false;
    try {
      await apiRequest(`/api/products/${prod.id}`, {
        method: 'PUT',
        body: JSON.stringify({ active: nextActive }),
      });
      toast(
        nextActive
          ? tr(`Activated "${prod.name}".`, `« ${prod.name} » activé.`)
          : tr(`Paused "${prod.name}" from borrower search.`, `« ${prod.name} » mis en pause.`),
        'success'
      );
    } catch {
      // toast handled
    }
  };

  const handleDeleteProduct = async (id: string) => {
    try {
      await apiRequest(`/api/products/${id}`, { method: 'DELETE' });
      if (editingProductId === id) resetProductForm();
      setConfirmDeleteProdId(null);
      toast(tr('Financing product removed.', 'Produit de financement supprimé.'), 'success');
    } catch {
      // toast handled
    }
  };

  const handleJumpToDocRulesForProduct = (prod: FinancingProduct) => {
    const existingOwn = draftDocRules.find(
      (r) => r.institutionOrgId === prod.lenderOrgId && r.financingType === prod.financingType
    );
    if (existingOwn) {
      setSelectedDocRuleId(existingOwn.id);
      selectTab('documents');
      return;
    }
    const baseline = BASELINE_DOCUMENT_RULES.find((r) => r.financingType === prod.financingType);
    const newRule: DocumentRequirementRule = {
      id: `rule-${prod.lenderOrgId}-${prod.financingType}-${Date.now()}`,
      financingType: prod.financingType,
      countryCode: prod.eligibleCountries.length === 1 ? prod.eligibleCountries[0] : 'ALL',
      institutionOrgId: prod.lenderOrgId,
      institutionName: prod.lenderName,
      title: `${prod.lenderName} — ${getFinancingTypeLabel(prod.financingType, lang)}`,
      updatedAt: new Date().toISOString(),
      items: baseline
        ? JSON.parse(JSON.stringify(baseline.items))
        : [
            {
              id: `req-${Date.now()}`,
              label: tr('Commercial registry extract & KYC package', 'Extrait du registre du commerce & dossier KYC'),
              category: 'Company',
              required: true,
            },
          ],
    };
    setDraftDocRules((prev) => [...prev, newRule]);
    setSelectedDocRuleId(newRule.id);
    selectTab('documents');
  };

  useEffect(() => {
    const found = profiles.find((p) => p.id === selectedProfileId) || profiles[0];
    if (found) {
      setSelectedProfileId(found.id);
      setDraftProfile(JSON.parse(JSON.stringify(found)) as RiskMethodologyProfile);
    }
  }, [selectedProfileId, profiles]);

  useEffect(() => {
    const foundRule = rules.find((r) => r.countryCode === selectedRuleCountry) || rules[0];
    if (foundRule) {
      setSelectedRuleCountry(foundRule.countryCode);
      setDraftRule(JSON.parse(JSON.stringify(foundRule)) as ClassificationThresholdRule);
    }
  }, [selectedRuleCountry, rules]);

  useEffect(() => {
    if (workspace?.documentRequirementRules) {
      setDraftDocRules(JSON.parse(JSON.stringify(workspace.documentRequirementRules)) as DocumentRequirementRule[]);
      if (!workspace.documentRequirementRules.some((r) => r.id === selectedDocRuleId)) {
        setSelectedDocRuleId(workspace.documentRequirementRules[0]?.id || '');
      }
    }
  }, [workspace?.documentRequirementRules]);

  const handleSaveProfile = async (profile: RiskMethodologyProfile) => {
    setSavingProfile(true);
    try {
      await apiRequest(`/api/admin/risk-profiles/${profile.id}`, {
        method: 'PUT',
        body: JSON.stringify(profile),
      });
      toast(tr(`Saved methodology "${profile.name}".`, `Méthodologie « ${profile.name} » enregistrée.`), 'success');
    } catch {
      // toast handled
    } finally {
      setSavingProfile(false);
    }
  };

  const handleSaveRule = async (e: React.FormEvent, rule: ClassificationThresholdRule) => {
    e.preventDefault();
    setSavingRule(true);
    try {
      await apiRequest('/api/admin/classification-rules', {
        method: 'PUT',
        body: JSON.stringify(rule),
      });
      toast(tr(`Updated SME size rules for ${rule.countryCode}.`, `Règles de taille PME mises à jour pour ${rule.countryCode}.`), 'success');
    } catch {
      // toast handled
    } finally {
      setSavingRule(false);
    }
  };

  const handleSizeOverride = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!overrideReason.trim()) {
      toast(tr('Enter a justification before overriding a company size classification.', 'Saisissez une justification avant de modifier manuellement la taille de l’entreprise.'), 'error');
      return;
    }
    setSavingOverride(true);
    try {
      await apiRequest(`/api/company/${overrideCompanyId}/classify-override`, {
        method: 'POST',
        body: JSON.stringify({
          newSize: overrideNewSize,
          overrideReason: overrideReason.trim(),
        }),
      });
      setOverrideReason('');
      toast(tr('Company size classification overridden and logged in history.', 'Classification de taille modifiée et enregistrée dans l’historique.'), 'success');
    } catch {
      // toast handled
    } finally {
      setSavingOverride(false);
    }
  };

  const handleSaveDocRules = async (rulesToSave: DocumentRequirementRule[]) => {
    setSavingDocRules(true);
    try {
      await apiRequest('/api/document-requirements', {
        method: 'PUT',
        body: JSON.stringify({ rules: rulesToSave }),
      });
      toast(tr('Saved dynamic document requirement checklists.', 'Checklists documentaires enregistrées.'), 'success');
    } catch {
      // toast handled
    } finally {
      setSavingDocRules(false);
    }
  };

  const currentCriteria = draftProfile?.criteriaWeightsBySize[activeSize] || [];
  const totalCritWeight = currentCriteria.reduce((acc, c) => acc + c.weightPct, 0);
  const currentQQ = draftProfile?.quantQualWeightsBySize[activeSize];
  const currentThresholds = draftProfile?.thresholdsBySize[activeSize];

  return (
    <PortalLayout portalType={workspace?.actor.role === 'operations_admin' ? 'admin' : 'lender'}>
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="font-display text-2xl font-bold text-[#10233F]">
              {tr('Institution Risk Methodologies & SME Classification Rules', 'Méthodologies de risque & Règles de classification PME')}
            </h1>
            <p className="mt-1 text-sm text-slate-600">
              {tr(
                'Configure distinct risk scoring weights, company-size thresholds, and rating bands by institution type without hardcoding one universal model.',
                'Configurez des pondérations de risque, des seuils de taille d’entreprise et des grilles de notation distincts par type d’établissement sans modèle universel figé.'
              )}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Link
              to="/lender/risk"
              className="px-3.5 py-2 text-xs font-medium text-[#10233F] bg-white border border-slate-300 rounded-lg hover:bg-slate-50 whitespace-nowrap"
            >
              {tr('Risk Workbench', 'Analyse des risques')}
            </Link>
            {workspace?.actor.role === 'operations_admin' && (
              <Link
                to="/admin/dashboard"
                className="px-3.5 py-2 text-xs font-medium text-white bg-[#10233F] rounded-lg hover:bg-[#183256] whitespace-nowrap"
              >
                {tr('Admin Console', 'Console admin')}
              </Link>
            )}
          </div>
        </div>

        <DemoNoticeBanner
          text={tr(
            'Template & Institutional Governance Notice: Default parameters are demonstration templates requiring formal risk committee approval prior to live credit underwriting. Changes take effect cleanly on subsequent risk evaluations and are audit-logged.',
            'Notice modèles & gouvernance : les paramètres par défaut sont des modèles de démonstration devant être validés par le comité des risques avant utilisation réelle. Toute modification est journalisée.'
          )}
        />

        {/* Navigation Tabs */}
        <div className="border-b border-slate-200 flex overflow-x-auto gap-6">
          <button
            type="button"
            onClick={() => selectTab('products')}
            className={`pb-3 text-sm font-medium whitespace-nowrap shrink-0 border-b-2 transition-colors flex items-center gap-1.5 ${
              tab === 'products'
                ? 'border-[#10233F] text-[#10233F]'
                : 'border-transparent text-slate-500 hover:text-[#10233F]'
            }`}
          >
            <Briefcase className="w-4 h-4" />
            <span>{tr('My Financing Products', 'Mes produits de financement')} ({ownProducts.length})</span>
          </button>
          <button
            type="button"
            onClick={() => selectTab('documents')}
            className={`pb-3 text-sm font-medium whitespace-nowrap shrink-0 border-b-2 transition-colors flex items-center gap-1.5 ${
              tab === 'documents'
                ? 'border-[#10233F] text-[#10233F]'
                : 'border-transparent text-slate-500 hover:text-[#10233F]'
            }`}
          >
            <FileText className="w-4 h-4" />
            <span>{tr('Document Requirements', 'Exigences documentaires')} ({draftDocRules.length})</span>
          </button>
          <button
            type="button"
            onClick={() => selectTab('methodologies')}
            className={`pb-3 text-sm font-medium whitespace-nowrap shrink-0 border-b-2 transition-colors flex items-center gap-1.5 ${
              tab === 'methodologies'
                ? 'border-[#10233F] text-[#10233F]'
                : 'border-transparent text-slate-500 hover:text-[#10233F]'
            }`}
          >
            <SlidersHorizontal className="w-4 h-4" />
            <span>{tr('Institution Risk Methodologies', 'Méthodologies par établissement')} ({profiles.length})</span>
          </button>
          <button
            type="button"
            onClick={() => selectTab('classification')}
            className={`pb-3 text-sm font-medium whitespace-nowrap shrink-0 border-b-2 transition-colors flex items-center gap-1.5 ${
              tab === 'classification'
                ? 'border-[#10233F] text-[#10233F]'
                : 'border-transparent text-slate-500 hover:text-[#10233F]'
            }`}
          >
            <Scale className="w-4 h-4" />
            <span>{tr('SME Size Rules & Manual Overrides', 'Règles de taille PME & Dérogations')} ({companies.length})</span>
          </button>
        </div>

        {/* TAB 0: MY FINANCING PRODUCTS (LENDER / ADMIN CRUD) */}
        {tab === 'products' && (
          <div className="space-y-6">
            <div className="bg-[#FAF8F3] border border-[#E4DED2] rounded-xl px-4 py-3 text-xs text-[#10233F] flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <span>{PLATFORM_FINANCING_DISCLAIMER[lang]}</span>
              <span className="text-slate-600">
                {tr(
                  'Leave amount, country or term blank to display “Contact provider to confirm”.',
                  'Laissez un champ vide pour afficher « À confirmer auprès du prestataire ».'
                )}
              </span>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              {/* Product Creation / Edit Form */}
              <form
                onSubmit={handleSaveProduct}
                className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-5 space-y-4 text-xs"
              >
                <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                  <div>
                    <h2 className="font-display text-base font-bold text-[#10233F]">
                      {editingProductId
                        ? tr('Edit Financing Product', 'Modifier le produit de financement')
                        : tr('Add Financing Product', 'Ajouter un produit de financement')}
                    </h2>
                    <p className="text-[11px] text-slate-500 mt-0.5">
                      {tr(
                        'Published immediately in the company Marketplace and matching financing solution pages.',
                        'Publié immédiatement sur la Place de marché et les fiches de solutions.'
                      )}
                    </p>
                  </div>
                  {editingProductId && (
                    <button
                      type="button"
                      onClick={resetProductForm}
                      className="px-2.5 py-1 text-[11px] font-medium text-slate-600 border border-slate-200 rounded-lg hover:bg-slate-50"
                    >
                      {tr('Cancel edit', 'Annuler')}
                    </button>
                  )}
                </div>

                {isAdminActor && (
                  <div>
                    <label className="block font-medium text-slate-700 mb-1">
                      {tr('Institution Organization *', 'Établissement *')}
                    </label>
                    <select
                      disabled={!canManageProducts || Boolean(editingProductId)}
                      value={prodOrgId}
                      onChange={(e) => setProdOrgId(e.target.value)}
                      className="w-full px-3 py-2 border border-slate-200 rounded-lg bg-white"
                    >
                      {institutionOrgs.map((org) => (
                        <option key={org.id} value={org.id}>
                          {org.name}
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                <div>
                  <label className="block font-medium text-slate-700 mb-1">
                    {tr('Product Name *', 'Nom du produit *')}
                  </label>
                  <input
                    type="text"
                    required
                    disabled={!canManageProducts}
                    value={prodName}
                    onChange={(e) => setProdName(e.target.value)}
                    placeholder={tr(
                      'e.g., Swiss SME Revolving Working Capital Line',
                      'ex. : Ligne de trésorerie renouvelable PME Suisse'
                    )}
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg"
                  />
                </div>

                <div>
                  <label className="block font-medium text-slate-700 mb-1">
                    {tr('Primary Financing Category *', 'Catégorie de financement *')}
                  </label>
                  <select
                    disabled={!canManageProducts}
                    value={prodFinancingType}
                    onChange={(e) => setProdFinancingType(e.target.value as FinancingType)}
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg bg-white"
                  >
                    {Object.keys(FINANCING_TYPE_LABELS).map((ft) => (
                      <option key={ft} value={ft}>
                        {getFinancingTypeLabel(ft, lang)}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Specific Taxonomy Mechanisms */}
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <label className="font-medium text-slate-700">
                      {tr('Targeted Financing Mechanisms (optional)', 'Mécanismes ciblés (optionnel)')}
                    </label>
                    <button
                      type="button"
                      onClick={() => setShowAllTaxonomy((v) => !v)}
                      className="text-[11px] text-[#10233F] underline"
                    >
                      {showAllTaxonomy
                        ? tr('Show matching category only', 'Catégorie sélectionnée uniquement')
                        : tr('Show all 26 mechanisms', 'Afficher les 26 mécanismes')}
                    </button>
                  </div>
                  <p className="text-[11px] text-slate-500">
                    {tr(
                      'Leave unchecked to match all mechanisms in the selected category automatically.',
                      'Laissez décoché pour associer automatiquement tous les mécanismes de cette catégorie.'
                    )}
                  </p>
                  <div className="max-h-36 overflow-y-auto border border-slate-200 rounded-lg p-2 space-y-1 bg-[#F6F8FB]">
                    {matchingTaxonomyItems.map((item) => {
                      const checked = prodTaxonomyIds.includes(item.id);
                      return (
                        <label
                          key={item.id}
                          className="flex items-center gap-2 px-2 py-1 rounded hover:bg-white cursor-pointer"
                        >
                          <input
                            type="checkbox"
                            disabled={!canManageProducts}
                            checked={checked}
                            onChange={() => toggleProdTaxonomy(item.id)}
                            className="rounded border-slate-300 text-[#10233F]"
                          />
                          <span className="text-[#10233F]">
                            {lang === 'fr' ? item.name_fr : item.name_en}
                          </span>
                        </label>
                      );
                    })}
                  </div>
                </div>

                {/* Eligible Countries */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <label className="font-medium text-slate-700">
                      {tr('Eligible Countries', 'Pays éligibles')}
                    </label>
                    <button
                      type="button"
                      disabled={!canManageProducts}
                      onClick={() => toggleProdCountry('ALL')}
                      className={`px-2 py-0.5 rounded border text-[11px] font-medium ${
                        prodCountries.includes('ALL')
                          ? 'bg-[#10233F] text-white border-[#10233F]'
                          : 'bg-white text-slate-700 border-slate-200 hover:border-slate-400'
                      }`}
                    >
                      {tr('All countries (ALL)', 'Tous les pays (ALL)')}
                    </button>
                  </div>

                  {!prodCountries.includes('ALL') && (
                    <>
                      <div className="flex flex-wrap gap-1.5">
                        {PRIORITY_12_COUNTRIES.map((c) => {
                          const selected = prodCountries.includes(c.code);
                          return (
                            <button
                              key={c.code}
                              type="button"
                              disabled={!canManageProducts}
                              onClick={() => toggleProdCountry(c.code)}
                              className={`px-2 py-1 rounded border text-[11px] font-medium transition-colors ${
                                selected
                                  ? 'bg-[#10233F] text-white border-[#10233F]'
                                  : 'bg-[#F6F8FB] text-[#10233F] border-slate-200 hover:border-slate-400'
                              }`}
                            >
                              {c.code} · {c.name}
                            </button>
                          );
                        })}
                      </div>
                      <div className="flex items-center gap-2">
                        <select
                          disabled={!canManageProducts}
                          value={extraCountryToAdd}
                          onChange={(e) => {
                            const val = e.target.value;
                            setExtraCountryToAdd('');
                            if (val && !prodCountries.includes(val)) {
                              toggleProdCountry(val);
                            }
                          }}
                          className="flex-1 px-2.5 py-1.5 border border-slate-200 rounded-lg bg-white text-[11px]"
                        >
                          <option value="">
                            {tr('+ Add another country...', '+ Ajouter un autre pays...')}
                          </option>
                          {WORLD_COUNTRIES.map((wc) => (
                            <option key={wc.code} value={wc.code}>
                              {wc.code} — {wc.name}
                            </option>
                          ))}
                        </select>
                      </div>
                      {prodCountries.length > 0 && (
                        <div className="flex flex-wrap gap-1">
                          {prodCountries.map((c) => (
                            <span
                              key={c}
                              className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-slate-100 text-[11px] font-mono text-[#10233F]"
                            >
                              {c}
                              <button
                                type="button"
                                onClick={() => toggleProdCountry(c)}
                                className="text-slate-500 hover:text-red-700"
                              >
                                ×
                              </button>
                            </span>
                          ))}
                        </div>
                      )}
                    </>
                  )}
                </div>

                {/* Currencies */}
                <div className="space-y-1.5">
                  <label className="block font-medium text-slate-700">
                    {tr('Supported Currencies', 'Devises prises en charge')}
                  </label>
                  <div className="flex flex-wrap gap-1.5">
                    {PRODUCT_CURRENCY_OPTIONS.map((cur) => {
                      const active = prodCurrencies.includes(cur);
                      return (
                        <button
                          key={cur}
                          type="button"
                          disabled={!canManageProducts}
                          onClick={() => toggleProdCurrency(cur)}
                          className={`px-2 py-1 rounded border text-[11px] font-mono font-medium transition-colors ${
                            active
                              ? 'bg-[#10233F] text-white border-[#10233F]'
                              : 'bg-[#F6F8FB] text-[#10233F] border-slate-200 hover:border-slate-400'
                          }`}
                        >
                          {cur}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Min / Max / Indicative Term */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block font-medium text-slate-700 mb-1">
                      {tr('Min Amount (optional)', 'Montant min. (optionnel)')}
                    </label>
                    <input
                      type="number"
                      min={0}
                      disabled={!canManageProducts}
                      value={prodMinAmount}
                      onChange={(e) => setProdMinAmount(e.target.value)}
                      placeholder="50000"
                      className="w-full px-3 py-2 border border-slate-200 rounded-lg font-mono"
                    />
                  </div>
                  <div>
                    <label className="block font-medium text-slate-700 mb-1">
                      {tr('Max Amount (optional)', 'Montant max. (optionnel)')}
                    </label>
                    <input
                      type="number"
                      min={0}
                      disabled={!canManageProducts}
                      value={prodMaxAmount}
                      onChange={(e) => setProdMaxAmount(e.target.value)}
                      placeholder="2000000"
                      className="w-full px-3 py-2 border border-slate-200 rounded-lg font-mono"
                    />
                  </div>
                </div>

                <div>
                  <label className="block font-medium text-slate-700 mb-1">
                    {tr('Indicative Term / Horizon (optional)', 'Durée indicative (optionnel)')}
                  </label>
                  <input
                    type="text"
                    disabled={!canManageProducts}
                    value={prodTermRange}
                    onChange={(e) => setProdTermRange(e.target.value)}
                    placeholder={tr('e.g., 12–60 months', 'ex. : 12–60 mois')}
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg"
                  />
                </div>

                <div>
                  <label className="block font-medium text-slate-700 mb-1">
                    {tr('Product Summary', 'Description du produit')}
                  </label>
                  <textarea
                    rows={3}
                    disabled={!canManageProducts}
                    value={prodSummary}
                    onChange={(e) => setProdSummary(e.target.value)}
                    placeholder={tr(
                      'Describe eligibility criteria, collateral expectations, or key structure.',
                      'Décrivez les critères d’éligibilité, garanties attendues ou modalités principales.'
                    )}
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg"
                  />
                </div>

                <label className="inline-flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    disabled={!canManageProducts}
                    checked={prodActive}
                    onChange={(e) => setProdActive(e.target.checked)}
                    className="rounded border-slate-300 text-[#10233F]"
                  />
                  <span className="font-medium text-[#10233F]">
                    {tr(
                      'Active in Marketplace and Financing Guide matching',
                      'Actif dans la Place de marché et le Guide de financement'
                    )}
                  </span>
                </label>

                <button
                  type="submit"
                  disabled={!canManageProducts || savingProduct}
                  className="w-full inline-flex items-center justify-center gap-1.5 px-4 py-2.5 text-xs font-semibold text-white bg-[#10233F] rounded-lg hover:bg-[#183256] disabled:opacity-50"
                >
                  <Save className="w-3.5 h-3.5" />
                  <span>
                    {savingProduct
                      ? tr('Saving...', 'Enregistrement...')
                      : editingProductId
                      ? tr('Save Product Changes', 'Enregistrer les modifications')
                      : tr('Publish Financing Product', 'Publier le produit de financement')}
                  </span>
                </button>
              </form>

              {/* Configured Products Table / Cards */}
              <div className="lg:col-span-7 space-y-5">
                <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-100">
                    <div>
                      <h2 className="font-display text-base font-bold text-[#10233F]">
                        {isAdminActor
                          ? tr('All Configured Institution Products', 'Tous les produits d’établissements configurés')
                          : tr('Your Institution’s Financing Products', 'Les produits de votre établissement')}
                      </h2>
                      <p className="text-xs text-slate-500 mt-0.5">
                        {tr(
                          'Active products automatically appear on borrower solution pages, the 3-step guide, and the Marketplace.',
                          'Les produits actifs s’affichent automatiquement sur les fiches de financement, le guide en 3 étapes et la Place de marché.'
                        )}
                      </p>
                    </div>
                    <span className="text-xs font-mono font-semibold text-[#10233F] px-2.5 py-1 rounded bg-[#F6F8FB] border border-slate-200">
                      {ownProducts.length} {tr('configured', 'configuré(s)')}
                    </span>
                  </div>

                  {ownProducts.length === 0 ? (
                    <div className="p-6 rounded-xl bg-[#F6F8FB] border border-dashed border-slate-300 text-center space-y-2">
                      <p className="text-sm font-semibold text-[#10233F]">
                        {tr(
                          'No financing products configured yet for this institution.',
                          'Aucun produit de financement configuré pour cet établissement.'
                        )}
                      </p>
                      <p className="text-xs text-slate-600 max-w-md mx-auto">
                        {tr(
                          'Use the form on the left to publish your first product and connect it to eligible countries, currencies, and document requirements.',
                          'Utilisez le formulaire à gauche pour publier votre premier produit et le relier aux pays, devises et exigences documentaires.'
                        )}
                      </p>
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {ownProducts.map((prod) => {
                        const isActive = prod.active !== false;
                        const hasAmounts = prod.minAmount > 0 || prod.maxAmount > 0;
                        return (
                          <div
                            key={prod.id}
                            className={`p-4 rounded-xl border transition-colors ${
                              isActive
                                ? 'bg-white border-slate-200'
                                : 'bg-slate-50 border-slate-200 opacity-75'
                            }`}
                          >
                            <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                              <div className="space-y-1.5">
                                <div className="flex flex-wrap items-center gap-2 text-[11px]">
                                  <span className="font-semibold text-[#9C7A3E]">
                                    {getFinancingTypeLabel(prod.financingType, lang)}
                                  </span>
                                  <span
                                    className={`px-2 py-0.5 rounded font-medium ${
                                      isActive
                                        ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                                        : 'bg-slate-200 text-slate-700'
                                    }`}
                                  >
                                    {isActive ? tr('Active', 'Actif') : tr('Paused', 'En pause')}
                                  </span>
                                  {isAdminActor && (
                                    <span className="text-slate-500">· {prod.lenderName}</span>
                                  )}
                                </div>
                                <h3 className="font-display text-sm font-bold text-[#10233F]">
                                  {prod.name}
                                </h3>
                                {prod.summary && (
                                  <p className="text-xs text-slate-600 leading-relaxed">{prod.summary}</p>
                                )}
                                <div className="flex flex-wrap gap-x-4 gap-y-1 text-[11px] text-slate-600 pt-1">
                                  <span>
                                    <strong>{tr('Countries:', 'Pays :')}</strong>{' '}
                                    {prod.eligibleCountries.length > 0
                                      ? prod.eligibleCountries.join(', ')
                                      : MISSING_PROVIDER_INFO_TEXT[lang]}
                                  </span>
                                  <span>
                                    <strong>{tr('Currencies:', 'Devises :')}</strong>{' '}
                                    {prod.currencies.length > 0
                                      ? prod.currencies.join(', ')
                                      : MISSING_PROVIDER_INFO_TEXT[lang]}
                                  </span>
                                  <span>
                                    <strong>{tr('Ticket:', 'Montant :')}</strong>{' '}
                                    {hasAmounts
                                      ? `${prod.currencies[0] || ''} ${prod.minAmount.toLocaleString()} – ${
                                          prod.maxAmount > 0 ? prod.maxAmount.toLocaleString() : '∞'
                                        }`
                                      : MISSING_PROVIDER_INFO_TEXT[lang]}
                                  </span>
                                  <span>
                                    <strong>{tr('Term:', 'Durée :')}</strong>{' '}
                                    {prod.indicativeTermRange || MISSING_PROVIDER_INFO_TEXT[lang]}
                                  </span>
                                </div>
                                {prod.eligibleTaxonomyIds && prod.eligibleTaxonomyIds.length > 0 && (
                                  <div className="flex flex-wrap gap-1 pt-1">
                                    {prod.eligibleTaxonomyIds.map((tid) => {
                                      const tItem = getTaxonomyItemById(tid);
                                      return (
                                        <span
                                          key={tid}
                                          className="px-2 py-0.5 rounded bg-[#F6F8FB] border border-slate-200 text-[10px] font-medium text-[#10233F]"
                                        >
                                          {tItem
                                            ? lang === 'fr'
                                              ? tItem.name_fr
                                              : tItem.name_en
                                            : tid}
                                        </span>
                                      );
                                    })}
                                  </div>
                                )}
                              </div>

                              <div className="flex flex-wrap sm:flex-col items-end gap-1.5 shrink-0 text-[11px]">
                                <div className="flex items-center gap-1.5">
                                  <button
                                    type="button"
                                    disabled={!canManageProducts}
                                    onClick={() => loadProductIntoForm(prod)}
                                    className="inline-flex items-center gap-1 px-2.5 py-1 border border-slate-200 rounded-lg text-[#10233F] hover:bg-slate-50"
                                  >
                                    <Edit3 className="w-3 h-3" />
                                    <span>{tr('Edit', 'Modifier')}</span>
                                  </button>
                                  <button
                                    type="button"
                                    disabled={!canManageProducts}
                                    onClick={() => handleToggleProductActive(prod)}
                                    className="inline-flex items-center gap-1 px-2.5 py-1 border border-slate-200 rounded-lg text-[#10233F] hover:bg-slate-50"
                                  >
                                    {isActive ? (
                                      <>
                                        <PauseCircle className="w-3 h-3" />
                                        <span>{tr('Pause', 'Pause')}</span>
                                      </>
                                    ) : (
                                      <>
                                        <PlayCircle className="w-3 h-3" />
                                        <span>{tr('Activate', 'Activer')}</span>
                                      </>
                                    )}
                                  </button>
                                </div>
                                <button
                                  type="button"
                                  onClick={() => handleJumpToDocRulesForProduct(prod)}
                                  className="inline-flex items-center gap-1 px-2.5 py-1 border border-slate-200 rounded-lg text-[#10233F] hover:bg-[#F6F8FB]"
                                >
                                  <FileText className="w-3 h-3 text-[#9C7A3E]" />
                                  <span>{tr('Document checklist', 'Checklist pièces')}</span>
                                </button>
                                {confirmDeleteProdId === prod.id ? (
                                  <div className="flex items-center gap-1">
                                    <button
                                      type="button"
                                      onClick={() => handleDeleteProduct(prod.id)}
                                      className="px-2 py-1 rounded bg-red-700 text-white font-semibold"
                                    >
                                      {tr('Confirm delete', 'Confirmer')}
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => setConfirmDeleteProdId(null)}
                                      className="px-2 py-1 rounded border border-slate-200 text-slate-600"
                                    >
                                      {tr('Cancel', 'Annuler')}
                                    </button>
                                  </div>
                                ) : (
                                  <button
                                    type="button"
                                    disabled={!canManageProducts}
                                    onClick={() => setConfirmDeleteProdId(prod.id)}
                                    className="inline-flex items-center gap-1 px-2.5 py-1 text-slate-500 hover:text-red-700"
                                  >
                                    <Trash2 className="w-3 h-3" />
                                    <span>{tr('Delete', 'Supprimer')}</span>
                                  </button>
                                )}
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>

                {otherMarketplaceProducts.length > 0 && (
                  <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-3">
                    <h3 className="font-display text-sm font-semibold text-[#10233F]">
                      {tr(
                        'Other Participating Institutions (Read-only reference)',
                        'Autres établissements participants (lecture seule)'
                      )}{' '}
                      ({otherMarketplaceProducts.length})
                    </h3>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
                      {otherMarketplaceProducts.map((op) => (
                        <div key={op.id} className="p-3 rounded-lg bg-[#F6F8FB] border border-slate-200">
                          <div className="font-semibold text-[#10233F]">{op.name}</div>
                          <div className="text-[11px] text-slate-600 mt-0.5">
                            {op.lenderName} · {getFinancingTypeLabel(op.financingType, lang)}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* TAB 1: RISK METHODOLOGIES */}
        {tab === 'methodologies' && draftProfile && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Profile Picker */}
            <div className="lg:col-span-4 space-y-3">
              <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-2">
                <h2 className="font-display text-sm font-semibold text-[#10233F]">{tr('Select Institution Profile', 'Sélectionner un profil d’établissement')}</h2>
                <div className="space-y-1.5">
                  {profiles.map((p) => (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => setSelectedProfileId(p.id)}
                      className={`w-full text-left p-3 rounded-lg border text-xs transition-colors ${
                        draftProfile.id === p.id
                          ? 'bg-[#10233F] text-white border-[#10233F]'
                          : 'bg-[#F6F8FB] text-[#10233F] border-slate-200 hover:border-slate-400'
                      }`}
                    >
                      <div className="font-semibold">{getInstLabel(p.institutionType)}</div>
                      <div className={`text-[11px] mt-0.5 ${draftProfile.id === p.id ? 'text-slate-300' : 'text-slate-500'}`}>
                        {p.version} · {getApprovalLabel(p.approvalStatus)}
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Active Methodology Editor */}
            <div className="lg:col-span-8 bg-white border border-slate-200 rounded-xl p-6 space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-100">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="font-display text-lg font-bold text-[#10233F]">{draftProfile.name}</h2>
                    <StatusText label={getApprovalLabel(draftProfile.approvalStatus)} tone="info" />
                  </div>
                  <p className="mt-1 text-xs text-slate-600">{draftProfile.description}</p>
                </div>
                <button
                  type="button"
                  disabled={!canEditMethodologies || savingProfile}
                  onClick={() => handleSaveProfile(draftProfile)}
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-[#10233F] rounded-lg hover:bg-[#183256] disabled:opacity-50 shrink-0"
                >
                  <Save className="w-3.5 h-3.5" />
                  <span>
                    {savingProfile
                      ? tr('Saving...', 'Enregistrement...')
                      : canEditMethodologies
                      ? tr('Save Methodology', 'Enregistrer la méthodologie')
                      : tr('Read-only (Role restricted)', 'Lecture seule (rôle restreint)')}
                  </span>
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
                <div>
                  <label className="block font-medium text-slate-700 mb-1">{tr('Methodology Version', 'Version de méthodologie')}</label>
                  <input
                    type="text"
                    disabled={!canEditMethodologies}
                    value={draftProfile.version}
                    onChange={(e) => setDraftProfile({ ...draftProfile, version: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg font-mono"
                  />
                </div>
                <div>
                  <label className="block font-medium text-slate-700 mb-1">{tr('Governance Approval Status', 'Statut de validation')}</label>
                  <select
                    disabled={!canEditMethodologies}
                    value={draftProfile.approvalStatus}
                    onChange={(e) =>
                      setDraftProfile({
                        ...draftProfile,
                        approvalStatus: e.target.value as RiskMethodologyProfile['approvalStatus'],
                      })
                    }
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg bg-white"
                  >
                    <option value="demo_template">{tr('Demo Template', 'Modèle démo')}</option>
                    <option value="institution_approved">{tr('Institution Approved', 'Approuvé établissement')}</option>
                    <option value="draft">{tr('Draft Revision', 'Révision brouillon')}</option>
                  </select>
                </div>
                <div>
                  <label className="block font-medium text-slate-700 mb-1">{tr('Data Retention Policy (days)', 'Durée de conservation (jours)')}</label>
                  <input
                    type="number"
                    disabled={!canEditMethodologies}
                    value={draftProfile.dataRetentionDays ?? 2555}
                    onChange={(e) =>
                      setDraftProfile({ ...draftProfile, dataRetentionDays: Number(e.target.value) || 2555 })
                    }
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg font-mono tabular-nums"
                  />
                </div>
              </div>

              {/* Company Size Tier Selector */}
              <div className="space-y-4 pt-2 border-t border-slate-100">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-[#10233F]">
                    {tr('Weights & Thresholds Segmented by Company Size', 'Pondérations & Seuils par taille d’entreprise')}
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    {SIZE_TIERS.map((sz) => (
                      <button
                        key={sz}
                        type="button"
                        onClick={() => setActiveSize(sz)}
                        className={`px-3 py-1.5 text-xs font-medium rounded-lg border whitespace-nowrap shrink-0 ${
                          activeSize === sz
                            ? 'bg-[#10233F] text-white border-[#10233F]'
                            : 'bg-[#F6F8FB] text-[#10233F] border-slate-200'
                        }`}
                      >
                        {getSizeLabel(sz)}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Quantitative vs Qualitative Balance */}
                {currentQQ && (
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 p-4 rounded-lg bg-[#F6F8FB] border border-slate-200 text-xs">
                    <div>
                      <label className="block text-slate-600 mb-1">{tr('Quantitative Financial Weight (%)', 'Poids quantitatif financier (%)')}</label>
                      <input
                        type="number"
                        min={0}
                        max={100}
                        disabled={!canEditMethodologies}
                        value={currentQQ.quantitativePct}
                        onChange={(e) => {
                          const qVal = Math.max(0, Math.min(100, Number(e.target.value) || 0));
                          setDraftProfile({
                            ...draftProfile,
                            quantQualWeightsBySize: {
                              ...draftProfile.quantQualWeightsBySize,
                              [activeSize]: { quantitativePct: qVal, qualitativePct: 100 - qVal },
                            },
                          });
                        }}
                        className="w-full px-2.5 py-1.5 font-mono border border-slate-200 rounded-lg bg-white"
                      />
                    </div>
                    <div>
                      <label className="block text-slate-600 mb-1">{tr('Qualitative / Domain Weight (%)', 'Poids qualitatif / métier (%)')}</label>
                      <input
                        type="number"
                        disabled
                        value={currentQQ.qualitativePct}
                        className="w-full px-2.5 py-1.5 font-mono border border-slate-200 rounded-lg bg-slate-100 text-slate-600"
                      />
                    </div>
                    <div className="flex items-end pb-1.5 text-slate-600">
                      {tr('Combined check:', 'Total vérifié :')} <strong className="font-mono ml-1 text-[#10233F]">{currentQQ.quantitativePct + currentQQ.qualitativePct}%</strong>
                    </div>
                  </div>
                )}

                {/* Criteria Breakdown Weights */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-[#10233F]">
                      {getSizeLabel(activeSize)} — {tr('Dimension Weights', 'Pondérations par dimension')}
                    </span>
                    <span className={`font-mono font-semibold ${totalCritWeight === 100 ? 'text-emerald-700' : 'text-amber-700'}`}>
                      {tr('Total:', 'Total :')} {totalCritWeight}% {totalCritWeight !== 100 ? tr('(Adjust to 100%)', '(Ajuster à 100 %)') : ''}
                    </span>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                    {currentCriteria.map((c, idx) => (
                      <div key={c.key} className="flex items-center justify-between gap-3 p-3 rounded-lg border border-slate-200">
                        <span className="font-medium text-[#10233F]">{c.label}</span>
                        <div className="flex items-center gap-1.5 shrink-0">
                          <input
                            type="number"
                            min={0}
                            max={100}
                            disabled={!canEditMethodologies}
                            value={c.weightPct}
                            onChange={(e) => {
                              const nextList = [...currentCriteria];
                              nextList[idx] = { ...c, weightPct: Number(e.target.value) || 0 };
                              setDraftProfile({
                                ...draftProfile,
                                criteriaWeightsBySize: {
                                  ...draftProfile.criteriaWeightsBySize,
                                  [activeSize]: nextList,
                                },
                              });
                            }}
                            className="w-16 px-2 py-1 text-right font-mono border border-slate-200 rounded"
                          />
                          <span className="text-slate-500">%</span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Threshold Rules */}
                {currentThresholds && (
                  <div className="space-y-2 pt-2">
                    <span className="text-xs font-semibold text-[#10233F]">
                      {tr('Policy Thresholds & Warning Triggers', 'Seuils de politique & Alertes')} ({getSizeLabel(activeSize)})
                    </span>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                      <div>
                        <label className="block text-slate-600 mb-1">{tr('Min Equity/Assets (%)', 'Fonds propres / Actif min (%)')}</label>
                        <input
                          type="number"
                          disabled={!canEditMethodologies}
                          value={currentThresholds.minEquityToAssetsPct}
                          onChange={(e) =>
                            setDraftProfile({
                              ...draftProfile,
                              thresholdsBySize: {
                                ...draftProfile.thresholdsBySize,
                                [activeSize]: {
                                  ...currentThresholds,
                                  minEquityToAssetsPct: Number(e.target.value) || 0,
                                },
                              },
                            })
                          }
                          className="w-full px-2.5 py-1.5 font-mono border border-slate-200 rounded-lg"
                        />
                      </div>
                      <div>
                        <label className="block text-slate-600 mb-1">{tr('Min DSCR (x)', 'DSCR min (x)')}</label>
                        <input
                          type="number"
                          step="0.05"
                          disabled={!canEditMethodologies}
                          value={currentThresholds.minDscr}
                          onChange={(e) =>
                            setDraftProfile({
                              ...draftProfile,
                              thresholdsBySize: {
                                ...draftProfile.thresholdsBySize,
                                [activeSize]: {
                                  ...currentThresholds,
                                  minDscr: Number(e.target.value) || 0,
                                },
                              },
                            })
                          }
                          className="w-full px-2.5 py-1.5 font-mono border border-slate-200 rounded-lg"
                        />
                      </div>
                      <div>
                        <label className="block text-slate-600 mb-1">{tr('Max Debt/EBITDA (x)', 'Dette / EBITDA max (x)')}</label>
                        <input
                          type="number"
                          step="0.1"
                          disabled={!canEditMethodologies}
                          value={currentThresholds.maxDebtToEbitda}
                          onChange={(e) =>
                            setDraftProfile({
                              ...draftProfile,
                              thresholdsBySize: {
                                ...draftProfile.thresholdsBySize,
                                [activeSize]: {
                                  ...currentThresholds,
                                  maxDebtToEbitda: Number(e.target.value) || 0,
                                },
                              },
                            })
                          }
                          className="w-full px-2.5 py-1.5 font-mono border border-slate-200 rounded-lg"
                        />
                      </div>
                      <div>
                        <label className="block text-slate-600 mb-1">{tr('Max Payment Incidents', 'Incidents de paiement max')}</label>
                        <input
                          type="number"
                          disabled={!canEditMethodologies}
                          value={currentThresholds.maxMajorIncidents12m}
                          onChange={(e) =>
                            setDraftProfile({
                              ...draftProfile,
                              thresholdsBySize: {
                                ...draftProfile.thresholdsBySize,
                                [activeSize]: {
                                  ...currentThresholds,
                                  maxMajorIncidents12m: Number(e.target.value) || 0,
                                },
                              },
                            })
                          }
                          className="w-full px-2.5 py-1.5 font-mono border border-slate-200 rounded-lg"
                        />
                      </div>
                    </div>
                  </div>
                )}

                {/* Guarantee Coverage Max Caps */}
                {draftProfile.guaranteeCoverageMaxBySize && (
                  <div className="space-y-2 pt-2 border-t border-slate-100">
                    <span className="text-xs font-semibold text-[#10233F]">
                      {tr('Guarantee Fund Maximum Coverage Caps (%)', 'Plafonds de couverture des fonds de garantie (%)')}
                    </span>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                      {SIZE_TIERS.map((sz) => (
                        <div key={sz}>
                          <label className="block text-slate-600 mb-1">{getSizeLabel(sz)} {tr('Cap (%)', 'Plafond (%)')}</label>
                          <input
                            type="number"
                            min={0}
                            max={100}
                            disabled={!canEditMethodologies}
                            value={draftProfile.guaranteeCoverageMaxBySize?.[sz] ?? 0}
                            onChange={(e) =>
                              setDraftProfile({
                                ...draftProfile,
                                guaranteeCoverageMaxBySize: {
                                  ...draftProfile.guaranteeCoverageMaxBySize!,
                                  [sz]: Number(e.target.value) || 0,
                                },
                              })
                            }
                            className="w-full px-2.5 py-1.5 font-mono border border-slate-200 rounded-lg"
                          />
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Rating Bands */}
                <div className="space-y-2 pt-2 border-t border-slate-100">
                  <span className="text-xs font-semibold text-[#10233F]">{tr('Decision Bands & Committee Delegation', 'Grille de décision & Délégation de comité')}</span>
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse text-xs">
                      <thead>
                        <tr className="border-b border-slate-200 bg-[#F6F8FB] text-slate-600">
                          <th className="py-2 px-3">{tr('Risk Class', 'Classe de risque')}</th>
                          <th className="py-2 px-3">{tr('Score Range', 'Plage de score')}</th>
                          <th className="py-2 px-3">{tr('Default Recommendation', 'Recommandation par défaut')}</th>
                          <th className="py-2 px-3">{tr('Governance Delegation', 'Délégation de gouvernance')}</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {draftProfile.ratingBands.map((b) => (
                          <tr key={b.riskClass}>
                            <td className="py-2 px-3 font-semibold text-[#10233F]">{b.riskClass}</td>
                            <td className="py-2 px-3 font-mono tabular-nums">
                              {b.minScore} – {b.maxScore}
                            </td>
                            <td className="py-2 px-3 text-slate-600">{b.recommendation}</td>
                            <td className="py-2 px-3 font-mono text-slate-600">{b.defaultDelegation.replace(/_/g, ' ')}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* TAB 2: SME CLASSIFICATION THRESHOLDS & OVERRIDES */}
        {tab === 'classification' && (
          <div className="space-y-6">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              {/* Threshold Rules Editor */}
              <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-6 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h2 className="font-display text-base font-semibold text-[#10233F]">
                      {tr('SME Size Classification Rules by Jurisdiction', 'Règles de classification PME par juridiction')}
                    </h2>
                    <p className="text-xs text-slate-500">
                      {tr(
                        'Editable reference ceilings for automatic Micro / Small / Medium / Large classification.',
                        'Plafonds de référence modifiables pour la classification automatique Micro / Petite / Moyenne / Grande entreprise.'
                      )}
                    </p>
                  </div>
                  <select
                    aria-label={tr('Select jurisdiction rule', 'Sélectionner la juridiction')}
                    value={selectedRuleCountry}
                    onChange={(e) => setSelectedRuleCountry(e.target.value)}
                    className="px-3 py-1.5 text-xs border border-slate-300 rounded-lg bg-white"
                  >
                    {rules.map((r) => (
                      <option key={r.countryCode} value={r.countryCode}>
                        {r.countryCode} ({r.currency})
                      </option>
                    ))}
                  </select>
                </div>

                {draftRule && (
                  <form onSubmit={(e) => handleSaveRule(e, draftRule)} className="space-y-4 text-xs">
                    <div className="grid grid-cols-3 gap-3">
                      <div className="p-3 rounded-lg bg-[#F6F8FB] border border-slate-200 space-y-2">
                        <div className="font-semibold text-[#10233F]">{tr('Micro Max', 'Plafond Micro')}</div>
                        <label className="block text-slate-600">
                          {tr('Employees', 'Effectif')}
                          <input
                            type="number"
                            disabled={!canEditRules}
                            value={draftRule.microMaxEmployees}
                            onChange={(e) => setDraftRule({ ...draftRule, microMaxEmployees: Number(e.target.value) || 0 })}
                            className="mt-1 w-full px-2 py-1 font-mono bg-white border border-slate-200 rounded"
                          />
                        </label>
                        <label className="block text-slate-600">
                          {tr('Turnover', 'Chiffre d’affaires')} ({draftRule.currency})
                          <input
                            type="number"
                            disabled={!canEditRules}
                            value={draftRule.microMaxTurnover}
                            onChange={(e) => setDraftRule({ ...draftRule, microMaxTurnover: Number(e.target.value) || 0 })}
                            className="mt-1 w-full px-2 py-1 font-mono bg-white border border-slate-200 rounded"
                          />
                        </label>
                        <label className="block text-slate-600">
                          {tr('Balance Sheet', 'Total bilan')} ({draftRule.currency})
                          <input
                            type="number"
                            disabled={!canEditRules}
                            value={draftRule.microMaxBalanceSheet}
                            onChange={(e) => setDraftRule({ ...draftRule, microMaxBalanceSheet: Number(e.target.value) || 0 })}
                            className="mt-1 w-full px-2 py-1 font-mono bg-white border border-slate-200 rounded"
                          />
                        </label>
                      </div>

                      <div className="p-3 rounded-lg bg-[#F6F8FB] border border-slate-200 space-y-2">
                        <div className="font-semibold text-[#10233F]">{tr('Small Max', 'Plafond Petite')}</div>
                        <label className="block text-slate-600">
                          {tr('Employees', 'Effectif')}
                          <input
                            type="number"
                            disabled={!canEditRules}
                            value={draftRule.smallMaxEmployees}
                            onChange={(e) => setDraftRule({ ...draftRule, smallMaxEmployees: Number(e.target.value) || 0 })}
                            className="mt-1 w-full px-2 py-1 font-mono bg-white border border-slate-200 rounded"
                          />
                        </label>
                        <label className="block text-slate-600">
                          {tr('Turnover', 'Chiffre d’affaires')} ({draftRule.currency})
                          <input
                            type="number"
                            disabled={!canEditRules}
                            value={draftRule.smallMaxTurnover}
                            onChange={(e) => setDraftRule({ ...draftRule, smallMaxTurnover: Number(e.target.value) || 0 })}
                            className="mt-1 w-full px-2 py-1 font-mono bg-white border border-slate-200 rounded"
                          />
                        </label>
                        <label className="block text-slate-600">
                          {tr('Balance Sheet', 'Total bilan')} ({draftRule.currency})
                          <input
                            type="number"
                            disabled={!canEditRules}
                            value={draftRule.smallMaxBalanceSheet}
                            onChange={(e) => setDraftRule({ ...draftRule, smallMaxBalanceSheet: Number(e.target.value) || 0 })}
                            className="mt-1 w-full px-2 py-1 font-mono bg-white border border-slate-200 rounded"
                          />
                        </label>
                      </div>

                      <div className="p-3 rounded-lg bg-[#F6F8FB] border border-slate-200 space-y-2">
                        <div className="font-semibold text-[#10233F]">{tr('Medium Max', 'Plafond Moyenne')}</div>
                        <label className="block text-slate-600">
                          {tr('Employees', 'Effectif')}
                          <input
                            type="number"
                            disabled={!canEditRules}
                            value={draftRule.mediumMaxEmployees}
                            onChange={(e) => setDraftRule({ ...draftRule, mediumMaxEmployees: Number(e.target.value) || 0 })}
                            className="mt-1 w-full px-2 py-1 font-mono bg-white border border-slate-200 rounded"
                          />
                        </label>
                        <label className="block text-slate-600">
                          {tr('Turnover', 'Chiffre d’affaires')} ({draftRule.currency})
                          <input
                            type="number"
                            disabled={!canEditRules}
                            value={draftRule.mediumMaxTurnover}
                            onChange={(e) => setDraftRule({ ...draftRule, mediumMaxTurnover: Number(e.target.value) || 0 })}
                            className="mt-1 w-full px-2 py-1 font-mono bg-white border border-slate-200 rounded"
                          />
                        </label>
                        <label className="block text-slate-600">
                          {tr('Balance Sheet', 'Total bilan')} ({draftRule.currency})
                          <input
                            type="number"
                            disabled={!canEditRules}
                            value={draftRule.mediumMaxBalanceSheet}
                            onChange={(e) => setDraftRule({ ...draftRule, mediumMaxBalanceSheet: Number(e.target.value) || 0 })}
                            className="mt-1 w-full px-2 py-1 font-mono bg-white border border-slate-200 rounded"
                          />
                        </label>
                      </div>
                    </div>

                    <div className="flex items-center justify-between pt-2">
                      <span className="text-slate-500">{draftRule.note}</span>
                      <button
                        type="submit"
                        disabled={!canEditRules || savingRule}
                        className="px-4 py-2 text-xs font-medium text-white bg-[#10233F] rounded-lg disabled:opacity-50 shrink-0"
                      >
                        {savingRule
                          ? tr('Saving...', 'Enregistrement...')
                          : canEditRules
                          ? tr('Save Jurisdiction Rule', 'Enregistrer la règle')
                          : tr('Operations Admin required', 'Rôle Admin requis')}
                      </button>
                    </div>
                  </form>
                )}
              </div>

              {/* Manual Classification Override */}
              <div className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-6 space-y-4">
                <h2 className="font-display text-base font-semibold text-[#10233F]">
                  {tr('Manual Company Size Override (Audited)', 'Dérogation manuelle de taille d’entreprise (auditée)')}
                </h2>
                <p className="text-xs text-slate-600">
                  {tr(
                    'Authorized Operations Admins or Risk Officers may resolve ambiguous criteria or apply an audited group-consolidation override.',
                    'Les administrateurs des opérations ou responsables des risques habilités peuvent lever une ambiguïté ou appliquer une dérogation de consolidation groupe.'
                  )}
                </p>
                <form onSubmit={handleSizeOverride} className="space-y-3 text-xs">
                  <div>
                    <label className="block font-medium text-slate-700 mb-1">{tr('Target Company', 'Entreprise concernée')}</label>
                    <select
                      value={overrideCompanyId}
                      onChange={(e) => setOverrideCompanyId(e.target.value)}
                      className="w-full px-3 py-2 border border-slate-200 rounded-lg bg-white"
                    >
                      {companies.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.legalName} ({c.country} · {tr('Current:', 'Actuel :')} {getSizeLabel(c.companySize)})
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block font-medium text-slate-700 mb-1">{tr('Override Size Category', 'Nouvelle catégorie de taille')}</label>
                    <select
                      value={overrideNewSize}
                      onChange={(e) => setOverrideNewSize(e.target.value as CompanySizeCategory)}
                      className="w-full px-3 py-2 border border-slate-200 rounded-lg bg-white"
                    >
                      {SIZE_TIERS.map((sz) => (
                        <option key={sz} value={sz}>
                          {getSizeLabel(sz)}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block font-medium text-slate-700 mb-1">{tr('Mandatory Audit Justification *', 'Justification d’audit obligatoire *')}</label>
                    <textarea
                      rows={2}
                      value={overrideReason}
                      onChange={(e) => setOverrideReason(e.target.value)}
                      placeholder={tr('e.g., Subsidiary of parent industrial group; elevated to Medium risk tier...', 'ex. : Filiale d’un groupe industriel ; reclassée en Moyenne entreprise...')}
                      className="w-full px-3 py-2 border border-slate-200 rounded-lg"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={!canOverrideSize || savingOverride}
                    className="w-full px-4 py-2 text-xs font-medium text-white bg-[#10233F] rounded-lg hover:bg-[#183256] disabled:opacity-50"
                  >
                    {savingOverride ? tr('Applying...', 'Application...') : tr('Apply Audited Size Override', 'Appliquer la dérogation auditée')}
                  </button>
                </form>
              </div>
            </div>

            {/* Companies Classification Status & History Table */}
            <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
              <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
                <h3 className="font-display text-base font-semibold text-[#10233F]">{tr('Company Size Classification Registry', 'Registre de classification des entreprises')}</h3>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="border-b border-slate-200 bg-[#F6F8FB] text-slate-600">
                      <th className="py-3 px-4">{tr('Company / Country', 'Entreprise / Pays')}</th>
                      <th className="py-3 px-4 text-right">{tr('Headcount', 'Effectif')}</th>
                      <th className="py-3 px-4 text-right">{tr('Annual Turnover', 'CA annuel')}</th>
                      <th className="py-3 px-4 text-right">{tr('Balance Sheet', 'Total bilan')}</th>
                      <th className="py-3 px-4">{tr('Size Tier', 'Catégorie')}</th>
                      <th className="py-3 px-4">{tr('Rule Status', 'Statut règle')}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {companies.map((c) => (
                      <tr key={c.id}>
                        <td className="py-3 px-4">
                          <div className="font-semibold text-[#10233F]">{c.legalName}</div>
                          <div className="text-slate-500">{c.country} ({c.jurisdictionCode})</div>
                        </td>
                        <td className="py-3 px-4 text-right font-mono tabular-nums">{c.employeeCount}</td>
                        <td className="py-3 px-4 text-right font-mono tabular-nums">
                          {c.annualTurnover ? `${c.preferredCurrency} ${c.annualTurnover.toLocaleString()}` : tr('Missing', 'Manquant')}
                        </td>
                        <td className="py-3 px-4 text-right font-mono tabular-nums">
                          {c.balanceSheetTotal ? `${c.preferredCurrency} ${c.balanceSheetTotal.toLocaleString()}` : tr('Missing', 'Manquant')}
                        </td>
                        <td className="py-3 px-4 font-medium text-[#10233F]">
                          {getSizeLabel(c.companySize)}
                        </td>
                        <td className="py-3 px-4">
                          {c.sizeClassificationStatus === 'ambiguous_review_required' ? (
                            <span className="inline-flex items-center gap-1 text-amber-700 font-medium">
                              <AlertTriangle className="w-3.5 h-3.5" />
                              {tr('Review required', 'Revue requise')}
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 text-emerald-700 font-medium">
                              <CheckCircle2 className="w-3.5 h-3.5" />
                              {c.sizeClassificationStatus === 'confirmed'
                                ? tr('Confirmed', 'Confirmé')
                                : tr('Overridden', 'Modifié manuellement')}
                            </span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {classHistory.length > 0 && (
              <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-3">
                <div className="flex items-center gap-2 text-sm font-semibold text-[#10233F]">
                  <History className="w-4 h-4 text-[#9C7A3E]" />
                  <span>{tr('Classification Audit History', 'Historique d’audit des classifications')}</span>
                </div>
                <div className="divide-y divide-slate-100 text-xs">
                  {classHistory.slice(0, 12).map((h) => (
                    <div key={h.id} className="py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                      <div>
                        <span className="font-semibold text-[#10233F]">
                          {companies.find((c) => c.id === h.companyId)?.legalName || h.companyId}
                        </span>{' '}
                        · {h.previousSize ? `${getSizeLabel(h.previousSize)} → ` : ''}
                        <strong>{getSizeLabel(h.newSize)}</strong>
                        <div className="text-slate-600 mt-0.5">{h.explanation}</div>
                      </div>
                      <div className="text-slate-500 text-right shrink-0">
                        <div>{h.changedBy}</div>
                        <div className="tabular-nums">
                          {formatLocalizedDateTime(h.changedAt, activeUser?.preferredDateFormat, activeUser?.preferredTimeZone)}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {/* TAB 3: CONFIGURABLE DOCUMENT REQUIREMENT RULES */}
        {tab === 'documents' && (() => {
          const activeDocRule =
            draftDocRules.find((r) => r.id === selectedDocRuleId) || draftDocRules[0];
          const isActiveRuleEditable = Boolean(
            activeDocRule &&
              canEditDocRules &&
              (isAdminActor || activeDocRule.institutionOrgId === workspace?.actor.organizationId)
          );
          const updateActiveRule = (nextRule: DocumentRequirementRule) => {
            setDraftDocRules((prev) =>
              prev.map((r) => (r.id === nextRule.id ? { ...nextRule, updatedAt: new Date().toISOString() } : r))
            );
          };

          const handleCloneForInstitution = (sourceRule: DocumentRequirementRule) => {
            const actorOrgId = workspace?.actor.organizationId;
            const actorOrgName =
              workspace?.organizations.find((o) => o.id === actorOrgId)?.name ||
              tr('Institution', 'Établissement');
            const cloned: DocumentRequirementRule = {
              id: `rule-${actorOrgId}-${sourceRule.financingType}-${Date.now()}`,
              financingType: sourceRule.financingType,
              countryCode: sourceRule.countryCode,
              institutionOrgId: actorOrgId,
              institutionName: actorOrgName,
              title: `${actorOrgName} — ${getFinancingTypeLabel(sourceRule.financingType, lang)}`,
              updatedAt: new Date().toISOString(),
              items: JSON.parse(JSON.stringify(sourceRule.items)),
            };
            setDraftDocRules((prev) => [...prev, cloned]);
            setSelectedDocRuleId(cloned.id);
          };

          return (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              <div className="lg:col-span-4 space-y-3">
                <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-3">
                  <div className="flex items-center justify-between">
                    <h2 className="font-display text-sm font-semibold text-[#10233F]">
                      {tr('Checklist Rules', 'Règles de checklist')} ({draftDocRules.length})
                    </h2>
                    <button
                      type="button"
                      disabled={!canEditDocRules}
                      onClick={() => {
                        const actorOrgName =
                          workspace?.organizations.find((o) => o.id === workspace?.actor.organizationId)?.name ||
                          tr('Institution', 'Établissement');
                        const newRule: DocumentRequirementRule = {
                          id: `rule-custom-${Date.now()}`,
                          financingType: 'debt_loan',
                          countryCode: 'ALL',
                          institutionOrgId: workspace?.actor.organizationId,
                          institutionName: actorOrgName,
                          title: `${actorOrgName} — ${tr('Custom Checklist', 'Checklist personnalisée')}`,
                          updatedAt: new Date().toISOString(),
                          items: [
                            {
                              id: `req-${Date.now()}`,
                              label: tr('Commercial registry extract & KYC package', 'Extrait Kbis / registre du commerce & dossier KYC'),
                              category: 'Company',
                              required: true,
                            },
                          ],
                        };
                        setDraftDocRules((prev) => [...prev, newRule]);
                        setSelectedDocRuleId(newRule.id);
                      }}
                      className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-[#10233F] border border-slate-200 rounded-lg hover:bg-slate-50 disabled:opacity-40"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>{tr('Add rule', 'Ajouter une règle')}</span>
                    </button>
                  </div>

                  <div className="space-y-1.5 max-h-[520px] overflow-y-auto">
                    {draftDocRules.map((rule) => {
                      const isOwn = rule.institutionOrgId === workspace?.actor.organizationId;
                      return (
                        <button
                          key={rule.id}
                          type="button"
                          onClick={() => setSelectedDocRuleId(rule.id)}
                          className={`w-full text-left p-3 rounded-lg border text-xs transition-colors ${
                            activeDocRule?.id === rule.id
                              ? 'bg-[#10233F] text-white border-[#10233F]'
                              : 'bg-[#F6F8FB] text-[#10233F] border-slate-200 hover:border-slate-400'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-semibold">{rule.title}</span>
                            {isOwn && (
                              <span
                                className={`text-[10px] px-1.5 py-0.5 rounded ${
                                  activeDocRule?.id === rule.id
                                    ? 'bg-white/20 text-white'
                                    : 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                                }`}
                              >
                                {tr('Yours', 'Votre règle')}
                              </span>
                            )}
                          </div>
                          <div
                            className={`text-[11px] mt-0.5 ${
                              activeDocRule?.id === rule.id ? 'text-slate-300' : 'text-slate-500'
                            }`}
                          >
                            {getFinancingTypeLabel(rule.financingType, lang)} · {rule.countryCode} ·{' '}
                            {rule.items.length} {tr('items', 'pièces')}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              <div className="lg:col-span-8 bg-white border border-slate-200 rounded-xl p-6 space-y-5">
                {activeDocRule ? (
                  <>
                    <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-100">
                      <div>
                        <h2 className="font-display text-lg font-bold text-[#10233F]">{activeDocRule.title}</h2>
                        <p className="text-xs text-slate-500 mt-0.5">
                          {tr(
                            'Tailor required vs optional checklist items shown dynamically in borrower financing requests and bank underwriting dossiers.',
                            'Adaptez les pièces obligatoires ou optionnelles affichées dynamiquement dans les demandes des entreprises et les dossiers bancaires.'
                          )}
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        {!isActiveRuleEditable && canEditDocRules && (
                          <button
                            type="button"
                            onClick={() => handleCloneForInstitution(activeDocRule)}
                            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-[#10233F] bg-[#FAF8F3] border border-[#9C7A3E] rounded-lg hover:bg-[#F3EFE4]"
                          >
                            <Copy className="w-3.5 h-3.5 text-[#9C7A3E]" />
                            <span>{tr('Customize for my institution', 'Personnaliser pour mon établissement')}</span>
                          </button>
                        )}
                        <button
                          type="button"
                          disabled={!isActiveRuleEditable || savingDocRules}
                          onClick={() => handleSaveDocRules(draftDocRules)}
                          className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-[#10233F] rounded-lg hover:bg-[#183256] disabled:opacity-50"
                        >
                          <Save className="w-3.5 h-3.5" />
                          <span>{savingDocRules ? tr('Saving...', 'Enregistrement...') : tr('Save Document Rules', 'Enregistrer les règles')}</span>
                        </button>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                      <div className="sm:col-span-1">
                        <label className="block font-medium text-slate-700 mb-1">{tr('Financing Type', 'Type de financement')}</label>
                        <select
                          disabled={!isActiveRuleEditable}
                          value={activeDocRule.financingType}
                          onChange={(e) =>
                            updateActiveRule({
                              ...activeDocRule,
                              financingType: e.target.value as FinancingType,
                            })
                          }
                          className="w-full px-3 py-2 border border-slate-200 rounded-lg bg-white"
                        >
                          {Object.keys(FINANCING_TYPE_LABELS).map((val) => (
                            <option key={val} value={val}>
                              {getFinancingTypeLabel(val, lang)}
                            </option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <label className="block font-medium text-slate-700 mb-1">{tr('Country Scope (ALL or ISO-2)', 'Périmètre pays (ALL ou ISO-2)')}</label>
                        <input
                          type="text"
                          disabled={!isActiveRuleEditable}
                          value={activeDocRule.countryCode}
                          onChange={(e) =>
                            updateActiveRule({
                              ...activeDocRule,
                              countryCode: e.target.value.toUpperCase().slice(0, 3) || 'ALL',
                            })
                          }
                          className="w-full px-3 py-2 border border-slate-200 rounded-lg font-mono"
                        />
                      </div>
                      <div>
                        <label className="block font-medium text-slate-700 mb-1">{tr('Checklist Title', 'Titre de la checklist')}</label>
                        <input
                          type="text"
                          disabled={!isActiveRuleEditable}
                          value={activeDocRule.title}
                          onChange={(e) =>
                            updateActiveRule({
                              ...activeDocRule,
                              title: e.target.value,
                            })
                          }
                          className="w-full px-3 py-2 border border-slate-200 rounded-lg"
                        />
                      </div>
                    </div>

                    <div className="space-y-3">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-semibold text-[#10233F]">{tr('Checklist Line Items', 'Pièces de la checklist')}</span>
                        <button
                          type="button"
                          disabled={!isActiveRuleEditable}
                          onClick={() =>
                            updateActiveRule({
                              ...activeDocRule,
                              items: [
                                ...activeDocRule.items,
                                {
                                  id: `req-${Date.now()}`,
                                  label: tr('New supporting document requirement', 'Nouveau document justificatif requis'),
                                  category: 'Financing Application',
                                  required: false,
                                },
                              ],
                            })
                          }
                          className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-[#10233F] border border-slate-200 rounded-lg hover:bg-slate-50 disabled:opacity-40"
                        >
                          <Plus className="w-3.5 h-3.5" />
                          <span>{tr('Add item', 'Ajouter une pièce')}</span>
                        </button>
                      </div>

                      <div className="space-y-2">
                        {activeDocRule.items.map((item, idx) => (
                          <div
                            key={item.id}
                            className="p-3 rounded-lg bg-[#FAFAF8] border border-slate-200 grid grid-cols-1 md:grid-cols-12 gap-2.5 items-center text-xs"
                          >
                            <div className="md:col-span-5">
                              <input
                                type="text"
                                disabled={!isActiveRuleEditable}
                                value={item.label}
                                onChange={(e) => {
                                  const nextItems = [...activeDocRule.items];
                                  nextItems[idx] = { ...item, label: e.target.value };
                                  updateActiveRule({ ...activeDocRule, items: nextItems });
                                }}
                                className="w-full px-2.5 py-1.5 border border-slate-200 rounded bg-white text-[#10233F]"
                              />
                            </div>
                            <div className="md:col-span-3">
                              <select
                                disabled={!isActiveRuleEditable}
                                value={item.category}
                                onChange={(e) => {
                                  const nextItems = [...activeDocRule.items];
                                  nextItems[idx] = {
                                    ...item,
                                    category: e.target.value as DocumentCentreCategory,
                                  };
                                  updateActiveRule({ ...activeDocRule, items: nextItems });
                                }}
                                className="w-full px-2.5 py-1.5 border border-slate-200 rounded bg-white text-[#10233F]"
                              >
                                {DOCUMENT_CENTRE_CATEGORIES.map((c) => (
                                  <option key={c} value={c}>
                                    {translateDocCategory(c, lang)}
                                  </option>
                                ))}
                              </select>
                            </div>
                            <div className="md:col-span-3 flex items-center gap-2">
                              <label className="inline-flex items-center gap-1.5 cursor-pointer">
                                <input
                                  type="checkbox"
                                  disabled={!isActiveRuleEditable}
                                  checked={item.required}
                                  onChange={(e) => {
                                    const nextItems = [...activeDocRule.items];
                                    nextItems[idx] = { ...item, required: e.target.checked };
                                    updateActiveRule({ ...activeDocRule, items: nextItems });
                                  }}
                                  className="rounded border-slate-300 text-[#10233F]"
                                />
                                <span className="font-medium text-[#10233F]">
                                  {item.required ? tr('Required', 'Obligatoire') : tr('Optional', 'Optionnel')}
                                </span>
                              </label>
                            </div>
                            <div className="md:col-span-1 flex justify-end">
                              <button
                                type="button"
                                disabled={!isActiveRuleEditable}
                                onClick={() => {
                                  const nextItems = activeDocRule.items.filter((_, i) => i !== idx);
                                  updateActiveRule({ ...activeDocRule, items: nextItems });
                                }}
                                title={tr('Remove checklist item', 'Supprimer la pièce')}
                                className="p-1.5 text-slate-400 hover:text-red-700 disabled:opacity-40"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  </>
                ) : (
                  <p className="text-xs text-slate-500">{tr('Select or add a document requirement checklist rule.', 'Sélectionnez ou ajoutez une règle de checklist documentaire.')}</p>
                )}
              </div>
            </div>
          );
        })()}
      </div>
    </PortalLayout>
  );
};
