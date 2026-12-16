import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Building2, Landmark, Shield, ShieldCheck } from 'lucide-react';
import { PublicLayout } from '../../components/LayoutShell.tsx';
import { useLanguage } from '../../context/LanguageContext.tsx';

const COPY = {
  en: {
    kicker: 'For Participating Financial Institutions',
    title: 'One institutional portal for banks, guarantee funds, and insurers.',
    subtitle:
      'Review standardized borrower dossiers under strict organization isolation, configure institution-specific document and credit rules, and participate with explicit borrower consent.',
    primaryCta: 'Onboard an institution',
    secondaryCta: 'Explore demo portals',
    pillarsHeading: 'Institutional tracks supported on the platform',
    pillars: [
      {
        num: '01',
        title: 'Commercial, Development & Specialized Banks',
        icon: Landmark,
        desc: 'Screen anonymized financing teasers, request consent-gated dossier access, isolate bank-by-bank underwriting reviews, and compare collateral and guarantee readiness.',
        points: [
          'Strict per-bank review isolation (status, officer, committee notes, and offers stay private to each institution)',
          'Deterministic multi-year Balance Sheet, EBITDA, Working Capital Requirement (WCR), and CFADS DSCR calculation checks',
          'Document Intelligence extraction review with cell/page lineage and mandatory analyst verification',
        ],
        cta: 'Create bank / lender account',
        to: '/auth/sign-up?type=lender',
      },
      {
        num: '02',
        title: 'Public & Mutual Guarantee Funds & ECAs',
        icon: Shield,
        desc: 'Publish verified programme parameters, clarify canton or regional routing, and receive structured guarantee checklists alongside commercial bank co-financing dossiers.',
        points: [
          'Clear separation between loan guarantees, bank performance bonds, and borrower-owned collateral',
          'Explicit verification timestamps and "Requires confirmation" safeguards against unverified terms',
          'Counter-guarantee and co-lending coordination workflow across 12 priority jurisdictions',
        ],
        cta: 'View guarantee explorer',
        to: '/guarantees',
      },
      {
        num: '03',
        title: 'Trade Credit & Commercial Insurers',
        icon: ShieldCheck,
        desc: 'Present domestic and export credit insurance instruments to SMEs at the point of need without automated quote simulation or unverified pricing.',
        points: [
          'Clear buyer-location and export routing to direct SME inquiries accurately',
          'Directory records citing official product pages and explicit confirmation rules',
          'Strict distinction between B2B receivable insurance and commercial liability policies',
        ],
        cta: 'Open provider directory',
        to: '/providers',
      },
      {
        num: '04',
        title: 'Private Credit, Equity & Capital Partners',
        icon: Building2,
        desc: 'Discover structured investment opportunities across debt, convertible, revenue-based, and growth equity mandates with separate non-binding interest tracking.',
        points: [
          'Mandate alignment by sector, ticket range, jurisdiction, and explicit ISO 4217 currency',
          'Consent-governed access grants with expiry timestamps and borrower audit transparency',
          'Clean structural boundary between non-binding expressions of interest and commitments',
        ],
        cta: 'Create investor account',
        to: '/auth/sign-up?type=investor',
      },
    ],
    governanceTitle: 'Institutional Isolation & Audit Architecture',
    governanceBody:
      'Every dossier review is governed by borrower access grants and organization-level access control. Internal bank credit notes, heuristic scores, collateral haircuts, and committee decisions are never visible to competing institutions or external advisors.',
    governanceNotice:
      'Prototype notice: Sample bank profiles and institutional workflows shown in the demo environment use fictional demonstration organizations. Live onboarding requires institutional verification.',
    linkSecurity: 'Read security & consent model',
  },
  fr: {
    kicker: 'Espace Établissements Financiers & Assureurs',
    title: 'Un portail institutionnel unifié pour les banques, fonds de garantie et assureurs.',
    subtitle:
      'Analysez des dossiers d’entreprises normalisés avec cloisonnement strict par établissement, configurez vos règles documentaires et intervenez uniquement sur consentement explicite.',
    primaryCta: 'Inscrire un établissement',
    secondaryCta: 'Découvrir les portails démo',
    pillarsHeading: 'Établissements et acteurs pris en charge sur la plateforme',
    pillars: [
      {
        num: '01',
        title: 'Banques commerciales, de développement et spécialisées',
        icon: Landmark,
        desc: 'Consultez des fiches anonymisées, demandez l’accès aux dossiers sur consentement, cloisonnez vos revues de crédit et évaluez sûretés et garanties.',
        points: [
          'Cloisonnement strict par banque : statuts, analystes, notes de comité et offres restent privés',
          'Calculs déterministes pluriannuels : bilan, EBITDA, BFR et ratio DSCR sur CFADS',
          'Vérification analytique obligatoire des extractions documentaires avec traçabilité ligne par ligne',
        ],
        cta: 'Créer un compte banque / prêteur',
        to: '/auth/sign-up?type=lender',
      },
      {
        num: '02',
        title: 'Fonds de garantie publics, mutuelles et agences export',
        icon: Shield,
        desc: 'Présentez vos dispositifs vérifiés, précisez le routage cantonal ou régional et recevez des dossiers préparés en coordination avec les banques partenaires.',
        points: [
          'Distinction stricte entre garantie de crédit, caution de marché et sûreté réelle de l’entreprise',
          'Horodatage des vérifications et mention explicite « À confirmer » en l’absence de confirmation',
          'Coordination co-financement et contre-garantie sur les 12 pays prioritaires',
        ],
        cta: 'Explorer les garanties',
        to: '/guarantees',
      },
      {
        num: '03',
        title: 'Assureurs-crédit et assureurs professionnels',
        icon: ShieldCheck,
        desc: 'Présentez vos solutions de couverture des factures domestiques et export aux PME sans tarification simulée ni promesse automatique.',
        points: [
          'Orientation précise selon la localisation de l’acheteur et le besoin de couverture export',
          'Fiches s’appuyant uniquement sur les pages officielles et conditions confirmées par le fournisseur',
          'Séparation claire entre assurance-crédit clients et assurances de responsabilité professionnelle',
        ],
        cta: 'Voir le répertoire fournisseurs',
        to: '/providers',
      },
      {
        num: '04',
        title: 'Fonds de dette privée et investisseurs en capital',
        icon: Building2,
        desc: 'Identifiez des dossiers alignés avec votre mandat (dette, obligations convertibles, financement sur revenus, capital-développement) avec suivi distinct des marques d’intérêt.',
        points: [
          'Filtrage par secteur, taille de ticket, juridiction et devise ISO 4217 explicite',
          'Accès aux données subordonné à l’autorisation temporaire et révocable du dirigeant',
          'Séparation nette entre manifestation d’intérêt indicative et engagement ferme',
        ],
        cta: 'Créer un compte investisseur',
        to: '/auth/sign-up?type=investor',
      },
    ],
    governanceTitle: 'Architecture de cloisonnement et d’audit',
    governanceBody:
      'Chaque revue de dossier repose sur des autorisations d’accès accordées par l’entreprise. Les notes internes, évaluations de risque, décotes sur actifs et décisions de comité d’une banque ne sont jamais visibles par les autres établissements.',
    governanceNotice:
      'Mention prototype : les banques et dossiers présentés dans l’environnement de démonstration sont fictifs. Toute mise en production requiert une vérification institutionnelle.',
    linkSecurity: 'Consulter l’architecture de sécurité',
  },
} as const;

