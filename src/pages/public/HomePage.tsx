import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, BookOpen, Compass, Landmark, ShieldCheck } from 'lucide-react';
import { PublicLayout } from '../../components/LayoutShell.tsx';
import { EditorialPhoto } from '../../components/home/EditorialMedia.tsx';
import { InternationalNetworkMap } from '../../components/home/InternationalNetworkMap.tsx';
import { useLanguage } from '../../context/LanguageContext.tsx';
import { HOME_IMAGES } from '../../data/homeImages.ts';

const HOME_COPY = {
  en: {
    hero: {
      eyebrow: 'INTERNATIONAL BUSINESS FINANCING & ADVISORY',
      headline: 'Your Business. Your Financing. Your Next Opportunity.',
      subtitle:
        'Access financing opportunities, receive expert guidance and connect with financial institutions to support your business growth.',
      primaryCta: 'Get Financing Support',
      secondaryCta: 'Explore Financing Marketplace',
    },
    mainServices: {
      eyebrow: 'CORE SERVICES',
      heading: 'How Can We Help Your Business?',
      intro:
        'Choose structured guidance through Financing Advisory to prepare your dossier step by step, or access the Financing Marketplace directly when your financing need is already defined.',
      advisory: {
        roleLabel: 'Guided advisory support for companies seeking financing',
        title: 'Financing Advisory',
        description:
          'Personalized support to assess your financing needs, understand your financial capacity, identify suitable financing solutions and prepare your financing application with confidence.',
        cta: 'Get Financing Support',
        highlights: [
          'Structured financing needs questionnaire & preliminary assessment',
          'Repayment capacity framing & document preparation checklist',
          'Guidance across loans, leasing, factoring, export & investment',
        ],
      },
      marketplace: {
        roleLabel: 'Platform connecting companies and financial institutions',
        title: 'Financing Marketplace',
        description:
          'Connect with participating banks, leasing companies, factoring providers and financial institutions to submit financing requests and compare available options.',
        cta: 'Explore the Marketplace',
        highlights: [
          'Browse structured financing mechanisms & institutional directories',
          'Prepare and submit controlled financing requests to selected institutions',
          'Track institutional review requests, questions & offers in one workspace',
        ],
      },
    },
    howItWorks: {
      eyebrow: 'STRUCTURED JOURNEY',
      heading: 'How It Works',
      intro:
        'Follow a clear progression from initial financial understanding to institutional submission. Depending on your readiness, you may start with guided Financing Advisory support or submit directly through the Financing Marketplace.',
      pathChoiceTitle: 'Two complementary routes on one shared workflow',
      pathChoiceAdvisory:
        'Choose Financing Advisory if you want help structuring your need, testing repayment headroom, and assembling supporting documents before approaching institutions.',
      pathChoiceMarketplace:
        'Choose Financing Marketplace directly if your accounts, amount, and preferred mechanism are ready for institutional review.',
      steps: [
        {
          num: '01',
          title: 'Tell us about your business',
          description:
            'Share your company profile, country, sector, size, and existing financial context.',
        },
        {
          num: '02',
          title: 'Understand your financing needs',
          description:
            'Clarify project purpose, required amount, timeline, and available financial capacity.',
        },
        {
          num: '03',
          title: 'Explore suitable financing solutions',
          description:
            'Match your situation across bank loans, equipment leasing, factoring, export or investment options.',
        },
        {
          num: '04',
          title: 'Connect with financial institutions',
          description:
            'Identify relevant banks or providers by country, financing family, and eligibility criteria.',
        },
        {
          num: '05',
          title: 'Prepare and submit your application',
          description:
            'Organize financial statements, business plans, and collateral details with selective access control.',
        },
        {
          num: '06',
          title: 'Follow your financing journey',
          description:
            'Track document checks, advisor support status, institution questions, and decisions clearly.',
        },
      ],
    },
    otherServices: {
      eyebrow: 'INTEGRATED CAPABILITIES',
      heading: 'Other Platform Services',
      intro:
        'Alongside Financing Advisory and the Marketplace, specialized modules help management prepare financial statements, assess protection instruments, and evaluate international growth.',
      pillars: [
        {
          title: 'Financial Intelligence & Preparation',
          description: 'Tools and structured diagnostics to strengthen financial visibility before applying.',
          services: [
            {
              title: 'Financial Diagnostic',
              note: 'Multi-year balance sheet, income statement, EBITDA, CFADS, and DSCR ratios.',
              to: '/business/diagnostic',
              cta: 'Open Diagnostic',
            },
            {
              title: 'Business Plan Development',
              note: 'Structured multi-section financial narrative, Sources & Uses, and strategic SWOT.',
              to: '/business/business-plan',
              cta: 'Build Business Plan',
            },
            {
              title: 'Financial Analysis',
              note: 'Free deterministic calculators for loans, working capital, break-even, and ROI.',
              to: '/resources?tab=tools',
              cta: 'Open Calculators',
            },
            {
              title: 'Business Valuation',
              note: 'Indicative valuation framing and transaction readiness checklists (non-certified).',
              to: '/growth?intent=valuation',
              cta: 'Explore Valuation',
            },
          ],
        },
        {
          title: 'Risk & Protection',
          description: 'Understand and organize risk mitigation instruments separately from debt financing.',
          services: [
            {
              title: 'Guarantees & Collateral',
              note: 'Country guarantee scheme explorer, coverage sizing, and asset collateral registry.',
              to: '/guarantees',
              cta: 'Explore Guarantees',
            },
            {
              title: 'Trade Credit Insurance',
              note: 'Export credit agency & receivables insurer directory for domestic and export risk.',
              to: '/guarantees/trade-protection',
              cta: 'Review Trade Cover',
            },
          ],
        },
        {
          title: 'International Growth & Business Development',
          description: 'Cross-border market research, investment project framing, and partner discovery.',
          services: [
            {
              title: 'International Investment Opportunities',
              note: '12-country expansion guides, tax benchmarks, legal forms, and market comparison.',
              to: '/expansion/guides',
              cta: 'Explore Country Guides',
            },
            {
              title: 'Business Development & Support',
              note: 'Subcontracting, co-contracting consortiums, and corporate growth transaction framing.',
              to: '/collaboration',
              cta: 'Explore Collaboration',
            },
          ],
        },
      ],
      distinctionTitle: 'Instrument Clarity',
      distinctionBody:
        'A credit guarantee is not a loan, collateral is not insurance, and trade credit insurance is not financing. Each serves a distinct legal and operational purpose.',
      distinctionLink: 'Compare financing mechanisms',
    },
    knowledgeCentre: {
      eyebrow: 'KNOWLEDGE CENTRE',
      heading: 'Resources and Knowledge Centre',
      intro:
        'Plain-language guides covering corporate financial analysis, banking expectations, international trade, and risk protection.',
      viewAllCta: 'Visit Resources Hub',
      readMore: 'Read More',
      articles: [
        {
          id: 'balance-sheet',
          category: 'Financial education',
          title: 'Understanding Your Balance Sheet',
          description:
            'How Assets, Equity, and Liabilities work together to demonstrate financial soundness before applying.',
        },
        {
          id: 'bank-evaluation',
          category: 'Financing and banking',
          title: 'How Banks Evaluate Businesses',
          description:
            'Explore repayment coverage, leverage benchmarks, and how credit committees assess documentation quality.',
        },
        {
          id: 'prepare-application',
          category: 'Business planning and management',
          title: 'How to Prepare a Financing Application',
          description:
            'Align facility terms with asset useful life and structure a credible Sources & Uses summary.',
        },
        {
          id: 'international-trade-export',
          category: 'International trade and export',
          title: 'Structuring Cross-Border Trade Financing & Export Cycles',
          description:
            'Navigate documentary credits, pre-shipment lines, currency timing, and export agency coverage.',
        },
        {
          id: 'risk-guarantees-protection',
          category: 'Risk, insurance and guarantees',
          title: 'Credit Guarantees, Collateral & Trade Credit Insurance Explained',
          description:
            'Distinguish public loan guarantees from commercial credit insurance and physical collateral.',
        },
        {
          id: 'business-growth-development',
          category: 'Business growth and development',
          title: 'Preparing Your Company for Expansion, Acquisition or Capital Raising',
          description:
            'Coordinate audited diagnostics, business plans, and capital layers for cross-border expansion.',
        },
      ],
    },
    trust: {
      eyebrow: 'TRANSPARENCY & GOVERNANCE',
      heading: 'Structured Standards Built Around Your Control',
      intro:
        'No automated approvals or implied institutional commitments. Advisory preparation, directory information, and confidential document sharing remain strictly separated under company consent.',
      pillars: [
        {
          title: 'About the platform',
          description:
            'Built to connect SMEs, advisors, and institutions through transparent financial workflows across Switzerland, Europe, and partner markets.',
          to: '/about',
          cta: 'About Us',
        },
        {
          title: 'Advisory approach',
          description:
            'Preliminary guidance helps organize financial capacity and documentation honestly before any formal credit decision by an institution.',
          to: '/financing-advisory',
          cta: 'Our Advisory Process',
        },
        {
          title: 'Financial institutions and partners',
          description:
            'Banks, leasing firms, factoring providers, and investors operate within distinct review roles under explicit company data-sharing consent.',
          to: '/institutions',
          cta: 'For Institutions',
        },
        {
          title: 'Professional experts',
          description:
            'Reference directory of accountants, corporate finance specialists, and international legal/tax advisors.',
          to: '/resources?tab=experts',
          cta: 'Expert Directory',
        },
        {
          title: 'Contact and consultation',
          description:
            'Reach the platform team for onboarding questions, institutional integration scope, or consultation guidance.',
          to: '/contact',
          cta: 'Contact Us',
        },
      ],
    },
    finalCta: {
      eyebrow: 'NEXT STEPS',
      heading: 'Move Forward With Clear Financing Preparation',
      subtitle:
        'Start a guided Financing Needs Assessment to receive structured support, or open the Financing Marketplace to explore solutions directly.',
      primaryCta: 'Get Financing Support',
      secondaryCta: 'Explore Financing Marketplace',
    },
  },
  fr: {
    hero: {
      eyebrow: 'FINANCEMENT & CONSEIL INTERNATIONAL POUR LES ENTREPRISES',
      headline: 'Votre entreprise. Votre financement. Votre prochaine opportunité.',
      subtitle:
        'Accédez à des opportunités de financement, bénéficiez d’un accompagnement d’expert et connectez-vous aux établissements financiers pour soutenir votre croissance.',
      primaryCta: 'Obtenir un accompagnement',
      secondaryCta: 'Explorer la Marketplace de financement',
    },
    mainServices: {
      eyebrow: 'SERVICES PRINCIPAUX',
      heading: 'Comment pouvons-nous accompagner votre entreprise ?',
      intro:
        'Choisissez un accompagnement structuré via le Conseil en financement pour préparer votre dossier étape par étape, ou accédez directement à la Marketplace lorsque votre besoin est déjà défini.',
      advisory: {
        roleLabel: 'Accompagnement guidé pour les entreprises recherchant un financement',
        title: 'Conseil en financement',
        description:
          'Un accompagnement structuré pour analyser vos besoins de financement, comprendre votre capacité financière, identifier les solutions adaptées et préparer votre dossier en toute confiance.',
        cta: 'Obtenir un accompagnement',
        highlights: [
          'Questionnaire structuré des besoins et analyse préliminaire',
          'Cadrage de la capacité de remboursement et liste des pièces à réunir',
          'Orientation entre prêts, crédit-bail, affacturage, export et capital',
        ],
      },
      marketplace: {
        roleLabel: 'Plateforme reliant entreprises et établissements financiers',
        title: 'Marketplace de financement',
        description:
          'Connectez-vous aux banques, sociétés de crédit-bail, factors et établissements financiers pour soumettre vos demandes de financement et comparer les options disponibles.',
        cta: 'Explorer la Marketplace',
        highlights: [
          'Parcourir les mécanismes de financement et répertoires d’établissements',
          'Préparer et transmettre des demandes ciblées sous contrôle des accès',
          'Suivre les revues, demandes de compléments et offres dans un espace unique',
        ],
      },
    },
    howItWorks: {
      eyebrow: 'PARCOURS STRUCTURÉ',
      heading: 'Comment ça fonctionne',
      intro:
        'Suivez une progression claire, de la compréhension initiale du besoin jusqu’au suivi de votre dossier. Vous pouvez opter pour l’accompagnement guidé ou utiliser directement la Marketplace.',
      pathChoiceTitle: 'Deux modes d’accès complémentaires sur une même architecture',
      pathChoiceAdvisory:
        'Choisissez le Conseil en financement si vous souhaitez cadrer votre besoin, tester votre marge de remboursement et consolider vos justificatifs avant sollicitation.',
      pathChoiceMarketplace:
        'Choisissez directement la Marketplace de financement si vos comptes, votre montant et l’instrument visé sont déjà arrêtés.',
      steps: [
        {
          num: '01',
          title: 'Présentez votre entreprise',
          description:
            'Renseignez votre profil d’entreprise, pays, secteur, taille et contexte financier existant.',
        },
        {
          num: '02',
          title: 'Comprenez vos besoins de financement',
          description:
            'Clarifiez l’objet du projet, le montant requis, la durée visée et la capacité financière disponible.',
        },
        {
          num: '03',
          title: 'Explorez les solutions adaptées',
          description:
            'Orientez votre situation entre crédits bancaires, crédit-bail, affacturage, export ou capital.',
        },
        {
          num: '04',
          title: 'Connectez-vous aux établissements financiers',
          description:
            'Identifiez les banques ou prestataires pertinents selon le pays, la famille de produit et l’éligibilité.',
        },
        {
          num: '05',
          title: 'Préparez et soumettez votre dossier',
          description:
            'Structurez comptes financiers, business plan et garanties avec un partage sélectif maîtrisé.',
        },
        {
          num: '06',
          title: 'Suivez votre parcours de financement',
          description:
            'Suivez la complétude documentaire, le statut de l’accompagnement, les échanges et les décisions.',
        },
      ],
    },
    otherServices: {
      eyebrow: 'MODULES INTÉGRÉS',
      heading: 'Autres services de la plateforme',
      intro:
        'En complément du Conseil en financement et de la Marketplace, des modules spécialisés facilitent l’analyse comptable, la couverture des risques et le développement international.',
      pillars: [
        {
          title: 'Intelligence financière & préparation',
          description: 'Outils d’analyse et diagnostics pour structurer la présentation financière.',
          services: [
            {
              title: 'Diagnostic financier',
              note: 'Bilan, compte de résultat pluriannuel, EBITDA, CFADS et ratio DSCR.',
              to: '/business/diagnostic',
              cta: 'Ouvrir le diagnostic',
            },
            {
              title: 'Élaboration du Business Plan',
              note: 'Rédaction structurée, Emplois & Ressources et cadrage stratégique SWOT.',
              to: '/business/business-plan',
              cta: 'Créer le Business Plan',
            },
            {
              title: 'Analyse financière',
              note: 'Calculateurs gratuits : prêt, BFR, santé financière, seuil de rentabilité et ROI.',
              to: '/resources?tab=tools',
              cta: 'Ouvrir les outils',
            },
            {
              title: 'Évaluation d’entreprise',
              note: 'Fourchettes de valorisation indicatives et listes de préparation (hors expertise certifiée).',
              to: '/growth?intent=valuation',
              cta: 'Explorer l’évaluation',
            },
          ],
        },
        {
          title: 'Risques & Protection',
          description: 'Distinguer et organiser les couvertures de risque indépendamment de la dette.',
          services: [
            {
              title: 'Garanties & sûretés',
              note: 'Explorateur de garanties publiques par pays, simulateur et registre de sûretés.',
              to: '/guarantees',
              cta: 'Explorer les garanties',
            },
            {
              title: 'Assurance-crédit commerciale',
              note: 'Répertoire des agences export et assureurs-crédit pour le risque client.',
              to: '/guarantees/trade-protection',
              cta: 'Voir la couverture export',
            },
          ],
        },
        {
          title: 'Croissance internationale & développement',
          description: 'Études pays, structuration d’implantation et recherche de partenaires.',
          services: [
            {
              title: 'Opportunités d’investissement international',
              note: 'Guides d’implantation sur 12 pays, fiscalité, formes juridiques et comparaison.',
              to: '/expansion/guides',
              cta: 'Parcourir les guides pays',
            },
            {
              title: 'Développement & accompagnement',
              note: 'Sous-traitance, cotraitance en consortium et opérations de croissance externe.',
              to: '/collaboration',
              cta: 'Voir la coopération',
            },
          ],
        },
      ],
      distinctionTitle: 'Clarté des instruments',
      distinctionBody:
        'Une garantie de crédit n’est pas un prêt, une sûreté n’est pas une assurance et l’assurance-crédit ne constitue pas un financement. Chaque mécanisme joue un rôle juridique distinct.',
      distinctionLink: 'Comparer les mécanismes',
    },
    knowledgeCentre: {
      eyebrow: 'CENTRE DE CONNAISSANCES',
      heading: 'Ressources et Centre de connaissances',
      intro:
        'Guides pratiques et synthèses pédagogiques sur l’analyse financière, les attentes bancaires, le commerce international et la gestion des risques.',
      viewAllCta: 'Accéder aux Ressources',
      readMore: 'Lire la suite',
      articles: [
        {
          id: 'balance-sheet',
          category: 'Éducation financière',
          title: 'Comprendre votre bilan comptable',
          description:
            'Comment l’Actif et le Passif traduisent la solidité financière avant toute demande.',
        },
        {
          id: 'bank-evaluation',
          category: 'Financement et banque',
          title: 'Comment les banques évaluent une entreprise',
          description:
            'Capacité de remboursement, niveau de fonds propres et qualité des justificatifs attendus.',
        },
        {
          id: 'prepare-application',
          category: 'Planification et gestion',
          title: 'Préparer une demande de financement solide',
          description:
            'Aligner la durée du concours sur l’actif financé et équilibrer Emplois et Ressources.',
        },
        {
          id: 'international-trade-export',
          category: 'Commerce international et export',
          title: 'Structurer le financement du commerce international et de l’export',
          description:
            'Maîtriser crédits documentaires, préfinancement export et couverture de risque acheteur.',
        },
        {
          id: 'risk-guarantees-protection',
          category: 'Risques, assurances et garanties',
          title: 'Garanties de crédit, sûretés et assurance-crédit : comprendre les rôles',
          description:
            'Distinguer garanties publiques de prêt, sûretés réelles et assurance du poste clients.',
        },
        {
          id: 'business-growth-development',
          category: 'Croissance et développement',
          title: 'Préparer son entreprise à l’expansion, la reprise ou l’ouverture de capital',
          description:
            'Coordonner diagnostic pluriannuel, business plan et mix de financement pour changer d’échelle.',
        },
      ],
    },
    trust: {
      eyebrow: 'TRANSPARENCE & GOUVERNANCE',
      heading: 'Un cadre rigoureux sous contrôle de votre entreprise',
      intro:
        'Aucune approbation automatique ni partenariat fictif : la préparation en conseil, les répertoires informatifs et le partage confidentiel de pièces restent clairement séparés.',
      pillars: [
        {
          title: 'À propos de la plateforme',
          description:
            'Conçue pour relier PME, conseils et institutions via des parcours financiers transparents entre la Suisse, l’Europe et les marchés partenaires.',
          to: '/about',
          cta: 'À propos',
        },
        {
          title: 'Approche de conseil',
          description:
            'L’orientation préliminaire structure la capacité financière et les pièces avant toute décision de crédit prise librement par un établissement.',
          to: '/financing-advisory',
          cta: 'Découvrir l’approche',
        },
        {
          title: 'Établissements financiers et partenaires',
          description:
            'Banques, crédit-bailleurs, factors et investisseurs interviennent dans des espaces cloisonnés uniquement sur autorisation de l’entreprise.',
          to: '/institutions',
          cta: 'Pour les institutions',
        },
        {
          title: 'Experts professionnels',
          description:
            'Répertoire de référence d’experts-comptables, conseillers financiers et spécialistes juridiques ou fiscaux.',
          to: '/resources?tab=experts',
          cta: 'Annuaire experts',
        },
        {
          title: 'Contact et consultation',
          description:
            'Échangez avec l’équipe plateforme pour toute question d’accès, de partenariat institutionnel ou d’orientation.',
          to: '/contact',
          cta: 'Nous contacter',
        },
      ],
    },
    finalCta: {
      eyebrow: 'PASSEZ À L’ACTION',
      heading: 'Structurez votre financement avec méthode',
      subtitle:
        'Démarrez un questionnaire de besoins pour recevoir une analyse préliminaire de Conseil en financement, ou accédez directement à la Marketplace.',
      primaryCta: 'Obtenir un accompagnement',
      secondaryCta: 'Explorer la Marketplace de financement',
    },
  },
} as const;

