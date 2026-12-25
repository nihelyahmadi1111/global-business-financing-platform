export type AnalyticsEventName =
  | 'page_view'
  | 'sign_up'
  | 'login'
  | 'free_tool_open'
  | 'loan_calculator_use'
  | 'financial_health_check_start'
  | 'financial_health_check_complete'
  | 'business_plan_start'
  | 'expert_directory_open'
  | 'financing_product_view'
  | 'financing_request_start'
  | 'financing_request_submit'
  | 'plg_handoff_save'
  | 'diagnostic_express_complete'
  | 'diagnostic_accounting_import'
  | 'partner_client_invite_sent'
  | 'passport_created'
  | 'credit_memo_exported'
  | 'covenant_filing_submitted'
  | 'ai_calibration_completed'
  | 'emergency_revoke_all';

const CONSENT_STORAGE_KEY = 'bfp_analytics_consent';

const FORBIDDEN_PARAM_KEYS = new Set([
  'email',
  'name',
  'fullName',
  'companyName',
  'legalName',
  'password',
  'amount',
  'loanAmount',
  'revenue',
  'ebitda',
  'netResult',
  'debt',
  'document',
  'filename',
  'registrationIdentifier',
  'token',
  'userId',
  'orgId',
  'bankName',
]);

declare global {
  interface Window {
    dataLayer?: unknown[];
    gtag?: (...args: unknown[]) => void;
  }
}

export type AnalyticsConsentState = 'granted' | 'denied' | 'unset';

export function getAnalyticsMeasurementId(): string | null {
  const id = (import.meta.env?.VITE_GA4_MEASUREMENT_ID ?? '').trim();
  if (!id || id === 'MY_GA4_ID' || !/^G-[A-Z0-9]+$/i.test(id)) {
    return null;
  }
  return id;
}

export function getAnalyticsConsent(): AnalyticsConsentState {
  if (typeof window === 'undefined') return 'unset';
  try {
    const raw = window.localStorage.getItem(CONSENT_STORAGE_KEY);
    if (raw === 'granted' || raw === 'denied') return raw;
  } catch {
    // ignore storage restriction
  }
  return 'unset';
}

export function setAnalyticsConsent(state: 'granted' | 'denied'): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(CONSENT_STORAGE_KEY, state);
  } catch {
    // ignore storage restriction
  }
  if (state === 'granted') {
    initGoogleAnalytics();
  }
}

let initialized = false;

export function initGoogleAnalytics(): void {
  if (typeof window === 'undefined' || initialized) return;
  const measurementId = getAnalyticsMeasurementId();
  if (!measurementId) return;
  if (getAnalyticsConsent() !== 'granted') return;

  window.dataLayer = window.dataLayer || [];
  window.gtag = function gtag(...args: unknown[]) {
    window.dataLayer?.push(args);
  };
  window.gtag('js', new Date());
  window.gtag('config', measurementId, {
    anonymize_ip: true,
    allow_google_signals: false,
    allow_ad_personalization_signals: false,
  });

  const scriptId = 'bfp-ga4-gtag';
  if (!document.getElementById(scriptId)) {
    const script = document.createElement('script');
    script.id = scriptId;
    script.async = true;
    script.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(measurementId)}`;
    document.head.appendChild(script);
  }
  initialized = true;
}

function sanitizeEventParams(params?: Record<string, string | number | boolean>): Record<string, string | number | boolean> {
  if (!params) return {};
  const clean: Record<string, string | number | boolean> = {};
  for (const [k, v] of Object.entries(params)) {
    if (FORBIDDEN_PARAM_KEYS.has(k)) continue;
    if (typeof v === 'string' && v.includes('@')) continue;
    clean[k] = v;
  }
  return clean;
}

export function trackEvent(
  eventName: AnalyticsEventName,
  params?: Record<string, string | number | boolean>
): void {
  if (typeof window === 'undefined') return;
  const measurementId = getAnalyticsMeasurementId();
  if (!measurementId || getAnalyticsConsent() !== 'granted') {
    return;
  }
  if (!initialized) {
    initGoogleAnalytics();
  }
  if (typeof window.gtag === 'function') {
    window.gtag('event', eventName, sanitizeEventParams(params));
  }
}
