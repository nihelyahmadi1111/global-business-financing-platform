import { findWorldCountry } from './worldCountries.ts';

export type Priority12Code =
  | 'CH'
  | 'FR'
  | 'NL'
  | 'US'
  | 'BE'
  | 'LU'
  | 'MT'
  | 'CA'
  | 'PL'
  | 'CZ'
  | 'IE'
  | 'DK';

export type CorridorStatus = 'live_marketplace' | 'readiness_export_only';

export interface PriorityCountryConfig {
  code: Priority12Code;
  name: string;
  defaultCurrency: string;
  region: string;
  coverageStatus: 'priority';
  corridorStatus?: CorridorStatus;
  registryHint: string;
}

export const PRIORITY_12_COUNTRIES: PriorityCountryConfig[] = [
  {
    code: 'CH',
    name: 'Switzerland',
    defaultCurrency: 'CHF',
    region: 'Europe',
    coverageStatus: 'priority',
    registryHint: 'Swiss Zefix / UID Commercial Register',
  },
  {
    code: 'FR',
    name: 'France',
    defaultCurrency: 'EUR',
    region: 'Europe',
    coverageStatus: 'priority',
    registryHint: 'INSEE SIREN / SIRET & RNE',
  },
  {
    code: 'NL',
    name: 'Netherlands',
    defaultCurrency: 'EUR',
    region: 'Europe',
    coverageStatus: 'priority',
    registryHint: 'KVK Handelsregister',
  },
  {
    code: 'US',
    name: 'United States',
    defaultCurrency: 'USD',
    region: 'North America',
    coverageStatus: 'priority',
    registryHint: 'State Secretary of State / EIN',
  },
  {
    code: 'BE',
    name: 'Belgium',
    defaultCurrency: 'EUR',
    region: 'Europe',
    coverageStatus: 'priority',
    registryHint: 'Crossroads Bank for Enterprises (KBO/BCE)',
  },
  {
    code: 'LU',
    name: 'Luxembourg',
    defaultCurrency: 'EUR',
    region: 'Europe',
    coverageStatus: 'priority',
    registryHint: 'Registre de Commerce et des Sociétés (RCS)',
  },
  {
    code: 'MT',
    name: 'Malta',
    defaultCurrency: 'EUR',
    region: 'Europe',
    coverageStatus: 'priority',
    registryHint: 'Malta Business Registry (MBR)',
  },
  {
    code: 'CA',
    name: 'Canada',
    defaultCurrency: 'CAD',
    region: 'North America',
    coverageStatus: 'priority',
    registryHint: 'Corporations Canada / Provincial Registry',
  },
  {
    code: 'PL',
    name: 'Poland',
    defaultCurrency: 'PLN',
    region: 'Europe',
    coverageStatus: 'priority',
    registryHint: 'KRS / CEIDG National Court Register',
  },
  {
    code: 'CZ',
    name: 'Czechia',
    defaultCurrency: 'CZK',
    region: 'Europe',
    coverageStatus: 'priority',
    registryHint: 'Obchodní rejstřík (ARES)',
  },
  {
    code: 'IE',
    name: 'Ireland',
    defaultCurrency: 'EUR',
    region: 'Europe',
    coverageStatus: 'priority',
    registryHint: 'Companies Registration Office (CRO)',
  },
  {
    code: 'DK',
    name: 'Denmark',
    defaultCurrency: 'DKK',
    region: 'Europe',
    coverageStatus: 'priority',
    registryHint: 'Central Business Register (CVR)',
  },
];

export const PRIORITY_12_CODE_SET = new Set<string>(PRIORITY_12_COUNTRIES.map((c) => c.code));

export function isPriority12Country(codeOrName?: string | null): boolean {
  if (!codeOrName) return false;
  const q = codeOrName.trim().toUpperCase();
  if (PRIORITY_12_CODE_SET.has(q)) return true;
  return PRIORITY_12_COUNTRIES.some((c) => c.name.toLowerCase() === codeOrName.trim().toLowerCase());
}

/**
 * Resolves the sensible default ISO 4217 currency for a company or country without
 * blocking tools when a user has not explicitly picked one yet.
 */
export function getDefaultCurrencyForCountry(
  countryOrCode?: string | null,
  fallbackCurrency = 'EUR'
): string {
  if (!countryOrCode) return fallbackCurrency;
  const q = countryOrCode.trim();
  const priorityMatch = PRIORITY_12_COUNTRIES.find(
    (c) => c.code.toUpperCase() === q.toUpperCase() || c.name.toLowerCase() === q.toLowerCase()
  );
  if (priorityMatch) return priorityMatch.defaultCurrency;

  const world = findWorldCountry(q);
  if (world?.defaultCurrency) return world.defaultCurrency;

  return fallbackCurrency;
}

export function getCountryCoverageNote(codeOrName?: string | null): {
  isPriority: boolean;
  label: string;
  detail: string;
} {
  if (isPriority12Country(codeOrName)) {
    return {
      isPriority: true,
      label: 'Full jurisdiction & guarantee coverage',
      detail: 'Included in the 12 supported target jurisdictions for financing, guarantees, insurance, and expansion guides.',
    };
  }
  return {
    isPriority: false,
    label: 'Limited country coverage',
    detail:
      'Country-specific guarantee and regulatory directories cover the 12 priority jurisdictions. Calculators, financial diagnostics, and general planning remain fully available.',
  };
}

const LIVE_MARKETPLACE_CORRIDORS = new Set<string>(['CH', 'FR', 'BE', 'LU', 'NL', 'US', 'CA', 'IE', 'DK', 'MT', 'PL', 'CZ']);

export function getCorridorStatusForCountry(codeOrName?: string | null): CorridorStatus {
  if (!codeOrName) return 'readiness_export_only';
  const q = codeOrName.trim().toUpperCase();
  if (LIVE_MARKETPLACE_CORRIDORS.has(q)) return 'live_marketplace';
  const match = PRIORITY_12_COUNTRIES.find((c) => c.name.toLowerCase() === codeOrName.trim().toLowerCase());
  return match ? 'live_marketplace' : 'readiness_export_only';
}
