import React, { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { ArrowRight, CheckCircle2, Globe, Lock, MailCheck, ShieldCheck } from 'lucide-react';
import { CurrencySelector } from '../../components/CurrencySelector.tsx';
import { PublicLayout } from '../../components/LayoutShell.tsx';
import { ArchitecturalImage, PLATFORM_IMAGES } from '../../components/MediaVisuals.tsx';
import { useLanguage } from '../../context/LanguageContext.tsx';
import { DEMO_PRESET_SESSIONS, useWorkspace } from '../../context/WorkspaceContext.tsx';
import { PRIORITY_12_CODE_SET, PRIORITY_12_COUNTRIES, getCountryCoverageNote } from '../../data/countryConfig.ts';
import { WORLD_COUNTRIES, findWorldCountry } from '../../data/worldCountries.ts';
import { INSTITUTION_TYPE_LABELS_FR } from '../../i18n/portalCopy.ts';
import { trackEvent } from '../../services/analytics.ts';
import { validatePlgHandoffPayload } from '../../services/passportAndLifecycleEngine.ts';
import { INSTITUTION_TYPE_LABELS } from '../../services/riskEngine.ts';
import type { AccountType, FinancingType, InstitutionType, UserRole } from '../../types/domain.ts';
import { ALL_PLATFORM_CURRENCIES, isValidCurrencyCode } from '../../utils/currencies.ts';

const SELECTABLE_INSTITUTION_TYPES: InstitutionType[] = [
  'commercial_bank',
  'development_bank',
  'investment_bank',
  'sicar_pe',
  'leasing',
  'factoring',
  'credit_insurance',
  'guarantee_fund',
  'credit_bureau',
  'other_fi',
];

const PRIORITY_12_NAME_FR: Record<string, string> = {
  CH: 'Suisse',
  FR: 'France',
  NL: 'Pays-Bas',
  US: 'États-Unis',
  BE: 'Belgique',
  LU: 'Luxembourg',
  MT: 'Malte',
  CA: 'Canada',
  PL: 'Pologne',
  CZ: 'Tchéquie',
  IE: 'Irlande',
  DK: 'Danemark',
};

export const SignUpPage: React.FC = () => {
  const { lang, tr } = useLanguage();
  const [searchParams] = useSearchParams();
  const initialType = (searchParams.get('type') as AccountType) || 'business';
  const initialCountry = searchParams.get('country') || 'CH';
  const fromAdvisory = searchParams.get('fromAdvisory') === '1';
  const [accountType, setAccountType] = useState<AccountType>(
    ['business', 'lender', 'investor', 'partner'].includes(initialType) ? initialType : 'business'
  );
  const [institutionType, setInstitutionType] = useState<InstitutionType>('commercial_bank');

  const [organizationName, setOrganizationName] = useState('');
  const [contactPersonName, setContactPersonName] = useState('');
  const [email, setEmail] = useState('');
  const [emailCodeSent, setEmailCodeSent] = useState<string | null>(null);
  const [emailCodeInput, setEmailCodeInput] = useState('');
  const [emailVerified, setEmailVerified] = useState(false);
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  const [jurisdictionCode, setJurisdictionCode] = useState(initialCountry);
  const [plgHandoff] = useState(() => {
    try {
      const raw = typeof window !== 'undefined' ? window.sessionStorage.getItem('gbfp_plg_handoff_v1') : null;
      return raw ? validatePlgHandoffPayload(JSON.parse(raw)) : null;
    } catch {
      return null;
    }
  });
  const [primaryCurrency, setPrimaryCurrency] = useState(plgHandoff?.currency || '');
  const [minTicket, setMinTicket] = useState(100000);
  const [maxTicket, setMaxTicket] = useState(2500000);
  const [selectedProducts, setSelectedProducts] = useState<FinancingType[]>(['debt_loan', 'equipment_finance']);
  const [selectedMandateSectors, setSelectedMandateSectors] = useState<string[]>([
    'Manufacturing',
    'Technology',
    'Logistics',
    'Healthcare',
  ]);

  const [submitting, setSubmitting] = useState(false);

  const { apiRequest, switchSession, toast } = useWorkspace();
  const navigate = useNavigate();

  const selectedCountry = findWorldCountry(jurisdictionCode) ?? WORLD_COUNTRIES[0];

  const handleSendEmailCode = async () => {
    if (!email.includes('@')) {
      toast(tr('Enter a valid email address first.', 'Saisissez d’abord une adresse e-mail valide.'), 'error');
      return;
    }
    try {
      const res = await apiRequest<{ demoCodePreview: string }>('/api/auth/send-email-code', {
        method: 'POST',
        body: JSON.stringify({ email }),
      });
      setEmailCodeSent(res.demoCodePreview);
      setEmailCodeInput(res.demoCodePreview);
      setEmailVerified(false);
      toast(
        tr(
          `Email verification code generated (Demo): ${res.demoCodePreview}`,
          `Code de vérification généré (Démo) : ${res.demoCodePreview}`
        ),
        'info'
      );
    } catch {
      // handled
    }
  };

  const handleVerifyEmailCode = async () => {
    if (!emailCodeInput.trim()) {
      toast(tr('Enter the 6-digit verification code.', 'Saisissez le code de vérification à 6 chiffres.'), 'error');
      return;
    }
    try {
      await apiRequest('/api/auth/verify-email-code', {
        method: 'POST',
        body: JSON.stringify({ email, code: emailCodeInput }),
      });
      setEmailVerified(true);
      toast(
        tr('Email confirmed. You can now activate your account.', 'E-mail confirmé. Vous pouvez activer votre compte.'),
        'success'
      );
    } catch {
      // handled
    }
  };

  const handleCompleteRegistration = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!organizationName.trim() || !email.includes('@')) {
      toast(
        tr(
          'Please enter your company/organization name and a valid email address.',
          'Veuillez saisir le nom de votre organisation et un e-mail valide.'
        ),
        'error'
      );
      return;
    }
    if (accountType !== 'business' && !contactPersonName.trim()) {
      toast(tr('Please enter your full name.', 'Veuillez saisir votre nom complet.'), 'error');
      return;
    }
    if (!emailVerified) {
      toast(
        tr(
          'Please confirm your email address with the verification code before activating your account.',
          'Veuillez confirmer votre e-mail avec le code de vérification avant d’activer le compte.'
        ),
        'error'
      );
      return;
    }
    if (password.length < 6) {
      toast(
        tr('Please choose a password of at least 6 characters.', 'Choisissez un mot de passe d’au moins 6 caractères.'),
        'error'
      );
      return;
    }
    if (password !== confirmPassword) {
      toast(tr('Passwords do not match.', 'Les mots de passe ne correspondent pas.'), 'error');
      return;
    }

    if (accountType !== 'business' && !isValidCurrencyCode(primaryCurrency)) {
      toast(tr('Please select a currency for your organization account.', 'Veuillez sélectionner la devise de votre compte.'), 'error');
      return;
    }

    setSubmitting(true);
    try {
      const res = await apiRequest<{
        token: string;
        user: { id: string };
        organization: { id: string; accountType: AccountType };
        role: UserRole;
      }>('/api/auth/register', {
        method: 'POST',
        body: JSON.stringify({
          fullName: contactPersonName.trim() || undefined,
          email: email.trim(),
          password,
          accountType,
          institutionType: accountType === 'lender' ? institutionType : undefined,
          organizationName: organizationName.trim(),
          country: selectedCountry.name,
          jurisdictionCode: selectedCountry.code,
          primaryCurrency: accountType === 'business' ? plgHandoff?.currency || '' : primaryCurrency,
          emailVerified: true,
          legalAuthorityDeclared: true,
          acquisitionQuery: Object.fromEntries(searchParams.entries()),
          plgHandoff: plgHandoff || undefined,
          mandate:
            accountType === 'lender' || accountType === 'investor'
              ? {
                  operatingMarkets: [selectedCountry.region],
                  financingProducts: selectedProducts.length ? selectedProducts : ['debt_loan'],
                  minTicket,
                  maxTicket,
                  ticketCurrency: primaryCurrency,
                  eligibleSectors: selectedMandateSectors.length ? selectedMandateSectors : ['Manufacturing'],
                  acceptedCurrencies: [primaryCurrency],
                  riskAppetite: accountType === 'investor' ? 'growth' : 'moderate',
                }
              : undefined,
        }),
      });

      switchSession({
        userId: res.user.id,
        orgId: res.organization.id,
        role: res.role,
        token: res.token,
      });
      try {
        window.sessionStorage.removeItem('gbfp_plg_handoff_v1');
      } catch {
        // ignore
      }
      trackEvent('sign_up', { account_type: accountType });
      toast(
        tr(
          `Account activated for "${organizationName.trim()}".`,
          `Compte activé pour « ${organizationName.trim()} ».`
        ),
        'success'
      );
      if (fromAdvisory && accountType === 'business') {
        navigate('/financing-advisory?view=workspace');
      } else if (accountType === 'business') {
        navigate('/business/dashboard');
      } else if (accountType === 'partner') {
        navigate('/partner/dashboard');
      } else if (accountType === 'lender') {
        navigate('/lender/dashboard');
      } else {
        navigate('/investor/dashboard');
      }
    } catch {
      // handled
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <PublicLayout>
      <div className="max-w-[1140px] mx-auto px-6 py-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div className="lg:col-span-5 bg-white border border-slate-200 rounded-2xl overflow-hidden">
          <div className="h-52 overflow-hidden">
            <ArchitecturalImage
              src={accountType === 'lender' ? PLATFORM_IMAGES.bankFacade : PLATFORM_IMAGES.companyCampus}
              alt={tr('Corporate workspace building', 'Siège d’entreprise')}
              className="w-full h-full object-cover"
            />
          </div>
          <div className="p-6 space-y-5">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-1 p-1 bg-[#F6F8FB] border border-slate-200 rounded-lg w-full">
              {(
                [
                  { id: 'business', label: tr('Company', 'Entreprise') },
                  { id: 'lender', label: tr('Institution', 'Institution') },
                  { id: 'investor', label: tr('Investor', 'Investisseur') },
                  { id: 'partner', label: tr('Advisor/CPA', 'Conseil/EC') },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => {
                    setAccountType(opt.id);
                    if (opt.id === 'investor') setSelectedProducts(['equity', 'revenue_based']);
                    else if (opt.id === 'lender') setSelectedProducts(['debt_loan', 'equipment_finance']);
                  }}
                  className={`py-2 px-2 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                    accountType === opt.id ? 'bg-[#10233F] text-white' : 'text-slate-600 hover:text-[#10233F]'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>

            {accountType === 'business' ? (
              <div className="space-y-4">
                <div className="text-sm font-semibold text-[#10233F]">
                  {tr('Simple Two-Phase Trust Model', 'Parcours en deux temps')}
                </div>
                <div className="space-y-3 text-xs">
                  <div className="p-3.5 rounded-xl bg-[#F6F8FB] border border-slate-200">
                    <div className="font-semibold text-[#10233F]">
                      {tr('1. Account Creation · Email Verification Only', '1. Création de compte · E-mail uniquement')}
                    </div>
                    <p className="mt-1 text-slate-600 leading-relaxed">
                      {tr(
                        'Create your workspace with just your company name, email verification code, and password. Immediately access your dashboard, financial diagnostic, and business plan tools.',
                        'Créez votre espace avec votre nom d’entreprise, un code par e-mail et votre mot de passe. Accédez immédiatement à votre tableau de bord, diagnostic financier et business plan.'
                      )}
                    </p>
                  </div>
                  <div className="p-3.5 rounded-xl bg-white border border-slate-200">
                    <div className="font-semibold text-[#10233F]">
                      {tr('2. Financing Application · Company Verification', '2. Demande de financement · Vérification légale')}
                    </div>
                    <p className="mt-1 text-slate-600 leading-relaxed">
                      {tr(
                        'Official company identity & registry verification (Swiss Zefix/UID, national commercial register) takes place only when you submit a financing request.',
                        'La vérification officielle du registre du commerce (Zefix/IDE suisse, RCS, BCE, RNE…) n’intervient qu’au moment où vous lancez une demande de financement.'
                      )}
                    </p>
                  </div>
                </div>
              </div>
            ) : accountType === 'partner' ? (
              <p className="text-xs text-slate-600 leading-relaxed">
                {tr(
                  'Chartered Accountants and Financial Consultants can assist authorized client companies with financial diagnostics and business plans while confidential bank offers stay strictly protected.',
                  'Experts-comptables et consultants financiers peuvent accompagner leurs clients autorisés sur le diagnostic financier et le business plan, tout en laissant les offres bancaires strictement confidentielles.'
                )}
              </p>
            ) : (
              <p className="text-xs text-slate-600 leading-relaxed">
                {tr(
                  'Configure your financial institution or investor workspace, confirm your email, and review consent-scoped financing opportunities.',
                  'Configurez votre espace établissement financier ou investisseur, confirmez votre e-mail et consultez les opportunités autorisées par consentement.'
                )}
              </p>
            )}

            <div className="pt-3 border-t border-slate-100 text-xs text-slate-500">
              {tr('Already have an account?', 'Vous avez déjà un compte ?')}{' '}
              <Link to="/auth/sign-in" className="font-medium text-[#10233F] underline">
                {tr('Sign in or pick a demo workspace', 'Se connecter ou explorer un espace démo')}
              </Link>
            </div>
          </div>
        </div>

        <div className="lg:col-span-7 bg-white border border-slate-200 rounded-2xl p-7 sm:p-8">
          <form onSubmit={handleCompleteRegistration} className="space-y-5">
            <div>
              <div className="text-xs font-semibold text-[#9C7A3E]">
                {accountType === 'business'
                  ? tr('Account Creation · Email Verification Only', 'Création de compte · Vérification e-mail')
                  : tr('Institution / Partner Onboarding', 'Inscription établissement / conseil')}
              </div>
              <h1 className="mt-1 font-display text-2xl font-bold text-[#10233F]">
                {accountType === 'business'
                  ? tr('Create your company account', 'Créer votre compte entreprise')
                  : tr('Create organization account', 'Créer un compte organisation')}
              </h1>
              {accountType === 'business' && (
                <p className="mt-1 text-sm text-slate-600">
                  {tr(
                    'Start immediately using your balance sheet, financial diagnostic, and business plan tools. No registration numbers or company certificates required yet.',
                    'Démarrez immédiatement avec votre bilan, votre diagnostic financier et votre business plan. Aucun numéro d’immatriculation requis à cette étape.'
                  )}
                </p>
              )}
            </div>

            <div className="space-y-4">
              {plgHandoff && accountType === 'business' && (
                <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-900">
                  {tr(
                    `Saved Calculator Scenario Ready: ${plgHandoff.currency} ${plgHandoff.amount.toLocaleString()} will pre-populate your workspace automatically.`,
                    `Scénario calculateur prêt : ${plgHandoff.currency} ${plgHandoff.amount.toLocaleString()} préremplira automatiquement votre espace.`
                  )}
                </div>
              )}
              <div>
                <label htmlFor="signup-org-name" className="block text-xs font-medium text-slate-700 mb-1">
                  {accountType === 'business' ? tr('Company Name *', 'Nom de l’entreprise *') : tr('Organization Name *', 'Nom de l’organisation *')}
                </label>
                <input
                  id="signup-org-name"
                  name="organizationName"
                  type="text"
                  autoComplete="organization"
                  required
                  value={organizationName}
                  onChange={(e) => setOrganizationName(e.target.value)}
                  placeholder={accountType === 'business' ? 'Horizon Precision Ltd' : 'Helvetia Capital'}
                  className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-lg focus:outline-none focus:border-[#10233F]"
                />
              </div>

              <div>
                <label htmlFor="signup-contact-name" className="block text-xs font-medium text-slate-700 mb-1">
                  {accountType === 'business' ? tr('Contact Person Name (Optional)', 'Nom du contact (optionnel)') : tr('Full Name *', 'Nom complet *')}
                </label>
                <input
                  id="signup-contact-name"
                  name="fullName"
                  type="text"
                  autoComplete="name"
                  required={accountType !== 'business'}
                  value={contactPersonName}
                  onChange={(e) => setContactPersonName(e.target.value)}
                  placeholder="Marc Rochat"
                  className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-lg focus:outline-none focus:border-[#10233F]"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-end">
                <div className={accountType === 'business' ? 'sm:col-span-2' : ''}>
                  <label htmlFor="signup-country" className="block text-xs font-medium text-slate-700 mb-1">
                    {tr(
                      'Operating Country (12 Priority Markets + Worldwide) *',
                      'Pays d’activité (12 marchés prioritaires + international) *'
                    )}
                  </label>
                  <select
                    id="signup-country"
                    name="jurisdictionCode"
                    autoComplete="country"
                    value={jurisdictionCode}
                    onChange={(e) => setJurisdictionCode(e.target.value)}
                    className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-lg bg-white"
                  >
                    <optgroup label={tr('12 Priority Covered Markets', '12 marchés prioritaires')}>
                      {PRIORITY_12_COUNTRIES.map((c) => (
                        <option key={c.code} value={c.code}>
                          {lang === 'fr' ? (PRIORITY_12_NAME_FR[c.code] ?? c.name) : c.name} ({c.code}) — {tr('Priority Coverage', 'Couverture prioritaire')}
                        </option>
                      ))}
                    </optgroup>
                    <optgroup label={tr('All Worldwide Jurisdictions', 'Toutes les juridictions mondiales')}>
                      {WORLD_COUNTRIES.filter((c) => !PRIORITY_12_CODE_SET.has(c.code)).map((c) => (
                        <option key={c.code} value={c.code}>
                          {c.name} ({c.code})
                        </option>
                      ))}
                    </optgroup>
                  </select>
                  {(() => {
                    const cov = getCountryCoverageNote(jurisdictionCode);
                    if (cov.isPriority) return null;
                    return (
                      <p className="mt-1.5 text-[11px] text-amber-800 bg-[#F6EFE2] border border-amber-200 rounded-lg px-2.5 py-1.5">
                        <strong>{cov.label}:</strong> {cov.detail}
                      </p>
                    );
                  })()}
                </div>
                {accountType !== 'business' && (
                  <div>
                    <CurrencySelector
                      id="signup-org-currency"
                      label={tr('Select your currency *', 'Choisissez votre devise *')}
                      value={primaryCurrency}
                      currencies={ALL_PLATFORM_CURRENCIES}
                      onChange={setPrimaryCurrency}
                    />
                  </div>
                )}
              </div>

              {accountType === 'lender' && (
                <div>
                  <label htmlFor="signup-institution-type" className="block text-xs font-medium text-slate-700 mb-1">
                    {tr('Institution Type *', 'Type d’établissement *')}
                  </label>
                  <select
                    id="signup-institution-type"
                    name="institutionType"
                    value={institutionType}
                    onChange={(e) => setInstitutionType(e.target.value as InstitutionType)}
                    className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-lg bg-white"
                  >
                    {SELECTABLE_INSTITUTION_TYPES.map((it) => (
                      <option key={it} value={it}>
                        {lang === 'fr' ? INSTITUTION_TYPE_LABELS_FR[it] : INSTITUTION_TYPE_LABELS[it]}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              {accountType === 'investor' && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-end">
                  <div>
                    <label htmlFor="signup-min-ticket" className="block text-xs font-medium text-slate-700 mb-1">
                      {tr('Minimum Ticket', 'Ticket minimum')} {isValidCurrencyCode(primaryCurrency) ? `(${primaryCurrency})` : ''}
                    </label>
                    <input
                      id="signup-min-ticket"
                      name="minTicket"
                      type="number"
                      disabled={!isValidCurrencyCode(primaryCurrency)}
                      value={minTicket}
                      onChange={(e) => setMinTicket(Number(e.target.value))}
                      className="w-full px-3.5 py-2 text-sm font-mono border border-slate-200 rounded-lg disabled:bg-slate-100"
                    />
                  </div>
                  <div>
                    <label htmlFor="signup-max-ticket" className="block text-xs font-medium text-slate-700 mb-1">
                      {tr('Maximum Ticket', 'Ticket maximum')} {isValidCurrencyCode(primaryCurrency) ? `(${primaryCurrency})` : ''}
                    </label>
                    <input
                      id="signup-max-ticket"
                      name="maxTicket"
                      type="number"
                      disabled={!isValidCurrencyCode(primaryCurrency)}
                      value={maxTicket}
                      onChange={(e) => setMaxTicket(Number(e.target.value))}
                      className="w-full px-3.5 py-2 text-sm font-mono border border-slate-200 rounded-lg disabled:bg-slate-100"
                    />
                  </div>
                </div>
              )}

              {(accountType === 'lender' || accountType === 'investor') && (
                <div>
                  <div className="text-xs font-medium text-slate-700 mb-1.5">
                    {tr('60-Second Mandate Calibrator · Target Sectors', 'Calibrage du mandat (60s) · Secteurs éligibles')}
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {['Manufacturing', 'Technology', 'Logistics', 'Healthcare', 'Cleantech', 'Agri-Food'].map((sec) => {
                      const active = selectedMandateSectors.includes(sec);
                      return (
                        <button
                          key={sec}
                          type="button"
                          onClick={() =>
                            setSelectedMandateSectors((prev) =>
                              prev.includes(sec) ? prev.filter((s) => s !== sec) : [...prev, sec]
                            )
                          }
                          className={`px-2.5 py-1 text-xs rounded-md border ${
                            active
                              ? 'bg-[#10233F] text-white border-[#10233F]'
                              : 'bg-white text-slate-600 border-slate-200'
                          }`}
                        >
                          {sec}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              <div className="p-4 rounded-xl bg-[#F6F8FB] border border-slate-200 space-y-3">
                <label htmlFor="signup-email" className="flex items-center gap-2 text-xs font-semibold text-[#10233F]">
                  <MailCheck className="w-4 h-4 text-[#10233F]" />
                  <span>{tr('Email Address & Confirmation Code *', 'Adresse e-mail et code de confirmation *')}</span>
                </label>

                <div className="flex flex-col sm:flex-row gap-2">
                  <input
                    id="signup-email"
                    name="email"
                    type="email"
                    autoComplete="email"
                    required
                    value={email}
                    onChange={(e) => {
                      setEmail(e.target.value);
                      setEmailVerified(false);
                    }}
                    placeholder="founder@company.com"
                    className="flex-1 min-w-0 px-3.5 py-2.5 text-sm border border-slate-200 rounded-lg bg-white"
                  />
                  <button
                    type="button"
                    onClick={handleSendEmailCode}
                    className="px-4 py-2.5 text-xs font-medium text-[#10233F] bg-white border border-slate-300 rounded-lg hover:bg-slate-50 whitespace-nowrap"
                  >
                    {emailVerified ? tr('Code Verified', 'Code vérifié') : tr('Send verification code', 'Envoyer le code')}
                  </button>
                </div>

                {emailCodeSent && !emailVerified && (
                  <div className="pt-2 border-t border-slate-200 flex flex-wrap items-center justify-between gap-3">
                    <div className="text-xs text-slate-700">
                      {tr('Demo verification code:', 'Code de vérification démo :')}{' '}
                      <span className="font-mono font-bold text-[#10233F]">{emailCodeSent}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <input
                        id="signup-email-code"
                        name="emailVerificationCode"
                        type="text"
                        autoComplete="one-time-code"
                        aria-label={tr('6-digit verification code', 'Code de vérification à 6 chiffres')}
                        value={emailCodeInput}
                        onChange={(e) => setEmailCodeInput(e.target.value)}
                        placeholder={tr('6-digit code', 'Code à 6 chiffres')}
                        className="w-32 px-3 py-1.5 text-xs font-mono border border-slate-200 rounded-lg bg-white"
                      />
                      <button
                        type="button"
                        onClick={handleVerifyEmailCode}
                        className="px-3.5 py-1.5 text-xs font-medium text-white bg-[#10233F] rounded-lg hover:bg-[#183256]"
                      >
                        {tr('Confirm email', 'Confirmer')}
                      </button>
                    </div>
                  </div>
                )}

                {emailVerified && (
                  <div className="text-xs font-medium text-emerald-700 flex items-center gap-1.5">
                    <CheckCircle2 className="w-4 h-4" />
                    <span>{tr('Email confirmed — ready to activate workspace', 'E-mail confirmé — prêt à activer votre espace')}</span>
                  </div>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-end">
                <div>
                  <label htmlFor="signup-password" className="block text-xs font-medium text-slate-700 mb-1">
                    <span className="inline-flex items-center gap-1">
                      <Lock className="w-3 h-3" /> {tr('Password *', 'Mot de passe *')}
                    </span>
                  </label>
                  <input
                    id="signup-password"
                    name="password"
                    type="password"
                    autoComplete="new-password"
                    required
                    minLength={6}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder={tr('Minimum 6 characters', '6 caractères minimum')}
                    className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-lg"
                  />
                </div>
                <div>
                  <label htmlFor="signup-confirm-password" className="block text-xs font-medium text-slate-700 mb-1">
                    {tr('Confirm Password *', 'Confirmer le mot de passe *')}
                  </label>
                  <input
                    id="signup-confirm-password"
                    name="confirmPassword"
                    type="password"
                    autoComplete="new-password"
                    required
                    minLength={6}
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder={tr('Repeat password', 'Répétez le mot de passe')}
                    className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-lg"
                  />
                </div>
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full inline-flex items-center justify-center gap-2 px-6 py-3 text-sm font-medium text-white bg-[#10233F] rounded-lg hover:bg-[#183256] disabled:opacity-50"
            >
              <ShieldCheck className="w-4 h-4" />
              <span>
                {submitting
                  ? tr('Activating workspace...', 'Activation de l’espace...')
                  : tr('Activate Account & Open Dashboard', 'Activer le compte et accéder au portail')}
              </span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>
        </div>
      </div>
    </PublicLayout>
  );
};

export const SignInPage: React.FC = () => {
  const { lang, tr } = useLanguage();
  const { switchSession, apiRequest, toast } = useWorkspace();
  const [searchParams] = useSearchParams();
  const fromAdvisory = searchParams.get('fromAdvisory') === '1';
  const [selectedType, setSelectedType] = useState<AccountType | 'admin'>('business');
  const [selectedCountryCode, setSelectedCountryCode] = useState<string>('CH');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const filteredPresets = DEMO_PRESET_SESSIONS.filter((p) => p.accountType === selectedType);
  const activeCountry = findWorldCountry(selectedCountryCode);

  const navigateForAccount = (accountType: AccountType, role: UserRole) => {
    if (fromAdvisory && accountType === 'business') {
      navigate('/financing-advisory?view=workspace');
      return;
    }
    if (role === 'operations_admin') navigate('/admin/dashboard');
    else if (accountType === 'business') navigate('/business/dashboard');
    else if (accountType === 'partner') navigate('/partner/dashboard');
    else if (accountType === 'investor') navigate('/investor/dashboard');
    else navigate('/lender/dashboard');
  };

  const enterPreset = async (preset: (typeof DEMO_PRESET_SESSIONS)[number]) => {
    setLoading(true);
    try {
      const res = await apiRequest<{ token: string }>('/api/auth/demo-session', {
        method: 'POST',
        body: JSON.stringify({ userId: preset.userId, orgId: preset.orgId, role: preset.role }),
      });
      switchSession({ userId: preset.userId, orgId: preset.orgId, role: preset.role, token: res.token });
      toast(tr(`Signed in as ${preset.label}`, `Connecté en tant que ${preset.label}`), 'success');
      navigateForAccount(preset.accountType === 'admin' ? 'lender' : preset.accountType, preset.role);
    } catch {
      // handled
    } finally {
      setLoading(false);
    }
  };

  const handleManualSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.includes('@') || !password) {
      toast(
        tr(
          'Enter your email and password, or click any demo workspace below.',
          'Saisissez votre e-mail et mot de passe, ou sélectionnez un espace démo ci-dessous.'
        ),
        'error'
      );
      return;
    }
    setLoading(true);
    try {
      const res = await apiRequest<{
        token: string;
        user: { id: string; fullName: string };
        organization: { id: string; accountType: AccountType; name: string };
        role: UserRole;
      }>('/api/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email, password, countryCode: selectedCountryCode }),
      });
      switchSession({ userId: res.user.id, orgId: res.organization.id, role: res.role, token: res.token });
      trackEvent('login', { account_type: res.organization.accountType });
      toast(tr(`Welcome back, ${res.user.fullName}`, `Bon retour, ${res.user.fullName}`), 'success');
      navigateForAccount(res.organization.accountType, res.role);
    } catch {
      // toast handled
    } finally {
      setLoading(false);
    }
  };

  return (
    <PublicLayout>
      <div className="max-w-[1060px] mx-auto px-6 py-12 grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
        <div className="lg:col-span-5 bg-white border border-slate-200 rounded-2xl overflow-hidden flex flex-col">
          <div className="h-52 overflow-hidden">
            <ArchitecturalImage
              src={PLATFORM_IMAGES.heroTower}
              alt={tr('Corporate building', 'Bâtiment d’affaires')}
              className="w-full h-full object-cover"
            />
          </div>
          <div className="p-6 flex-1 flex flex-col justify-between space-y-5">
            <div>
              <h1 className="font-display text-2xl font-bold text-[#10233F]">{tr('Sign in', 'Connexion')}</h1>
              <p className="mt-2 text-sm text-slate-600">
                {tr(
                  'Sign in with your account credentials or enter any pre-seeded Swiss, European, Multi-Institution, or Advisor demo workspace.',
                  'Connectez-vous avec vos identifiants ou accédez directement à l’un de nos espaces de démonstration entreprise, banque, investisseur ou conseil.'
                )}
              </p>
            </div>

            <div className="p-3.5 rounded-xl bg-[#F6F8FB] border border-slate-200 text-xs text-slate-600 space-y-1">
              <div className="font-semibold text-[#10233F]">
                {tr('Worldwide Multi-Jurisdiction Access', 'Accès multijuridictionnel')}
              </div>
              <p>
                {tr(
                  `Supported across ${WORLD_COUNTRIES.length} sovereign countries with local currency & official verification workflows activated upon financing requests.`,
                  `Couvrant ${WORLD_COUNTRIES.length} pays avec gestion des devises locales et vérification légale activée lors des demandes de financement.`
                )}
              </p>
            </div>

            <Link
              to={`/auth/sign-up?type=business&country=${selectedCountryCode}`}
              className="inline-flex items-center gap-1.5 text-sm font-medium text-[#10233F] hover:text-[#183256]"
            >
              <span>{tr('New company? Create account (email only)', 'Nouvelle entreprise ? Créer un compte (e-mail uniquement)')}</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </div>

        <div className="lg:col-span-7 bg-white border border-slate-200 rounded-2xl p-7 space-y-6">
          <form onSubmit={handleManualSignIn} className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="text-sm font-semibold text-[#10233F]">
                {tr('Sign in with email & password', 'Connexion par e-mail et mot de passe')}
              </div>
              <span className="text-xs text-slate-500">
                {activeCountry ? `${activeCountry.name} (${activeCountry.code})` : ''}
              </span>
            </div>

            <div>
              <label htmlFor="signin-country" className="block text-xs font-medium text-slate-700 mb-1 flex items-center gap-1.5">
                <Globe className="w-3.5 h-3.5 text-[#10233F]" />
                <span>
                  {tr(
                    `Operating Country (Worldwide List · ${WORLD_COUNTRIES.length} Countries)`,
                    `Pays d’activité (Liste mondiale · ${WORLD_COUNTRIES.length} pays)`
                  )}
                </span>
              </label>
              <select
                id="signin-country"
                name="country"
                autoComplete="country"
                value={selectedCountryCode}
                onChange={(e) => setSelectedCountryCode(e.target.value)}
                aria-label={tr('Operating Country Worldwide List', 'Pays d’activité')}
                className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-lg bg-white text-[#10233F]"
              >
                <optgroup label={tr('12 Priority Covered Markets', '12 marchés prioritaires')}>
                  {PRIORITY_12_COUNTRIES.map((c) => (
                    <option key={c.code} value={c.code}>
                      {lang === 'fr' ? (PRIORITY_12_NAME_FR[c.code] ?? c.name) : c.name} ({c.code}) · {c.region}
                    </option>
                  ))}
                </optgroup>
                <optgroup label={tr('All Worldwide Jurisdictions', 'Toutes les juridictions mondiales')}>
                  {WORLD_COUNTRIES.filter((c) => !PRIORITY_12_CODE_SET.has(c.code)).map((country) => (
                    <option key={country.code} value={country.code}>
                      {country.name} ({country.code}) · {country.region}
                    </option>
                  ))}
                </optgroup>
              </select>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label htmlFor="signin-email" className="sr-only">
                  {tr('Email address', 'Adresse e-mail')}
                </label>
                <input
                  id="signin-email"
                  name="email"
                  type="email"
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@company.example"
                  className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-lg"
                />
              </div>
              <div>
                <label htmlFor="signin-password" className="sr-only">
                  {tr('Password', 'Mot de passe')}
                </label>
                <input
                  id="signin-password"
                  name="password"
                  type="password"
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder={tr('Password', 'Mot de passe')}
                  className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-lg"
                />
              </div>
            </div>
            <div className="flex items-center justify-between">
              <Link to="/auth/forgot-password" className="text-xs text-slate-600 hover:text-[#10233F]">
                {tr('Forgot password?', 'Mot de passe oublié ?')}
              </Link>
              <button
                type="submit"
                disabled={loading}
                className="px-5 py-2 text-sm font-medium text-white bg-[#10233F] rounded-lg hover:bg-[#183256] disabled:opacity-50"
              >
                {loading ? tr('Signing in...', 'Connexion...') : tr('Sign in', 'Se connecter')}
              </button>
            </div>
          </form>

          {import.meta.env.VITE_ENABLE_DEMO_SWITCHER !== 'false' && (
          <div className="pt-5 border-t border-slate-200 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="text-xs font-semibold text-[#10233F]">
                {tr('Instant Demo Workspaces', 'Espaces de démonstration instantanés')}
              </div>
              <div className="inline-flex flex-wrap p-1 bg-[#F6F8FB] border border-slate-200 rounded-lg">
                {(['business', 'lender', 'partner', 'investor', 'admin'] as const).map((t) => (
                  <button
                    key={t}
                    type="button"
                    onClick={() => setSelectedType(t)}
                    className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                      selectedType === t ? 'bg-[#10233F] text-white' : 'text-slate-600 hover:text-[#10233F]'
                    }`}
                  >
                    {t === 'business'
                      ? tr('Company', 'Entreprise')
                      : t === 'lender'
                      ? tr('Institutions', 'Institutions')
                      : t === 'partner'
                      ? tr('Advisor/CPA', 'Conseil/EC')
                      : t === 'investor'
                      ? tr('Investor', 'Investisseur')
                      : tr('Admin', 'Admin')}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 gap-2.5 max-h-[340px] overflow-y-auto pr-1">
              {filteredPresets.map((preset) => (
                <button
                  key={`${preset.orgId}-${preset.role}`}
                  type="button"
                  disabled={loading}
                  onClick={() => enterPreset(preset)}
                  className="text-left p-3.5 rounded-lg border border-slate-200 hover:border-[#10233F] hover:bg-[#F6F8FB] transition-colors flex items-center justify-between gap-3 disabled:opacity-50"
                >
                  <div>
                    <div className="text-sm font-semibold text-[#10233F]">{preset.label}</div>
                    <div className="text-xs text-slate-500">{preset.description}</div>
                  </div>
                  <ArrowRight className="w-4 h-4 text-slate-400 shrink-0" />
                </button>
              ))}
            </div>
          </div>
          )}
        </div>
      </div>
    </PublicLayout>
  );
};

export const ForgotPasswordPage: React.FC = () => {
  const { tr } = useLanguage();
  const [email, setEmail] = useState('');
  const [step, setStep] = useState<'request' | 'confirm' | 'done'>('request');
  const [demoCodePreview, setDemoCodePreview] = useState<string | null>(null);
  const [code, setCode] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmNewPassword, setConfirmNewPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const { apiRequest, toast } = useWorkspace();

  const handleRequestCode = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.includes('@')) {
      toast(tr('Enter a valid email address.', 'Saisissez une adresse e-mail valide.'), 'error');
      return;
    }
    setLoading(true);
    try {
      const res = await apiRequest<{ demoResetCodePreview?: string; message: string }>(
        '/api/auth/password-reset/request',
        { method: 'POST', body: JSON.stringify({ email }) }
      );
      setDemoCodePreview(res.demoResetCodePreview ?? null);
      setStep('confirm');
      toast(res.message, 'info');
    } catch {
      // handled
    } finally {
      setLoading(false);
    }
  };

  const handleConfirmReset = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!code.trim() || newPassword.length < 6) {
      toast(
        tr(
          'Enter the reset code and a new password (min 6 characters).',
          'Saisissez le code de réinitialisation et un nouveau mot de passe (6 caractères min.).'
        ),
        'error'
      );
      return;
    }
    if (newPassword !== confirmNewPassword) {
      toast(tr('Passwords do not match.', 'Les mots de passe ne correspondent pas.'), 'error');
      return;
    }
    setLoading(true);
    try {
      await apiRequest('/api/auth/password-reset/confirm', {
        method: 'POST',
        body: JSON.stringify({ email, code, newPassword }),
      });
      setStep('done');
      toast(
        tr('Password updated. You can now sign in with your new password.', 'Mot de passe mis à jour. Vous pouvez vous connecter.'),
        'success'
      );
    } catch {
      // handled
    } finally {
      setLoading(false);
    }
  };

  return (
    <PublicLayout>
      <div className="max-w-[460px] mx-auto px-6 py-16">
        <div className="bg-white border border-slate-200 rounded-xl p-8">
          <h1 className="font-display text-2xl font-bold text-[#10233F]">
            {tr('Reset password', 'Réinitialiser le mot de passe')}
          </h1>
          {step === 'done' ? (
            <div className="mt-5 space-y-4">
              <div className="p-4 bg-emerald-50 border border-emerald-200 rounded-lg text-sm text-emerald-900">
                {tr('Password updated for', 'Mot de passe mis à jour pour')}{' '}
                <span className="font-medium">{email}</span>.
              </div>
              <Link
                to="/auth/sign-in"
                className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-[#10233F] rounded-lg"
              >
                <span>{tr('Return to sign in', 'Retour à la connexion')}</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          ) : step === 'confirm' ? (
            <form onSubmit={handleConfirmReset} className="mt-5 space-y-4">
              {demoCodePreview && (
                <div className="p-3 bg-[#F6F8FB] border border-slate-200 rounded-lg text-xs text-slate-700">
                  {tr('Demo reset code (SMTP not configured):', 'Code de réinitialisation démo :')}{' '}
                  <span className="font-mono font-bold text-[#10233F]">{demoCodePreview}</span>
                </div>
              )}
              <div>
                <label htmlFor="reset-code" className="block text-xs font-medium text-slate-700 mb-1">
                  {tr('6-digit Reset Code *', 'Code à 6 chiffres *')}
                </label>
                <input
                  id="reset-code"
                  name="code"
                  type="text"
                  autoComplete="one-time-code"
                  required
                  value={code}
                  onChange={(e) => setCode(e.target.value)}
                  placeholder={tr('Enter reset code', 'Saisissez le code')}
                  className="w-full px-3 py-2 text-sm font-mono border border-slate-200 rounded-lg"
                />
              </div>
              <div>
                <label htmlFor="reset-new-password" className="block text-xs font-medium text-slate-700 mb-1">
                  {tr('New Password *', 'Nouveau mot de passe *')}
                </label>
                <input
                  id="reset-new-password"
                  name="newPassword"
                  type="password"
                  autoComplete="new-password"
                  required
                  minLength={6}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder={tr('Minimum 6 characters', '6 caractères minimum')}
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
                />
              </div>
              <div>
                <label htmlFor="reset-confirm-password" className="block text-xs font-medium text-slate-700 mb-1">
                  {tr('Confirm New Password *', 'Confirmer le mot de passe *')}
                </label>
                <input
                  id="reset-confirm-password"
                  name="confirmNewPassword"
                  type="password"
                  autoComplete="new-password"
                  required
                  minLength={6}
                  value={confirmNewPassword}
                  onChange={(e) => setConfirmNewPassword(e.target.value)}
                  placeholder={tr('Repeat new password', 'Répétez le mot de passe')}
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
                />
              </div>
              <div className="flex items-center justify-between gap-3">
                <button
                  type="button"
                  onClick={() => setStep('request')}
                  className="text-xs text-slate-600 hover:underline"
                >
                  {tr('Change email', 'Changer d’e-mail')}
                </button>
                <button
                  type="submit"
                  disabled={loading}
                  className="px-4 py-2 text-sm font-medium text-white bg-[#10233F] rounded-lg hover:bg-[#183256] disabled:opacity-50"
                >
                  {loading ? tr('Updating...', 'Mise à jour...') : tr('Confirm password reset', 'Confirmer la réinitialisation')}
                </button>
              </div>
            </form>
          ) : (
            <form onSubmit={handleRequestCode} className="mt-5 space-y-4">
              <p className="text-xs text-slate-600">
                {tr(
                  'Enter your account email to receive a 6-digit password reset code.',
                  'Saisissez l’adresse e-mail de votre compte pour recevoir un code à 6 chiffres.'
                )}
              </p>
              <label htmlFor="reset-email" className="sr-only">
                {tr('Email address', 'Adresse e-mail')}
              </label>
              <input
                id="reset-email"
                name="email"
                type="email"
                autoComplete="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@company.example"
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
              />
              <button
                type="submit"
                disabled={loading}
                className="w-full px-4 py-2.5 text-sm font-medium text-white bg-[#10233F] rounded-lg hover:bg-[#183256] disabled:opacity-50"
              >
                {loading ? tr('Generating code...', 'Génération du code...') : tr('Send reset code', 'Envoyer le code')}
              </button>
            </form>
          )}
        </div>
      </div>
    </PublicLayout>
  );
};
