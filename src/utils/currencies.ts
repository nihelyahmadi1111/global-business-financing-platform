export interface SelectableCurrencyOption {
  code: string;
  name: string;
  defaultDecimals: number;
}

/**
 * Primary user-selectable currency catalog.
 * Designed as an extensible array so additional ISO 4217 currencies can be appended cleanly.
 */
export const SELECTABLE_CURRENCIES: SelectableCurrencyOption[] = [
  { code: 'CHF', name: 'Swiss Franc', defaultDecimals: 2 },
  { code: 'EUR', name: 'Euro', defaultDecimals: 2 },
  { code: 'USD', name: 'US Dollar', defaultDecimals: 2 },
  { code: 'TND', name: 'Tunisian Dinar', defaultDecimals: 2 },
  { code: 'GBP', name: 'British Pound', defaultDecimals: 2 },
  { code: 'CAD', name: 'Canadian Dollar', defaultDecimals: 2 },
  { code: 'AED', name: 'UAE Dirham', defaultDecimals: 2 },
  { code: 'SAR', name: 'Saudi Riyal', defaultDecimals: 2 },
  { code: 'MAD', name: 'Moroccan Dirham', defaultDecimals: 2 },
  { code: 'DZD', name: 'Algerian Dinar', defaultDecimals: 2 },
];

/**
 * Full currency catalog including additional currencies already used by platform datasets.
 */
export const ALL_PLATFORM_CURRENCIES: SelectableCurrencyOption[] = [
  ...SELECTABLE_CURRENCIES,
  { code: 'SGD', name: 'Singapore Dollar', defaultDecimals: 2 },
  { code: 'AUD', name: 'Australian Dollar', defaultDecimals: 2 },
];

export function findCurrencyOption(
  code: string | null | undefined,
  catalog: SelectableCurrencyOption[] = ALL_PLATFORM_CURRENCIES
): SelectableCurrencyOption | undefined {
  if (!code) return undefined;
  const upper = code.trim().toUpperCase();
  return catalog.find((c) => c.code === upper);
}

export function isValidCurrencyCode(code: string | null | undefined): code is string {
  if (!code || typeof code !== 'string') return false;
  return /^[A-Z]{3}$/.test(code.trim().toUpperCase());
}

/**
 * Format an amount in the actively selected currency using Intl.NumberFormat.
 * Never falls back to CHF or any other default currency when currencyCode is empty.
 */
export function formatIntlCurrency(
  amount: number | null | undefined,
  currencyCode: string | null | undefined,
  decimals = 0,
  locale = 'en-US'
): string {
  if (!currencyCode || !isValidCurrencyCode(currencyCode)) {
    return '—';
  }
  if (amount === null || amount === undefined || !Number.isFinite(amount)) {
    return `${currencyCode} —`;
  }
  try {
    return new Intl.NumberFormat(locale, {
      style: 'currency',
      currency: currencyCode.trim().toUpperCase(),
      currencyDisplay: 'code',
      minimumFractionDigits: decimals,
      maximumFractionDigits: decimals,
    }).format(amount);
  } catch {
    return `${currencyCode} ${amount.toLocaleString(locale, {
      minimumFractionDigits: decimals,
      maximumFractionDigits: decimals,
    })}`;
  }
}
