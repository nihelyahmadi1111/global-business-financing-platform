import React, { useEffect, useState } from 'react';
import { NavLink } from 'react-router-dom';
import {
  Building2,
  Calculator,
  Compass,
  FolderKanban,
  Globe,
  Landmark,
  Layers,
  Scale,
  SearchCheck,
  Users,
} from 'lucide-react';
import { PortalLayout, PublicLayout, resolvePortalType } from '../LayoutShell.tsx';
import { useLanguage } from '../../context/LanguageContext.tsx';
import { useWorkspace } from '../../context/WorkspaceContext.tsx';
import type {
  DestinationCountryCode,
  DirectoryBank,
  ExpansionCountry,
  ExpansionIndustry,
  ExpansionIndustryId,
  ExpansionRegion,
  ExpansionScoringWeights,
  InvestmentContact,
  InvestmentIncentive,
  InvestmentObjectiveId,
  InvestmentRule,
  OfficialSourceRecord,
  VerificationStatus,
} from '../../types/expansion.ts';
import {
  EXPANSION_COUNTRIES,
  EXPANSION_INDUSTRIES,
  EXPANSION_REGIONS,
  INVESTMENT_OBJECTIVES,
} from '../../data/expansionCountriesAndIndustries.ts';
import {
  DIRECTORY_BANKS,
  INVESTMENT_CONTACTS,
  INVESTMENT_INCENTIVES,
  INVESTMENT_RULES,
  OFFICIAL_SOURCES_CATALOG,
} from '../../data/expansionRulesTaxesAndDirectories.ts';
import { DEFAULT_SCORING_WEIGHTS } from '../../services/expansionEngine.ts';

export const EXPANSION_SUBMENU: {
  to: string;
  label: string;
  labelFr: string;
  shortLabel: string;
  shortLabelFr: string;
  icon: React.FC<{ className?: string }>;
}[] = [
  { to: '/expansion/find-country', label: 'Find the Best Country', labelFr: 'Identifier un pays adapté', shortLabel: 'Find Country', shortLabelFr: 'Trouver un pays', icon: Compass },
  { to: '/expansion/compare', label: 'Compare Countries', labelFr: 'Comparer les pays', shortLabel: 'Compare', shortLabelFr: 'Comparer', icon: Layers },
  { to: '/expansion/guides', label: 'Country Investment Guides', labelFr: 'Guides d’implantation pays', shortLabel: 'Country Guides', shortLabelFr: 'Guides pays', icon: Globe },
  { to: '/expansion/industries', label: 'Industry Intelligence', labelFr: 'Analyse sectorielle', shortLabel: 'Industries', shortLabelFr: 'Secteurs', icon: SearchCheck },
  { to: '/expansion/laws', label: 'Investment Laws & Regulations', labelFr: 'Lois & Réglementations', shortLabel: 'Laws & Rules', shortLabelFr: 'Cadre juridique', icon: Scale },
  { to: '/expansion/formation', label: 'Company Formation', labelFr: 'Création d’entreprise', shortLabel: 'Formation', shortLabelFr: 'Création', icon: Building2 },
  { to: '/expansion/tax-incentives', label: 'Taxation & Incentives', labelFr: 'Fiscalité & Aides publiques', shortLabel: 'Tax & Costs', shortLabelFr: 'Fiscalité & Aides', icon: Calculator },
  { to: '/expansion/banks', label: 'Banks & Financial Institutions', labelFr: 'Banques & Établissements', shortLabel: 'Banks', shortLabelFr: 'Banques', icon: Landmark },
  { to: '/expansion/contacts', label: 'Investment Contacts & Agencies', labelFr: 'Contacts & Agences locales', shortLabel: 'Contacts', shortLabelFr: 'Contacts', icon: Users },
  { to: '/expansion/projects', label: 'My Investment Projects', labelFr: 'Mes projets d’implantation', shortLabel: 'My Projects', shortLabelFr: 'Mes projets', icon: FolderKanban },
];

export interface ExpansionCatalogData {
  countries: ExpansionCountry[];
  regions: ExpansionRegion[];
  industries: ExpansionIndustry[];
  objectives: {
    id: InvestmentObjectiveId;
    label: string;
    description: string;
    requiresPhysicalSite: boolean;
    typicalStructureHint: string;
  }[];
  rules: InvestmentRule[];
  incentives: InvestmentIncentive[];
  banks: DirectoryBank[];
  contacts: InvestmentContact[];
  sources: OfficialSourceRecord[];
  defaultWeights: ExpansionScoringWeights;
}