export const HomePage: React.FC = () => {
  const { lang } = useLanguage();
  const c = HOME_COPY[lang];
  const heroImage = HOME_IMAGES['hero-2'];

  return (
    <PublicLayout transparentHeaderOnTop>
      {/* 1. HERO SECTION */}
      <section className="relative bg-[#10233F] text-white overflow-hidden">
        <div className="absolute inset-0 pointer-events-none">
          <EditorialPhoto
            src={heroImage.src}
            alt={lang === 'fr' ? heroImage.altFr : heroImage.alt}
            focalPoint={heroImage.focalPoint}
            eager
            className="w-full h-full"
            overlayClassName="bg-gradient-to-r from-[#0B192E]/92 via-[#10233F]/82 to-[#0B192E]/55"
          />
        </div>

        <div className="relative z-10 max-w-[1280px] mx-auto px-6 pt-36 pb-24 sm:pt-44 sm:pb-28 lg:pt-48 lg:pb-32">
          <div className="max-w-3xl space-y-6">
            <div className="small-caps-eyebrow text-xs text-[#D6B178]">
              {c.hero.eyebrow}
            </div>
            <h1 className="font-display text-4xl sm:text-5xl lg:text-[3.6rem] font-medium leading-[1.08] tracking-[-0.02em] text-[#FAF8F3] [text-wrap:balance]">
              {c.hero.headline}
            </h1>
            <p className="text-base sm:text-lg leading-relaxed text-slate-200 max-w-2xl">
              {c.hero.subtitle}
            </p>
            <div className="pt-2 flex flex-wrap items-center gap-4">
              <Link
                to="/financing-advisory?view=questionnaire"
                className="inline-flex items-center gap-2.5 px-7 py-3.5 text-sm font-semibold text-[#10233F] bg-[#FAF8F3] rounded-[2px] hover:bg-white transition-colors whitespace-nowrap"
              >
                <span>{c.hero.primaryCta}</span>
                <ArrowRight className="w-4 h-4 text-[#A07F4F]" />
              </Link>
              <Link
                to="/financing-solutions"
                className="inline-flex items-center gap-2.5 px-6 py-3.5 text-sm font-medium text-[#FAF8F3] border border-white/45 rounded-[2px] hover:bg-white/10 hover:border-white/75 transition-colors whitespace-nowrap"
              >
                <span>{c.hero.secondaryCta}</span>
                <ArrowRight className="w-4 h-4 text-[#D6B178]" />
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* 2. TWO MAIN SERVICES SECTION (IMMEDIATELY BELOW HERO) */}
      <section className="bg-white py-20 lg:py-24 border-b border-[#E4DED2]">
        <div className="max-w-[1280px] mx-auto px-6 space-y-10">
          <div className="max-w-3xl space-y-3">
            <div className="small-caps-eyebrow text-xs text-[#A07F4F]">
              {c.mainServices.eyebrow}
            </div>
            <h2 className="font-display text-3xl sm:text-4xl font-medium text-[#10233F] tracking-[-0.015em]">
              {c.mainServices.heading}
            </h2>
            <p className="text-base sm:text-[17px] leading-relaxed text-[#1F2933]/80">
              {c.mainServices.intro}
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-stretch">
            {/* Card A — Financing Advisory */}
            <div className="bg-[#10233F] text-white border border-[#10233F] rounded-[3px] p-8 sm:p-10 flex flex-col justify-between gap-8">
              <div className="space-y-4">
                <div className="flex items-center justify-between gap-3">
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-[#D6B178]">
                    {c.mainServices.advisory.roleLabel}
                  </span>
                  <Compass className="w-5 h-5 text-[#D6B178] shrink-0" />
                </div>
                <h3 className="font-display text-3xl font-medium text-[#FAF8F3]">
                  {c.mainServices.advisory.title}
                </h3>
                <p className="text-sm sm:text-base leading-relaxed text-slate-200">
                  {c.mainServices.advisory.description}
                </p>
                <ul className="pt-2 space-y-2 border-t border-white/15 text-xs sm:text-sm text-slate-300">
                  {c.mainServices.advisory.highlights.map((item) => (
                    <li key={item} className="flex items-start gap-2.5">
                      <span className="text-[#D6B178] mt-0.5">—</span>
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
              <div>
                <Link
                  to="/financing-advisory"
                  className="inline-flex items-center gap-2.5 px-6 py-3.5 text-sm font-semibold text-[#10233F] bg-[#FAF8F3] rounded-[2px] hover:bg-white transition-colors whitespace-nowrap"
                >
                  <span>{c.mainServices.advisory.cta}</span>
                  <ArrowRight className="w-4 h-4 text-[#A07F4F]" />
                </Link>
              </div>
            </div>

            {/* Card B — Financing Marketplace */}
            <div className="bg-[#FAF8F3] text-[#10233F] border border-[#E4DED2] rounded-[3px] p-8 sm:p-10 flex flex-col justify-between gap-8">
              <div className="space-y-4">
                <div className="flex items-center justify-between gap-3">
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-[#A07F4F]">
                    {c.mainServices.marketplace.roleLabel}
                  </span>
                  <Landmark className="w-5 h-5 text-[#A07F4F] shrink-0" />
                </div>
                <h3 className="font-display text-3xl font-medium text-[#10233F]">
                  {c.mainServices.marketplace.title}
                </h3>
                <p className="text-sm sm:text-base leading-relaxed text-[#1F2933]/85">
                  {c.mainServices.marketplace.description}
                </p>
                <ul className="pt-2 space-y-2 border-t border-[#E4DED2] text-xs sm:text-sm text-[#1F2933]/80">
                  {c.mainServices.marketplace.highlights.map((item) => (
                    <li key={item} className="flex items-start gap-2.5">
                      <span className="text-[#A07F4F] mt-0.5">—</span>
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
              <div>
                <Link
                  to="/financing-solutions"
                  className="inline-flex items-center gap-2.5 px-6 py-3.5 text-sm font-semibold text-white bg-[#10233F] rounded-[2px] hover:bg-[#142C4B] transition-colors whitespace-nowrap"
                >
                  <span>{c.mainServices.marketplace.cta}</span>
                  <ArrowRight className="w-4 h-4 text-[#D6B178]" />
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 3. HOW IT WORKS SECTION */}
      <section className="bg-[#FAF8F3] py-20 lg:py-24 border-b border-[#E4DED2]">
        <div className="max-w-[1280px] mx-auto px-6 space-y-12">
          <div className="max-w-3xl space-y-3">
            <div className="small-caps-eyebrow text-xs text-[#A07F4F]">
              {c.howItWorks.eyebrow}
            </div>
            <h2 className="font-display text-3xl sm:text-4xl font-medium text-[#10233F] tracking-[-0.015em]">
              {c.howItWorks.heading}
            </h2>
            <p className="text-base sm:text-[17px] leading-relaxed text-[#1F2933]/80">
              {c.howItWorks.intro}
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {c.howItWorks.steps.map((step) => (
              <div
                key={step.num}
                className="bg-white border border-[#E4DED2] rounded-[3px] p-6 sm:p-7 space-y-3"
              >
                <div className="text-xs font-mono font-semibold tracking-wider text-[#A07F4F]">
                  {step.num}
                </div>
                <h3 className="font-display text-xl font-medium text-[#10233F]">
                  {step.title}
                </h3>
                <p className="text-sm leading-relaxed text-[#1F2933]/80">
                  {step.description}
                </p>
              </div>
            ))}
          </div>

          <div className="bg-white border border-[#E4DED2] rounded-[3px] p-6 sm:p-8 grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
            <div className="lg:col-span-4">
              <h3 className="font-display text-xl font-medium text-[#10233F]">
                {c.howItWorks.pathChoiceTitle}
              </h3>
            </div>
            <div className="lg:col-span-4 text-sm leading-relaxed text-[#1F2933]/80 lg:border-l lg:border-[#E4DED2] lg:pl-6">
              {c.howItWorks.pathChoiceAdvisory}
            </div>
            <div className="lg:col-span-4 text-sm leading-relaxed text-[#1F2933]/80 lg:border-l lg:border-[#E4DED2] lg:pl-6">
              {c.howItWorks.pathChoiceMarketplace}
            </div>
          </div>
        </div>
      </section>

      {/* 4. OTHER PLATFORM SERVICES (LOGICAL PILLARS + INTERNATIONAL COVERAGE) */}
      <section className="bg-white py-20 lg:py-24 border-b border-[#E4DED2]">
        <div className="max-w-[1280px] mx-auto px-6 space-y-12">
          <div className="max-w-3xl space-y-3">
            <div className="small-caps-eyebrow text-xs text-[#A07F4F]">
              {c.otherServices.eyebrow}
            </div>
            <h2 className="font-display text-3xl sm:text-4xl font-medium text-[#10233F] tracking-[-0.015em]">
              {c.otherServices.heading}
            </h2>
            <p className="text-base sm:text-[17px] leading-relaxed text-[#1F2933]/80">
              {c.otherServices.intro}
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Primary Pillar — 4 preparation services */}
            <div className="lg:col-span-7 bg-[#FAF8F3] border border-[#E4DED2] rounded-[3px] p-6 sm:p-8 space-y-6">
              <div className="space-y-1.5 border-b border-[#E4DED2] pb-4">
                <h3 className="font-display text-2xl font-medium text-[#10233F]">
                  {c.otherServices.pillars[0].title}
                </h3>
                <p className="text-sm text-[#1F2933]/80">
                  {c.otherServices.pillars[0].description}
                </p>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {c.otherServices.pillars[0].services.map((svc) => (
                  <Link
                    key={svc.title}
                    to={svc.to}
                    className="group bg-white border border-[#E4DED2] rounded-[3px] p-5 flex flex-col justify-between gap-4 hover:border-[#10233F] transition-colors"
                  >
                    <div className="space-y-1.5">
                      <h4 className="font-display text-lg font-medium text-[#10233F] group-hover:underline">
                        {svc.title}
                      </h4>
                      <p className="text-xs leading-relaxed text-[#1F2933]/80">
                        {svc.note}
                      </p>
                    </div>
                    <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#10233F]">
                      <span>{svc.cta}</span>
                      <ArrowRight className="w-3.5 h-3.5 text-[#A07F4F]" />
                    </span>
                  </Link>
                ))}
              </div>
            </div>

            {/* Secondary Stacked Pillars — Protection + International Growth */}
            <div className="lg:col-span-5 space-y-6">
              {c.otherServices.pillars.slice(1).map((pillar) => (
                <div
                  key={pillar.title}
                  className="bg-white border border-[#E4DED2] rounded-[3px] p-6 sm:p-7 space-y-4"
                >
                  <div className="space-y-1 border-b border-[#E4DED2] pb-3.5">
                    <h3 className="font-display text-xl font-medium text-[#10233F]">
                      {pillar.title}
                    </h3>
                    <p className="text-xs text-[#1F2933]/80">{pillar.description}</p>
                  </div>
                  <div className="divide-y divide-[#E4DED2]">
                    {pillar.services.map((svc) => (
                      <Link
                        key={svc.title}
                        to={svc.to}
                        className="group py-3.5 first:pt-0 last:pb-0 flex items-start justify-between gap-4"
                      >
                        <div className="space-y-1">
                          <h4 className="text-sm font-semibold text-[#10233F] group-hover:underline">
                            {svc.title}
                          </h4>
                          <p className="text-xs text-[#1F2933]/75 leading-relaxed">
                            {svc.note}
                          </p>
                        </div>
                        <ArrowRight className="w-4 h-4 text-[#A07F4F] shrink-0 mt-1" />
                      </Link>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Explicit Instrument Distinction Callout */}
          <div className="bg-[#FAF8F3] border border-[#E4DED2] border-t-2 border-t-[#A07F4F] rounded-[3px] px-6 py-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-1">
              <div className="text-xs font-semibold uppercase tracking-wider text-[#10233F]">
                {c.otherServices.distinctionTitle}
              </div>
              <p className="text-sm text-[#1F2933]/85 leading-relaxed">
                {c.otherServices.distinctionBody}
              </p>
            </div>
            <Link
              to="/financing-solutions"
              className="text-xs font-semibold text-[#10233F] hover:text-[#A07F4F] whitespace-nowrap shrink-0 inline-flex items-center gap-1.5"
            >
              <span>{c.otherServices.distinctionLink}</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>
      </section>

      {/* 5. RESOURCES AND KNOWLEDGE CENTRE SECTION */}
      <section className="bg-[#FAF8F3] py-20 lg:py-24 border-b border-[#E4DED2]">
        <div className="max-w-[1280px] mx-auto px-6 space-y-10">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
            <div className="max-w-2xl space-y-3">
              <div className="small-caps-eyebrow text-xs text-[#A07F4F]">
                {c.knowledgeCentre.eyebrow}
              </div>
              <h2 className="font-display text-3xl sm:text-4xl font-medium text-[#10233F] tracking-[-0.015em]">
                {c.knowledgeCentre.heading}
              </h2>
              <p className="text-base sm:text-[17px] leading-relaxed text-[#1F2933]/80">
                {c.knowledgeCentre.intro}
              </p>
            </div>
            <Link
              to="/resources?tab=education"
              className="inline-flex items-center gap-2 px-5 py-3 text-xs font-semibold text-[#10233F] border border-[#10233F] rounded-[2px] hover:bg-[#10233F] hover:text-white transition-colors whitespace-nowrap shrink-0"
            >
              <BookOpen className="w-4 h-4 text-[#A07F4F]" />
              <span>{c.knowledgeCentre.viewAllCta}</span>
            </Link>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {c.knowledgeCentre.articles.map((article) => (
              <article
                key={article.id}
                className="bg-white border border-[#E4DED2] rounded-[3px] p-6 sm:p-7 flex flex-col justify-between gap-5 hover:border-[#10233F] transition-colors"
              >
                <div className="space-y-2.5">
                  <div className="text-[11px] font-semibold uppercase tracking-wider text-[#A07F4F]">
                    {article.category}
                  </div>
                  <h3 className="font-display text-xl font-medium text-[#10233F] leading-snug">
                    {article.title}
                  </h3>
                  <p className="text-sm leading-relaxed text-[#1F2933]/80">
                    {article.description}
                  </p>
                </div>
                <Link
                  to={`/resources?tab=education&article=${article.id}`}
                  className="inline-flex items-center gap-2 text-xs font-semibold text-[#10233F] hover:text-[#A07F4F] self-start"
                >
                  <span>{c.knowledgeCentre.readMore}</span>
                  <ArrowRight className="w-3.5 h-3.5 text-[#A07F4F]" />
                </Link>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* 6. TRUST AND CREDIBILITY + INTERNATIONAL COVERAGE */}
      <section className="bg-white py-20 lg:py-24 border-b border-[#E4DED2]">
        <div className="max-w-[1280px] mx-auto px-6 space-y-12">
          <div className="max-w-3xl space-y-3">
            <div className="small-caps-eyebrow text-xs text-[#A07F4F] flex items-center gap-2">
              <ShieldCheck className="w-3.5 h-3.5 text-[#A07F4F]" />
              <span>{c.trust.eyebrow}</span>
            </div>
            <h2 className="font-display text-3xl sm:text-4xl font-medium text-[#10233F] tracking-[-0.015em]">
              {c.trust.heading}
            </h2>
            <p className="text-base sm:text-[17px] leading-relaxed text-[#1F2933]/80">
              {c.trust.intro}
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-5">
            {c.trust.pillars.map((pillar) => (
              <Link
                key={pillar.title}
                to={pillar.to}
                className="group bg-[#FAF8F3] border border-[#E4DED2] rounded-[3px] p-5 flex flex-col justify-between gap-5 hover:bg-white hover:border-[#10233F] transition-colors"
              >
                <div className="space-y-2">
                  <h3 className="font-display text-lg font-medium text-[#10233F]">
                    {pillar.title}
                  </h3>
                  <p className="text-xs leading-relaxed text-[#1F2933]/80">
                    {pillar.description}
                  </p>
                </div>
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#10233F] group-hover:underline">
                  <span>{pillar.cta}</span>
                  <ArrowRight className="w-3.5 h-3.5 text-[#A07F4F]" />
                </span>
              </Link>
            ))}
          </div>

          <div className="bg-[#0B192E] rounded-[3px] p-6 sm:p-8 text-white">
            <InternationalNetworkMap lang={lang} />
          </div>
        </div>
      </section>

      {/* 7. FINAL CALL TO ACTION */}
      <section className="relative bg-[#10233F] text-white py-20 lg:py-24 overflow-hidden">
        <div className="absolute inset-0 pointer-events-none">
          <EditorialPhoto
            src={HOME_IMAGES.finalCta.src}
            alt={lang === 'fr' ? HOME_IMAGES.finalCta.altFr : HOME_IMAGES.finalCta.alt}
            focalPoint={HOME_IMAGES.finalCta.focalPoint}
            className="w-full h-full"
            overlayClassName="bg-gradient-to-r from-[#0B192E]/92 via-[#10233F]/84 to-[#0B192E]/78"
          />
        </div>

        <div className="relative z-10 max-w-[1280px] mx-auto px-6">
          <div className="max-w-2xl space-y-6">
            <div className="small-caps-eyebrow text-xs text-[#D6B178]">
              {c.finalCta.eyebrow}
            </div>
            <h2 className="font-display text-3xl sm:text-4xl lg:text-5xl font-medium text-[#FAF8F3] leading-[1.1] tracking-[-0.02em]">
              {c.finalCta.heading}
            </h2>
            <p className="text-base sm:text-lg text-slate-200 leading-relaxed">
              {c.finalCta.subtitle}
            </p>
            <div className="pt-2 flex flex-wrap items-center gap-4">
              <Link
                to="/financing-advisory?view=questionnaire"
                className="inline-flex items-center gap-2 px-6 py-3.5 text-sm font-semibold text-[#10233F] bg-[#FAF8F3] rounded-[2px] hover:bg-white transition-colors"
              >
                <span>{c.finalCta.primaryCta}</span>
                <ArrowRight className="w-4 h-4 text-[#A07F4F]" />
              </Link>
              <Link
                to="/financing-solutions"
                className="inline-flex items-center gap-2 px-6 py-3.5 text-sm font-medium text-[#FAF8F3] border border-white/40 rounded-[2px] hover:bg-white/10 hover:border-white/70 transition-colors"
              >
                <span>{c.finalCta.secondaryCta}</span>
                <ArrowRight className="w-4 h-4 text-[#D6B178]" />
              </Link>
            </div>
          </div>
        </div>
      </section>
    </PublicLayout>
  );
};
