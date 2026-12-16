import React, { useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Check, ClipboardList, Copy, ExternalLink, Info, Send } from 'lucide-react';
import { CurrencySelector } from '../../components/CurrencySelector.tsx';
import { useWorkspace } from '../../context/WorkspaceContext.tsx';
import {
  BUSINESS_NEEDS,
  PROVIDERS_SEED,
  SUPPORTED_12_COUNTRIES,
  getCountryDisplayName,
  getSavedSessionCountry,
} from '../../data/solutionsSupportData.ts';
import { MODULE_STRINGS, SolutionsShell, useModuleLang } from '../../components/solutions/SolutionsShell.tsx';

export const ProviderDetailPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const { apiRequest, toast } = useWorkspace();
  const [lang, setLang] = useModuleLang();
  const strings = MODULE_STRINGS[lang];

  const provider = PROVIDERS_SEED.find((p) => p.id === id);

  const [prepOpen, setPrepOpen] = useState(false);
  const [reqNeed, setReqNeed] = useState('');
  const [reqCompanyCountry, setReqCompanyCountry] = useState<string>(() => getSavedSessionCountry() || '');
  const [reqCounterpartyCountry, setReqCounterpartyCountry] = useState('');
  const [reqAmount, setReqAmount] = useState('');
  const [reqCurrency, setReqCurrency] = useState('');
  const [reqTerms, setReqTerms] = useState('');
  const [copied, setCopied] = useState(false);

  // Optional internal platform inquiry form reusing /api/public/contact
  const [teamMsgOpen, setTeamMsgOpen] = useState(false);
  const [contactName, setContactName] = useState('');
  const [contactEmail, setContactEmail] = useState('');
  const [sendingTeamMsg, setSendingTeamMsg] = useState(false);
  const [teamMsgSentId, setTeamMsgSentId] = useState<string | null>(null);

  const generatedSummary = useMemo(() => {
    if (!provider) return '';
    const amountLine = reqAmount.trim()
      ? `${reqCurrency ? `${reqCurrency} ` : ''}${reqAmount.trim()}`
      : lang === 'fr'
      ? 'Non précisé'
      : 'Not specified';

    if (lang === 'fr') {
      return [
        `Objet : Demande d'information — ${provider.name}`,
        `Besoin : ${reqNeed || 'Non précisé'}`,
        `Pays de l'entreprise : ${reqCompanyCountry ? getCountryDisplayName(reqCompanyCountry, 'fr') : 'Non précisé'}`,
        `Pays du client ou fournisseur : ${reqCounterpartyCountry || 'Non précisé'}`,
        `Montant approximatif : ${amountLine}`,
        `Conditions de paiement : ${reqTerms || 'Non précisées'}`,
        '',
        'Merci de confirmer si une solution est disponible dans notre pays et quelles informations sont nécessaires.',
      ].join('\n');
    }

    return [
      `Subject: Information request — ${provider.name}`,
      `Business need: ${reqNeed || 'Not specified'}`,
      `Company country: ${reqCompanyCountry ? getCountryDisplayName(reqCompanyCountry, 'en') : 'Not specified'}`,
      `Customer or supplier country: ${reqCounterpartyCountry || 'Not specified'}`,
      `Approximate amount: ${amountLine}`,
      `Payment terms: ${reqTerms || 'Not specified'}`,
      '',
      'Please confirm availability in our country and what information is needed to review options.',
    ].join('\n');
  }, [lang, provider, reqAmount, reqCompanyCountry, reqCounterpartyCountry, reqCurrency, reqNeed, reqTerms]);

  const handleCopySummary = async () => {
    try {
      await navigator.clipboard.writeText(generatedSummary);
      setCopied(true);
      toast(
        lang === 'fr'
          ? 'Résumé copié dans le presse-papiers.'
          : 'Summary copied to clipboard.',
        'success'
      );
      setTimeout(() => setCopied(false), 2500);
    } catch {
      toast(lang === 'fr' ? 'Copie manuelle requise.' : 'Please copy the text manually.', 'info');
    }
  };

  const handleSendPlatformMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!contactName.trim() || !contactEmail.includes('@')) {
      toast(
        lang === 'fr' ? 'Indiquez votre nom et un e-mail valide.' : 'Please enter your name and a valid email.',
        'error'
      );
      return;
    }
    setSendingTeamMsg(true);
    try {
      const res = await apiRequest<{ inquiry: { id: string } }>('/api/public/contact', {
        method: 'POST',
        body: JSON.stringify({
          name: contactName.trim(),
          email: contactEmail.trim(),
          subject: `Platform Orientation Interest — ${provider?.name ?? 'Provider'}`,
          message: generatedSummary,
        }),
      });
      setTeamMsgSentId(res.inquiry.id);
      toast(
        lang === 'fr'
          ? 'Message transmis à l’équipe de la plateforme (non envoyé au fournisseur).'
          : 'Interest message recorded for the platform team (NOT sent to the provider).',
        'success'
      );
    } catch {
      // handled
    } finally {
      setSendingTeamMsg(false);
    }
  };

  if (!provider) {
    return (
      <SolutionsShell
        kicker={lang === 'fr' ? 'Fournisseur' : 'Provider Directory'}
        title={lang === 'fr' ? 'Fournisseur introuvable' : 'Provider not found'}
        breadcrumbs={[
          { label: strings.home, to: '/' },
          { label: strings.providerDirectoryTitle, to: '/providers' },
          { label: lang === 'fr' ? 'Introuvable' : 'Not found' },
        ]}
        backTo="/providers"
        lang={lang}
        onChangeLang={setLang}
      >
        <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-3 text-sm text-slate-600">
          <p>{lang === 'fr' ? 'Ce fournisseur n’est pas dans le répertoire.' : 'The requested provider was not found.'}</p>
          <Link to="/providers" className="text-xs font-semibold text-[#102440] underline">
            {strings.providerDirectoryTitle}
          </Link>
        </div>
      </SolutionsShell>
    );
  }

  const missing = strings.contactProviderToConfirm;

  return (
    <SolutionsShell
      kicker={provider.type}
      title={provider.name}
      subtitle={`${getCountryDisplayName(provider.country, lang)} · ${provider.type}`}
      breadcrumbs={[
        { label: strings.home, to: '/' },
        { label: strings.wizardHeading, to: '/find-solution' },
        { label: strings.providerDirectoryTitle, to: '/providers' },
        { label: provider.name },
      ]}
      backTo="/providers"
      lang={lang}
      onChangeLang={setLang}
      actions={
        <div className="flex flex-wrap items-center gap-2">
          <a
            href={provider.website}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#102440] rounded-lg hover:bg-[#142C4B]"
          >
            <span>{strings.openOfficialWebsite}</span>
            <ExternalLink className="w-3.5 h-3.5 text-[#C6A66A]" />
          </a>
          <button
            type="button"
            onClick={() => setPrepOpen((o) => !o)}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-[#102440] bg-white border border-slate-300 rounded-lg hover:bg-slate-50"
          >
            <ClipboardList className="w-3.5 h-3.5" />
            <span>{strings.prepareMyRequest}</span>
          </button>
        </div>
      }
    >
      {/* Orientation note at top */}
      <div className="rounded-xl border border-amber-300 bg-[#F6EFE2] p-4 flex items-start gap-3 text-xs text-[#102440]">
        <Info className="w-4 h-4 text-[#A48449] shrink-0 mt-0.5" />
        <span className="font-medium">{strings.providerDetailNotice}</span>
      </div>

      {/* Products & exact ordered fields */}
      <div className="space-y-4">
        {provider.products.map((prod) => {
          const officialSiteUrl = prod.url || provider.website || '';
          const rows: { label: string; value: React.ReactNode }[] = [
            {
              label: lang === 'fr' ? 'Pays' : 'Country',
              value: getCountryDisplayName(provider.country, lang),
            },
            {
              label: lang === 'fr' ? 'Fournisseur' : 'Provider',
              value: provider.name,
            },
            {
              label: lang === 'fr' ? 'Nom du produit ou programme' : 'Product or programme name',
              value: prod.name || missing,
            },
            {
              label: lang === 'fr' ? 'Ce qu’il couvre ou finance' : 'What it covers or finances',
              value: prod.covers || missing,
            },
            {
              label: lang === 'fr' ? 'Qui peut demander' : 'Who can apply',
              value: prod.whoCanApply || missing,
            },
            {
              label: lang === 'fr' ? 'Conditions importantes' : 'Important conditions',
              value: prod.conditions || missing,
            },
            {
              label: lang === 'fr' ? 'Site officiel' : 'Official website',
              value: officialSiteUrl ? (
                <a
                  href={officialSiteUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 font-medium text-[#102440] underline break-all"
                >
                  <span>{officialSiteUrl}</span>
                  <ExternalLink className="w-3.5 h-3.5 shrink-0" />
                </a>
              ) : (
                missing
              ),
            },
            {
              label: lang === 'fr' ? 'Dernière vérification' : 'Last verified',
              value: <span className="font-mono">{provider.lastVerified || missing}</span>,
            },
          ];

          return (
            <div key={prod.name} className="bg-white border border-slate-200 rounded-xl overflow-hidden">
              <div className="px-6 py-4 bg-[#F6F8FB] border-b border-slate-200 flex flex-wrap items-center justify-between gap-2">
                <h2 className="font-display text-base font-bold text-[#102440]">{prod.name}</h2>
                <span className="text-[11px] font-mono text-slate-500 uppercase">
                  {prod.categories.join(' · ')}
                </span>
              </div>
              <dl className="divide-y divide-slate-100 text-xs sm:text-sm">
                {rows.map((r) => (
                  <div key={r.label} className="px-6 py-3.5 grid grid-cols-1 sm:grid-cols-12 gap-2">
                    <dt className="sm:col-span-4 font-semibold text-[#102440]">{r.label}</dt>
                    <dd className="sm:col-span-8 text-slate-700 leading-relaxed">{r.value}</dd>
                  </div>
                ))}
              </dl>
            </div>
          );
        })}
      </div>

      {/* Prepare my request panel (copies text only, sends nothing to provider) */}
      {prepOpen && (
        <div className="bg-white border border-[#102440]/25 rounded-xl p-6 space-y-5">
          <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 pb-4">
            <div>
              <h2 className="font-display text-lg font-bold text-[#102440]">{strings.prepareMyRequest}</h2>
              <p className="text-xs text-slate-600 mt-1">
                {lang === 'fr'
                  ? 'Préparez un résumé à copier et coller dans le formulaire du site officiel du fournisseur. Rien n’est envoyé au fournisseur.'
                  : 'Build a short text summary to copy and paste into the provider’s own website form. Nothing is sent anywhere.'}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setPrepOpen(false)}
              className="text-xs font-medium text-slate-500 hover:text-[#102440]"
            >
              {lang === 'fr' ? 'Fermer' : 'Close'}
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 text-xs">
            <div>
              <label htmlFor="prep-need" className="block font-semibold text-[#102440] mb-1">
                {lang === 'fr' ? 'Besoin (optionnel)' : 'Business need (optional)'}
              </label>
              <select
                id="prep-need"
                value={reqNeed}
                onChange={(e) => setReqNeed(e.target.value)}
                className="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg"
              >
                <option value="">{lang === 'fr' ? 'Choisir...' : 'Select...'}</option>
                {BUSINESS_NEEDS.filter((n) => n.destination === 'insurance-financing').map((n) => (
                  <option key={n.id} value={lang === 'fr' ? n.titleFr : n.title}>
                    {lang === 'fr' ? n.titleFr : n.title}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="prep-company-country" className="block font-semibold text-[#102440] mb-1">
                {lang === 'fr' ? 'Pays de votre entreprise (optionnel)' : 'Company country (optional)'}
              </label>
              <select
                id="prep-company-country"
                value={reqCompanyCountry}
                onChange={(e) => setReqCompanyCountry(e.target.value)}
                className="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg"
              >
                <option value="">{lang === 'fr' ? 'Choisir...' : 'Select...'}</option>
                {SUPPORTED_12_COUNTRIES.map((c) => (
                  <option key={c.code} value={c.code}>
                    {lang === 'fr' ? c.nameFr : c.name}
                  </option>
                ))}
                <option value="OTHER">{strings.otherCountry}</option>
              </select>
            </div>

            <div>
              <label htmlFor="prep-counterparty-country" className="block font-semibold text-[#102440] mb-1">
                {lang === 'fr' ? 'Pays client ou fournisseur (optionnel)' : 'Customer or supplier country (optional)'}
              </label>
              <input
                id="prep-counterparty-country"
                type="text"
                value={reqCounterpartyCountry}
                onChange={(e) => setReqCounterpartyCountry(e.target.value)}
                placeholder={lang === 'fr' ? 'ex. France, Allemagne' : 'e.g. Germany, France'}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg"
              />
            </div>

            <div>
              <label htmlFor="prep-amount" className="block font-semibold text-[#102440] mb-1">
                {lang === 'fr' ? 'Montant approximatif (optionnel)' : 'Approximate amount (optional)'}
              </label>
              <input
                id="prep-amount"
                type="text"
                value={reqAmount}
                onChange={(e) => setReqAmount(e.target.value)}
                placeholder="e.g. 50,000"
                className="w-full px-3 py-2 font-mono border border-slate-300 rounded-lg"
              />
            </div>

            <CurrencySelector
              id="prep-currency"
              label={lang === 'fr' ? 'Devise (optionnel)' : 'Select your currency (optional)'}
              value={reqCurrency}
              onChange={(next) => setReqCurrency(next)}
            />

            <div>
              <label htmlFor="prep-terms" className="block font-semibold text-[#102440] mb-1">
                {lang === 'fr' ? 'Délai de paiement (optionnel)' : 'Payment terms (optional)'}
              </label>
              <input
                id="prep-terms"
                type="text"
                value={reqTerms}
                onChange={(e) => setReqTerms(e.target.value)}
                placeholder={lang === 'fr' ? 'ex. 60 jours' : 'e.g. 60 days'}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg"
              />
            </div>
          </div>

          <div className="space-y-2">
            <label htmlFor="prep-summary-output" className="block text-xs font-semibold text-[#102440]">
              {lang === 'fr' ? 'Résumé prêt à copier' : 'Summary ready to copy'}
            </label>
            <textarea
              id="prep-summary-output"
              readOnly
              rows={7}
              value={generatedSummary}
              className="w-full p-3.5 text-xs font-mono bg-[#F6F8FB] border border-slate-200 rounded-lg text-[#102440]"
            />
            <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={handleCopySummary}
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#102440] rounded-lg hover:bg-[#142C4B]"
                >
                  {copied ? <Check className="w-3.5 h-3.5 text-[#C6A66A]" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copied ? (lang === 'fr' ? 'Copié' : 'Copied') : lang === 'fr' ? 'Copier' : 'Copy'}</span>
                </button>
                <a
                  href={provider.website}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-[#102440] border border-slate-300 rounded-lg hover:bg-slate-50"
                >
                  <span>{strings.openOfficialWebsite}</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              </div>

              <button
                type="button"
                onClick={() => setTeamMsgOpen((v) => !v)}
                className="text-xs font-medium text-[#102440] underline"
              >
                {lang === 'fr'
                  ? 'Envoyer un message d’intérêt à l’équipe plateforme (PAS au fournisseur)'
                  : 'Send an interest message to the platform team (NOT a message to the provider)'}
              </button>
            </div>
          </div>

          {/* Optional platform-team inquiry reusing existing /api/public/contact */}
          {teamMsgOpen && (
            <form
              onSubmit={handleSendPlatformMessage}
              className="mt-4 pt-4 border-t border-slate-200 space-y-3 bg-[#FAFAF8] p-4 rounded-lg"
            >
              <div className="text-xs font-semibold text-[#102440]">
                {lang === 'fr'
                  ? 'Note importante : Ce formulaire écrit uniquement à l’équipe support de la plateforme — ce n’est PAS un message envoyé au fournisseur.'
                  : 'Important: This sends an internal orientation message to the platform team ONLY — it is NOT a message or application to the provider.'}
              </div>

              {teamMsgSentId ? (
                <div className="text-xs text-emerald-700 font-medium">
                  {lang === 'fr'
                    ? `Demande enregistrée auprès de l’équipe plateforme (${teamMsgSentId}).`
                    : `Interest message logged with the platform team (${teamMsgSentId}).`}
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-end text-xs">
                  <div>
                    <label htmlFor="team-msg-name" className="block font-medium text-slate-700 mb-1">
                      {lang === 'fr' ? 'Votre nom *' : 'Your name *'}
                    </label>
                    <input
                      id="team-msg-name"
                      type="text"
                      required
                      value={contactName}
                      onChange={(e) => setContactName(e.target.value)}
                      className="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg"
                    />
                  </div>
                  <div>
                    <label htmlFor="team-msg-email" className="block font-medium text-slate-700 mb-1">
                      {lang === 'fr' ? 'E-mail professionnel *' : 'Work email *'}
                    </label>
                    <input
                      id="team-msg-email"
                      type="email"
                      required
                      value={contactEmail}
                      onChange={(e) => setContactEmail(e.target.value)}
                      className="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={sendingTeamMsg}
                    className="inline-flex items-center justify-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#102440] rounded-lg hover:bg-[#142C4B] disabled:opacity-50"
                  >
                    <Send className="w-3.5 h-3.5" />
                    <span>
                      {sendingTeamMsg
                        ? lang === 'fr'
                          ? 'Envoi...'
                          : 'Sending...'
                        : lang === 'fr'
                        ? 'Envoyer à l’équipe plateforme'
                        : 'Send to platform team'}
                    </span>
                  </button>
                </div>
              )}
            </form>
          )}
        </div>
      )}
    </SolutionsShell>
  );
};
