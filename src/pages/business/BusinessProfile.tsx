import React, { useEffect, useState } from 'react';
import { CheckCircle2, MailCheck, ShieldCheck, UserPlus, Users } from 'lucide-react';
import { CurrencySelector, CurrencySwitchConfirmPanel } from '../../components/CurrencySelector.tsx';
import { PortalLayout } from '../../components/LayoutShell.tsx';
import { ArchitecturalImage, PLATFORM_IMAGES } from '../../components/MediaVisuals.tsx';
import { StatusText } from '../../components/UiPrimitives.tsx';
import { useLanguage } from '../../context/LanguageContext.tsx';
import { useWorkspace } from '../../context/WorkspaceContext.tsx';
import { findWorldCountry, WORLD_COUNTRIES } from '../../data/worldCountries.ts';
import { COMPANY_SIZE_LABELS_FR } from '../../i18n/portalCopy.ts';
import { COMPANY_SIZE_LABELS } from '../../services/companyClassification.ts';
import type { Company } from '../../types/domain.ts';
import { ALL_PLATFORM_CURRENCIES, isValidCurrencyCode } from '../../utils/currencies.ts';

export const BusinessProfile: React.FC = () => {
  const { workspace, apiRequest, toast } = useWorkspace();
  const { lang, tr } = useLanguage();
  const company = workspace?.companies[0];
  const partnerOrgs = (workspace?.organizations ?? []).filter((o) => o.accountType === 'partner');
  const collaborators = (workspace?.collaboratorAuthorizations ?? []).filter((c) => c.companyId === company?.id);
  const classificationHistory = (workspace?.classificationHistory ?? []).filter((h) => h.companyId === company?.id);

  const [form, setForm] = useState<Partial<Company>>({});
  const [saving, setSaving] = useState(false);
  const [pendingCurrencySwitch, setPendingCurrencySwitch] = useState<{ from: string; to: string } | null>(null);
  const [verifyingRegistry, setVerifyingRegistry] = useState(false);
  const [simulatedScenario, setSimulatedScenario] = useState<'verified' | 'mismatch' | 'pending_review' | 'unavailable'>('verified');

  // Email verification inline state
  const [emailCodePreview, setEmailCodePreview] = useState<string | null>(null);
  const [emailCodeInput, setEmailCodeInput] = useState('');

  // Partner / Chartered Accountant collaborator state
  const [selectedPartnerOrgId, setSelectedPartnerOrgId] = useState<string>('org-partner-accountant');
  const [canEditFinancials, setCanEditFinancials] = useState(true);
  const [canEditBusinessPlan, setCanEditBusinessPlan] = useState(true);
  const [canAccessConfidentialDocs, setCanAccessConfidentialDocs] = useState(true);
  const [addingCollab, setAddingCollab] = useState(false);

  useEffect(() => {
    if (company) setForm(company);
  }, [company]);

  if (!company) {
    return (
      <PortalLayout portalType="business">
        <div className="bg-white border border-slate-200 rounded-xl p-8 text-sm text-slate-600">
          {tr(
            'No company profile found. Switch to a Company workspace or register a new company.',
            'Aucun profil d’entreprise trouvé. Basculez vers un espace Entreprise ou enregistrez une nouvelle société.'
          )}
        </div>
      </PortalLayout>
    );
  }

  const handleVerifyRegistry = async () => {
    setVerifyingRegistry(true);
    try {
      const sim = await apiRequest<{
        verified: boolean;
        outcome: 'verified' | 'mismatch' | 'pending_review' | 'unavailable';
        message: string;
      }>('/api/company/verify-registry', {
        method: 'POST',
        body: JSON.stringify({
          companyName: form.legalName,
          jurisdictionCode: form.jurisdictionCode,
          country: form.country,
          registrationIdentifier: form.registrationIdentifier,
          simulatedScenario,
        }),
      });
      await apiRequest(`/api/company/${company.id}`, {
        method: 'PUT',
        body: JSON.stringify({
          registryVerified: sim.verified,
          registryOutcome: sim.outcome,
        }),
      });
      toast(sim.message, sim.verified ? 'success' : 'info');
    } catch {
      // handled
    } finally {
      setVerifyingRegistry(false);
    }
  };

  const handleSendEmailCode = async () => {
    if (!form.contactEmail?.includes('@')) {
      toast(tr('Enter a valid contact email first.', 'Saisissez d’abord une adresse e-mail valide.'), 'error');
      return;
    }
    try {
      const res = await apiRequest<{ demoCodePreview: string }>('/api/auth/send-email-code', {
        method: 'POST',
        body: JSON.stringify({ email: form.contactEmail }),
      });
      setEmailCodePreview(res.demoCodePreview);
      toast(
        tr(
          `Demo verification code generated: ${res.demoCodePreview}`,
          `Code de vérification démo généré : ${res.demoCodePreview}`
        ),
        'info'
      );
    } catch {
      // handled
    }
  };

  const handleConfirmEmailCode = async () => {
    if (!form.contactEmail) return;
    try {
      await apiRequest('/api/auth/verify-email-code', {
        method: 'POST',
        body: JSON.stringify({ email: form.contactEmail, code: emailCodeInput }),
      });
      await apiRequest(`/api/company/${company.id}/verify`, {
        method: 'POST',
        body: JSON.stringify({ emailVerified: true }),
      });
      setEmailCodePreview(null);
      setEmailCodeInput('');
      toast(tr('Work email verified.', 'E-mail professionnel vérifié.'), 'success');
    } catch {
      // handled
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.legalName?.trim()) {
      toast(tr('Company name is required.', 'La dénomination sociale est requise.'), 'error');
      return;
    }
    setSaving(true);
    try {
      await apiRequest(`/api/company/${company.id}`, {
        method: 'PUT',
        body: JSON.stringify(form),
      });
      toast(
        tr(
          'Company profile saved and size classification updated.',
          'Profil entreprise enregistré et classification de taille mise à jour.'
        ),
        'success'
      );
    } catch {
      // handled
    } finally {
      setSaving(false);
    }
  };

  const handleAddCollaborator = async () => {
    if (!selectedPartnerOrgId) {
      toast(
        tr(
          'Select an advisory / accounting partner organization.',
          'Sélectionnez un cabinet conseil ou d’expertise comptable.'
        ),
        'error'
      );
      return;
    }
    setAddingCollab(true);
    try {
      await apiRequest('/api/collaborators', {
        method: 'POST',
        body: JSON.stringify({
          partnerOrgId: selectedPartnerOrgId,
          canEditFinancials,
          canEditBusinessPlan,
          canAccessConfidentialDocs,
          canAccessFinancingDecisions: false,
        }),
      });
      toast(
        tr(
          'Authorized collaborator added (confidential bank decisions remain hidden).',
          'Collaborateur autorisé ajouté (les décisions bancaires confidentielles restent masquées).'
        ),
        'success'
      );
    } catch {
      // handled
    } finally {
      setAddingCollab(false);
    }
  };

  const handleRevokeCollaborator = async (collabId: string) => {
    try {
      await apiRequest(`/api/collaborators/${collabId}/revoke`, { method: 'POST' });
      toast(tr('Collaborator access revoked.', 'Accès du collaborateur révoqué.'), 'success');
    } catch {
      // handled
    }
  };

  const registryDone = Boolean(company.registryVerified || company.verificationStatus === 'demo_verified');
  const emailDone = Boolean(company.emailVerified || company.verificationStatus === 'demo_verified');
  const sizeLabel = company.companySize
    ? lang === 'fr'
      ? COMPANY_SIZE_LABELS_FR[company.companySize] ?? COMPANY_SIZE_LABELS[company.companySize]
      : COMPANY_SIZE_LABELS[company.companySize]
    : tr('Unclassified', 'Non classée');

  return (
    <PortalLayout portalType="business">
      <div className="max-w-[1160px] space-y-6">
        <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden grid grid-cols-1 md:grid-cols-12">
          <div className="md:col-span-4 h-44 md:h-auto">
            <ArchitecturalImage
              src={PLATFORM_IMAGES.companyCampus}
              alt={company.legalName}
              className="w-full h-full object-cover"
            />
          </div>
          <div className="md:col-span-8 p-6 flex flex-col justify-center">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h1 className="font-display text-2xl font-bold text-[#10233F]">{company.legalName}</h1>
              <StatusText
                label={sizeLabel}
                tone={company.sizeClassificationStatus === 'ambiguous_review_required' ? 'warning' : 'neutral'}
              />
            </div>
            <p className="mt-1 text-sm text-slate-600">
              {company.legalForm || tr('Corporate Entity', 'Personne morale')} · {company.country} ·{' '}
              {tr('Reg', 'Immat.')} {company.registrationIdentifier}
            </p>
            <div className="mt-4 flex flex-wrap gap-5 text-xs">
              <span className={`inline-flex items-center gap-1.5 font-medium ${registryDone ? 'text-emerald-700' : 'text-amber-700'}`}>
                <ShieldCheck className="w-4 h-4" />
                <span>
                  {registryDone
                    ? tr('Registry Checked (DEMO)', 'Registre vérifié (DÉMO)')
                    : tr('Registry Review Pending (DEMO)', 'Vérification registre en attente (DÉMO)')}
                </span>
              </span>
              <span className={`inline-flex items-center gap-1.5 font-medium ${emailDone ? 'text-emerald-700' : 'text-amber-700'}`}>
                <MailCheck className="w-4 h-4" />
                <span>
                  {emailDone
                    ? tr('Work Email Verified', 'E-mail professionnel vérifié')
                    : tr('Email Unverified', 'E-mail non vérifié')}
                </span>
              </span>
              <span className="text-slate-600">
                {tr('Classification Status:', 'Statut de classification :')}{' '}
                <strong className="text-[#10233F]">
                  {company.sizeClassificationStatus === 'ambiguous_review_required'
                    ? tr('ambiguous review required', 'revue manuelle requise')
                    : tr('auto classified', 'classification automatique')}
                </strong>
              </span>
            </div>
          </div>
        </div>

        <form onSubmit={handleSave} className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Core Identity & Registry Check */}
          <div className="lg:col-span-8 bg-white border border-slate-200 rounded-xl p-6 space-y-5">
            <h2 className="font-display text-base font-semibold text-[#10233F] pb-3 border-b border-slate-100">
              {tr(
                '1. Legal Entity & Simulated Registry Verification (DEMO)',
                '1. Entité juridique & vérification simulée au registre (DÉMO)'
              )}
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  {tr('Company Legal Name *', 'Raison sociale *')}
                </label>
                <input
                  type="text"
                  value={form.legalName ?? ''}
                  onChange={(e) => setForm({ ...form, legalName: e.target.value })}
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  {tr('Legal Form', 'Forme juridique')}
                </label>
                <input
                  type="text"
                  value={form.legalForm ?? ''}
                  onChange={(e) => setForm({ ...form, legalForm: e.target.value })}
                  placeholder="AG / SA / SARL"
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  {tr(
                    `Country (Worldwide · ${WORLD_COUNTRIES.length} Countries)`,
                    `Pays (Monde · ${WORLD_COUNTRIES.length} pays)`
                  )}
                </label>
                <select
                  value={form.jurisdictionCode ?? 'CH'}
                  onChange={(e) => {
                    const code = e.target.value;
                    const found = findWorldCountry(code);
                    setForm({
                      ...form,
                      jurisdictionCode: code,
                      country: found?.name ?? form.country,
                    });
                  }}
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white"
                >
                  {WORLD_COUNTRIES.map((c) => (
                    <option key={c.code} value={c.code}>
                      {c.name} ({c.code})
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  {tr('Registration Number', 'Numéro d’immatriculation')}
                </label>
                <input
                  type="text"
                  value={form.registrationIdentifier ?? ''}
                  onChange={(e) => setForm({ ...form, registrationIdentifier: e.target.value })}
                  className="w-full px-3 py-2 text-sm font-mono border border-slate-200 rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  {tr('Establishment Date', 'Date de création')}
                </label>
                <input
                  type="date"
                  value={form.establishmentDate ?? ''}
                  onChange={(e) => setForm({ ...form, establishmentDate: e.target.value })}
                  className="w-full px-3 py-2 text-sm font-mono border border-slate-200 rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  {tr('Registered Address', 'Siège social')}
                </label>
                <input
                  type="text"
                  value={form.address ?? ''}
                  onChange={(e) => setForm({ ...form, address: e.target.value })}
                  placeholder={tr('Street, City', 'Rue, Ville')}
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 p-3.5 rounded-lg bg-[#F6F8FB] border border-slate-200">
              <div className="text-xs text-slate-700 space-y-1">
                <div className="font-medium text-[#10233F]">
                  {tr('Company Identity Check Status:', 'Statut de vérification d’identité :')}{' '}
                  {company.registryOutcome ||
                    (registryDone ? tr('verified', 'vérifié') : tr('deferred until financing request', 'différé jusqu’à la demande de financement'))}{' '}
                  ({tr('DEMO', 'DÉMO')})
                </div>
                <div className="text-slate-500">
                  {tr(
                    'Official company registration verification runs when you initiate a financing request (Zefix UID / Tunisia RNE / national registry adapter architecture).',
                    'La vérification officielle au registre s’exécute lorsque vous initiez une demande de financement (adaptateurs Zefix UID / RNE / registres nationaux).'
                  )}
                </div>
              </div>
              <div className="flex items-center gap-2">
                <select
                  value={simulatedScenario}
                  onChange={(e) =>
                    setSimulatedScenario(e.target.value as 'verified' | 'mismatch' | 'pending_review' | 'unavailable')
                  }
                  className="px-2.5 py-1.5 text-xs border border-slate-200 rounded-lg bg-white"
                >
                  <option value="verified">{tr('Simulated: Verified', 'Simulation : Vérifié')}</option>
                  <option value="mismatch">{tr('Simulated: Mismatch', 'Simulation : Écart')}</option>
                  <option value="pending_review">{tr('Simulated: Pending Review', 'Simulation : Revue en attente')}</option>
                  <option value="unavailable">{tr('Simulated: Unavailable', 'Simulation : Indisponible')}</option>
                </select>
                <button
                  type="button"
                  disabled={verifyingRegistry}
                  onClick={handleVerifyRegistry}
                  className="px-3.5 py-1.5 text-xs font-medium text-white bg-[#10233F] rounded-lg hover:bg-[#183256] disabled:opacity-50 whitespace-nowrap"
                >
                  {verifyingRegistry
                    ? tr('Checking...', 'Vérification...')
                    : tr('Run DEMO check', 'Lancer contrôle DÉMO')}
                </button>
              </div>
            </div>

            <h2 className="font-display text-base font-semibold text-[#10233F] pt-2 pb-2 border-b border-slate-100">
              {tr('2. SME Size Classification Inputs & Operations', '2. Données d’activité & classification PME')}
            </h2>

            {pendingCurrencySwitch !== null && (
              <CurrencySwitchConfirmPanel
                fromCurrency={pendingCurrencySwitch.from}
                toCurrency={pendingCurrencySwitch.to}
                onClearAndSwitch={() => {
                  setForm({
                    ...form,
                    preferredCurrency: pendingCurrencySwitch.to,
                    annualTurnover: null,
                    balanceSheetTotal: null,
                  });
                  setPendingCurrencySwitch(null);
                }}
                onConfirmKeepNominal={() => {
                  setForm({ ...form, preferredCurrency: pendingCurrencySwitch.to });
                  setPendingCurrencySwitch(null);
                }}
                onCancel={() => setPendingCurrencySwitch(null)}
              />
            )}

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  {tr('Employees (Headcount)', 'Effectif (ETP)')}
                </label>
                <input
                  type="number"
                  min={0}
                  value={form.employeeCount ?? ''}
                  onChange={(e) => setForm({ ...form, employeeCount: e.target.value === '' ? undefined : Number(e.target.value) })}
                  className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-slate-200 rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  {tr('Annual Turnover', 'Chiffre d’affaires annuel')} ({isValidCurrencyCode(form.preferredCurrency) ? form.preferredCurrency : tr('Select currency', 'Choisir la devise')})
                </label>
                <input
                  type="number"
                  min={0}
                  disabled={!isValidCurrencyCode(form.preferredCurrency)}
                  placeholder={isValidCurrencyCode(form.preferredCurrency) ? '' : tr('Select currency below', 'Choisissez la devise ci-dessous')}
                  value={form.annualTurnover ?? ''}
                  onChange={(e) => setForm({ ...form, annualTurnover: e.target.value === '' ? null : Number(e.target.value) })}
                  className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-slate-200 rounded-lg disabled:bg-slate-100"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  {tr('Balance Sheet Total', 'Total du bilan')} ({isValidCurrencyCode(form.preferredCurrency) ? form.preferredCurrency : tr('Select currency', 'Choisir la devise')})
                </label>
                <input
                  type="number"
                  min={0}
                  disabled={!isValidCurrencyCode(form.preferredCurrency)}
                  placeholder={isValidCurrencyCode(form.preferredCurrency) ? '' : tr('Select currency below', 'Choisissez la devise ci-dessous')}
                  value={form.balanceSheetTotal ?? ''}
                  onChange={(e) => setForm({ ...form, balanceSheetTotal: e.target.value === '' ? null : Number(e.target.value) })}
                  className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-slate-200 rounded-lg disabled:bg-slate-100"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  {tr('Sector', 'Secteur d’activité')}
                </label>
                <input
                  type="text"
                  value={form.sector ?? ''}
                  onChange={(e) => setForm({ ...form, sector: e.target.value })}
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
                />
              </div>
              <div>
                <CurrencySelector
                  id="company-profile-currency"
                  label={tr('Select your currency', 'Choisissez votre devise')}
                  value={form.preferredCurrency ?? ''}
                  currencies={ALL_PLATFORM_CURRENCIES}
                  onChange={(nextCurrency) => {
                    if (nextCurrency === (form.preferredCurrency ?? '')) return;
                    const hasProfileAmounts =
                      (form.annualTurnover !== undefined && form.annualTurnover !== null) ||
                      (form.balanceSheetTotal !== undefined && form.balanceSheetTotal !== null);
                    if (isValidCurrencyCode(form.preferredCurrency) && hasProfileAmounts) {
                      setPendingCurrencySwitch({ from: form.preferredCurrency, to: nextCurrency });
                      return;
                    }
                    setForm({ ...form, preferredCurrency: nextCurrency });
                  }}
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  {tr('Representative Position', 'Fonction du représentant')}
                </label>
                <input
                  type="text"
                  value={form.representativePosition ?? ''}
                  onChange={(e) => setForm({ ...form, representativePosition: e.target.value })}
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  {tr('Authorized Representative', 'Représentant légal')}
                </label>
                <input
                  type="text"
                  value={form.contactName ?? ''}
                  onChange={(e) => setForm({ ...form, contactName: e.target.value })}
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  {tr('Work Email', 'E-mail professionnel')}
                </label>
                <div className="flex gap-2">
                  <input
                    type="email"
                    value={form.contactEmail ?? ''}
                    onChange={(e) => setForm({ ...form, contactEmail: e.target.value })}
                    className="flex-1 min-w-0 px-3 py-2 text-sm border border-slate-200 rounded-lg"
                  />
                  <button
                    type="button"
                    onClick={handleSendEmailCode}
                    className="px-3 py-2 text-xs font-medium text-[#10233F] border border-slate-300 rounded-lg hover:bg-slate-50 whitespace-nowrap"
                  >
                    {tr('Send code', 'Envoyer le code')}
                  </button>
                </div>
              </div>
            </div>

            {emailCodePreview && (
              <div className="p-3.5 rounded-lg bg-[#F6F8FB] border border-slate-200 flex flex-wrap items-center justify-between gap-3">
                <span className="text-xs text-slate-700">
                  {tr('Demo verification code:', 'Code de vérification démo :')}{' '}
                  <strong className="font-mono text-[#10233F]">{emailCodePreview}</strong>
                </span>
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    value={emailCodeInput}
                    onChange={(e) => setEmailCodeInput(e.target.value)}
                    placeholder={tr('Enter 6-digit code', 'Code à 6 chiffres')}
                    className="w-32 px-2.5 py-1.5 text-xs font-mono border border-slate-200 rounded-lg bg-white"
                  />
                  <button
                    type="button"
                    onClick={handleConfirmEmailCode}
                    className="px-3 py-1.5 text-xs font-medium text-white bg-[#10233F] rounded-lg"
                  >
                    {tr('Confirm', 'Confirmer')}
                  </button>
                </div>
              </div>
            )}

            <div className="flex justify-end pt-2">
              <button
                type="submit"
                disabled={saving}
                className="px-5 py-2.5 text-sm font-medium text-white bg-[#10233F] rounded-lg hover:bg-[#183256] disabled:opacity-50"
              >
                {saving
                  ? tr('Saving...', 'Enregistrement...')
                  : tr('Save profile & re-classify size', 'Enregistrer & recalculer la taille')}
              </button>
            </div>
          </div>

          {/* Right: Size Classification Explanation & Checklist */}
          <div className="lg:col-span-4 space-y-5">
            <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-3">
              <h2 className="font-display text-base font-semibold text-[#10233F]">
                {tr('Company Size Classification', 'Classification de l’entreprise')}
              </h2>
              <div className="p-3.5 rounded-lg bg-[#F6F8FB] border border-slate-200 space-y-1.5">
                <div className="text-xs text-slate-500">{tr('Assigned Segment', 'Segment attribué')}</div>
                <div className="text-sm font-semibold text-[#10233F]">{sizeLabel}</div>
                <div className="text-xs text-slate-600 leading-relaxed">
                  {company.sizeClassificationExplanation ||
                    tr(
                      'Automatically derived from employees, turnover, and balance sheet total.',
                      'Calculé automatiquement à partir de l’effectif, du chiffre d’affaires et du total du bilan.'
                    )}
                </div>
              </div>

              {classificationHistory.length > 0 && (
                <div className="pt-2 space-y-2">
                  <div className="text-xs font-semibold text-slate-700">
                    {tr('Classification Audit History', 'Historique de classification')}
                  </div>
                  {classificationHistory.slice(0, 3).map((h) => (
                    <div key={h.id} className="text-xs text-slate-600 py-1.5 border-t border-slate-100">
                      <span className="font-medium text-[#10233F]">
                        {h.previousSize ?? tr('Initial', 'Initiale')} → {h.newSize}
                      </span>
                      <div>{h.overrideReason || h.explanation} · {h.changedBy}</div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-3">
              <h2 className="font-display text-base font-semibold text-[#10233F]">
                {tr('Verification Checklist', 'Contrôles de vérification')}
              </h2>
              <div className="space-y-2.5">
                {(form.verificationChecklist ?? []).map((item) => (
                  <div key={item.id} className="flex items-start gap-2.5 p-3 rounded-lg bg-[#F6F8FB] border border-slate-200">
                    <CheckCircle2 className={`w-4 h-4 shrink-0 mt-0.5 ${item.completed ? 'text-emerald-700' : 'text-slate-400'}`} />
                    <div>
                      <div className="text-xs font-medium text-[#10233F]">{item.label}</div>
                      {item.demoNote && <div className="text-[11px] text-slate-500 mt-0.5">{item.demoNote}</div>}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </form>

        {/* External Collaborators / Chartered Accountants RBAC */}
        <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-slate-100">
            <div>
              <h2 className="font-display text-base font-semibold text-[#10233F] flex items-center gap-2">
                <Users className="w-4 h-4 text-[#9C7A3E]" />
                <span>
                  {tr(
                    'External Collaborators (Chartered Accountants & Consultants)',
                    'Collaborateurs externes (Experts-comptables & Conseils)'
                  )}
                </span>
              </h2>
              <p className="text-xs text-slate-600 mt-0.5">
                {tr(
                  'Authorize your accountant or advisor to edit multi-year financial diagnostics and business plans. Confidential bank offers, risk evaluations, and credit decisions are hidden by default.',
                  'Autorisez votre expert-comptable ou conseil à mettre à jour les diagnostics financiers pluriannuels et le business plan. Les offres bancaires confidentielles et décisions de crédit restent masquées par défaut.'
                )}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <div className="lg:col-span-7 space-y-3">
              {collaborators.length === 0 ? (
                <p className="text-xs text-slate-500">
                  {tr(
                    'No external collaborators currently authorized for this company.',
                    'Aucun collaborateur externe n’est actuellement habilité pour cette société.'
                  )}
                </p>
              ) : (
                collaborators.map((c) => (
                  <div key={c.id} className="p-4 rounded-lg border border-slate-200 bg-[#F6F8FB] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-semibold text-[#10233F]">{c.partnerOrgName}</span>
                        <StatusText
                          label={c.status === 'active' ? tr('active', 'actif') : tr('revoked', 'révoqué')}
                          tone={c.status === 'active' ? 'success' : 'danger'}
                        />
                      </div>
                      <div className="mt-1 text-xs text-slate-600">
                        {c.partnerType.replace(/_/g, ' ')} ·{' '}
                        {tr('Financials:', 'États financiers :')} {c.canEditFinancials ? tr('Edit', 'Édition') : tr('None', 'Aucun')} ·{' '}
                        {tr('Business Plan:', 'Business Plan :')} {c.canEditBusinessPlan ? tr('Edit', 'Édition') : tr('None', 'Aucun')} ·{' '}
                        {tr('Bank Decisions:', 'Décisions bancaires :')}{' '}
                        {c.canAccessFinancingDecisions ? tr('Allowed', 'Autorisé') : tr('Strictly Hidden', 'Strictement masqué')}
                      </div>
                    </div>
                    {c.status === 'active' && (
                      <button
                        type="button"
                        onClick={() => handleRevokeCollaborator(c.id)}
                        className="px-3 py-1.5 text-xs font-medium text-red-700 border border-red-200 rounded-lg hover:bg-red-50 shrink-0"
                      >
                        {tr('Revoke', 'Révoquer')}
                      </button>
                    )}
                  </div>
                ))
              )}
            </div>

            <div className="lg:col-span-5 p-4 rounded-xl border border-slate-200 space-y-3">
              <div className="text-xs font-semibold text-[#10233F] flex items-center gap-1.5">
                <UserPlus className="w-3.5 h-3.5 text-[#2563EB]" />
                <span>{tr('Authorize Partner Organization', 'Habiliter un partenaire conseil')}</span>
              </div>
              <select
                value={selectedPartnerOrgId}
                onChange={(e) => setSelectedPartnerOrgId(e.target.value)}
                className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg bg-white"
              >
                {partnerOrgs.map((p) => (
                  <option key={p.id} value={p.id}>{p.name} ({p.country})</option>
                ))}
              </select>
              <div className="space-y-2 text-xs text-slate-700">
                <label className="flex items-center gap-2">
                  <input type="checkbox" checked={canEditFinancials} onChange={(e) => setCanEditFinancials(e.target.checked)} />
                  <span>{tr('Edit Financial Diagnostic statements', 'Modifier le diagnostic financier')}</span>
                </label>
                <label className="flex items-center gap-2">
                  <input type="checkbox" checked={canEditBusinessPlan} onChange={(e) => setCanEditBusinessPlan(e.target.checked)} />
                  <span>{tr('Edit Strategic Workbook & Business Plan', 'Modifier le dossier stratégique & business plan')}</span>
                </label>
                <label className="flex items-center gap-2">
                  <input type="checkbox" checked={canAccessConfidentialDocs} onChange={(e) => setCanAccessConfidentialDocs(e.target.checked)} />
                  <span>{tr('Access supporting documents', 'Accéder aux pièces justificatives')}</span>
                </label>
                <label className="flex items-center gap-2 text-slate-400">
                  <input type="checkbox" checked={false} disabled />
                  <span>
                    {tr(
                      'Bank financing decisions & private offers (Disabled — confidential)',
                      'Décisions bancaires & offres privées (Désactivé — confidentiel)'
                    )}
                  </span>
                </label>
              </div>
              <button
                type="button"
                disabled={addingCollab}
                onClick={handleAddCollaborator}
                className="w-full px-4 py-2 text-xs font-medium text-white bg-[#10233F] rounded-lg hover:bg-[#183256] disabled:opacity-50"
              >
                {addingCollab
                  ? tr('Authorizing...', 'Habilitation...')
                  : tr('Grant Collaborator Access', 'Accorder l’accès collaborateur')}
              </button>
            </div>
          </div>
        </div>
      </div>
    </PortalLayout>
  );
};
