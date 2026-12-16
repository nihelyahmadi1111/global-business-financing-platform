import React from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  ArrowRight,
  Building2,
  Compass,
  FileSearch,
  FolderKanban,
  Globe,
  Layers,
  TrendingUp,
} from 'lucide-react';
import { PortalLayout, PublicLayout } from '../../components/LayoutShell.tsx';
import { useLanguage } from '../../context/LanguageContext.tsx';
import { useWorkspace } from '../../context/WorkspaceContext.tsx';
import { PRIORITY_12_COUNTRIES } from '../../data/countryConfig.ts';

export const GrowthTransactionsPage: React.FC = () => {
  const { tr } = useLanguage();
  const { session, workspace } = useWorkspace();
  const [searchParams] = useSearchParams();
  const intentParam = searchParams.get('intent') || '';
  const projects = workspace?.investmentProjects ?? [];

  const intentBanner =
    intentParam === 'due-diligence'
      ? {
          title: tr('Due Diligence & M&A Readiness', 'Préparation Due Diligence & Cession-Reprise'),
          desc: tr(
            'Use the 3 tools below together: prepare your Strategic & SWOT Dossier, review your Financial Diagnostic & Collateral baseline, and organize files in the Due Diligence folder.',
            'Utilisez les 3 outils ci-dessous : préparez votre dossier stratégique & SWOT, vérifiez votre diagnostic financier et vos sûretés, puis classez vos pièces dans le dossier Due Diligence.'
          ),
          ctaLabel: tr('Open Due Diligence Documents', 'Ouvrir le dossier Due Diligence'),
          ctaTo: session ? '/documents?category=Due%20Diligence' : '/auth/sign-in',
        }
      : intentParam === 'buy-company' || intentParam === 'sell-company' || intentParam === 'evaluate-company'
      ? {
          title: tr('Transaction & Valuation Preparation', 'Préparation de transmission & valorisation'),
          desc: tr(
            'Dedicated M&A matching and valuation calculators are planned. Prepare your verified financial diagnostic, asset register, and strategic dossier below.',
            'Les modules dédiés cession-reprise et valorisation sont prévus prochainement. Préparez dès maintenant votre diagnostic vérifié, votre registre des sûretés et votre dossier stratégique.'
          ),
          ctaLabel: tr('Open Financial Diagnostic', 'Ouvrir le diagnostic financier'),
          ctaTo: session ? '/business/diagnostic' : '/resources?tab=tools',
        }
      : null;

  const expansionCards = [
    {
      title: tr('Find & Score Best Country', 'Trouver et évaluer le meilleur pays'),
      desc: tr(
        'Filter and match the 12 core destinations by sector, legal environment, tax incentives, and operating setup.',
        'Filtrez les 12 destinations principales selon le secteur, le cadre juridique, les incitations fiscales et la structure d’implantation.'
      ),
      icon: Compass,
      to: '/expansion/find-country',
      cta: tr('Open Country Matcher', 'Ouvrir l’outil de sélection'),
    },
    {
      title: tr('Compare Countries & Incentives', 'Comparer les pays et incitations'),
      desc: tr(
        'Side-by-side matrix comparing corporate taxation, incorporation timelines, banking access, and grants.',
        'Matrice comparative sur l’impôt sur les sociétés, délais de création, accès bancaire et aides publiques.'
      ),
      icon: Layers,
      to: '/expansion/compare',
      cta: tr('Compare Markets', 'Comparer les marchés'),
    },
    {
      title: tr('Country Guides, Laws & Banks', 'Guides pays, lois et banques'),
      desc: tr(
        'Access country-by-country investment laws, company formation rules, banking contacts, and official agencies.',
        'Accédez aux règles d’investissement, constitution de sociétés, contacts bancaires et agences officielles par pays.'
      ),
      icon: Globe,
      to: '/expansion/guides',
      cta: tr('Browse Country Guides', 'Consulter les guides pays'),
    },
  ];

  const inner = (
    <div className="space-y-8">
      {/* Header */}
      <div className="bg-[#10233F] text-white rounded-2xl p-6 sm:p-8 border border-[#142C4B]">
        <div className="text-xs font-semibold text-[#B89555] uppercase tracking-wider">
          {tr('Growth & Strategic Transactions', 'Croissance et opérations stratégiques')}
        </div>
        <h1 className="mt-2 font-display text-2xl sm:text-3xl font-bold tracking-tight">
          {tr(
            'International Expansion, Valuation & Business Transactions Hub',
            'Implantation internationale, valorisation et transmission d’entreprise'
          )}
        </h1>
        <p className="mt-2 text-sm text-slate-300 max-w-3xl leading-relaxed">
          {tr(
            'Evaluate cross-border establishment across our 12 priority markets, organize saved expansion projects, and prepare structured financial diagnostics and Document Centre packs for valuation, M&A, or succession transactions.',
            'Évaluez votre implantation sur nos 12 marchés prioritaires, suivez vos projets d’expansion et préparez vos diagnostics et salles de données pour vos opérations de valorisation, cession ou reprise.'
          )}
        </p>
      </div>

      {intentBanner && (
        <div className="bg-[#FAF8F3] border border-[#E4DED2] rounded-xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="text-xs font-semibold text-[#9C7A3E]">{intentBanner.title}</div>
            <p className="text-xs text-slate-700 max-w-3xl leading-relaxed">{intentBanner.desc}</p>
          </div>
          <Link
            to={intentBanner.ctaTo}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#10233F] rounded-lg hover:bg-[#183256] shrink-0"
          >
            <span>{intentBanner.ctaLabel}</span>
            <ArrowRight className="w-3.5 h-3.5 text-[#D6B178]" />
          </Link>
        </div>
      )}

      {/* Priority 12 Markets Strip */}
      <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-display text-sm font-semibold text-[#10233F]">
            {tr('12 Priority Expansion Jurisdictions', '12 juridictions prioritaires d’expansion')}
          </h2>
          <Link to="/expansion/compare" className="text-xs font-medium text-[#10233F] underline">
            {tr('Compare Countries Side-by-Side', 'Comparer les pays côte à côte')}
          </Link>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-6 gap-2.5 text-xs">
          {PRIORITY_12_COUNTRIES.map((c) => (
            <Link
              key={c.code}
              to={`/expansion/guides?country=${c.code}`}
              className="px-3 py-2 rounded-lg bg-[#F6F8FB] border border-slate-200 hover:border-[#10233F] transition-colors flex items-center justify-between"
            >
              <span className="font-medium text-[#10233F] truncate">{c.name}</span>
              <span className="font-mono text-[10px] text-slate-500 ml-1">{c.defaultCurrency}</span>
            </Link>
          ))}
        </div>
      </div>

      {/* Section A: International Expansion Tools */}
      <div className="space-y-3">
        <h2 className="font-display text-lg font-semibold text-[#10233F]">
          {tr('International Investment & Market Entry', 'Investissement international et entrée sur le marché')}
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {expansionCards.map((card) => {
            const Icon = card.icon;
            return (
              <Link
                key={card.title}
                to={card.to}
                className="group bg-white border border-slate-200 rounded-xl p-6 flex flex-col justify-between gap-4 hover:border-[#10233F] transition-colors"
              >
                <div className="space-y-2.5">
                  <div className="w-10 h-10 rounded-lg bg-[#F6F8FB] border border-slate-200 flex items-center justify-center text-[#10233F]">
                    <Icon className="w-5 h-5" />
                  </div>
                  <h3 className="font-display text-base font-semibold text-[#10233F]">{card.title}</h3>
                  <p className="text-xs text-slate-600 leading-relaxed">{card.desc}</p>
                </div>
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#10233F] group-hover:underline">
                  <span>{card.cta}</span>
                  <ArrowRight className="w-3.5 h-3.5 text-[#B89555]" />
                </span>
              </Link>
            );
          })}
        </div>
      </div>

      {/* Saved Expansion Projects Quick Bar (Authenticated) */}
      {session && (
        <div className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <FolderKanban className="w-5 h-5 text-[#B89555] shrink-0 mt-0.5" />
            <div>
              <h3 className="font-display text-base font-semibold text-[#10233F]">
                {tr(
                  `My Investment & Expansion Projects (${projects.length})`,
                  `Mes projets d’investissement et d’expansion (${projects.length})`
                )}
              </h3>
              <p className="text-xs text-slate-600 mt-0.5">
                {tr(
                  'Link saved expansion projects directly into your 17-section Business Plan or launch a new Financing Request.',
                  'Reliez vos projets enregistrés à votre Business Plan complet ou lancez une nouvelle demande de financement.'
                )}
              </p>
            </div>
          </div>
          <div className="flex flex-wrap gap-2.5 shrink-0">
            <Link
              to="/expansion/projects"
              className="px-4 py-2 text-xs font-medium text-white bg-[#10233F] rounded-lg hover:bg-[#183256]"
            >
              {tr('Manage Saved Projects', 'Gérer mes projets')}
            </Link>
            <Link
              to="/expansion/banks"
              className="px-4 py-2 text-xs font-medium text-[#10233F] border border-slate-200 rounded-lg hover:bg-slate-50"
            >
              {tr('Local Bank Directory', 'Annuaire des banques locales')}
            </Link>
          </div>
        </div>
      )}

      {/* Section B: Transactions, Valuation & Due Diligence Roadmap */}
      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-display text-lg font-semibold text-[#10233F]">
            {tr(
              'Company Transfers, Valuation & Due Diligence Preparation',
              'Cession, reprise, valorisation et préparation due diligence'
            )}
          </h2>
          <span className="text-xs text-slate-500">
            {tr(
              'Integrated with Financial Diagnostic & Shared Document Centre',
              'Intégré au Diagnostic Financier et au Centre de Documents'
            )}
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          <div className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col justify-between gap-4">
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <Building2 className="w-5 h-5 text-[#10233F]" />
                <span className="text-[11px] font-medium text-slate-500">
                  {tr('Preparation Active', 'Préparation active')}
                </span>
              </div>
              <h3 className="font-display text-base font-semibold text-[#10233F]">
                {tr('Buy / Sell Company & Succession', 'Achat / cession d’entreprise et transmission')}
              </h3>
              <p className="text-xs text-slate-600 leading-relaxed">
                {tr(
                  'Prepare confidentiality teasers, multi-year historical statements, and buyer-ready asset lists before approaching acquirers or M&A financing banks.',
                  'Préparez vos fiches anonymes, historiques pluriannuels et inventaires d’actifs avant d’approcher des repreneurs ou banques de financement.'
                )}
              </p>
            </div>
            <Link
              to={session ? '/business/business-plan?tab=swot' : '/auth/sign-in'}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#10233F] hover:underline"
            >
              <span>{tr('Prepare Strategic Dossier', 'Préparer l’analyse stratégique')}</span>
              <ArrowRight className="w-3.5 h-3.5 text-[#B89555]" />
            </Link>
          </div>

          <div className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col justify-between gap-4">
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <TrendingUp className="w-5 h-5 text-[#10233F]" />
                <span className="text-[11px] font-medium text-slate-500">
                  {tr('Diagnostic Driven', 'Basé sur le diagnostic')}
                </span>
              </div>
              <h3 className="font-display text-base font-semibold text-[#10233F]">
                {tr('Valuation & Collateral Baseline', 'Base de valorisation et d’actifs')}
              </h3>
              <p className="text-xs text-slate-600 leading-relaxed">
                {tr(
                  'Review EBITDA multiples, net debt adjustments, and itemized fixed-asset collateral valuations using verified figures—with zero invented estimates.',
                  'Analysez vos multiples d’EBITDA, ajustements de dette nette et actifs immobilisés sur la base de chiffres vérifiés, sans estimation inventée.'
                )}
              </p>
            </div>
            <div className="flex flex-wrap gap-3 text-xs font-semibold text-[#10233F]">
              <Link to={session ? '/business/diagnostic' : '/resources?tab=tools'} className="hover:underline">
                {tr('Financial Diagnostic →', 'Diagnostic financier →')}
              </Link>
              {session && (
                <Link to="/business/collateral" className="hover:underline">
                  {tr('Collateral Register →', 'Registre des garanties →')}
                </Link>
              )}
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col justify-between gap-4">
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <FileSearch className="w-5 h-5 text-[#10233F]" />
                <span className="text-[11px] font-medium text-slate-500">
                  {tr('Shared Document Centre', 'Centre de documents')}
                </span>
              </div>
              <h3 className="font-display text-base font-semibold text-[#10233F]">
                {tr('Due Diligence Data Room', 'Salle de données due diligence')}
              </h3>
              <p className="text-xs text-slate-600 leading-relaxed">
                {tr(
                  'Organize corporate registry extracts, tax filings, contracts, and IP records inside the Due Diligence & Valuation Reports folders with explicit consent sharing.',
                  'Classez extraits du registre du commerce, liasses fiscales, contrats et actifs de propriété intellectuelle avec partage sur consentement explicite.'
                )}
              </p>
            </div>
            <Link
              to={session ? '/documents' : '/auth/sign-in'}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#10233F] hover:underline"
            >
              <span>{tr('Open Shared Document Centre', 'Ouvrir le centre de documents')}</span>
              <ArrowRight className="w-3.5 h-3.5 text-[#B89555]" />
            </Link>
          </div>
        </div>
      </div>
    </div>
  );

  if (session && workspace) {
    const portalType =
      workspace.actor.role === 'operations_admin'
        ? 'admin'
        : workspace.actor.accountType === 'partner'
        ? 'partner'
        : workspace.actor.accountType === 'investor'
        ? 'investor'
        : workspace.actor.accountType === 'lender'
        ? 'lender'
        : 'business';
    return <PortalLayout portalType={portalType}>{inner}</PortalLayout>;
  }

  return (
    <PublicLayout>
      <div className="max-w-[1280px] mx-auto px-4 sm:px-6 py-10">{inner}</div>
    </PublicLayout>
  );
};
