import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, ChevronRight, HelpCircle } from 'lucide-react';
import { PortalLayout, PublicLayout, resolvePortalType } from '../LayoutShell.tsx';
import { useLanguage, type AppLanguage } from '../../context/LanguageContext.tsx';
import { useWorkspace } from '../../context/WorkspaceContext.tsx';
import { FINANCIAL_GLOSSARY } from '../../data/solutionsSupportData.ts';

export type ModuleLang = AppLanguage;

export function useModuleLang(): [ModuleLang, (next: ModuleLang) => void] {
  const { lang, setLang } = useLanguage();
  return [lang, setLang];
}

export const MODULE_STRINGS = {
  en: {
    orientationFooter:
      'For orientation only. This is not financial, legal or insurance advice. Availability, eligibility and prices are decided by each provider.',
    providerDetailNotice:
      'Information is for orientation only. Eligibility, prices and approval are decided by the provider.',
    back: 'Back',
    home: 'Home',
    contactProviderToConfirm: 'Contact provider to confirm',
    whatDoYouNeedHelpWith: 'What would you like to achieve?',
    wizardHeading: 'Find a Business or Financing Solution',
    wizardSubtitle:
      'Select one of the seven business goals below to view plain-language options, public resources, and verified provider directories.',
    countryQuestion: 'Country where your company is based',
    otherCountry: 'Other country',
    customerLocationQuestion: 'Is your customer in your country or abroad?',
    sameCountry: 'Same country',
    abroad: 'Abroad',
    notSure: 'Not sure',
    continueToOptions: 'See my options',
    recommendedForYou: 'Recommended for you',
    whyItMayHelp: 'Why it may help',
    usuallyProvidedBy: 'Usually provided by',
    learnMore: 'Learn more',
    seeProviders: 'See providers',
    otherOptions: 'Other options',
    changeMyNeed: 'Not what you need? Change goal',
    isThisForMe: 'Is this for me?',
    realLifeExample: 'Short real-life example',
    howItWorks: 'How it works',
    whatToKnow: 'What to know',
    providerDirectoryTitle: 'Provider Directory',
    providerDirectorySubtitle:
      'Browse verified private credit insurers and government export agencies. Missing fields must be confirmed directly with the provider.',
    filterCountry: 'Country',
    filterNeed: 'Business goal or need',
    filterType: 'Provider type',
    allCountries: 'All verified countries + Global',
    allNeeds: 'All goals & needs',
    allTypes: 'All provider types',
    typePrivate: 'Private insurer',
    typeAgency: 'Government export agency',
    typeOther: 'Other',
    whatItOffers: 'What it offers',
    openOfficialWebsite: 'Open official website',
    viewDetails: 'View details',
    prepareMyRequest: 'Prepare my request',
    verifyingCountryMsg: 'We are still verifying providers for this country.',
    globalProvidersHeading: 'International providers: confirm availability in your country',
    browseByTopic: 'Browse by topic',
    collaborationTitle: 'Subcontracting & Business Collaboration',
    collaborationSubtitle:
      'Find subcontractors, explore subcontracting or consortium opportunities, and understand triangular financing or spin-offs.',
  },
  fr: {
    orientationFooter:
      "À titre purement indicatif. Ceci ne constitue pas un conseil financier, juridique ou d'assurance. La disponibilité, l'éligibilité et les tarifs sont décidés par chaque fournisseur.",
    providerDetailNotice:
      "Informations fournies à titre indicatif uniquement. L'éligibilité, les tarifs et l'accord final sont décidés par le fournisseur.",
    back: 'Retour',
    home: 'Accueil',
    contactProviderToConfirm: 'Contacter le fournisseur pour confirmer',
    whatDoYouNeedHelpWith: 'Quel est votre objectif aujourd’hui ?',
    wizardHeading: 'Trouver une solution de financement ou d’entreprise',
    wizardSubtitle:
      'Sélectionnez l’un des sept objectifs ci-dessous pour consulter les options adaptées, les ressources publiques et les fournisseurs vérifiés.',
    countryQuestion: 'Pays où votre entreprise est établie',
    otherCountry: 'Autre pays',
    customerLocationQuestion: 'Votre client est-il dans votre pays ou à l’étranger ?',
    sameCountry: 'Même pays',
    abroad: 'À l’étranger',
    notSure: 'Je ne sais pas',
    continueToOptions: 'Voir mes options',
    recommendedForYou: 'Recommandé pour vous',
    whyItMayHelp: 'Pourquoi cela peut aider',
    usuallyProvidedBy: 'Généralement proposé par',
    learnMore: 'En savoir plus',
    seeProviders: 'Voir les fournisseurs',
    otherOptions: 'Autres options',
    changeMyNeed: 'Ce n’est pas votre objectif ? Changer d’objectif',
    isThisForMe: 'Est-ce adapté à ma situation ?',
    realLifeExample: 'Exemple concret',
    howItWorks: 'Comment cela fonctionne',
    whatToKnow: 'Points d’attention',
    providerDirectoryTitle: 'Répertoire des fournisseurs',
    providerDirectorySubtitle:
      'Consultez les assureurs-crédit privés et agences publiques export vérifiés. Tout champ non renseigné doit être confirmé auprès du fournisseur.',
    filterCountry: 'Pays',
    filterNeed: 'Objectif ou besoin',
    filterType: 'Type de fournisseur',
    allCountries: 'Tous les pays vérifiés + Global',
    allNeeds: 'Tous les objectifs et besoins',
    allTypes: 'Tous les types',
    typePrivate: 'Assureur privé',
    typeAgency: 'Agence publique export',
    typeOther: 'Autre',
    whatItOffers: 'Ce qu’il propose',
    openOfficialWebsite: 'Ouvrir le site officiel',
    viewDetails: 'Voir la fiche',
    prepareMyRequest: 'Préparer ma demande',
    verifyingCountryMsg: 'Nous sommes encore en train de vérifier les fournisseurs pour ce pays.',
    globalProvidersHeading: 'Fournisseurs internationaux : confirmez la disponibilité dans votre pays',
    browseByTopic: 'Parcourir par thème',
    collaborationTitle: 'Sous-traitance & Collaboration d’entreprise',
    collaborationSubtitle:
      'Trouvez des sous-traitants, explorez des opportunités de sous-traitance ou de consortium, et découvrez le financement triangulaire ou le spin-off.',
  },
} as const;

