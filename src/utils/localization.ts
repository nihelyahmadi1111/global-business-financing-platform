import type { CurrencyMetadata, JurisdictionConfig } from '../types/domain.ts';
import { formatIntlCurrency, isValidCurrencyCode } from './currencies.ts';

export function formatMoney(
  amount: number | null | undefined,
  currencyCode: string | null | undefined,
  locale = 'en-US',
  decimals = 0
): string {
  if (!isValidCurrencyCode(currencyCode)) {
    return '—';
  }
  return formatIntlCurrency(amount, currencyCode, decimals, locale);
}

export function formatCompactMoney(
  amount: number | null | undefined,
  currencyCode: string | null | undefined,
  locale = 'en-US'
): string {
  if (!isValidCurrencyCode(currencyCode)) {
    return '—';
  }
  if (amount === null || amount === undefined || Number.isNaN(amount)) {
    return `${currencyCode} —`;
  }
  try {
    return new Intl.NumberFormat(locale, {
      style: 'currency',
      currency: currencyCode.trim().toUpperCase(),
      currencyDisplay: 'code',
      notation: 'compact',
      maximumFractionDigits: 2,
    }).format(amount);
  } catch {
    const formattedNumber = new Intl.NumberFormat(locale, {
      notation: 'compact',
      maximumFractionDigits: 2,
    }).format(amount);
    return `${currencyCode} ${formattedNumber}`;
  }
}

export function formatLocalizedDate(
  isoDate: string | undefined,
  dateFormat: 'YYYY-MM-DD' | 'DD/MM/YYYY' | 'MM/DD/YYYY' = 'YYYY-MM-DD',
  timeZone = 'UTC'
): string {
  if (!isoDate) return '—';
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) return isoDate;

  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(date);

  const year = parts.find((p) => p.type === 'year')?.value ?? '2026';
  const month = parts.find((p) => p.type === 'month')?.value ?? '01';
  const day = parts.find((p) => p.type === 'day')?.value ?? '01';

  if (dateFormat === 'DD/MM/YYYY') return `${day}/${month}/${year}`;
  if (dateFormat === 'MM/DD/YYYY') return `${month}/${day}/${year}`;
  return `${year}-${month}-${day}`;
}

export function formatLocalizedDateTime(
  isoDate: string | undefined,
  dateFormat: 'YYYY-MM-DD' | 'DD/MM/YYYY' | 'MM/DD/YYYY' = 'YYYY-MM-DD',
  timeZone = 'UTC'
): string {
  if (!isoDate) return '—';
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) return isoDate;
  const datePart = formatLocalizedDate(isoDate, dateFormat, timeZone);
  const timePart = new Intl.DateTimeFormat('en-GB', {
    timeZone,
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).format(date);
  return `${datePart} ${timePart} (${timeZone})`;
}

export function convertCurrencyIllustrative(
  amount: number,
  fromCurrency: string,
  toCurrency: string,
  currencies: CurrencyMetadata[]
): {
  convertedAmount: number;
  rate: number;
  disclaimer: string;
} {
  if (fromCurrency === toCurrency) {
    return {
      convertedAmount: amount,
      rate: 1,
      disclaimer: 'Native currency (no conversion applied).',
    };
  }
  const fromMeta = currencies.find((c) => c.code === fromCurrency);
  const toMeta = currencies.find((c) => c.code === toCurrency);
  const fromUsd = fromMeta?.illustrativeUsdRate ?? 1;
  const toUsd = toMeta?.illustrativeUsdRate ?? 1;
  const rate = fromUsd / toUsd;
  return {
    convertedAmount: Math.round(amount * rate),
    rate: Number(rate.toFixed(4)),
    disclaimer: `Illustrative demo FX rate (${fromCurrency}/${toCurrency} = ${rate.toFixed(4)}, ${fromMeta?.rateSourceLabel ?? 'Static demo table'}, ${fromMeta?.rateTimestamp ?? '2026-11-16'}). Not a live market feed.`,
  };
}

