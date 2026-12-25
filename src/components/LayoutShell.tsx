import React, { useEffect, useRef, useState } from 'react';
import { Link, NavLink, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import {
  Activity,
  ArrowLeft,
  Bell,
  BookOpen,
  Building2,
  Calculator,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Compass,
  FolderKanban,
  Globe,
  Handshake,
  History,
  Inbox,
  Landmark,
  LayoutDashboard,
  LineChart,
  LogOut,
  Menu,
  MessageSquare,
  PieChart,
  Search,
  Settings,
  ShieldAlert,
  ShieldCheck,
  Sliders,
  TrendingUp,
  UserCircle,
  Users,
  X,
  FileSpreadsheet,
  FileText,
} from 'lucide-react';
import { NeutralPlatformHeaderMark } from './BrandMark.tsx';
import { useLanguage } from '../context/LanguageContext.tsx';
import { DEMO_PRESET_SESSIONS, useWorkspace } from '../context/WorkspaceContext.tsx';
import { INSTITUTION_TYPE_LABELS } from '../services/riskEngine.ts';
import { getAnalyticsConsent, setAnalyticsConsent } from '../services/analytics.ts';
import {
  buildRouteUrl,
  getSidebarSectionsForRole,
  type RouteIconKey,
} from '../config/routeRegistry.ts';
import { resolveFirstChoiceLabel, type GuideRole } from '../config/guideFlowsConfig.ts';
import { FirstLoginWelcomeModal } from './guide/FirstLoginWelcomeModal.tsx';
import { useGuide } from './guide/GuideContext.tsx';
import {
  INSTITUTION_TYPE_LABELS_FR,
  PORTAL_CHROME_COPY,
  translateBreadcrumbSegment,
  translateRoleLabel,
} from '../i18n/portalCopy.ts';

const PUBLIC_CHROME_COPY = {
  en: {
    nav: {
      home: 'Home',
      advisory: 'Financing Advisory',
      marketplace: 'Financing Marketplace',
      risk: 'Risk & Protection',
      development: 'Business Development',
      resources: 'Resources',
      about: 'About Us',
      signIn: 'Sign in',
      createAccount: 'Create account',
    },
    footer: {
      summary:
        'An international platform connecting businesses with financing advisory, financing marketplaces, financial intelligence, risk protection, and growth opportunities.',
      analyticsLabel: 'Analytics preference:',
      analyticsGranted: 'Accepted',
      analyticsDenied: 'Declined',
      analyticsUnset: 'Essential only',
      analyticsDisable: 'Disable analytics',
      analyticsEnable: 'Allow anonymous analytics',
      colSolutions: 'Core Services',
      colCountries: 'Ecosystem & Growth',
      colLegal: 'Platform & Legal',
      linksSolutions: [
        { to: '/financing-advisory', label: 'Financing Advisory' },
        { to: '/financing-solutions', label: 'Financing Marketplace' },
        { to: '/guarantees', label: 'Risk & Protection' },
        { to: '/growth', label: 'Business Development' },
        { to: '/resources', label: 'Resources & Knowledge Centre' },
      ],
      linksCountries: [
        { to: '/expansion/guides', label: 'Country Guides (12 Markets)' },
        { to: '/collaboration', label: 'Subcontracting & Collaboration' },
        { to: '/providers', label: 'Insurance & ECA Directory' },
        { to: '/institutions', label: 'For Financial Institutions' },
        { to: '/how-it-works', label: 'How It Works' },
      ],
      linksLegal: [
        { to: '/about', label: 'About Us' },
        { to: '/contact', label: 'Contact' },
        { to: '/security', label: 'Security & Consent' },
        { to: '/faq', label: 'FAQ' },
        { to: '/privacy', label: 'Privacy Policy' },
        { to: '/terms', label: 'Terms of Use' },
        { to: '/risk-disclaimer', label: 'Risk Disclaimer' },
      ],
      riskDisclaimer:
        'Platform informational notice: Advisory workflows, diagnostics, and sample records support preparation and orientation. They do not constitute regulated investment, legal, tax, or formal credit underwriting advice, nor a binding offer of financing.',
      bottomLeft: 'Global Business Financing Platform · International business & advisory workspace.',
      bottomRight: 'English & French · Multi-currency (ISO 4217)',
    },
  },
  fr: {
    nav: {
      home: 'Accueil',
      advisory: 'Conseil en financement',
      marketplace: 'Marketplace de financement',
      risk: 'Risques & Protection',
      development: "Développement de l'entreprise",
      resources: 'Ressources',
      about: 'À propos',
      signIn: 'Connexion',
      createAccount: 'Créer un compte',
    },
    footer: {
      summary:
        'Une plateforme internationale qui associe conseil en financement, place de marché financière, intelligence financière, protection des risques et opportunités de développement.',
      analyticsLabel: 'Préférence analytique :',
      analyticsGranted: 'Acceptée',
      analyticsDenied: 'Refusée',
      analyticsUnset: 'Essentiel uniquement',
      analyticsDisable: 'Désactiver la mesure',
      analyticsEnable: 'Autoriser l’analytique anonyme',
      colSolutions: 'Services principaux',
      colCountries: 'Écosystème & Croissance',
      colLegal: 'Plateforme & Mentions',
      linksSolutions: [
        { to: '/financing-advisory', label: 'Conseil en financement' },
        { to: '/financing-solutions', label: 'Marketplace de financement' },
        { to: '/guarantees', label: 'Risques & Protection' },
        { to: '/growth', label: "Développement de l'entreprise" },
        { to: '/resources', label: 'Ressources & Centre de connaissances' },
      ],
      linksCountries: [
        { to: '/expansion/guides', label: 'Guides pays (12 marchés)' },
        { to: '/collaboration', label: 'Sous-traitance & Collaboration' },
        { to: '/providers', label: 'Annuaire assureurs & ECA' },
        { to: '/institutions', label: 'Établissements financiers' },
        { to: '/how-it-works', label: 'Comment ça marche' },
      ],
      linksLegal: [
        { to: '/about', label: 'À propos' },
        { to: '/contact', label: 'Contact' },
        { to: '/security', label: 'Sécurité & Consentement' },
        { to: '/faq', label: 'FAQ' },
        { to: '/privacy', label: 'Confidentialité' },
        { to: '/terms', label: 'Conditions d’utilisation' },
        { to: '/risk-disclaimer', label: 'Avertissement risques' },
      ],
      riskDisclaimer:
        'Mention informative : les parcours d’accompagnement, diagnostics et données d’exemple soutiennent la préparation de votre dossier. Ils ne constituent ni un conseil réglementé en investissement, droit ou fiscalité, ni une offre ferme de crédit.',
      bottomLeft: 'Global Business Financing Platform · Espace international d’entreprises et d’accompagnement.',
      bottomRight: 'Français & Anglais · Multi-devises (ISO 4217)',
    },
  },
} as const;

export const PublicLayout: React.FC<{
  children: React.ReactNode;
  transparentHeaderOnTop?: boolean;
}> = ({ children, transparentHeaderOnTop = false }) => {
  const { lang, setLang, tr } = useLanguage();
  const c = PUBLIC_CHROME_COPY[lang];
  const [mobileOpen, setMobileOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [consentState, setConsentState] = useState<'granted' | 'denied' | 'unset'>(() =>
    getAnalyticsConsent()
  );

  useEffect(() => {
    if (!transparentHeaderOnTop) {
      setScrolled(false);
      return;
    }
    const onScroll = () => {
      setScrolled(window.scrollY > 40);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, [transparentHeaderOnTop]);

  const isTransparent = Boolean(transparentHeaderOnTop) && !scrolled && !mobileOpen;

  const handleConsent = (choice: 'granted' | 'denied') => {
    setConsentState(choice);
    setAnalyticsConsent(choice);
  };

  const navLinks = [
    { to: '/', label: c.nav.home, end: true },
    { to: '/financing-advisory', label: c.nav.advisory, end: false },
    { to: '/financing-solutions', label: c.nav.marketplace, end: false },
    { to: '/guarantees', label: c.nav.risk, end: false },
    { to: '/growth', label: c.nav.development, end: false },
    { to: '/resources', label: c.nav.resources, end: false },
    { to: '/about', label: c.nav.about, end: false },
  ];

  return (
    <div className="min-h-screen flex flex-col bg-[#FAF8F3] text-[#1F2933]">
      <header
        className={`${transparentHeaderOnTop ? 'fixed top-0 inset-x-0 z-40' : 'sticky top-0 z-30'} transition-all duration-300 ${
          isTransparent
            ? 'bg-transparent text-white border-b border-white/15'
            : 'bg-[#FAF8F3]/95 backdrop-blur-md text-[#1F2933] border-b border-[#E4DED2]'
        }`}
      >
        <div className="max-w-[1440px] mx-auto px-3.5 2xl:px-6 h-16 flex items-center justify-between gap-2">
          {/* Zone 1: Brand Mark */}
          <Link
            to="/"
            className={`focus-visible:outline-2 rounded-[2px] shrink-0 ${
              isTransparent ? 'focus-visible:outline-white' : 'focus-visible:outline-[#10233F]'
            }`}
          >
            <NeutralPlatformHeaderMark dark={isTransparent} />
          </Link>

          {/* Zone 2: Clean 7-Item Navigation (Financing Advisory Always Visible) */}
          <nav
            className="hidden xl:flex items-center gap-2 2xl:gap-5"
            aria-label={tr('Primary navigation', 'Navigation principale')}
          >
            {navLinks.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) =>
                  `text-[11px] 2xl:text-[13px] whitespace-nowrap shrink-0 py-1.5 border-b-2 transition-colors ${
                    isTransparent
                      ? isActive
                        ? 'text-white font-semibold border-[#D6B178]'
                        : 'text-white/90 font-medium border-transparent hover:text-white hover:border-white/40'
                      : isActive
                      ? 'text-[#10233F] font-semibold border-[#A07F4F]'
                      : 'text-[#1F2933]/85 font-medium border-transparent hover:text-[#10233F] hover:border-[#E4DED2]'
                  }`
                }
              >
                {item.label}
              </NavLink>
            ))}
          </nav>

          {/* Zone 3: EN | FR Switcher + Auth Actions */}
          <div className="hidden xl:flex items-center gap-1.5 2xl:gap-3 shrink-0">
            <div
              role="group"
              aria-label={tr('Language', 'Langue')}
              className="inline-flex items-center gap-1 text-[11px] 2xl:text-xs tracking-wide shrink-0"
            >
              <button
                type="button"
                onClick={() => setLang('en')}
                aria-pressed={lang === 'en'}
                className={`px-1 py-0.5 transition-colors whitespace-nowrap ${
                  lang === 'en'
                    ? isTransparent
                      ? 'text-white font-semibold underline underline-offset-4 decoration-[#D6B178]'
                      : 'text-[#10233F] font-semibold underline underline-offset-4 decoration-[#A07F4F]'
                    : isTransparent
                    ? 'text-white/65 hover:text-white'
                    : 'text-[#1F2933]/55 hover:text-[#10233F]'
                }`}
              >
                EN
              </button>
              <span aria-hidden="true" className={isTransparent ? 'text-white/35' : 'text-[#E4DED2]'}>
                |
              </span>
              <button
                type="button"
                onClick={() => setLang('fr')}
                aria-pressed={lang === 'fr'}
                className={`px-1 py-0.5 transition-colors whitespace-nowrap ${
                  lang === 'fr'
                    ? isTransparent
                      ? 'text-white font-semibold underline underline-offset-4 decoration-[#D6B178]'
                      : 'text-[#10233F] font-semibold underline underline-offset-4 decoration-[#A07F4F]'
                    : isTransparent
                    ? 'text-white/65 hover:text-white'
                    : 'text-[#1F2933]/55 hover:text-[#10233F]'
                }`}
              >
                FR
              </button>
            </div>

            <Link
              to="/auth/sign-in"
              className={`text-[11px] 2xl:text-xs font-medium whitespace-nowrap shrink-0 px-1 2xl:px-2 py-1.5 transition-colors ${
                isTransparent ? 'text-white/90 hover:text-white' : 'text-[#1F2933] hover:text-[#10233F]'
              }`}
            >
              {c.nav.signIn}
            </Link>
            <Link
              to="/auth/sign-up?type=business"
              className={`px-2 2xl:px-3.5 py-2 text-[11px] 2xl:text-xs font-semibold rounded-[2px] transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 ${
                isTransparent
                  ? 'bg-[#FAF8F3] text-[#10233F] hover:bg-white focus-visible:outline-white'
                  : 'text-white bg-[#10233F] hover:bg-[#142C4B] focus-visible:outline-[#10233F]'
              }`}
            >
              {c.nav.createAccount}
            </Link>
          </div>

          <div className="flex xl:hidden items-center gap-2">
            <Link
              to="/financing-advisory"
              className={`hidden sm:inline-flex text-xs font-semibold px-2.5 py-1.5 rounded-[2px] whitespace-nowrap ${
                isTransparent
                  ? 'text-[#FAF8F3] border border-white/30 hover:bg-white/10'
                  : 'text-[#10233F] border border-[#E4DED2] hover:border-[#10233F]'
              }`}
            >
              {c.nav.advisory}
            </Link>
            <button
              type="button"
              className={`p-2 rounded-[2px] transition-colors ${
                isTransparent ? 'text-white hover:bg-white/10' : 'text-[#10233F] hover:bg-white'
              }`}
              onClick={() => setMobileOpen((prev) => !prev)}
              aria-label={
                mobileOpen
                  ? tr('Close navigation menu', 'Fermer le menu de navigation')
                  : tr('Open navigation menu', 'Ouvrir le menu de navigation')
              }
            >
              {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Responsive Mobile & Tablet Drawer */}
        {mobileOpen && (
          <div className="xl:hidden border-t border-[#E4DED2] bg-[#FAF8F3] px-6 py-4 space-y-1.5 max-h-[82vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-2.5 border-b border-[#E4DED2]">
              <span className="text-xs font-medium text-[#1F2933]/70">
                {lang === 'fr' ? 'Langue' : 'Language'}
              </span>
              <div className="inline-flex items-center gap-2 text-xs">
                <button
                  type="button"
                  onClick={() => setLang('en')}
                  className={`px-1.5 py-0.5 transition-colors ${
                    lang === 'en'
                      ? 'text-[#10233F] font-semibold underline underline-offset-4 decoration-[#A07F4F]'
                      : 'text-[#1F2933]/65'
                  }`}
                >
                  EN
                </button>
                <span aria-hidden="true" className="text-[#E4DED2]">
                  |
                </span>
                <button
                  type="button"
                  onClick={() => setLang('fr')}
                  className={`px-1.5 py-0.5 transition-colors ${
                    lang === 'fr'
                      ? 'text-[#10233F] font-semibold underline underline-offset-4 decoration-[#A07F4F]'
                      : 'text-[#1F2933]/65'
                  }`}
                >
                  FR
                </button>
              </div>
            </div>

            {navLinks.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                onClick={() => setMobileOpen(false)}
                className={({ isActive }) =>
                  `block py-2.5 text-sm border-b border-[#E4DED2]/70 ${
                    isActive ? 'text-[#10233F] font-semibold' : 'text-[#1F2933] font-medium'
                  }`
                }
              >
                {item.label}
              </NavLink>
            ))}

            <div className="pt-3 flex items-center gap-3">
              <Link
                to="/auth/sign-in"
                onClick={() => setMobileOpen(false)}
                className="flex-1 text-center px-4 py-2.5 text-xs font-medium text-[#10233F] bg-white border border-[#E4DED2] rounded-[3px]"
              >
                {c.nav.signIn}
              </Link>
              <Link
                to="/auth/sign-up?type=business"
                onClick={() => setMobileOpen(false)}
                className="flex-1 text-center px-4 py-2.5 text-xs font-semibold text-white bg-[#10233F] rounded-[3px]"
              >
                {c.nav.createAccount}
              </Link>
            </div>
          </div>
        )}
      </header>

      <main className="flex-1">{children}</main>

      <footer className="bg-[#10233F] text-slate-300 border-t border-white/10">
        <div className="max-w-[1280px] mx-auto px-6 py-16">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-10 pb-12 border-b border-white/15">
            {/* Column 1: Brand + Language Toggle + Analytics */}
            <div className="lg:col-span-4 space-y-5">
              <NeutralPlatformHeaderMark dark />
              <p className="text-sm text-slate-300 max-w-sm leading-relaxed">
                {c.footer.summary}
              </p>

              <div className="flex flex-wrap items-center gap-4 pt-1">
                <div
                  role="group"
                  aria-label={tr('Footer language selector', 'Sélecteur de langue du pied de page')}
                  className="inline-flex items-center gap-2 text-xs tracking-wide"
                >
                  <button
                    type="button"
                    onClick={() => setLang('en')}
                    aria-pressed={lang === 'en'}
                    className={`px-1 py-0.5 transition-colors ${
                      lang === 'en'
                        ? 'text-white font-semibold underline underline-offset-4 decoration-[#D6B178]'
                        : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    EN
                  </button>
                  <span aria-hidden="true" className="text-white/25">
                    |
                  </span>
                  <button
                    type="button"
                    onClick={() => setLang('fr')}
                    aria-pressed={lang === 'fr'}
                    className={`px-1 py-0.5 transition-colors ${
                      lang === 'fr'
                        ? 'text-white font-semibold underline underline-offset-4 decoration-[#D6B178]'
                        : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    FR
                  </button>
                </div>

                <div className="flex items-center gap-2.5 text-xs text-slate-400">
                  <span>
                    {c.footer.analyticsLabel}{' '}
                    <strong className="text-slate-200 font-medium">
                      {consentState === 'granted'
                        ? c.footer.analyticsGranted
                        : consentState === 'denied'
                        ? c.footer.analyticsDenied
                        : c.footer.analyticsUnset}
                    </strong>
                  </span>
                  <button
                    type="button"
                    onClick={() => handleConsent(consentState === 'granted' ? 'denied' : 'granted')}
                    className="text-[#D6B178] hover:underline"
                  >
                    {consentState === 'granted' ? c.footer.analyticsDisable : c.footer.analyticsEnable}
                  </button>
                </div>
              </div>
            </div>

            {/* Column 2: Solutions & Goals */}
            <div className="lg:col-span-3">
              <h3 className="small-caps-eyebrow text-xs font-semibold text-white">
                {c.footer.colSolutions}
              </h3>
              <ul className="mt-4 space-y-2.5 text-sm">
                {c.footer.linksSolutions.map((l) => (
                  <li key={l.to}>
                    <Link to={l.to} className="text-slate-300 hover:text-white transition-colors">
                      {l.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>

            {/* Column 3: Countries & Institutions */}
            <div className="lg:col-span-3">
              <h3 className="small-caps-eyebrow text-xs font-semibold text-white">
                {c.footer.colCountries}
              </h3>
              <ul className="mt-4 space-y-2.5 text-sm">
                {c.footer.linksCountries.map((l) => (
                  <li key={l.to}>
                    <Link to={l.to} className="text-slate-300 hover:text-white transition-colors">
                      {l.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>

            {/* Column 4: Governance & Legal */}
            <div className="lg:col-span-2">
              <h3 className="small-caps-eyebrow text-xs font-semibold text-white">
                {c.footer.colLegal}
              </h3>
              <ul className="mt-4 space-y-2.5 text-sm">
                {c.footer.linksLegal.map((l) => (
                  <li key={l.to}>
                    <Link to={l.to} className="text-slate-300 hover:text-white transition-colors">
                      {l.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          <div className="pt-8 space-y-4">
            <p className="text-xs text-slate-300/90 leading-relaxed max-w-4xl">
              {c.footer.riskDisclaimer}
            </p>
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-slate-400">
              <span>{c.footer.bottomLeft}</span>
              <span>{c.footer.bottomRight}</span>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
};

const ROUTE_ICON_MAP: Record<RouteIconKey, React.FC<{ className?: string }>> = {
  dashboard: LayoutDashboard,
  fileText: FileText,
  globe: Globe,
  activity: Activity,
  bookOpen: BookOpen,
  landmark: Landmark,
  folderSpreadsheet: FileSpreadsheet,
  messageSquare: MessageSquare,
  shieldCheck: ShieldCheck,
  compass: Compass,
  shieldAlert: ShieldAlert,
  building2: Building2,
  folderKanban: FolderKanban,
  inbox: Inbox,
  sliders: Sliders,
  users: Users,
  handshake: Handshake,
  trendingUp: TrendingUp,
  calculator: Calculator,
  lineChart: LineChart,
  pieChart: PieChart,
  settings: Settings,
};

interface NavItem {
  id: string;
  to: string;
  label: string;
  icon: React.FC<{ className?: string }>;
  end?: boolean;
}

interface NavSection {
  key: string;
  title: string;
  items: NavItem[];
}

export type ResolvedPortalType = 'business' | 'lender' | 'investor' | 'admin' | 'partner';

export function resolvePortalType(
  workspace?: { actor?: { role?: string; accountType?: string } } | null
): ResolvedPortalType {
  if (workspace?.actor?.role === 'operations_admin') return 'admin';
  const accountType = workspace?.actor?.accountType;
  if (
    accountType === 'business' ||
    accountType === 'lender' ||
    accountType === 'investor' ||
    accountType === 'partner'
  ) {
    return accountType;
  }
  return 'business';
}

export const PortalLayout: React.FC<{
  portalType: 'business' | 'lender' | 'investor' | 'admin' | 'partner' | 'shared';
  children: React.ReactNode;
}> = ({ portalType, children }) => {
  const { lang, setLang, tr } = useLanguage();
  const p = PORTAL_CHROME_COPY[lang];
  const { workspace, session, switchSession, signOut, activeOrg, activeUser, loading, error, refreshWorkspace } =
    useWorkspace();
  const { openGuide, registerFullMenuHandler } = useGuide();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [menuHighlighted, setMenuHighlighted] = useState(false);
  const [switcherOpen, setSwitcherOpen] = useState(false);
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const navRef = useRef<HTMLElement | null>(null);
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams] = useSearchParams();

  const resolvedPortal: ResolvedPortalType =
    portalType === 'shared' ? resolvePortalType(workspace) : portalType;

  const isCuratorUser =
    resolvedPortal === 'admin' || Boolean(activeUser?.canCurateGuarantees);

  const supportsGuide =
    resolvedPortal === 'business' ||
    resolvedPortal === 'lender' ||
    resolvedPortal === 'partner' ||
    resolvedPortal === 'investor';

  useEffect(() => {
    return registerFullMenuHandler(() => {
      if (window.innerWidth < 1024) {
        setSidebarOpen(true);
      } else {
        setSidebarCollapsed(false);
      }
      setMenuHighlighted(true);
      window.setTimeout(() => {
        navRef.current?.focus();
      }, 60);
      window.setTimeout(() => {
        setMenuHighlighted(false);
      }, 1800);
    });
  }, [registerFullMenuHandler]);

  const sections: NavSection[] = getSidebarSectionsForRole(resolvedPortal, {
    isCurator: isCuratorUser,
  }).map((group) => ({
    key: group.sectionKey,
    title: lang === 'fr' ? group.title_fr : group.title_en,
    items: group.items.map((entry) => ({
      id: entry.id,
      to: buildRouteUrl(entry),
      label: lang === 'fr' ? entry.label_fr : entry.label_en,
      icon: ROUTE_ICON_MAP[entry.iconKey] ?? FileText,
      end: entry.endMatch,
    })),
  }));

  const mainSections = sections.filter((s) => s.key !== 'sidebar_footer');
  const footerSections = sections.filter((s) => s.key === 'sidebar_footer');

  const isNavItemActive = (item: NavItem) => {
    const [itemPath, itemQuery] = item.to.split('?');
    const currentSp = new URLSearchParams(location.search);
    if (itemQuery) {
      if (location.pathname !== itemPath) return false;
      const targetSp = new URLSearchParams(itemQuery);
      for (const [k, v] of targetSp.entries()) {
        if (currentSp.get(k) !== v) return false;
      }
      return true;
    }
    if (item.end) {
      return location.pathname === itemPath;
    }
    if (itemPath === '/business/financing-requests' && currentSp.get('wizard') === 'open') {
      return false;
    }
    if (itemPath === '/business/diagnostic' && currentSp.get('step') === 'bilan') {
      return false;
    }
    if (itemPath === '/growth' && currentSp.get('intent') === 'due-diligence') {
      return false;
    }
    if (itemPath === '/documents' && currentSp.get('status') === 'awaiting_review') {
      return false;
    }
    if (itemPath === '/admin/methodology' && item.id === 'admin_methodology_docs') {
      const currentTab = currentSp.get('tab');
      return location.pathname === itemPath && (currentTab === 'products' || currentTab === 'documents');
    }
    if (itemPath === '/admin/methodology' && ['products', 'documents'].includes(currentSp.get('tab') || '')) {
      return false;
    }
    return location.pathname === itemPath || location.pathname.startsWith(`${itemPath}/`);
  };

  const fromGuideFlag = searchParams.get('fromGuide') === '1';
  const guideChoiceId = searchParams.get('guideChoice') || undefined;
  const fromGuideChoiceLabel = fromGuideFlag ? resolveFirstChoiceLabel(guideChoiceId, lang) : undefined;

  const unreadCount = workspace?.notifications.filter((n) => !n.read).length ?? 0;

  const handleGlobalSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const q = searchQuery.trim();
    if (!q) return;
    if (resolvedPortal === 'business') {
      navigate(`/business/financing-requests?q=${encodeURIComponent(q)}`);
    } else if (resolvedPortal === 'investor') {
      navigate(`/investor/opportunities?q=${encodeURIComponent(q)}`);
    } else {
      navigate(`/lender/applications?q=${encodeURIComponent(q)}`);
    }
  };

  const handleSelectPreset = async (preset: (typeof DEMO_PRESET_SESSIONS)[number]) => {
    try {
      const res = await fetch('/api/auth/demo-session', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId: preset.userId, orgId: preset.orgId, role: preset.role }),
      });
      const json = (await res.json().catch(() => ({}))) as { token?: string };
      switchSession({ userId: preset.userId, orgId: preset.orgId, role: preset.role, token: json.token });
    } catch {
      switchSession({ userId: preset.userId, orgId: preset.orgId, role: preset.role });
    }
    setSwitcherOpen(false);
    if (preset.accountType === 'business') navigate('/business/dashboard');
    else if (preset.accountType === 'partner') navigate('/partner/dashboard');
    else if (preset.accountType === 'investor') navigate('/investor/dashboard');
    else if (preset.accountType === 'admin') navigate('/admin/dashboard');
    else navigate('/lender/dashboard');
  };

  const breadcrumbs = location.pathname
    .split('/')
    .filter(Boolean)
    .map((seg) => translateBreadcrumbSegment(seg, lang));

  const handleSignOut = async () => {
    await signOut();
    navigate('/auth/sign-in');
  };

  const institutionLabel = activeOrg?.institutionType
    ? lang === 'fr'
      ? INSTITUTION_TYPE_LABELS_FR[activeOrg.institutionType] ?? INSTITUTION_TYPE_LABELS[activeOrg.institutionType]
      : INSTITUTION_TYPE_LABELS[activeOrg.institutionType]
    : p.portals.lenderDefault;

  const sidebarContent = (collapsed: boolean) => (
    <div className="flex flex-col h-full bg-[#10233F] text-slate-200">
      <div className="h-16 px-3.5 flex items-center justify-between gap-2 border-b border-white/10">
        {!collapsed && (
          <Link to="/" className="focus-visible:outline-2 focus-visible:outline-white rounded min-w-0">
            <NeutralPlatformHeaderMark dark compact />
          </Link>
        )}
        <button
          type="button"
          className="hidden lg:inline-flex shrink-0 p-1.5 text-slate-300 hover:text-white rounded hover:bg-white/10"
          onClick={() => setSidebarCollapsed((c) => !c)}
          aria-label={collapsed ? p.expandSidebar : p.collapseSidebar}
        >
          {collapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
        </button>
        <button
          type="button"
          className="lg:hidden p-1.5 text-slate-300 hover:text-white"
          onClick={() => setSidebarOpen(false)}
          aria-label={p.closeSidebar}
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      {!collapsed && (
        <div className="px-5 py-4 border-b border-white/10">
          <div className="text-[11px] text-slate-400">{p.activeWorkspace}</div>
          <div className="mt-1 text-sm font-semibold text-white truncate">
            {activeOrg?.name ?? p.loadingOrg}
          </div>
          <div className="mt-0.5 text-xs text-[#B89555] truncate">
            {resolvedPortal === 'business'
              ? p.portals.business
              : resolvedPortal === 'partner'
              ? p.portals.partner
              : resolvedPortal === 'investor'
              ? p.portals.investor
              : resolvedPortal === 'admin'
              ? p.portals.admin
              : institutionLabel}{' '}
            · {translateRoleLabel(session?.role ?? workspace?.actor.role ?? 'guest', lang)}
          </div>
        </div>
      )}

      <nav
        ref={navRef}
        tabIndex={-1}
        className={`flex-1 overflow-y-auto px-3 py-4 space-y-5 outline-none transition-shadow ${
          menuHighlighted ? 'ring-2 ring-inset ring-[#B89555] bg-[#142C4B]' : ''
        }`}
        aria-label={tr('Workspace navigation', 'Navigation de l’espace de travail')}
      >
        {mainSections.map((section) => (
          <div key={section.key}>
            {!collapsed && (
              <div className="px-3 mb-1.5 text-[11px] font-semibold tracking-wide text-slate-400">
                {section.title}
              </div>
            )}
            <ul className="space-y-0.5">
              {section.items.map((item) => {
                const Icon = item.icon;
                const active = isNavItemActive(item);
                return (
                  <li key={item.id}>
                    <Link
                      to={item.to}
                      title={item.label}
                      onClick={() => setSidebarOpen(false)}
                      className={`flex items-center ${collapsed ? 'justify-center px-2' : 'gap-2.5 px-3'} py-1.5 rounded-lg text-[13px] whitespace-nowrap transition-colors ${
                        active
                          ? 'bg-white/15 text-white font-medium'
                          : 'text-slate-300 hover:bg-white/5 hover:text-white'
                      }`}
                    >
                      <Icon className="w-4 h-4 shrink-0" />
                      {!collapsed && <span className="truncate">{item.label}</span>}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </nav>

      {footerSections.length > 0 && (
        <div className="px-3 py-2.5 border-t border-white/10 space-y-0.5">
          {footerSections.map((section) =>
            section.items.map((item) => {
              const Icon = item.icon;
              const active = isNavItemActive(item);
              return (
                <Link
                  key={item.id}
                  to={item.to}
                  title={item.label}
                  onClick={() => setSidebarOpen(false)}
                  className={`flex items-center ${collapsed ? 'justify-center px-2' : 'gap-2.5 px-3'} py-1.5 rounded-lg text-xs whitespace-nowrap transition-colors ${
                    active
                      ? 'bg-white/15 text-white font-medium'
                      : 'text-slate-300 hover:bg-white/5 hover:text-white'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5 shrink-0" />
                  {!collapsed && <span className="truncate">{item.label}</span>}
                </Link>
              );
            })
          )}
        </div>
      )}

      {!collapsed && (
        <div className="p-4 border-t border-white/10 text-xs text-slate-400 space-y-2">
          <div className="truncate">
            {p.signedInAs} <span className="text-slate-200 font-medium">{activeUser?.fullName ?? p.demoUser}</span>
          </div>
          <div className="flex items-center justify-between gap-2">
            <Link to="/" className="text-slate-300 hover:text-white underline-offset-2 hover:underline">
              {p.homepage}
            </Link>
            <button
              type="button"
              onClick={handleSignOut}
              className="inline-flex items-center gap-1 text-slate-300 hover:text-white underline-offset-2 hover:underline"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>{p.signOut}</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );

  return (
    <div className="min-h-screen flex bg-[#F6F8FB] text-[#0F172A]">
      {/* Desktop persistent collapsible sidebar */}
      <aside
        className={`hidden lg:block shrink-0 border-r border-slate-200 sticky top-0 h-screen transition-all duration-200 ${
          sidebarCollapsed ? 'w-[72px]' : 'w-[264px]'
        }`}
      >
        {sidebarContent(sidebarCollapsed)}
      </aside>

      {/* Mobile drawer */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-40 lg:hidden flex">
          <div className="w-[272px] h-full shadow-2xl">{sidebarContent(false)}</div>
          <div className="flex-1 bg-slate-950/50" onClick={() => setSidebarOpen(false)} />
        </div>
      )}

      <div className="flex-1 min-w-0 flex flex-col">
        {/* Top bar with Utility Links + Profile Menu */}
        <header className="sticky top-0 z-20 h-16 bg-white border-b border-slate-200 px-4 sm:px-6 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0 flex-1">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden p-2 rounded-lg text-slate-700 hover:bg-slate-100"
              aria-label={p.openWorkspaceNav}
            >
              <Menu className="w-5 h-5" />
            </button>

            <div className="hidden xl:flex items-center gap-1.5 text-xs text-slate-500 mr-2 shrink-0">
              <span>{p.workspaceBreadcrumb}</span>
              {breadcrumbs.map((b, i) => (
                <React.Fragment key={i}>
                  <span>/</span>
                  <span className={i === breadcrumbs.length - 1 ? 'font-medium text-[#10233F]' : ''}>{b}</span>
                </React.Fragment>
              ))}
            </div>

            <form onSubmit={handleGlobalSearch} className="relative max-w-sm w-full hidden sm:block">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                id="workspace-global-search"
                name="q"
                type="search"
                aria-label={p.searchPlaceholder}
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={p.searchPlaceholder}
                className="w-full pl-9 pr-3 py-1.5 text-sm bg-[#F6F8FB] border border-slate-200 rounded-lg focus:outline-none focus:border-[#10233F] focus:bg-white"
              />
            </form>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2.5 shrink-0">
            {/* Crisp EN | FR Switcher */}
            <div
              role="group"
              aria-label={tr('Language', 'Langue')}
              className="inline-flex items-center gap-1 text-xs px-1 sm:px-1.5"
            >
              <button
                type="button"
                onClick={() => setLang('en')}
                aria-pressed={lang === 'en'}
                className={`px-1 py-0.5 transition-colors ${
                  lang === 'en'
                    ? 'text-[#10233F] font-semibold underline underline-offset-4 decoration-[#A07F4F]'
                    : 'text-slate-500 hover:text-[#10233F]'
                }`}
              >
                EN
              </button>
              <span aria-hidden="true" className="text-slate-300">
                |
              </span>
              <button
                type="button"
                onClick={() => setLang('fr')}
                aria-pressed={lang === 'fr'}
                className={`px-1 py-0.5 transition-colors ${
                  lang === 'fr'
                    ? 'text-[#10233F] font-semibold underline underline-offset-4 decoration-[#A07F4F]'
                    : 'text-slate-500 hover:text-[#10233F]'
                }`}
              >
                FR
              </button>
            </div>

            {/* Persistent Header Guide Me Button */}
            {supportsGuide && (
              <button
                type="button"
                onClick={() => openGuide(resolvedPortal as GuideRole)}
                aria-label={p.guideMe}
                title={p.guideMe}
                className="inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-lg text-xs font-semibold text-white bg-[#10233F] hover:bg-[#183256] transition-colors whitespace-nowrap"
              >
                <Compass className="w-3.5 h-3.5 text-[#D6B178]" />
                <span className="hidden sm:inline">{p.guideMe}</span>
              </button>
            )}

            {/* Top Bar Quick Utilities */}
            <NavLink
              to="/documents"
              className={({ isActive }) =>
                `hidden md:inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap ${
                  isActive
                    ? 'bg-[#10233F] text-white'
                    : 'text-slate-700 hover:text-[#10233F] hover:bg-slate-100'
                }`
              }
            >
              <FileSpreadsheet className="w-3.5 h-3.5" />
              <span>{p.documentCentre}</span>
            </NavLink>

            <Link
              to="/messages"
              className="hidden sm:inline-flex p-2 rounded-lg text-slate-600 hover:text-[#10233F] hover:bg-slate-100 transition-colors"
              aria-label={p.messages}
              title={p.messages}
            >
              <MessageSquare className="w-4 h-4" />
            </Link>

            <Link
              to="/notifications"
              className="relative p-2 rounded-lg text-slate-600 hover:text-[#10233F] hover:bg-slate-100 transition-colors"
              aria-label={p.notifications}
              title={p.notifications}
            >
              <Bell className="w-4 h-4" />
              {unreadCount > 0 && (
                <span className="absolute -top-0.5 -right-0.5 text-[10px] font-mono font-semibold bg-[#B89555] text-white px-1 rounded">
                  {unreadCount}
                </span>
              )}
            </Link>

            {/* Account & Utility Dropdown */}
            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  setProfileMenuOpen((pOpen) => !pOpen);
                  setSwitcherOpen(false);
                }}
                aria-expanded={profileMenuOpen}
                aria-label={activeUser?.fullName ?? p.account}
                className="inline-flex items-center gap-1.5 px-2 sm:px-2.5 py-1.5 text-xs font-medium text-[#10233F] border border-slate-200 rounded-lg hover:bg-slate-50 whitespace-nowrap"
              >
                <UserCircle className="w-4 h-4 text-[#10233F]" />
                <span className="hidden sm:inline max-w-[110px] truncate">
                  {activeUser?.fullName ?? p.account}
                </span>
                <ChevronDown className="w-3.5 h-3.5 text-slate-500" />
              </button>

              {profileMenuOpen && (
                <div className="absolute right-0 mt-2 w-60 bg-white border border-slate-200 rounded-xl shadow-xl py-2 z-40 text-xs">
                  <div className="px-4 py-2 border-b border-slate-100">
                    <div className="font-semibold text-[#10233F] truncate">{activeUser?.fullName ?? p.demoUser}</div>
                    <div className="text-[11px] text-slate-500 truncate">{activeOrg?.name ?? ''}</div>
                  </div>

                  {resolvedPortal === 'business' && (
                    <Link
                      to="/business/profile"
                      onClick={() => setProfileMenuOpen(false)}
                      className="flex items-center gap-2.5 px-4 py-2 text-slate-700 hover:bg-[#F6F8FB] hover:text-[#10233F]"
                    >
                      <Building2 className="w-3.5 h-3.5" />
                      <span>{p.companyProfile}</span>
                    </Link>
                  )}

                  <Link
                    to="/documents"
                    onClick={() => setProfileMenuOpen(false)}
                    className="flex items-center gap-2.5 px-4 py-2 text-slate-700 hover:bg-[#F6F8FB] hover:text-[#10233F]"
                  >
                    <FileSpreadsheet className="w-3.5 h-3.5" />
                    <span>{p.documentCentre}</span>
                  </Link>

                  <Link
                    to="/messages"
                    onClick={() => setProfileMenuOpen(false)}
                    className="flex items-center gap-2.5 px-4 py-2 text-slate-700 hover:bg-[#F6F8FB] hover:text-[#10233F]"
                  >
                    <MessageSquare className="w-3.5 h-3.5" />
                    <span>{p.messages}</span>
                  </Link>

                  <Link
                    to="/notifications"
                    onClick={() => setProfileMenuOpen(false)}
                    className="flex items-center justify-between px-4 py-2 text-slate-700 hover:bg-[#F6F8FB] hover:text-[#10233F]"
                  >
                    <span className="flex items-center gap-2.5">
                      <Bell className="w-3.5 h-3.5" />
                      <span>{p.notifications}</span>
                    </span>
                    {unreadCount > 0 && (
                      <span className="font-mono font-semibold text-[#B89555]">{unreadCount}</span>
                    )}
                  </Link>

                  <Link
                    to="/audit-log"
                    onClick={() => setProfileMenuOpen(false)}
                    className="flex items-center gap-2.5 px-4 py-2 text-slate-700 hover:bg-[#F6F8FB] hover:text-[#10233F]"
                  >
                    <History className="w-3.5 h-3.5" />
                    <span>{p.auditLog}</span>
                  </Link>

                  <Link
                    to="/settings"
                    onClick={() => setProfileMenuOpen(false)}
                    className="flex items-center gap-2.5 px-4 py-2 text-slate-700 hover:bg-[#F6F8FB] hover:text-[#10233F]"
                  >
                    <Settings className="w-3.5 h-3.5" />
                    <span>{p.settings}</span>
                  </Link>

                  <div className="mt-1 pt-1 border-t border-slate-100">
                    <button
                      type="button"
                      onClick={() => {
                        setProfileMenuOpen(false);
                        handleSignOut();
                      }}
                      className="w-full flex items-center gap-2.5 px-4 py-2 text-left text-rose-700 hover:bg-rose-50"
                    >
                      <LogOut className="w-3.5 h-3.5" />
                      <span>{p.signOut}</span>
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* Development Mode Role Switcher */}
            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  setSwitcherOpen((prev) => !prev);
                  setProfileMenuOpen(false);
                }}
                aria-label={`${p.roleLabel} ${translateRoleLabel(session?.role ?? 'guest', lang)}`}
                className="flex items-center gap-1.5 px-2 sm:px-2.5 py-1.5 text-xs font-medium text-[#10233F] bg-[#F6F8FB] border border-slate-200 rounded-lg hover:bg-slate-100 transition-colors whitespace-nowrap"
              >
                <Users className="w-3.5 h-3.5 text-[#B89555]" />
                <span className="hidden xl:inline">{p.roleLabel}</span>
                <span className="hidden sm:inline font-semibold max-w-[110px] truncate">
                  {translateRoleLabel(session?.role ?? 'guest', lang)}
                </span>
                <ChevronDown className="w-3.5 h-3.5" />
              </button>

              {switcherOpen && (
                <div className="absolute right-0 mt-2 w-80 sm:w-96 bg-white border border-slate-200 rounded-xl shadow-xl p-3 z-40">
                  <div className="px-2 pb-2 border-b border-slate-100">
                    <div className="text-xs font-semibold text-[#10233F]">{p.roleSwitcherTitle}</div>
                    <p className="mt-1 text-[11px] text-slate-500 leading-snug">
                      {p.roleSwitcherNote}
                    </p>
                  </div>
                  <div className="mt-2 max-h-80 overflow-y-auto space-y-1">
                    {DEMO_PRESET_SESSIONS.map((preset) => {
                      const isCurrent =
                        preset.userId === session?.userId &&
                        preset.orgId === session?.orgId &&
                        preset.role === session?.role;
                      return (
                        <button
                          key={`${preset.orgId}-${preset.role}`}
                          type="button"
                          onClick={() => handleSelectPreset(preset)}
                          className={`w-full text-left px-3 py-2 rounded-lg text-xs transition-colors ${
                            isCurrent
                              ? 'bg-[#10233F] text-white'
                              : 'hover:bg-slate-50 text-slate-800'
                          }`}
                        >
                          <div className="font-medium">{preset.label}</div>
                          <div className={`mt-0.5 text-[11px] ${isCurrent ? 'text-slate-300' : 'text-slate-500'}`}>
                            {preset.description}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-[1440px] w-full mx-auto">
          {fromGuideFlag && supportsGuide && (
            <div className="mb-5 px-4 py-2.5 bg-white border border-[#E4DED2] rounded-xl flex flex-wrap items-center justify-between gap-3 text-xs">
              <div className="flex items-center gap-2 min-w-0">
                <Compass className="w-3.5 h-3.5 text-[#9C7A3E] shrink-0" />
                <span className="font-medium text-slate-600">{p.fromGuidePrefix}</span>
                <span className="font-semibold text-[#10233F] truncate">
                  {fromGuideChoiceLabel ||
                    (lang === 'fr' ? 'Parcours guidé' : 'Guided selection')}
                </span>
              </div>
              <button
                type="button"
                onClick={() => openGuide(resolvedPortal as GuideRole, { atSummary: true })}
                className="inline-flex items-center gap-1.5 font-semibold text-[#10233F] hover:text-[#9C7A3E] transition-colors shrink-0"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>{p.backToGuide}</span>
              </button>
            </div>
          )}

          {supportsGuide && <FirstLoginWelcomeModal portalRole={resolvedPortal as GuideRole} />}
          {error ? (
            <div className="bg-white border border-red-200 rounded-xl p-6 text-sm text-red-800">
              <div className="font-semibold">{p.loadErrorTitle}</div>
              <p className="mt-1">{error}</p>
              <div className="mt-4 flex gap-3">
                <button
                  type="button"
                  onClick={refreshWorkspace}
                  className="px-4 py-2 text-xs font-medium text-white bg-[#10233F] rounded-lg"
                >
                  {p.retry}
                </button>
                <Link to="/auth/sign-in" className="px-4 py-2 text-xs font-medium text-[#10233F] border border-slate-300 rounded-lg">
                  {p.signInAgain}
                </Link>
              </div>
            </div>
          ) : loading && !workspace ? (
            <div className="space-y-4 animate-pulse">
              <div className="h-8 w-64 bg-slate-200 rounded" />
              <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                {[1, 2, 3, 4].map((n) => (
                  <div key={n} className="h-24 bg-white border border-slate-200 rounded-xl" />
                ))}
              </div>
              <div className="h-72 bg-white border border-slate-200 rounded-xl" />
            </div>
          ) : (
            children
          )}
        </main>
      </div>
    </div>
  );
};
