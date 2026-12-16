import React, { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import {
  ArrowRight,
  Briefcase,
  Building2,
  GitBranch,
  Handshake,
  Info,
  Layers,
  Plus,
  Search,
  Sparkles,
  Users,
} from 'lucide-react';
import { EmptyStateBlock } from '../../components/UiPrimitives.tsx';
import {
  GlossaryTerm,
  MODULE_STRINGS,
  SolutionsShell,
  useModuleLang,
} from '../../components/solutions/SolutionsShell.tsx';
import { useWorkspace } from '../../context/WorkspaceContext.tsx';
import {
  SUPPORTED_12_COUNTRIES,
  getCountryDisplayName,
  type Opportunity,
  type OpportunityType,
} from '../../data/solutionsSupportData.ts';

type CollaborationSection =
  | 'overview'
  | 'subcontractors'
  | 'opportunities'
  | 'partners'
  | 'join-project'
  | 'inclusive-subcontracting'
  | 'triangular-financing'
  | 'spin-off';

interface CollabCardDef {
  id: Exclude<CollaborationSection, 'overview'>;
  number: string;
  title: string;
  titleFr: string;
  description: string;
  descriptionFr: string;
  icon: React.FC<{ className?: string }>;
  opportunityType?: OpportunityType;
}

const COLLAB_CARDS: CollabCardDef[] = [
  {
    id: 'subcontractors',
    number: '01',
    title: 'Find a subcontractor',
    titleFr: 'Trouver un sous-traitant',
    description:
      'Discover specialised SMEs or publish a request when you need an external company to deliver part of a contract.',
    descriptionFr:
      'Identifiez des PME spécialisées ou publiez un besoin lorsqu’une partie de votre marché doit être sous-traitée.',
    icon: Users,
    opportunityType: 'subcontractor-search',
  },
  {
    id: 'opportunities',
    number: '02',
    title: 'Find subcontracting opportunities',
    titleFr: 'Trouver des opportunités de sous-traitance',
    description:
      'Browse active subcontracting packages or publish work packages your company wants to outsource.',
    descriptionFr:
      'Consultez les lots de sous-traitance disponibles ou publiez un besoin d’exécution à confier.',
    icon: Briefcase,
    opportunityType: 'subcontracting-opportunity',
  },
  {
    id: 'partners',
    number: '03',
    title: 'Find a business partner',
    titleFr: 'Trouver un partenaire commercial',
    description:
      'Connect with commercial, manufacturing, or technical partners across our 12 target countries.',
    descriptionFr:
      'Rapprochez-vous de partenaires commerciaux, industriels ou techniques sur nos 12 pays.',
    icon: Building2,
    opportunityType: 'business-partner',
  },
  {
    id: 'join-project',
    number: '04',
    title: 'Join a consortium or joint project',
    titleFr: 'Rejoindre un consortium ou projet conjoint',
    description:
      'Team up with other companies through co-contracting to bid jointly on larger contracts and tenders.',
    descriptionFr:
      'Associez-vous à d’autres entreprises en cotraitance pour répondre ensemble à des appels d’offres ou grands projets.',
    icon: Handshake,
    opportunityType: 'consortium-joint-project',
  },
  {
    id: 'inclusive-subcontracting',
    number: '05',
    title: 'Explore inclusive subcontracting',
    titleFr: 'Découvrir la sous-traitance inclusive',
    description:
      'Opportunities for SMEs to take part in larger supply chains and structured corporate projects.',
    descriptionFr:
      'Opportunités permettant aux PME d’intégrer de grandes chaînes d’approvisionnement et projets structurants.',
    icon: Layers,
    opportunityType: 'inclusive-subcontracting',
  },
  {
    id: 'triangular-financing',
    number: '06',
    title: 'Explore triangular financing',
    titleFr: 'Découvrir le financement triangulaire',
    description:
      'Understand three-party buyer, supplier, and financier arrangements that help suppliers get paid earlier.',
    descriptionFr:
      'Comprenez les montages tripartites acheteur, fournisseur et financeur facilitant le paiement anticipé.',
    icon: GitBranch,
  },
  {
    id: 'spin-off',
    number: '07',
    title: 'Discover spin-off opportunities',
    titleFr: 'Découvrir les opportunités de spin-off',
    description:
      'Learn when an existing company separates an activity into a new independent business.',
    descriptionFr:
      'Comprenez dans quels cas une entreprise sépare une activité pour créer une nouvelle société indépendante.',
    icon: Sparkles,
  },
];

const OPPORTUNITY_TYPE_LABELS: Record<OpportunityType, { en: string; fr: string }> = {
  'subcontractor-search': { en: 'Find a subcontractor', fr: 'Recherche de sous-traitant' },
  'subcontracting-opportunity': { en: 'Subcontracting opportunity', fr: 'Opportunité de sous-traitance' },
  'business-partner': { en: 'Business partner', fr: 'Partenaire commercial' },
  'consortium-joint-project': { en: 'Consortium / joint project (co-contracting)', fr: 'Consortium / projet conjoint (cotraitance)' },
  'inclusive-subcontracting': { en: 'Inclusive subcontracting', fr: 'Sous-traitance inclusive' },
};

const SECTION_DEFAULT_TYPE: Partial<Record<CollaborationSection, OpportunityType | 'ALL'>> = {
  subcontractors: 'subcontractor-search',
  opportunities: 'subcontracting-opportunity',
  partners: 'business-partner',
  'join-project': 'consortium-joint-project',
  'inclusive-subcontracting': 'inclusive-subcontracting',
};

export const CollaborationPage: React.FC<{ initialSection?: CollaborationSection }> = ({
  initialSection,
}) => {
  const { section: routeSection } = useParams<{ section?: string }>();
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();
  const { workspace, activeOrg, activeUser, toast } = useWorkspace();
  const [lang, setLang] = useModuleLang();
  const strings = MODULE_STRINGS[lang];

  const resolvedSection: CollaborationSection = useMemo(() => {
    const raw = (initialSection || routeSection || 'overview') as CollaborationSection;
    const valid: CollaborationSection[] = [
      'overview',
      'subcontractors',
      'opportunities',
      'partners',
      'join-project',
      'inclusive-subcontracting',
      'triangular-financing',
      'spin-off',
    ];
    return valid.includes(raw) ? raw : 'overview';
  }, [initialSection, routeSection]);

  const [opportunities, setOpportunities] = useState<Opportunity[]>([]);
  const [loadingOpps, setLoadingOpps] = useState(true);
  const [fetchError, setFetchError] = useState<string | null>(null);

  const [countryFilter, setCountryFilter] = useState<string>(searchParams.get('country') || 'ALL');
  const [sectorFilter, setSectorFilter] = useState<string>(searchParams.get('sector') || 'ALL');
  const [typeFilter, setTypeFilter] = useState<string>(
    searchParams.get('type') || SECTION_DEFAULT_TYPE[resolvedSection] || 'ALL'
  );
  const [showDemoCompanyProfiles, setShowDemoCompanyProfiles] = useState(true);

  const [publishOpen, setPublishOpen] = useState(false);
  const [publishing, setPublishing] = useState(false);
  const [formTitle, setFormTitle] = useState('');
  const [formType, setFormType] = useState<OpportunityType>(
    (SECTION_DEFAULT_TYPE[resolvedSection] !== 'ALL' && SECTION_DEFAULT_TYPE[resolvedSection]) ||
      'subcontracting-opportunity'
  );
  const [formDesc, setFormDesc] = useState('');
  const [formCountry, setFormCountry] = useState<string>('CH');
  const [formSector, setFormSector] = useState('');
  const [formDeadline, setFormDeadline] = useState('');
  const [formContact, setFormContact] = useState('');

  useEffect(() => {
    const qType = searchParams.get('type');
    if (qType) {
      setTypeFilter(qType);
    } else if (SECTION_DEFAULT_TYPE[resolvedSection]) {
      const def = SECTION_DEFAULT_TYPE[resolvedSection] as OpportunityType;
      setTypeFilter(def);
      setFormType(def);
    } else {
      setTypeFilter('ALL');
    }
  }, [resolvedSection, searchParams]);

  const loadOpportunities = async () => {
    setLoadingOpps(true);
    setFetchError(null);
    try {
      const res = await fetch('/api/collaboration/opportunities');
      if (!res.ok) throw new Error(`Failed (${res.status})`);
      const json = (await res.json()) as { opportunities?: Opportunity[] };
      setOpportunities(Array.isArray(json.opportunities) ? json.opportunities : []);
    } catch {
      setFetchError(
        lang === 'fr'
          ? 'Impossible de charger les opportunités publiées.'
          : 'Unable to load published collaboration opportunities right now.'
      );
    } finally {
      setLoadingOpps(false);
    }
  };

  useEffect(() => {
    loadOpportunities();
  }, []);

  const handlePublishSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formTitle.trim() || !formDesc.trim() || !formSector.trim()) {
      toast(
        lang === 'fr'
          ? 'Veuillez renseigner le titre, le secteur et la description.'
          : 'Please provide a title, sector, and description.',
        'error'
      );
      return;
    }
    setPublishing(true);
    try {
      const res = await fetch('/api/collaboration/opportunities', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          type: formType,
          title: formTitle.trim(),
          description: formDesc.trim(),
          country: formCountry,
          sector: formSector.trim(),
          deadline: formDeadline.trim() || undefined,
          contactPreference: formContact.trim() || undefined,
          createdBy: activeOrg?.name || activeUser?.fullName || 'Business Visitor',
        }),
      });
      const json = (await res.json().catch(() => ({}))) as { opportunity?: Opportunity; error?: string };
      if (!res.ok || !json.opportunity) {
        throw new Error(json.error || 'Failed to publish');
      }
      setOpportunities((prev) => [json.opportunity!, ...prev]);
      setPublishOpen(false);
      setFormTitle('');
      setFormDesc('');
      setFormSector('');
      setFormDeadline('');
      setFormContact('');
      toast(
        lang === 'fr' ? 'Opportunité publiée avec succès.' : 'Opportunity published.',
        'success'
      );
    } catch (err) {
      toast(err instanceof Error ? err.message : 'Unable to publish opportunity.', 'error');
    } finally {
      setPublishing(false);
    }
  };

  // Optional existing company profiles from platform workspace clearly badged "Demo example"
  const demoCompanyItems = useMemo(() => {
    if (!showDemoCompanyProfiles) return [];
    const showForSection =
      resolvedSection === 'subcontractors' ||
      resolvedSection === 'partners' ||
      resolvedSection === 'join-project';
    if (!showForSection) return [];
    return (workspace?.companies ?? [])
      .filter((c) => {
        if (countryFilter !== 'ALL' && c.jurisdictionCode !== countryFilter) return false;
        if (
          sectorFilter !== 'ALL' &&
          !c.sector.toLowerCase().includes(sectorFilter.toLowerCase())
        ) {
          return false;
        }
        return true;
      })
      .map((c) => ({
        id: `demo-comp-${c.id}`,
        name: c.legalName,
        country: c.jurisdictionCode || c.country,
        sector: c.sector,
        summary: c.businessSummary,
      }));
  }, [countryFilter, resolvedSection, sectorFilter, showDemoCompanyProfiles, workspace?.companies]);

  const filteredOpportunities = useMemo(() => {
    return opportunities.filter((opp) => {
      if (typeFilter !== 'ALL' && opp.type !== typeFilter) return false;
      if (countryFilter !== 'ALL' && opp.country !== countryFilter) return false;
      if (
        sectorFilter !== 'ALL' &&
        !opp.sector.toLowerCase().includes(sectorFilter.toLowerCase())
      ) {
        return false;
      }
      return true;
    });
  }, [countryFilter, opportunities, sectorFilter, typeFilter]);

  const availableSectors = useMemo(() => {
    const s = new Set<string>();
    opportunities.forEach((o) => {
      if (o.sector) s.add(o.sector);
    });
    (workspace?.companies ?? []).forEach((c) => {
      if (c.sector) s.add(c.sector);
    });
    return Array.from(s).sort();
  }, [opportunities, workspace?.companies]);

  const activeCardDef = COLLAB_CARDS.find((c) => c.id === resolvedSection);
  const pageTitle = activeCardDef
    ? lang === 'fr'
      ? activeCardDef.titleFr
      : activeCardDef.title
    : strings.collaborationTitle;

  const pageSubtitle = activeCardDef
    ? lang === 'fr'
      ? activeCardDef.descriptionFr
      : activeCardDef.description
    : strings.collaborationSubtitle;

  const renderDiscoverySection = (options?: {
    showCoContractingExplainer?: boolean;
    showSubcontractFinanceHandoff?: boolean;
  }) => (
    <div className="space-y-6">
      {options?.showCoContractingExplainer && (
        <div className="rounded-xl border border-amber-300 bg-[#F6EFE2] p-5 space-y-2 text-xs text-[#102440]">
          <div className="flex items-start gap-2.5">
            <Info className="w-4 h-4 text-[#A48449] shrink-0 mt-0.5" />
            <p className="leading-relaxed font-medium">
              {lang === 'fr'
                ? 'Cotraitance : plusieurs entreprises coopèrent sur un même projet ou appel d’offres. Sous-traitance : une entreprise confie une partie de son contrat à une autre. Leur traitement juridique varie selon les pays.'
                : 'Co-contracting: companies work together on one project or tender. Subcontracting: one company gives part of its contract to another. They are treated differently in some legal systems.'}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-4 pl-6">
            <GlossaryTerm termKey="co-contracting" lang={lang} />
            <GlossaryTerm termKey="subcontracting" lang={lang} />
          </div>
        </div>
      )}

      {/* Action & Filters bar */}
      <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="text-xs text-slate-600">
            {lang === 'fr'
              ? 'Filtrez par pays, secteur ou type de collaboration, ou publiez votre besoin.'
              : 'Filter listings by country, sector, or collaboration type, or publish your own opportunity.'}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {options?.showSubcontractFinanceHandoff && (
              <Link
                to="/business/financing-requests?wizard=open"
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-[#102440] bg-white border border-slate-300 rounded-lg hover:bg-slate-50"
              >
                <span>
                  {lang === 'fr'
                    ? 'Demander un financement pour un contrat'
                    : 'Request financing for a subcontract'}
                </span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            )}
            <button
              type="button"
              onClick={() => setPublishOpen((o) => !o)}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#102440] rounded-lg hover:bg-[#142C4B]"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>{lang === 'fr' ? 'Publier une opportunité' : 'Publish an opportunity'}</span>
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs pt-2 border-t border-slate-100">
          <div>
            <label htmlFor="collab-filter-country" className="block font-semibold text-[#102440] mb-1">
              {strings.filterCountry}
            </label>
            <select
              id="collab-filter-country"
              value={countryFilter}
              onChange={(e) => setCountryFilter(e.target.value)}
              className="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg"
            >
              <option value="ALL">{lang === 'fr' ? 'Tous les pays' : 'All countries'}</option>
              {SUPPORTED_12_COUNTRIES.map((c) => (
                <option key={c.code} value={c.code}>
                  {lang === 'fr' ? c.nameFr : c.name}
                </option>
              ))}
              <option value="OTHER">{strings.otherCountry}</option>
            </select>
          </div>

          <div>
            <label htmlFor="collab-filter-sector" className="block font-semibold text-[#102440] mb-1">
              {lang === 'fr' ? 'Secteur' : 'Sector'}
            </label>
            <select
              id="collab-filter-sector"
              value={sectorFilter}
              onChange={(e) => setSectorFilter(e.target.value)}
              className="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg"
            >
              <option value="ALL">{lang === 'fr' ? 'Tous les secteurs' : 'All sectors'}</option>
              {availableSectors.map((sec) => (
                <option key={sec} value={sec}>
                  {sec}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="collab-filter-type" className="block font-semibold text-[#102440] mb-1">
              {lang === 'fr' ? 'Type' : 'Type'}
            </label>
            <select
              id="collab-filter-type"
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value)}
              className="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg"
            >
              <option value="ALL">{lang === 'fr' ? 'Tous les types' : 'All types'}</option>
              {(Object.keys(OPPORTUNITY_TYPE_LABELS) as OpportunityType[]).map((t) => (
                <option key={t} value={t}>
                  {lang === 'fr' ? OPPORTUNITY_TYPE_LABELS[t].fr : OPPORTUNITY_TYPE_LABELS[t].en}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Publish Opportunity Form */}
      {publishOpen && (
        <form
          onSubmit={handlePublishSubmit}
          className="bg-white border border-[#102440]/25 rounded-xl p-6 space-y-4 text-xs"
        >
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <h3 className="font-display text-base font-bold text-[#102440]">
              {lang === 'fr' ? 'Publier une opportunité' : 'Publish an opportunity'}
            </h3>
            <button
              type="button"
              onClick={() => setPublishOpen(false)}
              className="text-slate-500 hover:text-[#102440]"
            >
              {lang === 'fr' ? 'Fermer' : 'Close'}
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            <div className="sm:col-span-2">
              <label htmlFor="opp-title" className="block font-semibold text-[#102440] mb-1">
                {lang === 'fr' ? 'Titre *' : 'Title *'}
              </label>
              <input
                id="opp-title"
                type="text"
                required
                value={formTitle}
                onChange={(e) => setFormTitle(e.target.value)}
                placeholder={
                  lang === 'fr'
                    ? 'ex. Recherche partenaire usinage CNC pour lot industriel'
                    : 'e.g. Seeking CNC machining partner for industrial contract'
                }
                className="w-full px-3 py-2 border border-slate-300 rounded-lg"
              />
            </div>

            <div>
              <label htmlFor="opp-type" className="block font-semibold text-[#102440] mb-1">
                {lang === 'fr' ? 'Type *' : 'Type *'}
              </label>
              <select
                id="opp-type"
                value={formType}
                onChange={(e) => setFormType(e.target.value as OpportunityType)}
                className="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg"
              >
                {(Object.keys(OPPORTUNITY_TYPE_LABELS) as OpportunityType[]).map((t) => (
                  <option key={t} value={t}>
                    {lang === 'fr' ? OPPORTUNITY_TYPE_LABELS[t].fr : OPPORTUNITY_TYPE_LABELS[t].en}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="opp-country" className="block font-semibold text-[#102440] mb-1">
                {strings.filterCountry} *
              </label>
              <select
                id="opp-country"
                value={formCountry}
                onChange={(e) => setFormCountry(e.target.value)}
                className="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg"
              >
                {SUPPORTED_12_COUNTRIES.map((c) => (
                  <option key={c.code} value={c.code}>
                    {lang === 'fr' ? c.nameFr : c.name}
                  </option>
                ))}
                <option value="OTHER">{strings.otherCountry}</option>
              </select>
            </div>

            <div>
              <label htmlFor="opp-sector" className="block font-semibold text-[#102440] mb-1">
                {lang === 'fr' ? 'Secteur *' : 'Sector *'}
              </label>
              <input
                id="opp-sector"
                type="text"
                required
                value={formSector}
                onChange={(e) => setFormSector(e.target.value)}
                placeholder={lang === 'fr' ? 'ex. Industrie, Construction, IT' : 'e.g. Precision Manufacturing, Construction, IT'}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg"
              />
            </div>

            <div>
              <label htmlFor="opp-deadline" className="block font-semibold text-[#102440] mb-1">
                {lang === 'fr' ? 'Date limite (optionnel)' : 'Deadline (optional)'}
              </label>
              <input
                id="opp-deadline"
                type="date"
                value={formDeadline}
                onChange={(e) => setFormDeadline(e.target.value)}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg"
              />
            </div>

            <div className="sm:col-span-2 lg:col-span-3">
              <label htmlFor="opp-desc" className="block font-semibold text-[#102440] mb-1">
                {lang === 'fr' ? 'Description *' : 'Description *'}
              </label>
              <textarea
                id="opp-desc"
                rows={3}
                required
                value={formDesc}
                onChange={(e) => setFormDesc(e.target.value)}
                placeholder={
                  lang === 'fr'
                    ? 'Décrivez le périmètre, les compétences recherchées et la localisation.'
                    : 'Describe scope, capabilities needed, and expected timing.'
                }
                className="w-full px-3 py-2 border border-slate-300 rounded-lg"
              />
            </div>

            <div className="sm:col-span-2 lg:col-span-3">
              <label htmlFor="opp-contact" className="block font-semibold text-[#102440] mb-1">
                {lang === 'fr' ? 'Préférence de contact (optionnel)' : 'Contact preference (optional)'}
              </label>
              <input
                id="opp-contact"
                type="text"
                value={formContact}
                onChange={(e) => setFormContact(e.target.value)}
                placeholder={
                  lang === 'fr'
                    ? 'ex. Messagerie plateforme ou formulaire Contact'
                    : 'e.g. Platform messages or institutional contact desk'
                }
                className="w-full px-3 py-2 border border-slate-300 rounded-lg"
              />
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setPublishOpen(false)}
              className="px-4 py-2 font-medium text-slate-700 border border-slate-300 rounded-lg"
            >
              {lang === 'fr' ? 'Annuler' : 'Cancel'}
            </button>
            <button
              type="submit"
              disabled={publishing}
              className="px-5 py-2 font-semibold text-white bg-[#102440] rounded-lg hover:bg-[#142C4B] disabled:opacity-50"
            >
              {publishing
                ? lang === 'fr'
                  ? 'Publication...'
                  : 'Publishing...'
                : lang === 'fr'
                ? 'Publier'
                : 'Publish'}
            </button>
          </div>
        </form>
      )}

      {/* Loading / Error / Results / Empty State */}
      {fetchError && (
        <div className="rounded-xl border border-red-200 bg-red-50 px-5 py-4 text-xs text-red-800 flex items-center justify-between gap-3">
          <span>{fetchError}</span>
          <button type="button" onClick={loadOpportunities} className="font-semibold underline">
            {lang === 'fr' ? 'Réessayer' : 'Retry'}
          </button>
        </div>
      )}

      {loadingOpps ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 animate-pulse">
          {[1, 2].map((n) => (
            <div key={n} className="h-32 bg-white border border-slate-200 rounded-xl" />
          ))}
        </div>
      ) : filteredOpportunities.length === 0 && demoCompanyItems.length === 0 ? (
        <EmptyStateBlock
          title={
            lang === 'fr'
              ? 'Aucune opportunité publiée pour ces critères'
              : 'No published opportunities match these filters yet'
          }
          description={
            lang === 'fr'
              ? 'Nous n’inventons aucune annonce fictive. Publiez votre besoin ci-dessous pour initier une mise en relation.'
              : 'We do not invent sample listings. Publish an opportunity to list your subcontracting, partner, or joint-project need.'
          }
          actionLabel={lang === 'fr' ? 'Publier une opportunité' : 'Publish an opportunity'}
          onAction={() => setPublishOpen(true)}
        />
      ) : (
        <div className="space-y-5">
          {filteredOpportunities.length > 0 && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {filteredOpportunities.map((opp) => (
                <div
                  key={opp.id}
                  className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col justify-between gap-3 text-xs"
                >
                  <div className="space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold text-[#A48449]">
                        {lang === 'fr'
                          ? OPPORTUNITY_TYPE_LABELS[opp.type]?.fr ?? opp.type
                          : OPPORTUNITY_TYPE_LABELS[opp.type]?.en ?? opp.type}
                      </span>
                      {opp.isDemo && (
                        <span className="px-1.5 py-0.5 rounded border border-[#B89555]/60 bg-[#F6EFE2] text-[#102440] text-[10px] font-mono font-semibold">
                          Demo example
                        </span>
                      )}
                    </div>
                    <h3 className="font-display text-base font-bold text-[#102440]">{opp.title}</h3>
                    <p className="text-slate-600 leading-relaxed">{opp.description}</p>
                    <div className="text-[11px] text-slate-500 pt-1">
                      {getCountryDisplayName(opp.country, lang)} · {opp.sector}
                      {opp.deadline ? ` · ${lang === 'fr' ? 'Échéance' : 'Deadline'}: ${opp.deadline}` : ''}
                    </div>
                  </div>
                  <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2">
                    <span className="text-[11px] text-slate-500">
                      {lang === 'fr' ? 'Publié par :' : 'By:'} {opp.createdBy}
                    </span>
                    <Link
                      to="/contact"
                      className="inline-flex items-center gap-1 font-semibold text-[#102440] hover:underline"
                    >
                      <span>{lang === 'fr' ? 'Contacter via la plateforme' : 'Contact via platform'}</span>
                      <ArrowRight className="w-3 h-3" />
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          )}

          {demoCompanyItems.length > 0 && (
            <div className="space-y-3 pt-2">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="font-semibold text-[#102440]">
                  {lang === 'fr'
                    ? 'Profils d’entreprises existants sur la plateforme (Demo example)'
                    : 'Existing platform company profiles (Demo example)'}
                </span>
                <button
                  type="button"
                  onClick={() => setShowDemoCompanyProfiles(false)}
                  className="text-slate-500 hover:text-[#102440] underline"
                >
                  {lang === 'fr' ? 'Masquer les exemples démo' : 'Hide demo examples'}
                </button>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {demoCompanyItems.map((comp) => (
                  <div
                    key={comp.id}
                    className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col justify-between gap-3 text-xs"
                  >
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono text-[11px] text-slate-500">
                          {comp.country} · {comp.sector}
                        </span>
                        <span className="px-1.5 py-0.5 rounded border border-[#B89555]/60 bg-[#F6EFE2] text-[#102440] text-[10px] font-mono font-semibold">
                          Demo example
                        </span>
                      </div>
                      <h4 className="font-display text-base font-bold text-[#102440]">{comp.name}</h4>
                      <p className="text-slate-600 leading-relaxed">{comp.summary}</p>
                    </div>
                    <div className="pt-3 border-t border-slate-100 flex items-center justify-between">
                      <Link
                        to="/contact"
                        className="inline-flex items-center gap-1 font-semibold text-[#102440] hover:underline"
                      >
                        <span>{lang === 'fr' ? 'Demander une mise en relation' : 'Request introduction'}</span>
                        <ArrowRight className="w-3 h-3" />
                      </Link>
                      <Link
                        to="/business/financing-requests?wizard=open"
                        className="text-[11px] font-medium text-[#A48449] hover:underline"
                      >
                        {lang === 'fr' ? 'Financer un contrat' : 'Request financing'}
                      </Link>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {filteredOpportunities.length === 0 && (
            <div className="pt-2">
              <EmptyStateBlock
                title={
                  lang === 'fr'
                    ? 'Aucune opportunité publiée pour ce filtre'
                    : 'No published opportunities yet for this category'
                }
                description={
                  lang === 'fr'
                    ? 'Publiez la première opportunité ci-dessous.'
                    : 'Publish the first opportunity using the button below.'
                }
                actionLabel={lang === 'fr' ? 'Publier une opportunité' : 'Publish an opportunity'}
                onAction={() => setPublishOpen(true)}
              />
            </div>
          )}
        </div>
      )}
    </div>
  );

  return (
    <SolutionsShell
      kicker={lang === 'fr' ? 'Collaboration & Marchés' : 'Subcontracting & Business Collaboration'}
      title={pageTitle}
      subtitle={pageSubtitle}
      breadcrumbs={[
        { label: strings.home, to: '/' },
        ...(resolvedSection === 'overview'
          ? [{ label: strings.collaborationTitle }]
          : [
              { label: strings.collaborationTitle, to: '/collaboration' },
              { label: pageTitle },
            ]),
      ]}
      backTo={resolvedSection === 'overview' ? '/' : '/collaboration'}
      lang={lang}
      onChangeLang={setLang}
    >
      {/* Overview: Co-contracting vs Subcontracting explainer + 7 simple cards */}
      {resolvedSection === 'overview' && (
        <div className="space-y-5">
          <div className="rounded-xl border border-amber-300 bg-[#F6EFE2] p-5 space-y-2 text-xs text-[#102440]">
            <div className="flex items-start gap-2.5">
              <Info className="w-4 h-4 text-[#A48449] shrink-0 mt-0.5" />
              <p className="leading-relaxed font-medium">
                {lang === 'fr'
                  ? 'Cotraitance : plusieurs entreprises coopèrent sur un même projet ou appel d’offres. Sous-traitance : une entreprise confie une partie de son contrat à une autre. Leur traitement juridique varie selon les pays.'
                  : 'Co-contracting: companies work together on one project or tender. Subcontracting: one company gives part of its contract to another. They are treated differently in some legal systems.'}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-4 pl-6">
              <GlossaryTerm termKey="co-contracting" lang={lang} />
              <GlossaryTerm termKey="subcontracting" lang={lang} />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {COLLAB_CARDS.map((card) => {
              const Icon = card.icon;
              return (
                <Link
                  key={card.id}
                  to={`/collaboration/${card.id}`}
                  className="group bg-white border border-slate-200 rounded-xl p-5 hover:border-[#102440] transition-colors flex flex-col justify-between gap-4"
                >
                  <div className="space-y-2.5">
                    <div className="flex items-center justify-between">
                      <div className="w-9 h-9 rounded-lg bg-[#F6F8FB] border border-slate-200 flex items-center justify-center text-[#102440] group-hover:bg-[#102440] group-hover:text-white transition-colors">
                        <Icon className="w-4 h-4 text-[#A48449]" />
                      </div>
                      <span className="font-mono text-[11px] text-slate-400">{card.number}</span>
                    </div>
                    <h2 className="font-display text-base font-bold text-[#102440] group-hover:underline">
                      {lang === 'fr' ? card.titleFr : card.title}
                    </h2>
                    <p className="text-xs text-slate-600 leading-relaxed">
                      {lang === 'fr' ? card.descriptionFr : card.description}
                    </p>
                  </div>
                  <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#102440]">
                    <span>{lang === 'fr' ? 'Ouvrir' : 'Open'}</span>
                    <ArrowRight className="w-3.5 h-3.5 text-[#A48449]" />
                  </span>
                </Link>
              );
            })}
          </div>
        </div>
      )}

      {/* Cards 1 to 3 */}
      {(resolvedSection === 'subcontractors' ||
        resolvedSection === 'opportunities' ||
        resolvedSection === 'partners') &&
        renderDiscoverySection({ showSubcontractFinanceHandoff: true })}

      {/* Card 4: Join a consortium or joint project (reuses co-contracting structure + explainer) */}
      {resolvedSection === 'join-project' &&
        renderDiscoverySection({
          showCoContractingExplainer: true,
          showSubcontractFinanceHandoff: true,
        })}

      {/* Card 5: Explore inclusive subcontracting */}
      {resolvedSection === 'inclusive-subcontracting' && (
        <div className="space-y-6">
          <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
            <h2 className="font-display text-lg font-bold text-[#102440]">
              {lang === 'fr'
                ? 'Opportunités permettant aux PME d’intégrer de grandes chaînes d’approvisionnement et projets'
                : 'Opportunities for SMEs to take part in larger supply chains and projects'}
            </h2>
            <p className="text-sm text-slate-600 leading-relaxed max-w-3xl">
              {lang === 'fr'
                ? 'La sous-traitance inclusive permet aux PME qualifiées d’accéder à des lots fractionnés, à un accompagnement technique ou à des programmes de paiement accéléré portés par des donneurs d’ordre.'
                : 'Inclusive subcontracting splits large procurement contracts into accessible packages and pairs smaller suppliers with clearer technical onboarding or structured payment support.'}
            </p>
            <div className="flex flex-wrap items-center gap-3 pt-1">
              <button
                type="button"
                onClick={() => {
                  setTypeFilter('inclusive-subcontracting');
                  setSearchParams({ type: 'inclusive-subcontracting' }, { replace: true });
                }}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#102440] rounded-lg hover:bg-[#142C4B]"
              >
                <Search className="w-3.5 h-3.5 text-[#C6A66A]" />
                <span>
                  {lang === 'fr'
                    ? 'Filtrer les opportunités inclusives'
                    : 'View inclusive subcontracting opportunities'}
                </span>
              </button>
              <Link
                to="/collaboration/triangular-financing"
                className="px-4 py-2 text-xs font-semibold text-[#102440] border border-slate-300 rounded-lg hover:bg-slate-50"
              >
                {lang === 'fr' ? 'Voir le financement triangulaire' : 'Explore triangular financing'}
              </Link>
            </div>
          </div>

          {renderDiscoverySection({ showSubcontractFinanceHandoff: true })}
        </div>
      )}

      {/* Card 6: Explore triangular financing */}
      {resolvedSection === 'triangular-financing' && (
        <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-6">
          <div className="space-y-2 max-w-3xl">
            <h2 className="font-display text-lg font-bold text-[#102440]">
              {lang === 'fr'
                ? 'Comment fonctionne un montage tripartite (acheteur, fournisseur et banque/financeur)'
                : 'How a three-party arrangement works (buyer, supplier, and bank or financier)'}
            </h2>
            <p className="text-sm text-slate-600 leading-relaxed">
              {lang === 'fr'
                ? 'Dans un financement triangulaire, le donneur d’ordre collabore avec une institution financière pour sécuriser le paiement des fournisseurs ou sous-traitants participant à un contrat.'
                : 'In triangular financing, a buyer, supplier, and bank or financier align around a shared supply contract so the supplier can receive earlier funding with lower counterparty friction.'}
            </p>
            <div className="pt-1 flex flex-wrap gap-4 text-xs">
              <GlossaryTerm termKey="reverse-factoring" lang={lang} />
              <GlossaryTerm termKey="working-capital" lang={lang} />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {(lang === 'fr'
              ? [
                  '1. L’acheteur et le fournisseur signent un contrat de fourniture ou de sous-traitance et conviennent des livrables.',
                  '2. L’acheteur valide la commande ou les factures émises et les confirme auprès de la banque ou du financeur.',
                  '3. La banque paie le fournisseur plus tôt (ou finance la commande) et se fait rembourser par l’acheteur à l’échéance convenue.',
                ]
              : [
                  '1. The buyer and supplier agree a supply or subcontracting order with clear delivery milestones.',
                  '2. The buyer approves the supplier’s invoices or payment obligation and notifies its bank or financier.',
                  '3. The bank or financier pays the supplier early and collects settlement from the buyer at maturity.',
                ]
            ).map((step, idx) => (
              <div key={step} className="p-4 rounded-xl bg-[#F6F8FB] border border-slate-200 space-y-2">
                <div className="w-7 h-7 rounded-lg bg-[#102440] text-[#C6A66A] font-mono text-xs font-bold flex items-center justify-center">
                  0{idx + 1}
                </div>
                <p className="text-xs sm:text-sm text-[#263445] leading-relaxed">{step}</p>
              </div>
            ))}
          </div>

          <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center gap-3">
            <Link
              to="/solutions/reverse-factoring"
              className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold text-white bg-[#102440] rounded-lg hover:bg-[#142C4B]"
            >
              <span>{lang === 'fr' ? 'Lire la fiche Affacturage inversé' : 'Open Reverse Factoring guide'}</span>
              <ArrowRight className="w-3.5 h-3.5 text-[#C6A66A]" />
            </Link>
            <Link
              to="/providers"
              className="px-4 py-2.5 text-xs font-semibold text-[#102440] border border-slate-300 rounded-lg hover:bg-slate-50"
            >
              {strings.providerDirectoryTitle}
            </Link>
          </div>
        </div>
      )}

      {/* Card 7: Discover spin-off opportunities (info-only, 3 questions, no workflow) */}
      {resolvedSection === 'spin-off' && (
        <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
          <div className="space-y-2 max-w-3xl">
            <h2 className="font-display text-lg font-bold text-[#102440]">
              {lang === 'fr'
                ? 'Une entreprise existante sépare une activité pour créer une nouvelle société indépendante'
                : 'An existing company separates an activity into a new independent company'}
            </h2>
            <p className="text-sm text-slate-600 leading-relaxed">
              {lang === 'fr'
                ? 'Page informative uniquement : un spin-off permet à une équipe, une technologie ou une unité de production de se développer de façon autonome avec sa propre gouvernance et ses financements.'
                : 'Information-only guide: businesses sometimes spin out a specialised unit, product line, or manufacturing activity so it can raise dedicated capital and operate independently.'}
            </p>
          </div>

          <div className="space-y-3">
            <h3 className="font-display text-base font-semibold text-[#102440]">
              {lang === 'fr' ? '3 questions clés à se poser' : '3 questions to consider'}
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {(lang === 'fr'
                ? [
                    '1. L’activité peut-elle fonctionner de manière rentable sans les fonctions support et clients captifs de la société mère ?',
                    '2. Quels actifs, brevets, salariés ou contrats commerciaux doivent être transférés juridiquement vers la nouvelle entité ?',
                    '3. La nouvelle société aura-t-elle besoin de ses propres capitaux, lignes bancaires ou garanties indépendantes ?',
                  ]
                : [
                    '1. Can the separated activity sustain its own customers and operations independently from the parent company?',
                    '2. Which assets, intellectual property, staff, and customer contracts must transfer cleanly into the new legal entity?',
                    '3. Will the new independent company require dedicated equity, working capital lines, or guarantees on its own track record?',
                  ]
              ).map((q) => (
                <div key={q} className="p-4 rounded-xl bg-[#FAFAF8] border border-slate-200 text-xs sm:text-sm text-[#263445] leading-relaxed">
                  {q}
                </div>
              ))}
            </div>
          </div>

          <div className="pt-2 flex flex-wrap items-center gap-3 text-xs">
            <button
              type="button"
              onClick={() => navigate('/collaboration')}
              className="font-semibold text-[#102440] hover:underline"
            >
              ← {strings.collaborationTitle}
            </button>
          </div>
        </div>
      )}
    </SolutionsShell>
  );
};
