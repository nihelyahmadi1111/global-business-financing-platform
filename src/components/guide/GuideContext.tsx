import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useWorkspace } from '../../context/WorkspaceContext.tsx';
import { getDefaultCurrencyForCountry } from '../../data/countryConfig.ts';
import {
  FINANCING_PURPOSE_OPTIONS,
  getTaxonomyItemById,
  recommendFinancingSolutions,
  type FinancingAssetChoice,
  type FinancingJourneyInputs,
  type FinancingPurposeId,
  type FinancingTimingChoice,
  type RecommendedSolutionMatch,
} from '../../config/financingTaxonomy.ts';
import {
  GUIDE_ROOT_NODE_ID,
  buildGuideDestinationUrl,
  getPlannedAlternativeUrl,
  resolveGuideNode,
  resolveGuideOptions,
  type GuideDynamicContext,
  type GuideNode,
  type GuideRole,
  type ResolvedGuideOption,
} from '../../config/guideFlowsConfig.ts';
import type { RouteRegistryEntry } from '../../config/routeRegistry.ts';

const RECENT_PATHS_STORAGE_KEY = 'gbfp_recent_guide_paths_v1';

export interface GuideHistoryStep {
  nodeId: string;
  question_en: string;
  question_fr: string;
  chosenOptionId: string;
  chosenLabel_en: string;
  chosenLabel_fr: string;
}

export interface RecentGuidePath {
  role: GuideRole;
  firstChoiceId: string;
  label_en: string;
  label_fr: string;
  destinationId: string;
  url: string;
  saved?: boolean;
}

export interface PlannedGuideNotice {
  option: ResolvedGuideOption;
  entry: RouteRegistryEntry;
  alternative: { url: string; entry: RouteRegistryEntry } | null;
}

export type FinancingAmountBand = 'under_50k' | '50k_250k' | '250k_1m' | 'over_1m';

export interface FinancingJourneyState {
  active: boolean;
  step: 1 | 2 | 3;
  purpose?: FinancingPurposeId;
  amountBand?: FinancingAmountBand;
  exactAmount: string;
  currency: string;
  timing?: FinancingTimingChoice;
  assetsAvailable?: FinancingAssetChoice;
  selectedCompareIds: string[];
}

export interface KnownCompanySummary {
  countryCode?: string;
  preferredCurrency?: string;
  hasExistingFinancials: boolean;
  latestFyLabel?: string;
}

interface GuideContextValue {
  isOpen: boolean;
  role: GuideRole;
  currentNode: GuideNode | undefined;
  currentOptions: ResolvedGuideOption[];
  history: GuideHistoryStep[];
  summaryMode: boolean;
  plannedNotice: PlannedGuideNotice | null;
  recentPaths: RecentGuidePath[];
  financingJourney: FinancingJourneyState;
  financingMatches: RecommendedSolutionMatch[];
  knownCompanySummary: KnownCompanySummary;
  openGuide: (
    overrideRole?: GuideRole,
    options?: { atSummary?: boolean; startFinancingJourney?: boolean }
  ) => void;
  closeGuide: () => void;
  selectOption: (option: ResolvedGuideOption) => void;
  goBack: () => void;
  toggleSummaryMode: () => void;
  jumpToHistoryIndex: (index: number) => void;
  resetGuide: () => void;
  openPlannedAlternative: () => void;
  dismissPlannedNotice: () => void;
  registerFullMenuHandler: (handler: () => void) => () => void;
  triggerFullMenu: () => void;
  startFinancingJourneyFlow: () => void;
  setFinancingPurpose: (purpose: FinancingPurposeId) => void;
  updateFinancingContext: (
    patch: Partial<
      Pick<
        FinancingJourneyState,
        'amountBand' | 'exactAmount' | 'currency' | 'timing' | 'assetsAvailable'
      >
    >
  ) => void;
  goToFinancingStep: (step: 1 | 2 | 3) => void;
  toggleCompareSolution: (solutionId: string) => void;
  openSolutionFromGuide: (solutionId: string) => void;
  openCompareFromGuide: (ids?: string[]) => void;
  launchFinancingRequestFromGuide: (solutionId: string) => void;
  saveFinancingMatchForLater: (solutionId: string) => void;
}

const GuideContext = createContext<GuideContextValue | undefined>(undefined);