export const InstitutionsPage: React.FC = () => {
  const { lang } = useLanguage();
  const c = COPY[lang];

  return (
    <PublicLayout>
      <section className="bg-[#FAF8F3] border-b border-[#E4DED2]">
        <div className="max-w-[1200px] mx-auto px-6 py-14 lg:py-16 grid grid-cols-1 lg:grid-cols-12 gap-10 items-end">
          <div className="lg:col-span-8 space-y-4">
            <div className="text-xs font-medium uppercase tracking-[0.12em] text-[#A07F4F]">{c.kicker}</div>
            <h1 className="font-display text-3xl sm:text-4xl lg:text-[44px] font-semibold text-[#10233F] leading-[1.12] tracking-tight">
              {c.title}
            </h1>
            <p className="text-sm sm:text-base text-[#1F2933]/85 leading-relaxed max-w-2xl">{c.subtitle}</p>
          </div>
          <div className="lg:col-span-4 flex flex-wrap lg:justify-end gap-3">
            <Link
              to="/auth/sign-up?type=lender"
              className="inline-flex items-center gap-2 px-5 py-2.5 text-xs font-semibold text-white bg-[#10233F] rounded-[3px] hover:bg-[#142C4B] transition-colors"
            >
              <span>{c.primaryCta}</span>
              <ArrowRight className="w-3.5 h-3.5 text-[#A07F4F]" />
            </Link>
            <Link
              to="/auth/sign-in"
              className="inline-flex items-center gap-2 px-5 py-2.5 text-xs font-semibold text-[#10233F] border border-[#E4DED2] bg-white rounded-[3px] hover:border-[#10233F] transition-colors"
            >
              {c.secondaryCta}
            </Link>
          </div>
        </div>
      </section>

      <section className="bg-[#FAF8F3] border-b border-[#E4DED2]">
        <div className="max-w-[1200px] mx-auto px-6 py-14 space-y-8">
          <h2 className="font-display text-2xl font-semibold text-[#10233F]">{c.pillarsHeading}</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 border-t border-l border-[#E4DED2]">
            {c.pillars.map((pillar) => {
              const Icon = pillar.icon;
              return (
                <div
                  key={pillar.num}
                  className="bg-white/70 border-r border-b border-[#E4DED2] p-7 flex flex-col justify-between gap-6"
                >
                  <div className="space-y-4">
                    <div className="flex items-center justify-between">
                      <span className="font-mono text-xs font-medium text-[#A07F4F]">{pillar.num}</span>
                      <Icon className="w-4 h-4 text-[#10233F]" />
                    </div>
                    <h3 className="font-display text-xl font-semibold text-[#10233F] leading-snug">
                      {pillar.title}
                    </h3>
                    <p className="text-xs sm:text-sm text-[#1F2933]/80 leading-relaxed">{pillar.desc}</p>
                    <ul className="space-y-2 pt-3 border-t border-[#E4DED2] text-xs text-[#1F2933]/85">
                      {pillar.points.map((pt) => (
                        <li key={pt} className="leading-relaxed">
                          — {pt}
                        </li>
                      ))}
                    </ul>
                  </div>
                  <Link
                    to={pillar.to}
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#10233F] hover:text-[#A07F4F] transition-colors"
                  >
                    <span>{pillar.cta}</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      <section className="bg-white border-b border-[#E4DED2]">
        <div className="max-w-[1200px] mx-auto px-6 py-12 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-7 space-y-3">
            <h2 className="font-display text-xl font-semibold text-[#10233F]">{c.governanceTitle}</h2>
            <p className="text-xs sm:text-sm text-[#1F2933]/80 leading-relaxed">{c.governanceBody}</p>
            <Link to="/security" className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#10233F] underline underline-offset-4">
              <span>{c.linkSecurity}</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
          <div className="lg:col-span-5 border border-[#E4DED2] bg-[#FAF8F3] p-5 rounded-[3px] text-xs text-[#1F2933]/80 leading-relaxed">
            {c.governanceNotice}
          </div>
        </div>
      </section>
    </PublicLayout>
  );
};
