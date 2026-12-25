import React, { useEffect, useState } from 'react';
import { PortalLayout } from '../../components/LayoutShell.tsx';
import { ConfirmModal, DemoNoticeBanner } from '../../components/UiPrimitives.tsx';
import { useLanguage } from '../../context/LanguageContext.tsx';
import { DEMO_PRESET_SESSIONS, useWorkspace } from '../../context/WorkspaceContext.tsx';

export const SettingsPage: React.FC = () => {
  const { lang, setLang, tr } = useLanguage();
  const { workspace, activeUser, activeOrg, session, switchSession, apiRequest, resetDemoData, toast } =
    useWorkspace();

  const [locale, setLocale] = useState(activeUser?.preferredLocale || 'en-US');
  const [dateFormat, setDateFormat] = useState<'YYYY-MM-DD' | 'DD/MM/YYYY' | 'MM/DD/YYYY'>(
    activeUser?.preferredDateFormat || 'YYYY-MM-DD'
  );
  const [timeZone, setTimeZone] = useState(activeUser?.preferredTimeZone || 'UTC');
  const [currencyDisplay, setCurrencyDisplay] = useState(activeUser?.preferredCurrencyDisplay || 'USD');
  const [orgJurisdiction, setOrgJurisdiction] = useState(activeOrg?.jurisdictionCode || 'GB');

  const [minDscr, setMinDscr] = useState(workspace?.earlyWarningThresholds.minDscr ?? 1.15);
  const [revDecline, setRevDecline] = useState(
    workspace?.earlyWarningThresholds.revenueDeclinePctTrigger ?? 10
  );

  // Organization Profile & Mandate State (Lender / Investor)
  const [orgNameInput, setOrgNameInput] = useState(activeOrg?.name || '');
  const [marketsInput, setMarketsInput] = useState((activeOrg?.mandate?.operatingMarkets ?? []).join(', '));
  const [sectorsInput, setSectorsInput] = useState((activeOrg?.mandate?.eligibleSectors ?? []).join(', '));
  const [currenciesInput, setCurrenciesInput] = useState((activeOrg?.mandate?.acceptedCurrencies ?? []).join(', '));
  const [minTicketInput, setMinTicketInput] = useState(activeOrg?.mandate?.minTicket ?? 100000);
  const [maxTicketInput, setMaxTicketInput] = useState(activeOrg?.mandate?.maxTicket ?? 2500000);
  const [riskAppetiteInput, setRiskAppetiteInput] = useState<string>(activeOrg?.mandate?.riskAppetite || 'moderate');

  const [resetConfirmOpen, setResetConfirmOpen] = useState(false);
  const [killSwitchConfirmOpen, setKillSwitchConfirmOpen] = useState(false);
  const [supportSubject, setSupportSubject] = useState('');
  const [supportSeverity, setSupportSeverity] = useState<'sev1' | 'sev2' | 'sev3'>('sev2');
  const [supportDesc, setSupportDesc] = useState('');

  const handleTriggerEmergencyKillSwitch = async () => {
    try {
      const res = await apiRequest<{
        revokedSummary: {
          accessGrants: number;
          businessPlanShares: number;
          collateralShares: number;
          magicLinks: number;
          collaboratorAuthorizations: number;
        };
      }>('/api/security/revoke-all-access', {
        method: 'POST',
        body: JSON.stringify({ confirmRevokeAll: true }),
      });
      const s = res.revokedSummary;
      toast(
        tr(
          `Emergency Kill-Switch complete: revoked ${s.accessGrants} institution grant(s), ${s.collaboratorAuthorizations} advisor mandate(s), and ${s.businessPlanShares + s.collateralShares + s.magicLinks} shared link(s).`,
          `Coupe-circuit exécuté : ${s.accessGrants} accès établissement(s), ${s.collaboratorAuthorizations} mandat(s) conseil et ${s.businessPlanShares + s.collateralShares + s.magicLinks} partage(s) révoqués.`
        ),
        'success'
      );
      setKillSwitchConfirmOpen(false);
    } catch {
      setKillSwitchConfirmOpen(false);
    }
  };

  const handleOpenSupportTicket = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiRequest('/api/support/tickets', {
        method: 'POST',
        body: JSON.stringify({
          severity: supportSeverity,
          category: 'workspace_context',
          subject: supportSubject,
          description: supportDesc,
        }),
      });
      setSupportSubject('');
      setSupportDesc('');
      toast(
        tr('Contextual support ticket logged with contractual SLA timer.', 'Ticket support contextuel enregistré avec suivi SLA.'),
        'success'
      );
    } catch {
      // handled
    }
  };

  useEffect(() => {
    if (activeUser) {
      setLocale(activeUser.preferredLocale);
      setDateFormat(activeUser.preferredDateFormat);
      setTimeZone(activeUser.preferredTimeZone);
      setCurrencyDisplay(activeUser.preferredCurrencyDisplay);
    }
    if (activeOrg) {
      setOrgJurisdiction(activeOrg.jurisdictionCode);
      setOrgNameInput(activeOrg.name);
      setMarketsInput((activeOrg.mandate?.operatingMarkets ?? []).join(', '));
      setSectorsInput((activeOrg.mandate?.eligibleSectors ?? []).join(', '));
      setCurrenciesInput((activeOrg.mandate?.acceptedCurrencies ?? []).join(', '));
      setMinTicketInput(activeOrg.mandate?.minTicket ?? 100000);
      setMaxTicketInput(activeOrg.mandate?.maxTicket ?? 2500000);
      setRiskAppetiteInput(activeOrg.mandate?.riskAppetite || 'moderate');
    }
  }, [activeUser?.id, activeOrg?.id]);

  const handleSaveOrgMandate = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiRequest('/api/organizations/profile', {
        method: 'PUT',
        body: JSON.stringify({
          name: orgNameInput,
          mandate: {
            operatingMarkets: marketsInput.split(',').map((s) => s.trim()).filter(Boolean),
            eligibleSectors: sectorsInput.split(',').map((s) => s.trim()).filter(Boolean),
            acceptedCurrencies: currenciesInput.split(',').map((s) => s.trim().toUpperCase()).filter(Boolean),
            minTicket: minTicketInput,
            maxTicket: maxTicketInput,
            riskAppetite: riskAppetiteInput,
          },
        }),
      });
      toast(
        tr('Organization profile & mandate updated.', 'Profil et mandat de l’organisation mis à jour.'),
        'success'
      );
    } catch {
      // handled
    }
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    const jur = workspace?.jurisdictions.find((j) => j.code === orgJurisdiction);
    await apiRequest('/api/settings', {
      method: 'PUT',
      body: JSON.stringify({
        userPrefs: {
          preferredLocale: locale,
          preferredDateFormat: dateFormat,
          preferredTimeZone: timeZone,
          preferredCurrencyDisplay: currencyDisplay,
        },
        orgPrefs: {
          jurisdictionCode: orgJurisdiction,
          country: jur?.countryName ?? activeOrg?.country,
        },
        thresholds: {
          minDscr,
          revenueDeclinePctTrigger: revDecline,
        },
      }),
    });
    toast(
      tr(
        'Localization, jurisdiction, and policy settings saved.',
        'Préférences régionales, juridiction et seuils enregistrés.'
      ),
      'success'
    );
  };

  const handleDemoExport = () => {
    if (!workspace) return;
    const blob = new Blob(
      [
        JSON.stringify(
          {
            exportedAt: new Date().toISOString(),
            demoOnly: true,
            organization: activeOrg,
            applications: workspace.applications,
          },
          null,
          2
        ),
      ],
      { type: 'application/json' }
    );
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `demo-org-export-${activeOrg?.id ?? 'workspace'}.json`;
    a.click();
    URL.revokeObjectURL(url);
    toast(
      tr('Downloaded demo organization JSON export.', 'Export JSON de démonstration téléchargé.'),
      'success'
    );
  };

  return (
    <PortalLayout portalType="shared">
      <div className="max-w-[1000px] space-y-6">
        <div>
          <h1 className="font-display text-2xl font-bold text-[#10233F]">
            {tr(
              'Workspace, Language & Regional Settings',
              'Paramètres de l’espace, langue & préférences régionales'
            )}
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            {tr(
              'Choose your interface language (English or French) independently from regional number formatting, currency display, time zone, and organization jurisdiction.',
              'Choisissez votre langue d’interface (Français ou Anglais) indépendamment du format régional des nombres, de la devise, du fuseau horaire et de la juridiction.'
            )}
          </p>
        </div>

        <DemoNoticeBanner
          text={tr(
            'UI Role Switching Notice: Switching demo accounts or roles below is strictly a prototype feature. Production deployments must enforce authorization on the server using verified identity tokens.',
            'Mention prototype : le changement de rôle ci-dessous est réservé à la démonstration. En production, les autorisations sont contrôlées exclusivement côté serveur.'
          )}
        />

        {/* Dedicated Interface Language Card (EN | FR only) */}
        <div className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="font-display text-base font-semibold text-[#10233F]">
              {tr('Interface Language', 'Langue de l’interface')}
            </h2>
            <p className="mt-1 text-xs text-slate-600">
              {tr(
                'Applies immediately across public pages, workspaces, calculators, and institution portals. Only English (EN) and French (FR) are supported.',
                'S’applique immédiatement à l’ensemble des pages publiques, espaces de travail et calculateurs. Seuls le français (FR) et l’anglais (EN) sont disponibles.'
              )}
            </p>
          </div>
          <div className="inline-flex items-center border border-[#E4DED2] bg-[#FAF8F3] rounded-lg p-1 text-xs shrink-0">
            <button
              type="button"
              onClick={() => setLang('en')}
              aria-pressed={lang === 'en'}
              className={`px-3.5 py-1.5 rounded-md font-semibold transition-colors ${
                lang === 'en' ? 'bg-[#10233F] text-white' : 'text-slate-700 hover:text-[#10233F]'
              }`}
            >
              English (EN)
            </button>
            <button
              type="button"
              onClick={() => setLang('fr')}
              aria-pressed={lang === 'fr'}
              className={`px-3.5 py-1.5 rounded-md font-semibold transition-colors ${
                lang === 'fr' ? 'bg-[#10233F] text-white' : 'text-slate-700 hover:text-[#10233F]'
              }`}
            >
              Français (FR)
            </button>
          </div>
        </div>

        <form onSubmit={handleSaveSettings} className="bg-white border border-slate-200 rounded-xl p-6 space-y-6">
          <h2 className="font-display text-base font-semibold text-[#10233F] pb-3 border-b border-slate-100">
            {tr(
              'Regional Number Formatting, Date/Time & Jurisdiction',
              'Format régional, date/heure & juridiction'
            )}
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                {tr('Regional Number Format Locale', 'Format régional des nombres')}
              </label>
              <select
                value={locale}
                onChange={(e) => setLocale(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white"
              >
                <option value="en-US">International / US (en-US · 1,250.00)</option>
                <option value="en-GB">United Kingdom / Ireland (en-GB · 1,250.00)</option>
                <option value="fr-CH">Switzerland (fr-CH · 1 250.00)</option>
                <option value="fr-FR">France / Belgium / Luxembourg (fr-FR · 1 250,00)</option>
                <option value="de-DE">European (de-DE · 1.250,00)</option>
                <option value="en-SG">Singapore (en-SG · 1,250.00)</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                {tr('Date Format', 'Format de date')}
              </label>
              <select
                value={dateFormat}
                onChange={(e) => setDateFormat(e.target.value as typeof dateFormat)}
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white"
              >
                <option value="YYYY-MM-DD">YYYY-MM-DD (ISO)</option>
                <option value="DD/MM/YYYY">DD/MM/YYYY</option>
                <option value="MM/DD/YYYY">MM/DD/YYYY</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                {tr('Time Zone', 'Fuseau horaire')}
              </label>
              <select
                value={timeZone}
                onChange={(e) => setTimeZone(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white"
              >
                <option value="UTC">UTC</option>
                <option value="Europe/Zurich">Europe/Zurich</option>
                <option value="Europe/Paris">Europe/Paris</option>
                <option value="Europe/London">Europe/London</option>
                <option value="America/Toronto">America/Toronto</option>
                <option value="America/New_York">America/New_York</option>
                <option value="Europe/Berlin">Europe/Berlin</option>
                <option value="Asia/Singapore">Asia/Singapore</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                {tr('Organization Jurisdiction', 'Juridiction de l’organisation')}
              </label>
              <select
                value={orgJurisdiction}
                onChange={(e) => setOrgJurisdiction(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white"
              >
                {(workspace?.jurisdictions ?? []).map((j) => (
                  <option key={j.code} value={j.code}>
                    {j.countryName} ({j.code})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                {tr('Preferred Reference Currency', 'Devise de référence affichée')}
              </label>
              <select
                value={currencyDisplay}
                onChange={(e) => setCurrencyDisplay(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white"
              >
                {(workspace?.currencies ?? []).map((c) => (
                  <option key={c.code} value={c.code}>
                    {c.code} · {c.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="pt-4 border-t border-slate-100">
            <h3 className="text-sm font-semibold text-[#10233F] mb-3">
              {tr('Early-Warning Covenant Thresholds (Demo Policy)', 'Seuils d’alerte préventive (politique démo)')}
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  {tr('Minimum DSCR Covenant Alert', 'Seuil minimum d’alerte DSCR')}
                </label>
                <input
                  type="number"
                  step="0.05"
                  value={minDscr}
                  onChange={(e) => setMinDscr(Number(e.target.value))}
                  className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-slate-200 rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  {tr('Revenue Decline Alert Trigger (%)', 'Seuil d’alerte baisse du CA (%)')}
                </label>
                <input
                  type="number"
                  value={revDecline}
                  onChange={(e) => setRevDecline(Number(e.target.value))}
                  className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-slate-200 rounded-lg"
                />
              </div>
            </div>
          </div>

          <div className="flex justify-end">
            <button
              type="submit"
              className="px-5 py-2.5 text-sm font-medium text-white bg-[#10233F] rounded-lg hover:bg-[#183256]"
            >
              {tr('Save settings', 'Enregistrer les paramètres')}
            </button>
          </div>
        </form>

        {(activeOrg?.accountType === 'lender' || activeOrg?.accountType === 'investor') && (
          <form onSubmit={handleSaveOrgMandate} className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
            <h2 className="font-display text-base font-semibold text-[#10233F] pb-3 border-b border-slate-100">
              {activeOrg.accountType === 'lender'
                ? tr('Institution Profile & Credit Mandate', 'Profil de l’établissement & mandat de crédit')
                : tr('Investor Profile & Investment Preferences', 'Profil investisseur & critères d’investissement')}
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  {tr('Organization Name', 'Nom de l’organisation')}
                </label>
                <input
                  type="text"
                  value={orgNameInput}
                  onChange={(e) => setOrgNameInput(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  {tr('Risk Appetite / Strategy', 'Appétence au risque / Stratégie')}
                </label>
                <select
                  value={riskAppetiteInput}
                  onChange={(e) => setRiskAppetiteInput(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white"
                >
                  <option value="conservative">{tr('Conservative', 'Prudente')}</option>
                  <option value="moderate">{tr('Moderate', 'Modérée')}</option>
                  <option value="balanced">{tr('Balanced', 'Équilibrée')}</option>
                  <option value="growth">{tr('Growth', 'Croissance')}</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  {tr('Operating Markets (comma-separated)', 'Marchés couverts (séparés par virgule)')}
                </label>
                <input
                  type="text"
                  value={marketsInput}
                  onChange={(e) => setMarketsInput(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  {tr('Accepted Currencies (ISO 4217)', 'Devises acceptées (ISO 4217)')}
                </label>
                <input
                  type="text"
                  value={currenciesInput}
                  onChange={(e) => setCurrenciesInput(e.target.value)}
                  className="w-full px-3 py-2 text-sm font-mono border border-slate-200 rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  {tr('Min Ticket', 'Ticket minimum')} ({activeOrg.mandate?.ticketCurrency || activeOrg.primaryCurrency})
                </label>
                <input
                  type="number"
                  value={minTicketInput}
                  onChange={(e) => setMinTicketInput(Number(e.target.value))}
                  className="w-full px-3 py-2 text-sm font-mono border border-slate-200 rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  {tr('Max Ticket', 'Ticket maximum')} ({activeOrg.mandate?.ticketCurrency || activeOrg.primaryCurrency})
                </label>
                <input
                  type="number"
                  value={maxTicketInput}
                  onChange={(e) => setMaxTicketInput(Number(e.target.value))}
                  className="w-full px-3 py-2 text-sm font-mono border border-slate-200 rounded-lg"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  {tr('Eligible Sectors (comma-separated)', 'Secteurs éligibles (séparés par virgule)')}
                </label>
                <input
                  type="text"
                  value={sectorsInput}
                  onChange={(e) => setSectorsInput(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
                />
              </div>
            </div>
            <div className="flex justify-end">
              <button
                type="submit"
                className="px-5 py-2 text-xs font-medium text-white bg-[#10233F] rounded-lg hover:bg-[#183256]"
              >
                {tr('Save organization profile & mandate', 'Enregistrer le profil et le mandat')}
              </button>
            </div>
          </form>
        )}

        {/* Demo Role Switcher Panel */}
        <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
          <h2 className="font-display text-base font-semibold text-[#10233F]">
            {tr('Demo Role & Organization Switcher', 'Sélecteur de rôle et d’organisation de démonstration')}
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {DEMO_PRESET_SESSIONS.map((preset) => {
              const active =
                preset.userId === session?.userId &&
                preset.orgId === session?.orgId &&
                preset.role === session?.role;
              return (
                <button
                  key={`${preset.orgId}-${preset.role}`}
                  type="button"
                  onClick={async () => {
                    try {
                      const res = await apiRequest<{ token: string }>('/api/auth/demo-session', {
                        method: 'POST',
                        body: JSON.stringify({ userId: preset.userId, orgId: preset.orgId, role: preset.role }),
                      });
                      switchSession({ userId: preset.userId, orgId: preset.orgId, role: preset.role, token: res.token });
                      toast(tr(`Switched to ${preset.label}`, `Basculé vers ${preset.label}`), 'success');
                    } catch {
                      // handled
                    }
                  }}
                  className={`text-left p-3.5 rounded-lg border text-xs transition-colors ${
                    active ? 'bg-[#10233F] text-white border-[#10233F]' : 'border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  <div className="font-semibold">{preset.label}</div>
                  <div className={`mt-0.5 ${active ? 'text-slate-300' : 'text-slate-500'}`}>
                    {preset.description}
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Plan Entitlements, Contextual Support Desk & Borrower Emergency Kill-Switch (US-36, US-54, US-55) */}
        <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-base font-semibold text-[#10233F]">
                {tr('Plan Entitlements & Trust Controls', 'Abonnement, quotas & sécurité des accès')}
              </h2>
              <p className="mt-0.5 text-xs text-slate-600">
                {tr('Active Tier:', 'Offre active :')}{' '}
                <strong className="font-mono text-[#10233F]">{activeOrg?.planTier || 'free_core'}</strong>
                {activeOrg?.accountType === 'lender' && (
                  <>
                    {' · '}
                    {tr('AI Spreading Credits:', 'Crédits d’extraction IA :')}{' '}
                    <strong className="font-mono text-[#10233F]">{activeOrg?.aiSpreadingCreditsRemaining ?? 25}</strong>
                  </>
                )}
              </p>
            </div>
            {activeOrg?.accountType === 'business' && (
              <button
                type="button"
                onClick={() => setKillSwitchConfirmOpen(true)}
                className="px-4 py-2 text-xs font-semibold text-white bg-red-700 rounded-lg hover:bg-red-800"
              >
                {tr('Emergency: Revoke All External Access', 'Urgence : Révoquer tous les accès externes')}
              </button>
            )}
          </div>

          <form onSubmit={handleOpenSupportTicket} className="pt-3 border-t border-slate-100 grid grid-cols-1 sm:grid-cols-4 gap-3 items-end">
            <div>
              <label htmlFor="sup-severity" className="block text-xs font-medium text-slate-700 mb-1">
                {tr('Support SLA Severity', 'Sévérité SLA Support')}
              </label>
              <select
                id="sup-severity"
                name="severity"
                value={supportSeverity}
                onChange={(e) => setSupportSeverity(e.target.value as 'sev1' | 'sev2' | 'sev3')}
                className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white"
              >
                <option value="sev1">{tr('Sev-1 (< 15m · Security / Access)', 'Sev-1 (< 15 min · Sécurité / Accès)')}</option>
                <option value="sev2">{tr('Sev-2 (< 1–2h · Underwriting / AI)', 'Sev-2 (< 1–2h · Crédit / IA)')}</option>
                <option value="sev3">{tr('Sev-3 (< 24h · General)', 'Sev-3 (< 24h · Général)')}</option>
              </select>
            </div>
            <div>
              <label htmlFor="sup-subject" className="block text-xs font-medium text-slate-700 mb-1">
                {tr('Ticket Subject', 'Objet du ticket')}
              </label>
              <input
                id="sup-subject"
                name="subject"
                type="text"
                required
                value={supportSubject}
                onChange={(e) => setSupportSubject(e.target.value)}
                placeholder={tr('Describe issue...', 'Décrivez le besoin...')}
                className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg"
              />
            </div>
            <div>
              <label htmlFor="sup-desc" className="block text-xs font-medium text-slate-700 mb-1">
                {tr('Context / Details', 'Contexte / Détails')}
              </label>
              <input
                id="sup-desc"
                name="description"
                type="text"
                required
                value={supportDesc}
                onChange={(e) => setSupportDesc(e.target.value)}
                placeholder={tr('Zero raw PII required', 'Aucune donnée sensible requise')}
                className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg"
              />
            </div>
            <button
              type="submit"
              className="px-4 py-2 text-xs font-semibold text-white bg-[#10233F] rounded-lg hover:bg-[#183256]"
            >
              {tr('Open Contextual Ticket', 'Ouvrir un ticket contextuel')}
            </button>
          </form>
        </div>

        {/* Data Export, Delete Placeholder & Demo Reset */}
        <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
          <h2 className="font-display text-base font-semibold text-[#10233F]">
            {tr('Data Governance & Prototype Reset', 'Gouvernance des données & réinitialisation prototype')}
          </h2>
          <p className="text-xs text-slate-600 leading-relaxed">
            {tr(
              'Production readiness requires security review, penetration testing, jurisdiction-specific legal/compliance validation, data residency configuration, retention policies, incident response, and model validation.',
              'Le déploiement en production requiert une revue de sécurité, des tests d’intrusion, une validation réglementaire par juridiction, des règles d’hébergement des données et une validation indépendante des modèles.'
            )}
          </p>
          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={handleDemoExport}
              className="px-4 py-2 text-xs font-medium text-[#10233F] border border-slate-300 rounded-lg hover:bg-slate-50"
            >
              {tr('Export organization data (Demo JSON)', 'Exporter les données (JSON démo)')}
            </button>
            <button
              type="button"
              onClick={() =>
                toast(
                  tr(
                    'Data deletion request placeholder logged (demo only).',
                    'Demande de suppression enregistrée à titre indicatif (démonstration).'
                  ),
                  'info'
                )
              }
              className="px-4 py-2 text-xs font-medium text-slate-700 border border-slate-300 rounded-lg hover:bg-slate-50"
            >
              {tr('Request data deletion (Demo placeholder)', 'Demander la suppression des données (démo)')}
            </button>
            <button
              type="button"
              onClick={() => setResetConfirmOpen(true)}
              className="px-4 py-2 text-xs font-medium text-red-700 border border-red-200 rounded-lg hover:bg-red-50"
            >
              {tr('Reset all demo data', 'Réinitialiser toutes les données démo')}
            </button>
          </div>
        </div>

        <ConfirmModal
          open={killSwitchConfirmOpen}
          title={tr('Emergency: Revoke All External Access Immediately?', 'Urgence : Révoquer immédiatement tous les accès externes ?')}
          description={tr(
            'This atomically revokes 100% of active bank AccessGrants, investor diligence grants, shared Business Plan links, shared Collateral permissions, banker magic links, and advisor CollaboratorAuthorizations in a single audited transaction.',
            'Cette action révoque instantanément 100 % des AccessGrants bancaires, accès investisseurs, partages de Business Plan, sûretés partagées, liens banquiers et mandats conseils avec trace AuditLog immuable.'
          )}
          confirmLabel={tr('Revoke all external access now', 'Révoquer tous les accès maintenant')}
          danger
          onCancel={() => setKillSwitchConfirmOpen(false)}
          onConfirm={handleTriggerEmergencyKillSwitch}
        />

        <ConfirmModal
          open={resetConfirmOpen}
          title={tr('Reset all prototype demo data?', 'Réinitialiser toutes les données de démonstration ?')}
          description={tr(
            'This restores all fictional organizations, financing requests, access grants, documents, and audit logs back to the initial seed dataset.',
            'Cette action restaure l’ensemble des organisations fictives, demandes de financement, accès partagés et journaux à leur état initial.'
          )}
          confirmLabel={tr('Reset demo data', 'Réinitialiser')}
          danger
          onCancel={() => setResetConfirmOpen(false)}
          onConfirm={async () => {
            await resetDemoData();
            setResetConfirmOpen(false);
          }}
        />
      </div>
    </PortalLayout>
  );
};