export const GlossaryTerm: React.FC<{
  termKey: keyof typeof FINANCIAL_GLOSSARY;
  label?: string;
  lang?: ModuleLang;
}> = ({ termKey, label, lang = 'en' }) => {
  const [open, setOpen] = useState(false);
  const entry = FINANCIAL_GLOSSARY[termKey];
  if (!entry) return <span>{label ?? termKey}</span>;

  const displayLabel = label ?? (lang === 'fr' ? entry.termFr : entry.term);
  const definition = lang === 'fr' ? entry.definitionFr : entry.definition;

  return (
    <span className="relative inline-flex items-center gap-1 align-baseline">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        onMouseEnter={() => setOpen(true)}
        onMouseLeave={() => setOpen(false)}
        onBlur={() => setOpen(false)}
        aria-label={`${displayLabel}: ${definition}`}
        className="inline-flex items-center gap-0.5 font-medium text-[#10233F] underline decoration-dotted decoration-[#A07F4F] underline-offset-4 hover:text-[#142C4B] focus-visible:outline-2 focus-visible:outline-[#10233F] rounded-[2px]"
      >
        <span>{displayLabel}</span>
        <HelpCircle className="w-3.5 h-3.5 text-[#A07F4F] shrink-0" aria-hidden="true" />
      </button>
      {open && (
        <span
          role="tooltip"
          className="absolute left-0 bottom-full mb-2 z-50 w-72 p-3 rounded-[3px] bg-[#10233F] text-white text-xs leading-relaxed shadow-lg border border-white/15 text-left font-normal"
        >
          <span className="block font-semibold text-[#A07F4F] mb-0.5">{displayLabel}</span>
          <span>{definition}</span>
        </span>
      )}
    </span>
  );
};

export interface BreadcrumbItem {
  label: string;
  to?: string;
}