function loadRecentPaths(): RecentGuidePath[] {
  try {
    const raw = window.localStorage.getItem(RECENT_PATHS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item): item is RecentGuidePath =>
        Boolean(item) &&
        (item.role === 'business' || item.role === 'lender' || item.role === 'partner') &&
        typeof item.url === 'string' &&
        typeof item.destinationId === 'string' &&
        typeof item.label_en === 'string' &&
        typeof item.label_fr === 'string'
    );
  } catch {
    return [];
  }
}

function saveRecentPaths(paths: RecentGuidePath[]) {
  try {
    window.localStorage.setItem(RECENT_PATHS_STORAGE_KEY, JSON.stringify(paths));
  } catch {
    // non-fatal if storage blocked
  }
}

function bandToApproximateAmount(band?: FinancingAmountBand): string | undefined {
  switch (band) {
    case 'under_50k':
      return '35000';
    case '50k_250k':
      return '150000';
    case '250k_1m':
      return '500000';
    case 'over_1m':
      return '1500000';
    default:
      return undefined;
  }
}

export const GuideProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { workspace, activeOrg } = useWorkspace();
  const navigate = useNavigate();

  const derivedRole: GuideRole = useMemo(() => {
    const acct = workspace?.actor.accountType;
    if (acct === 'lender') return 'lender';
    if (acct === 'partner') return 'partner';
    return 'business';
  }, [workspace?.actor.accountType]);

  const company = workspace?.companies[0];
  const companyYears = useMemo(() => {
    if (!company) return [];
    return (workspace?.financialYears ?? [])
      .filter((f) => f.companyId === company.id)
      .sort((a, b) => b.fiscalYear - a.fiscalYear);
  }, [company, workspace?.financialYears]);

  const defaultCurrency = useMemo(
    () =>
      company?.preferredCurrency ||
      companyYears[0]?.currency ||
      getDefaultCurrencyForCountry(company?.jurisdictionCode) ||
      'EUR',
    [company?.preferredCurrency, company?.jurisdictionCode, companyYears]
  );

  const knownCompanySummary: KnownCompanySummary = useMemo(() => {
    const latestFy = companyYears[0];
    const hasExistingFinancials = Boolean(
      latestFy &&
        (latestFy.revenue !== null ||
          latestFy.ebitdaOverride !== null ||
          latestFy.cashAndEquivalents !== null ||
          latestFy.shareCapital !== null)
    );
    return {
      countryCode: company?.jurisdictionCode || activeOrg?.jurisdictionCode,
      preferredCurrency: company?.preferredCurrency || latestFy?.currency,
      hasExistingFinancials,
      latestFyLabel: latestFy?.label,
    };
  }, [activeOrg?.jurisdictionCode, company?.jurisdictionCode, company?.preferredCurrency, companyYears]);

  const [isOpen, setIsOpen] = useState(false);
  const [role, setRole] = useState<GuideRole>(derivedRole);
  const [currentNodeId, setCurrentNodeId] = useState<string>(GUIDE_ROOT_NODE_ID[derivedRole]);
  const [history, setHistory] = useState<GuideHistoryStep[]>([]);
  const [summaryMode, setSummaryMode] = useState(false);
  const [plannedNotice, setPlannedNotice] = useState<PlannedGuideNotice | null>(null);
  const [allRecentPaths, setAllRecentPaths] = useState<RecentGuidePath[]>(() => loadRecentPaths());
  const [fullMenuHandlers, setFullMenuHandlers] = useState<Array<() => void>>([]);

  const [financingJourney, setFinancingJourney] = useState<FinancingJourneyState>({
    active: false,
    step: 1,
    exactAmount: '',
    currency: defaultCurrency,
    selectedCompareIds: [],
  });

  useEffect(() => {
    setFinancingJourney((prev) => ({
      ...prev,
      currency: prev.currency || defaultCurrency,
    }));
  }, [defaultCurrency]);

  useEffect(() => {
    setRole(derivedRole);
    setCurrentNodeId(GUIDE_ROOT_NODE_ID[derivedRole]);
    setHistory([]);
    setSummaryMode(false);
    setPlannedNotice(null);
    setFinancingJourney({
      active: false,
      step: 1,
      exactAmount: '',
      currency: defaultCurrency,
      selectedCompareIds: [],
    });
  }, [derivedRole, defaultCurrency]);

  const dynamicContext: GuideDynamicContext = useMemo(() => {
    const draftApplication = (workspace?.applications ?? []).find((a) => a.status === 'draft');
    const grantedApplications = (workspace?.applications ?? []).filter((a) => a.accessGrantedForViewer);

    return {
      role,
      company,
      companyCountryCode: company?.jurisdictionCode || activeOrg?.jurisdictionCode,
      latestFinancialYear: companyYears[0],
      draftApplication,
      grantedApplications,
      allCompanies: workspace?.companies ?? [],
      activeOrg: activeOrg ?? undefined,
      partnerSubcategory: activeOrg?.partnerSubcategory,
    };
  }, [role, workspace, activeOrg, company, companyYears]);

  const currentNode = useMemo(
    () => resolveGuideNode(currentNodeId, dynamicContext),
    [currentNodeId, dynamicContext]
  );

  const currentOptions = useMemo(() => {
    if (!currentNode) return [];
    return resolveGuideOptions(currentNode, dynamicContext);
  }, [currentNode, dynamicContext]);

  const financingMatches: RecommendedSolutionMatch[] = useMemo(() => {
    if (!financingJourney.active || !financingJourney.purpose) return [];
    const inputs: FinancingJourneyInputs = {
      purpose: financingJourney.purpose,
      amountBand: financingJourney.amountBand,
      exactAmount: financingJourney.exactAmount || undefined,
      currency: financingJourney.currency || undefined,
      timing: financingJourney.timing,
      assetsAvailable: financingJourney.assetsAvailable,
      countryCode: knownCompanySummary.countryCode,
      hasExistingFinancials: knownCompanySummary.hasExistingFinancials,
    };
    return recommendFinancingSolutions(inputs);
  }, [
    financingJourney.active,
    financingJourney.amountBand,
    financingJourney.assetsAvailable,
    financingJourney.currency,
    financingJourney.exactAmount,
    financingJourney.purpose,
    financingJourney.timing,
    knownCompanySummary.countryCode,
    knownCompanySummary.hasExistingFinancials,
  ]);

  const recentPaths = useMemo(
    () => allRecentPaths.filter((p) => p.role === derivedRole).slice(0, 4),
    [allRecentPaths, derivedRole]
  );

  const recordRecentPath = useCallback((entry: RecentGuidePath) => {
    setAllRecentPaths((prev) => {
      const sameRole = prev.filter((p) => p.role === entry.role && p.url !== entry.url);
      const otherRoles = prev.filter((p) => p.role !== entry.role);
      const updated = [entry, ...sameRole].slice(0, 4).concat(otherRoles);
      saveRecentPaths(updated);
      return updated;
    });
  }, []);

  const startFinancingJourneyFlow = useCallback(() => {
    setRole('business');
    setSummaryMode(false);
    setPlannedNotice(null);
    setHistory([
      {
        nodeId: 'biz_q0',
        question_en: 'What would you like to achieve today?',
        question_fr: 'Que souhaitez-vous accomplir aujourd’hui ?',
        chosenOptionId: 'financing_journey',
        chosenLabel_en: 'Find financing',
        chosenLabel_fr: 'Trouver un financement',
      },
    ]);
    setFinancingJourney((prev) => ({
      active: true,
      step: 1,
      purpose: prev.purpose,
      amountBand: prev.amountBand,
      exactAmount: prev.exactAmount,
      currency: prev.currency || defaultCurrency,
      timing: prev.timing,
      assetsAvailable: prev.assetsAvailable,
      selectedCompareIds: [],
    }));
    setIsOpen(true);
  }, [defaultCurrency]);

  const openGuide = useCallback(
    (
      overrideRole?: GuideRole,
      options?: { atSummary?: boolean; startFinancingJourney?: boolean }
    ) => {
      const targetRole = overrideRole ?? derivedRole;
      setRole(targetRole);
      if (options?.startFinancingJourney && targetRole === 'business') {
        startFinancingJourneyFlow();
        return;
      }
      if (options?.atSummary && (history.length > 0 || financingJourney.active)) {
        if (financingJourney.active) {
          setSummaryMode(false);
          setPlannedNotice(null);
          setIsOpen(true);
          return;
        }
        setSummaryMode(true);
        setPlannedNotice(null);
        setIsOpen(true);
        return;
      }
      setCurrentNodeId(GUIDE_ROOT_NODE_ID[targetRole]);
      setHistory([]);
      setSummaryMode(false);
      setPlannedNotice(null);
      setFinancingJourney((prev) => ({
        ...prev,
        active: false,
        step: 1,
      }));
      setIsOpen(true);
    },
    [derivedRole, financingJourney.active, history.length, startFinancingJourneyFlow]
  );

  const closeGuide = useCallback(() => {
    setIsOpen(false);
    setSummaryMode(false);
    setPlannedNotice(null);
  }, []);

  const resetGuide = useCallback(() => {
    setCurrentNodeId(GUIDE_ROOT_NODE_ID[role]);
    setHistory([]);
    setSummaryMode(false);
    setPlannedNotice(null);
    setFinancingJourney({
      active: false,
      step: 1,
      exactAmount: '',
      currency: defaultCurrency,
      selectedCompareIds: [],
    });
  }, [defaultCurrency, role]);

  const goBack = useCallback(() => {
    if (plannedNotice) {
      setPlannedNotice(null);
      return;
    }
    if (summaryMode) {
      setSummaryMode(false);
      return;
    }
    if (financingJourney.active) {
      if (financingJourney.step === 3) {
        setFinancingJourney((prev) => ({ ...prev, step: 2 }));
        return;
      }
      if (financingJourney.step === 2) {
        setFinancingJourney((prev) => ({ ...prev, step: 1 }));
        return;
      }
      setFinancingJourney((prev) => ({ ...prev, active: false, step: 1 }));
      setHistory([]);
      setCurrentNodeId(GUIDE_ROOT_NODE_ID[role]);
      return;
    }
    if (history.length === 0) return;
    const prevStep = history[history.length - 1];
    setHistory((prev) => prev.slice(0, -1));
    setCurrentNodeId(prevStep.nodeId);
  }, [financingJourney.active, financingJourney.step, history, plannedNotice, role, summaryMode]);

  const toggleSummaryMode = useCallback(() => {
    setPlannedNotice(null);
    setSummaryMode((prev) => !prev);
  }, []);

  const jumpToHistoryIndex = useCallback(
    (index: number) => {
      const step = history[index];
      if (!step) return;
      if (financingJourney.active) {
        setFinancingJourney((prev) => ({ ...prev, active: false, step: 1 }));
      }
      setHistory((prev) => prev.slice(0, index));
      setCurrentNodeId(step.nodeId);
      setSummaryMode(false);
      setPlannedNotice(null);
    },
    [financingJourney.active, history]
  );

  const selectOption = useCallback(
    (option: ResolvedGuideOption) => {
      if (!currentNode) return;

      if (option.startsFinancingJourney) {
        startFinancingJourneyFlow();
        return;
      }

      const stepRecord: GuideHistoryStep = {
        nodeId: currentNode.id,
        question_en: currentNode.question_en,
        question_fr: currentNode.question_fr,
        chosenOptionId: option.id,
        chosenLabel_en: option.label_en,
        chosenLabel_fr: option.label_fr,
      };

      const firstChoiceId = history[0]?.chosenOptionId || option.id;

      if (option.isPlanned && option.registryEntry) {
        const alternative = getPlannedAlternativeUrl(option.registryEntry, role, firstChoiceId);
        setPlannedNotice({
          option,
          entry: option.registryEntry,
          alternative,
        });
        return;
      }

      if (option.destinationId && option.registryEntry) {
        const url = buildGuideDestinationUrl(option, firstChoiceId);
        if (!url) return;
        setHistory((prev) => [...prev, stepRecord]);
        recordRecentPath({
          role,
          firstChoiceId,
          label_en: option.label_en,
          label_fr: option.label_fr,
          destinationId: option.registryEntry.id,
          url,
        });
        setIsOpen(false);
        setSummaryMode(false);
        setPlannedNotice(null);
        navigate(url);
        return;
      }

      if (option.nextNodeId) {
        const resolvedNext = resolveGuideNode(option.nextNodeId, dynamicContext);
        if (resolvedNext) {
          setHistory((prev) => [...prev, stepRecord]);
          setCurrentNodeId(resolvedNext.id);
          setSummaryMode(false);
          setPlannedNotice(null);
        }
      }
    },
    [currentNode, dynamicContext, history, navigate, recordRecentPath, role, startFinancingJourneyFlow]
  );

  const openPlannedAlternative = useCallback(() => {
    if (!plannedNotice?.alternative) return;
    const { url, entry } = plannedNotice.alternative;
    const firstChoiceId = history[0]?.chosenOptionId || plannedNotice.option.id;
    recordRecentPath({
      role,
      firstChoiceId,
      label_en: entry.label_en,
      label_fr: entry.label_fr,
      destinationId: entry.id,
      url,
    });
    setIsOpen(false);
    setPlannedNotice(null);
    setSummaryMode(false);
    navigate(url);
  }, [history, navigate, plannedNotice, recordRecentPath, role]);

  const dismissPlannedNotice = useCallback(() => {
    setPlannedNotice(null);
  }, []);

  const registerFullMenuHandler = useCallback((handler: () => void) => {
    setFullMenuHandlers((prev) => [...prev, handler]);
    return () => {
      setFullMenuHandlers((prev) => prev.filter((h) => h !== handler));
    };
  }, []);

  const triggerFullMenu = useCallback(() => {
    setIsOpen(false);
    setSummaryMode(false);
    setPlannedNotice(null);
    fullMenuHandlers.forEach((fn) => fn());
  }, [fullMenuHandlers]);

  const setFinancingPurpose = useCallback((purpose: FinancingPurposeId) => {
    const purposeMeta = FINANCING_PURPOSE_OPTIONS.find((p) => p.id === purpose);
    setFinancingJourney((prev) => ({
      ...prev,
      active: true,
      purpose,
      step: 2,
      selectedCompareIds: [],
    }));
    if (purposeMeta) {
      setHistory([
        {
          nodeId: 'biz_q0',
          question_en: 'What would you like to achieve today?',
          question_fr: 'Que souhaitez-vous accomplir aujourd’hui ?',
          chosenOptionId: 'financing_journey',
          chosenLabel_en: 'Find financing',
          chosenLabel_fr: 'Trouver un financement',
        },
        {
          nodeId: 'financing_purpose',
          question_en: 'What do you need financing for?',
          question_fr: 'Pour quel besoin recherchez-vous un financement ?',
          chosenOptionId: purposeMeta.id,
          chosenLabel_en: purposeMeta.label_en,
          chosenLabel_fr: purposeMeta.label_fr,
        },
      ]);
    }
  }, []);

  const updateFinancingContext = useCallback(
    (
      patch: Partial<
        Pick<
          FinancingJourneyState,
          'amountBand' | 'exactAmount' | 'currency' | 'timing' | 'assetsAvailable'
        >
      >
    ) => {
      setFinancingJourney((prev) => ({ ...prev, ...patch }));
    },
    []
  );

  const goToFinancingStep = useCallback((step: 1 | 2 | 3) => {
    setSummaryMode(false);
    setFinancingJourney((prev) => ({ ...prev, step }));
  }, []);

  const toggleCompareSolution = useCallback((solutionId: string) => {
    setFinancingJourney((prev) => {
      const exists = prev.selectedCompareIds.includes(solutionId);
      if (exists) {
        return {
          ...prev,
          selectedCompareIds: prev.selectedCompareIds.filter((id) => id !== solutionId),
        };
      }
      const next = [...prev.selectedCompareIds, solutionId].slice(0, 3);
      return { ...prev, selectedCompareIds: next };
    });
  }, []);

  const openSolutionFromGuide = useCallback(
    (solutionId: string) => {
      const item = getTaxonomyItemById(solutionId);
      const url = `/business/financing/solutions/${encodeURIComponent(
        solutionId
      )}?fromGuide=1&guideChoice=financing_journey`;
      if (item) {
        recordRecentPath({
          role: 'business',
          firstChoiceId: 'financing_journey',
          label_en: item.name_en,
          label_fr: item.name_fr,
          destinationId: 'biz_financing_solution',
          url,
        });
      }
      setIsOpen(false);
      navigate(url);
    },
    [navigate, recordRecentPath]
  );

  const openCompareFromGuide = useCallback(
    (ids?: string[]) => {
      const targetIds =
        ids && ids.length > 0
          ? ids
          : financingJourney.selectedCompareIds.length > 0
          ? financingJourney.selectedCompareIds
          : financingMatches.map((m) => m.item.id);
      const cleanIds = targetIds.slice(0, 3).join(',');
      const url = `/business/financing/compare?ids=${encodeURIComponent(
        cleanIds
      )}&fromGuide=1&guideChoice=financing_journey`;
      recordRecentPath({
        role: 'business',
        firstChoiceId: 'financing_journey',
        label_en: 'Compare financing options',
        label_fr: 'Comparer les solutions de financement',
        destinationId: 'biz_financing_compare',
        url,
      });
      setIsOpen(false);
      navigate(url);
    },
    [financingJourney.selectedCompareIds, financingMatches, navigate, recordRecentPath]
  );

  const launchFinancingRequestFromGuide = useCallback(
    (solutionId: string) => {
      const item = getTaxonomyItemById(solutionId);
      const params = new URLSearchParams();
      params.set('wizard', 'open');
      params.set('taxonomyId', solutionId);
      const amt =
        financingJourney.exactAmount.trim() ||
        bandToApproximateAmount(financingJourney.amountBand);
      if (amt) params.set('amount', amt);
      if (financingJourney.currency) params.set('currency', financingJourney.currency);
      if (financingJourney.timing) params.set('timing', financingJourney.timing);
      if (knownCompanySummary.hasExistingFinancials) {
        params.set('useLatestDiagnostic', '1');
      }
      params.set('fromGuide', '1');
      params.set('guideChoice', 'financing_journey');

      const url = `/business/financing-requests?${params.toString()}`;
      if (item) {
        recordRecentPath({
          role: 'business',
          firstChoiceId: 'financing_journey',
          label_en: `Request: ${item.name_en}`,
          label_fr: `Demande : ${item.name_fr}`,
          destinationId: 'biz_start_request',
          url,
        });
      }
      setIsOpen(false);
      navigate(url);
    },
    [
      financingJourney.amountBand,
      financingJourney.currency,
      financingJourney.exactAmount,
      financingJourney.timing,
      knownCompanySummary.hasExistingFinancials,
      navigate,
      recordRecentPath,
    ]
  );

  const saveFinancingMatchForLater = useCallback(
    (solutionId: string) => {
      const item = getTaxonomyItemById(solutionId);
      if (!item) return;
      const url = `/business/financing/solutions/${encodeURIComponent(
        solutionId
      )}?fromGuide=1&guideChoice=financing_journey`;
      recordRecentPath({
        role: 'business',
        firstChoiceId: 'financing_journey',
        label_en: `${item.name_en} (Saved)`,
        label_fr: `${item.name_fr} (Enregistré)`,
        destinationId: 'biz_financing_solution',
        url,
        saved: true,
      });
    },
    [recordRecentPath]
  );

  const value = useMemo(
    () => ({
      isOpen,
      role,
      currentNode,
      currentOptions,
      history,
      summaryMode,
      plannedNotice,
      recentPaths,
      financingJourney,
      financingMatches,
      knownCompanySummary,
      openGuide,
      closeGuide,
      selectOption,
      goBack,
      toggleSummaryMode,
      jumpToHistoryIndex,
      resetGuide,
      openPlannedAlternative,
      dismissPlannedNotice,
      registerFullMenuHandler,
      triggerFullMenu,
      startFinancingJourneyFlow,
      setFinancingPurpose,
      updateFinancingContext,
      goToFinancingStep,
      toggleCompareSolution,
      openSolutionFromGuide,
      openCompareFromGuide,
      launchFinancingRequestFromGuide,
      saveFinancingMatchForLater,
    }),
    [
      isOpen,
      role,
      currentNode,
      currentOptions,
      history,
      summaryMode,
      plannedNotice,
      recentPaths,
      financingJourney,
      financingMatches,
      knownCompanySummary,
      openGuide,
      closeGuide,
      selectOption,
      goBack,
      toggleSummaryMode,
      jumpToHistoryIndex,
      resetGuide,
      openPlannedAlternative,
      dismissPlannedNotice,
      registerFullMenuHandler,
      triggerFullMenu,
      startFinancingJourneyFlow,
      setFinancingPurpose,
      updateFinancingContext,
      goToFinancingStep,
      toggleCompareSolution,
      openSolutionFromGuide,
      openCompareFromGuide,
      launchFinancingRequestFromGuide,
      saveFinancingMatchForLater,
    ]
  );

  return <GuideContext.Provider value={value}>{children}</GuideContext.Provider>;
};

export function useGuide(): GuideContextValue {
  const ctx = useContext(GuideContext);
  if (!ctx) {
    throw new Error('useGuide must be used inside GuideProvider');
  }
  return ctx;
}
