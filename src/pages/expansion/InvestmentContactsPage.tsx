import React, { useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { CheckCircle2, ExternalLink, Mail, Search, Users } from 'lucide-react';
import { CountryFlag } from '../../components/expansion/CountryFlag.tsx';
import {
  ExpansionShell,
  VerificationLabel,
  useExpansionCatalog,
} from '../../components/expansion/ExpansionShell.tsx';
import { useLanguage } from '../../context/LanguageContext.tsx';
import { useWorkspace } from '../../context/WorkspaceContext.tsx';
import type { DestinationCountryCode, InvestmentContact } from '../../types/expansion.ts';

export const InvestmentContactsPage: React.FC = () => {
  const { tr } = useLanguage();
  const { workspace, activeUser, apiRequest, toast } = useWorkspace();
  const { catalog } = useExpansionCatalog();
  const [searchParams] = useSearchParams();

  const initialCountry = (searchParams.get('country') || 'ALL').toUpperCase();
  const [countryFilter, setCountryFilter] = useState<string>(initialCountry);
  const [orgTypeFilter, setOrgTypeFilter] = useState<string>('ALL');
  const [search, setSearch] = useState('');

  const [enquiryContact, setEnquiryContact] = useState<InvestmentContact | null>(null);
  const [senderName, setSenderName] = useState<string>(activeUser?.fullName || '');
  const [senderEmail, setSenderEmail] = useState<string>(activeUser?.email || '');
  const [companyName, setCompanyName] = useState<string>(workspace?.companies?.[0]?.legalName || '');
  const [projectSummary, setProjectSummary] = useState<string>('');
  const [submitting, setSubmitting] = useState(false);
  const [submittedNote, setSubmittedNote] = useState<string | null>(null);

  const orgTypes = Array.from(new Set(catalog.contacts.map((c) => c.organizationType)));

  const filteredContacts = useMemo(() => {
    return catalog.contacts.filter((c) => {
      if (countryFilter !== 'ALL' && c.countryCode !== countryFilter) return false;
      if (orgTypeFilter !== 'ALL' && c.organizationType !== orgTypeFilter) return false;
      if (search.trim()) {
        const q = search.toLowerCase();
        return (
          c.name.toLowerCase().includes(q) ||
          c.description.toLowerCase().includes(q) ||
          c.region.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [catalog.contacts, countryFilter, orgTypeFilter, search]);

  const handleSubmitEnquiry = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!enquiryContact) return;
    setSubmitting(true);
    try {
      await apiRequest('/api/expansion/enquiries', {
        method: 'POST',
        body: JSON.stringify({
          contactId: enquiryContact.id,
          contactName: enquiryContact.name,
          countryCode: enquiryContact.countryCode,
          senderName,
          senderEmail,
          companyName,
          projectSummary,
        }),
      });
      setSubmittedNote(
        tr(
          `Enquiry logged in your prototype workspace for ${enquiryContact.name}. Note: prototype mode does not send external emails — please also submit directly via their official portal.`,
          `Demande enregistrée dans votre espace de démonstration pour ${enquiryContact.name}. Remarque : le mode démonstration n’envoie pas d’e-mails externes — veuillez également transmettre votre demande sur leur portail officiel.`
        )
      );
      toast(tr('Enquiry saved to workspace log.', 'Demande enregistrée dans le journal de l’espace.'), 'success');
      setProjectSummary('');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <ExpansionShell
      title={tr('Investment Contacts & Business Support Agencies', 'Contacts d’investissement & Agences d’appui aux entreprises')}
      subtitle={tr(
        'Directory of National Investment Promotion Agencies, Company Registration Authorities, Tax Administrations, Regional Agencies, and International Support Bodies.',
        'Annuaire des agences nationales de promotion des investissements, registres du commerce, administrations fiscales, agences régionales et organismes internationaux.'
      )}
      countryCode={countryFilter !== 'ALL' ? (countryFilter as DestinationCountryCode) : undefined}
    >
      {/* Filters */}
      <div className="bg-white border border-slate-200 rounded-xl p-5 grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={tr('Search agency, city, or service...', 'Rechercher une agence, une ville ou un service...')}
            className="w-full pl-9 pr-3 py-2 border border-slate-300 rounded-lg"
          />
        </div>
        <select
          value={countryFilter}
          onChange={(e) => setCountryFilter(e.target.value)}
          className="px-3 py-2 border border-slate-300 rounded-lg bg-white text-[#102440]"
        >
          <option value="ALL">{tr(`All 12 Countries (${catalog.contacts.length})`, `Tous les 12 pays (${catalog.contacts.length})`)}</option>
          {catalog.countries.map((c) => (
            <option key={c.code} value={c.code}>
              {c.name} ({c.code})
            </option>
          ))}
        </select>
        <select
          value={orgTypeFilter}
          onChange={(e) => setOrgTypeFilter(e.target.value)}
          className="px-3 py-2 border border-slate-300 rounded-lg bg-white text-[#102440]"
        >
          <option value="ALL">{tr('All Organisation Types', 'Tous types d’organismes')}</option>
          {orgTypes.map((ot) => (
            <option key={ot} value={ot}>{ot}</option>
          ))}
        </select>
      </div>

      {/* Contacts Grid */}
      {filteredContacts.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-xl p-10 text-center text-xs text-slate-500">
          <Users className="w-8 h-8 text-slate-400 mx-auto mb-2" />
          {tr('No agencies match the selected filters.', 'Aucun organisme ne correspond aux filtres sélectionnés.')}
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {filteredContacts.map((cnt) => {
            const countryObj = catalog.countries.find((c) => c.code === cnt.countryCode);
            return (
              <div key={cnt.id} className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col justify-between gap-4 text-xs">
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2.5">
                      <CountryFlag code={cnt.countryCode} className="w-6 h-4 rounded-sm border border-slate-200" />
                      <div>
                        <div className="text-[11px] font-semibold text-[#A48449]">{cnt.organizationType}</div>
                        <h3 className="font-display text-base font-bold text-[#102440]">{cnt.name}</h3>
                        <div className="text-[11px] text-slate-500">{countryObj?.name ?? cnt.countryCode} · {cnt.region}</div>
                      </div>
                    </div>
                  </div>
                  <p className="text-slate-700 leading-relaxed">{cnt.description}</p>
                  <div className="space-y-1 text-slate-600">
                    <div><strong className="text-[#102440]">{tr('Services:', 'Services :')}</strong> {cnt.services.join(' · ')}</div>
                    <div><strong className="text-[#102440]">{tr('Public contact channel:', 'Canal de contact public :')}</strong> {cnt.publicContactInfo}</div>
                  </div>
                </div>

                <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2">
                  <VerificationLabel status={cnt.verificationStatus} date={cnt.lastVerificationDate} />
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setEnquiryContact(cnt);
                        setSubmittedNote(null);
                      }}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#102440] border border-slate-300 rounded-lg hover:bg-slate-50"
                    >
                      <Mail className="w-3.5 h-3.5" />
                      <span>{tr('Submit Enquiry', 'Préparer une demande')}</span>
                    </button>
                    <a
                      href={cnt.websiteUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold text-white bg-[#102440] rounded-lg hover:bg-[#142C4B]"
                    >
                      <span>{tr('Official Website', 'Site officiel')}</span>
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Enquiry Modal */}
      {enquiryContact && (
        <div className="fixed inset-0 z-50 bg-slate-950/50 flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 rounded-xl max-w-lg w-full p-6 space-y-4 shadow-2xl">
            <div className="flex items-start justify-between gap-3">
              <div>
                <div className="text-[11px] font-semibold text-[#A48449]">{tr('Prototype Enquiry Preparation', 'Préparation de demande (démonstration)')}</div>
                <h2 className="font-display text-lg font-bold text-[#102440]">{enquiryContact.name}</h2>
              </div>
              <button
                type="button"
                onClick={() => setEnquiryContact(null)}
                className="text-xs text-slate-500 hover:text-[#102440]"
              >
                {tr('Close', 'Fermer')}
              </button>
            </div>

            {submittedNote ? (
              <div className="p-4 rounded-lg bg-emerald-50 border border-emerald-200 text-xs text-emerald-900 space-y-3">
                <div className="flex items-start gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" />
                  <span>{submittedNote}</span>
                </div>
                <a
                  href={enquiryContact.websiteUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 font-semibold text-[#102440] underline"
                >
                  <span>{tr(`Continue on ${enquiryContact.name} Official Website`, `Continuer sur le site officiel de ${enquiryContact.name}`)}</span>
                  <ExternalLink className="w-3 h-3" />
                </a>
              </div>
            ) : (
              <form onSubmit={handleSubmitEnquiry} className="space-y-3 text-xs">
                <p className="text-slate-600">
                  {tr(
                    'Draft and log your expansion brief for your project records. Because external IPA portals require direct submission, we also provide their official URL.',
                    'Rédigez et archivez votre note d’implantation dans votre dossier. Comme les agences officielles exigent un dépôt direct, nous affichons également leur portail officiel.'
                  )}
                </p>
                <label className="block space-y-1">
                  <span className="font-semibold text-[#102440]">{tr('Your Name', 'Votre nom')}</span>
                  <input
                    required
                    type="text"
                    value={senderName}
                    onChange={(e) => setSenderName(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                  />
                </label>
                <label className="block space-y-1">
                  <span className="font-semibold text-[#102440]">{tr('Work Email', 'E-mail professionnel')}</span>
                  <input
                    required
                    type="email"
                    value={senderEmail}
                    onChange={(e) => setSenderEmail(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                  />
                </label>
                <label className="block space-y-1">
                  <span className="font-semibold text-[#102440]">{tr('Company Name', 'Raison sociale')}</span>
                  <input
                    required
                    type="text"
                    value={companyName}
                    onChange={(e) => setCompanyName(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                  />
                </label>
                <label className="block space-y-1">
                  <span className="font-semibold text-[#102440]">{tr('Project Summary & Questions', 'Résumé du projet & questions')}</span>
                  <textarea
                    required
                    rows={4}
                    value={projectSummary}
                    onChange={(e) => setProjectSummary(e.target.value)}
                    placeholder={tr(
                      'Describe target activity, planned investment size, timeline, and regulatory/incentive questions...',
                      'Décrivez l’activité envisagée, le budget prévisionnel, le calendrier et vos questions réglementaires ou fiscales...'
                    )}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                  />
                </label>
                <div className="flex justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setEnquiryContact(null)}
                    className="px-4 py-2 border border-slate-300 rounded-lg text-slate-700"
                  >
                    {tr('Cancel', 'Annuler')}
                  </button>
                  <button
                    type="submit"
                    disabled={submitting}
                    className="px-4 py-2 bg-[#102440] text-white font-semibold rounded-lg hover:bg-[#142C4B] disabled:opacity-60"
                  >
                    {submitting ? tr('Saving Brief...', 'Enregistrement...') : tr('Log Enquiry Brief', 'Enregistrer la note')}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </ExpansionShell>
  );
};