export const SolutionsShell: React.FC<{
  kicker: string;
  title: string;
  subtitle?: string;
  breadcrumbs: BreadcrumbItem[];
  backTo?: string;
  lang: ModuleLang;
  onChangeLang: (next: ModuleLang) => void;
  actions?: React.ReactNode;
  children: React.ReactNode;
}> = ({
  kicker,
  title,
  subtitle,
  breadcrumbs,
  backTo,
  lang,
  onChangeLang,
  actions,
  children,
}) => {
  const { session, workspace } = useWorkspace();
  const navigate = useNavigate();
  const isAuthenticated = Boolean(session && workspace);
  const strings = MODULE_STRINGS[lang];

  const handleBack = () => {
    if (backTo) {
      navigate(backTo);
    } else if (window.history.length > 1) {
      navigate(-1);
    } else {
      navigate('/');
    }
  };

  const inner = (
    <div className="space-y-6">
      {/* Breadcrumbs, Back Button & Language Switch */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2 text-xs text-[#1F2933]/75">
          <button
            type="button"
            onClick={handleBack}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 font-medium text-[#10233F] bg-white border border-[#E4DED2] rounded-[3px] hover:border-[#10233F] focus-visible:outline-2 focus-visible:outline-[#10233F]"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>{strings.back}</span>
          </button>

          <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-1.5 pl-1">
            {breadcrumbs.map((bc, idx) => {
              const isLast = idx === breadcrumbs.length - 1;
              return (
                <React.Fragment key={`${bc.label}-${idx}`}>
                  {idx > 0 && <ChevronRight className="w-3.5 h-3.5 text-[#1F2933]/40 shrink-0" aria-hidden="true" />}
                  {bc.to && !isLast ? (
                    <Link to={bc.to} className="hover:text-[#10233F] hover:underline font-medium">
                      {bc.label}
                    </Link>
                  ) : (
                    <span className={isLast ? 'font-semibold text-[#10233F]' : ''}>{bc.label}</span>
                  )}
                </React.Fragment>
              );
            })}
          </nav>
        </div>

        <div className="flex items-center gap-3">
          <div
            role="group"
            aria-label="Language"
            className="inline-flex items-center gap-1.5 text-xs tracking-wide"
          >
            <button
              type="button"
              onClick={() => onChangeLang('en')}
              aria-pressed={lang === 'en'}
              className={`px-1 py-0.5 transition-colors ${
                lang === 'en'
                  ? 'text-[#10233F] font-semibold underline underline-offset-4 decoration-[#A07F4F]'
                  : 'text-[#1F2933]/60 hover:text-[#10233F]'
              }`}
            >
              EN
            </button>
            <span aria-hidden="true" className="text-[#E4DED2]">
              |
            </span>
            <button
              type="button"
              onClick={() => onChangeLang('fr')}
              aria-pressed={lang === 'fr'}
              className={`px-1 py-0.5 transition-colors ${
                lang === 'fr'
                  ? 'text-[#10233F] font-semibold underline underline-offset-4 decoration-[#A07F4F]'
                  : 'text-[#1F2933]/60 hover:text-[#10233F]'
              }`}
            >
              FR
            </button>
          </div>
          {actions}
        </div>
      </div>

      {/* Header */}
      <div className="space-y-2 pb-4 border-b border-[#E4DED2]">
        <div className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#A07F4F]">{kicker}</div>
        <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[#10233F] tracking-tight">{title}</h1>
        {subtitle && <p className="text-sm sm:text-base text-[#1F2933]/80 max-w-3xl leading-relaxed">{subtitle}</p>}
      </div>

      {children}

      {/* Mandatory Orientation Footer Note */}
      <div className="rounded-[3px] border border-[#E4DED2] bg-white px-5 py-3.5 text-xs text-[#1F2933]/75 leading-relaxed">
        {strings.orientationFooter}
      </div>
    </div>
  );

  if (isAuthenticated) {
    return <PortalLayout portalType={resolvePortalType(workspace)}>{inner}</PortalLayout>;
  }

  return (
    <PublicLayout>
      <div className="bg-[#FAF8F3] min-h-[70vh]">
        <div className="max-w-[1200px] mx-auto px-6 py-10">{inner}</div>
      </div>
    </PublicLayout>
  );
};