export function validateIdentifierDemo(
  value: string,
  jurisdiction?: JurisdictionConfig
): { valid: boolean; note: string } {
  const trimmed = value.trim();
  if (!trimmed) {
    return { valid: false, note: 'Identifier is required.' };
  }
  if (trimmed.length < 4) {
    return {
      valid: false,
      note: `Demo format check (${jurisdiction?.countryName ?? 'Configurable'}): must be at least 4 characters (${jurisdiction?.registrationIdPatternHint ?? 'alphanumeric'}).`,
    };
  }
  return {
    valid: true,
    note: `Demo format check passed for ${jurisdiction?.countryName ?? 'selected jurisdiction'}. Production validation requires jurisdiction-specific registry integration.`,
  };
}

export const FINANCING_TYPE_LABELS: Record<string, string> = {
  debt_loan: 'Term Loan (Debt)',
  credit_line: 'Revolving Credit Line',
  equipment_finance: 'Equipment & Asset Finance',
  leasing: 'Equipment & Asset Leasing',
  factoring: 'Factoring / Receivables Assignment',
  invoice_finance: 'Invoice / Receivables Finance',
  real_estate: 'Commercial Real Estate Finance',
  equity: 'Equity Investment',
  revenue_based: 'Revenue-Based Financing',
  guarantee_backed: 'Guarantee-Backed Facility',
  other: 'Structured / Other Facility',
};

export const FINANCING_TYPE_LABELS_FR: Record<string, string> = {
  debt_loan: 'Prêt à terme (dette)',
  credit_line: 'Ligne de crédit renouvelable',
  equipment_finance: 'Financement d’équipement',
  leasing: 'Crédit-bail (leasing)',
  factoring: 'Affacturage / Cession de créances',
  invoice_finance: 'Financement de factures',
  real_estate: 'Financement immobilier d’entreprise',
  equity: 'Investissement en fonds propres',
  revenue_based: 'Financement basé sur les revenus',
  guarantee_backed: 'Financement adossé à une garantie',
  other: 'Financement structuré / Autre',
};

export function getFinancingTypeLabel(type: string, lang: 'en' | 'fr' = 'en'): string {
  if (lang === 'fr') return FINANCING_TYPE_LABELS_FR[type] ?? FINANCING_TYPE_LABELS[type] ?? type;
  return FINANCING_TYPE_LABELS[type] ?? type;
}

export const STATUS_LABELS: Record<string, string> = {
  draft: 'Draft',
  new: 'New',
  access_requested: 'Access requested',
  under_review: 'Under review',
  financial_analysis: 'Financial analysis',
  documents_requested: 'Documents requested',
  awaiting_decision: 'Awaiting decision',
  offers_received: 'Offers received',
  offer_submitted: 'Offer submitted',
  approved: 'Approved',
  accepted: 'Accepted',
  rejected: 'Rejected',
  declined: 'Declined',
  withdrawn: 'Withdrawn',
  closed: 'Closed',
};

export const STATUS_LABELS_FR: Record<string, string> = {
  draft: 'Brouillon',
  new: 'Nouveau',
  access_requested: 'Accès demandé',
  under_review: 'En cours d’examen',
  financial_analysis: 'Analyse financière',
  documents_requested: 'Documents demandés',
  awaiting_decision: 'En attente de décision',
  offers_received: 'Offres reçues',
  offer_submitted: 'Offre transmise',
  approved: 'Approuvé',
  accepted: 'Accepté',
  rejected: 'Refusé',
  declined: 'Décliné',
  withdrawn: 'Retiré',
  closed: 'Clôturé',
};

export function getStatusLabel(status: string, lang: 'en' | 'fr' = 'en'): string {
  if (lang === 'fr') {
    return STATUS_LABELS_FR[status] ?? STATUS_LABELS[status] ?? status.replace(/_/g, ' ');
  }
  return STATUS_LABELS[status] ?? status.replace(/_/g, ' ');
}