export function useExpansionCatalog(): { catalog: ExpansionCatalogData; loading: boolean } {
  const [catalog, setCatalog] = useState<ExpansionCatalogData>({
    countries: EXPANSION_COUNTRIES,
    regions: EXPANSION_REGIONS,
    industries: EXPANSION_INDUSTRIES,
    objectives: INVESTMENT_OBJECTIVES,
    rules: INVESTMENT_RULES,
    incentives: INVESTMENT_INCENTIVES,
    banks: DIRECTORY_BANKS,
    contacts: INVESTMENT_CONTACTS,
    sources: OFFICIAL_SOURCES_CATALOG,
    defaultWeights: DEFAULT_SCORING_WEIGHTS,
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    fetch('/api/expansion/catalog')
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (active && data && Array.isArray(data.countries)) {
          setCatalog(data as ExpansionCatalogData);
        }
      })
      .catch(() => {
        // fallback cleanly to bundled typed catalog
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  return { catalog, loading };
}

export const VerificationLabel: React.FC<{
  status: VerificationStatus;
  date?: string;
}> = ({ status, date }) => {
  const { tr } = useLanguage();
  const translatedStatus =
    status === 'Verified'
      ? tr('Verified', 'Vérifié')
      : status === 'Requires Review'
      ? tr('Requires Review', 'À confirmer')
      : status === 'Outdated'
      ? tr('Outdated', 'À actualiser')
      : status === 'Information Unavailable'
      ? tr('Information Unavailable', 'Information indisponible')
      : status === 'Illustrative Demo'
      ? tr('Illustrative Demo', 'Exemple illustratif')
      : status;

  const toneClass =
    status === 'Verified'
      ? 'text-emerald-700'
      : status === 'Outdated' || status === 'Information Unavailable'
      ? 'text-red-700'
      : status === 'Illustrative Demo'
      ? 'text-[#A48449]'
      : 'text-amber-700';

  return (
    <span className="text-[11px] text-slate-500 whitespace-nowrap">
      {tr('Status:', 'Statut :')} <strong className={`font-semibold ${toneClass}`}>{translatedStatus}</strong>
      {date ? `${tr(' · Checked ', ' · Vérifié le ')}${date}` : ''}
    </span>
  );
};

export const ExpansionShell: React.FC<{
  title: string;
  subtitle: string;
  countryCode?: DestinationCountryCode;
  industryId?: ExpansionIndustryId;
  actions?: React.ReactNode;
  children: React.ReactNode;
}> = ({ title, subtitle, countryCode, industryId, actions, children }) => {
  const { lang, tr } = useLanguage();
  const { session, workspace } = useWorkspace();
  const isAuthenticatedPortal = Boolean(session && workspace);

  const querySuffix =
    countryCode || industryId
      ? `?${new URLSearchParams({
          ...(countryCode ? { country: countryCode } : {}),
          ...(industryId ? { industry: industryId } : {}),
        }).toString()}`
      : '';

  const innerContent = (
    <div className="space-y-6">
      {/* Sub-navigation strip */}
      <div className="bg-white border border-slate-200 rounded-xl p-2 overflow-x-auto">
        <div className="flex items-center gap-1 min-w-max">
          {EXPANSION_SUBMENU.map((item) => {
            const Icon = item.icon;
            const target =
              item.to === '/expansion/projects' || item.to === '/expansion/find-country'
                ? item.to
                : `${item.to}${querySuffix}`;
            return (
              <NavLink
                key={item.to}
                to={target}
                className={({ isActive }) =>
                  `inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
                    isActive
                      ? 'bg-[#102440] text-white'
                      : 'text-slate-600 hover:bg-slate-100 hover:text-[#102440]'
                  }`
                }
              >
                <Icon className="w-3.5 h-3.5 shrink-0" />
                <span>{lang === 'fr' ? item.shortLabelFr : item.shortLabel}</span>
              </NavLink>
            );
          })}
        </div>
      </div>

      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <div className="text-[11px] font-semibold uppercase tracking-wider text-[#A48449]">
            {tr('International Expansion & Market Guides', 'Expansion Internationale & Guides Pays')}
          </div>
          <h1 className="mt-1 font-display text-2xl font-bold text-[#102440]">{title}</h1>
          <p className="mt-1 text-sm text-slate-600 max-w-3xl">{subtitle}</p>
        </div>
        {actions && <div className="flex flex-wrap items-center gap-2.5 shrink-0">{actions}</div>}
      </div>

      {children}
    </div>
  );

  if (isAuthenticatedPortal) {
    return <PortalLayout portalType={resolvePortalType(workspace)}>{innerContent}</PortalLayout>;
  }

  return (
    <PublicLayout>
      <div className="max-w-[1320px] mx-auto px-4 sm:px-6 py-8">{innerContent}</div>
    </PublicLayout>
  );
};
