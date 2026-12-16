import { useCallback, useEffect, useState } from 'react';
import type {
  BusinessInsuranceCategory,
  GuaranteeConfig,
  GuaranteeCountry,
  GuaranteeCountryCode,
  GuaranteeInstitution,
  GuaranteeProgramme,
  GuaranteeRegion,
  InsuranceProduct,
  InsuranceProvider,
  ProgrammeBank,
  ProgrammeDocument,
  ProgrammeRule,
  ProgrammeStatusHistory,
  ProgrammeVersion,
} from '../types/guarantees.ts';

export interface EnrichedGuaranteeCountry extends GuaranteeCountry {
  institutionsCount: number;
  catalogueProgrammesCount: number;
  verifiedProgrammesCount: number;
}

export interface EnrichedGuaranteeProgramme extends GuaranteeProgramme {
  isVerified: boolean;
  isStale: boolean;
  rulesCount: number;
  documentsCount: number;
}

export interface GuaranteesCataloguePayload {
  countries: EnrichedGuaranteeCountry[];
  regions: GuaranteeRegion[];
  institutions: GuaranteeInstitution[];
  programmes: EnrichedGuaranteeProgramme[];
  rules: ProgrammeRule[];
  documents: ProgrammeDocument[];
  banks: ProgrammeBank[];
  versions: ProgrammeVersion[];
  statusHistory: ProgrammeStatusHistory[];
  insuranceProviders: InsuranceProvider[];
  insuranceProducts: InsuranceProduct[];
  exportRiskReferences: {
    countryCode: GuaranteeCountryCode;
    agencyName: string;
    officialUrl: string;
    note: string;
  }[];
  businessInsuranceCategories: BusinessInsuranceCategory[];
  tradeExplainer: {
    instrument: string;
    coversWhat: string;
    whoPays: string;
    typicalUseCase: string;
    keyDifference: string;
  }[];
  config: GuaranteeConfig;
}

const COMPARE_STORAGE_KEY = 'guarantees_compare_ids_v1';
const INCLUDE_DEMO_KEY = 'guarantees_include_demo_v1';

export function useGuaranteesCatalogue() {
  const [includeDemo, setIncludeDemoState] = useState<boolean>(() => {
    try {
      const saved = localStorage.getItem(INCLUDE_DEMO_KEY);
      return saved === null ? true : saved === 'true';
    } catch {
      return true;
    }
  });

  const [compareIds, setCompareIds] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem(COMPARE_STORAGE_KEY);
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed.slice(0, 4) : [];
    } catch {
      return [];
    }
  });

  const [catalogue, setCatalogue] = useState<GuaranteesCataloguePayload | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  const setIncludeDemo = useCallback((next: boolean) => {
    setIncludeDemoState(next);
    try {
      localStorage.setItem(INCLUDE_DEMO_KEY, String(next));
    } catch {
      // ignore storage quota errors
    }
  }, []);

  const persistCompare = useCallback((nextIds: string[]) => {
    setCompareIds(nextIds);
    try {
      localStorage.setItem(COMPARE_STORAGE_KEY, JSON.stringify(nextIds));
    } catch {
      // ignore
    }
  }, []);

  const toggleCompare = useCallback(
    (programmeId: string): { ok: boolean; reason?: string } => {
      if (compareIds.includes(programmeId)) {
        persistCompare(compareIds.filter((id) => id !== programmeId));
        return { ok: true };
      }
      if (compareIds.length >= 4) {
        return {
          ok: false,
          reason: 'Maximum of 4 programmes can be compared side-by-side. Remove one before adding another.',
        };
      }
      persistCompare([...compareIds, programmeId]);
      return { ok: true };
    },
    [compareIds, persistCompare]
  );

  const clearCompare = useCallback(() => {
    persistCompare([]);
  }, [persistCompare]);

  const refreshCatalogue = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`/api/guarantees/catalogue?includeDemo=${includeDemo ? 'true' : 'false'}`);
      if (!res.ok) throw new Error('Unable to load guarantees catalogue');
      const json = (await res.json()) as GuaranteesCataloguePayload;
      setCatalogue(json);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load guarantees catalogue');
    } finally {
      setLoading(false);
    }
  }, [includeDemo]);

  useEffect(() => {
    void refreshCatalogue();
  }, [refreshCatalogue]);

  return {
    catalogue,
    loading,
    error,
    includeDemo,
    setIncludeDemo,
    compareIds,
    setCompareIds: persistCompare,
    toggleCompare,
    clearCompare,
    refreshCatalogue,
  };
}
