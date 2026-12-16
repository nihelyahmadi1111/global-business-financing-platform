import React, { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ArrowRight, BookOpen, X } from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext.tsx';

export interface EducationArticle {
  id: string;
  topic: string;
  topicFr: string;
  title: string;
  titleFr: string;
  summary: string;
  summaryFr: string;
  readingTime: string;
  readingTimeFr: string;
  sections: { heading: string; headingFr: string; body: string; bodyFr: string }[];
  relatedToolLabel: string;
  relatedToolLabelFr: string;
  relatedToolTo: string;
}

export const EDUCATION_ARTICLES: EducationArticle[] = [
  {
    id: 'balance-sheet',
    topic: 'Financial Statements',
    topicFr: 'États financiers',
    title: 'Understanding Your Balance Sheet',
    titleFr: 'Comprendre votre bilan comptable',
    summary:
      'How Assets and Equity & Liabilities capture your company’s financial strength on a given date.',
    summaryFr:
      'Comment l’Actif et le Passif reflètent la solidité financière de votre entreprise à une date donnée.',
    readingTime: '4 min read',
    readingTimeFr: '4 min de lecture',
    relatedToolLabel: 'Open Financial Diagnostic',
    relatedToolLabelFr: 'Ouvrir le diagnostic financier',
    relatedToolTo: '/business/diagnostic',
    sections: [
      {
        heading: 'What a Balance Sheet shows',
        headingFr: 'Ce que présente un bilan',
        body: 'Unlike an income statement that measures revenue over a year, the balance sheet is a snapshot at year-end. On one side (Assets) sits everything the business owns: long-term machinery, inventory, unpaid customer invoices, and cash. On the other side (Equity & Liabilities) sits how those assets are funded: shareholder equity, bank loans, and supplier payables.',
        bodyFr:
          'Contrairement au compte de résultat qui mesure l’activité sur un exercice, le bilan est une photographie à la clôture. L’Actif regroupe ce que possède l’entreprise (immobilisations, stocks, créances clients, trésorerie) et le Passif indique comment ces emplois sont financés (capitaux propres, emprunts, dettes fournisseurs).',
      },
      {
        heading: 'Why Total Assets must equal Total Equity & Liabilities',
        headingFr: 'Pourquoi le total de l’Actif égale toujours le Passif',
        body: 'Every euro or franc of asset has a funding source. Before submitting a credit application, confirming that Total Assets equal Total Equity & Liabilities ensures no omitted debt, duplicate reserve, or unrecorded cash movement distorts your solvency ratios.',
        bodyFr:
          'Chaque actif a une ressource en contrepartie. Vérifier l’équilibre strict entre Actif et Passif avant de transmettre un dossier garantit qu’aucune dette omise ou erreur de saisie ne fausse vos ratios de solvabilité.',
      },
    ],
  },
  {
    id: 'ebitda',
    topic: 'Operating Performance',
    topicFr: 'Performance opérationnelle',
    title: 'What Is EBITDA?',
    titleFr: 'Qu’est-ce que l’EBITDA (EBE) ?',
    summary:
      'Separating core operating cash generation from financing choices, tax regimes, and non-cash depreciation.',
    summaryFr:
      'Mesurer la trésorerie générée par l’exploitation avant politique financière, impôts et amortissements.',
    readingTime: '3 min read',
    readingTimeFr: '3 min de lecture',
    relatedToolLabel: 'Explore Financial Diagnostic',
    relatedToolLabelFr: 'Explorer le diagnostic financier',
    relatedToolTo: '/business/diagnostic',
    sections: [
      {
        heading: 'Plain-language definition',
        headingFr: 'Définition simple',
        body: 'EBITDA stands for Earnings Before Interest, Taxes, Depreciation, and Amortization. It measures how much operating cash profit your business model generates before paying lenders, tax authorities, or accounting write-downs on equipment.',
        bodyFr:
          'L’EBITDA (proche de l’Excédent Brut d’Exploitation) mesure le surplus dégagé par l’activité courante avant charges financières, impôt sur les sociétés et dotations aux amortissements.',
      },
      {
        heading: 'How banks use EBITDA',
        headingFr: 'Comment les banques utilisent l’EBITDA',
        body: 'Commercial lenders compare gross financial debt against EBITDA (Financial Debt / EBITDA) to estimate roughly how many years of operating cash earnings would be required to repay debt principal.',
        bodyFr:
          'Les banques rapportent la dette financière à l’EBITDA (Dette financière / EBITDA) pour estimer le nombre d’années d’exploitation nécessaires pour rembourser l’endettement.',
      },
    ],
  },
  {
    id: 'bfr',
    topic: 'Liquidity Management',
    topicFr: 'Gestion de la liquidité',
    title: 'What Is Working Capital Requirement (WCR)?',
    titleFr: 'Qu’est-ce que le Besoin en Fonds de Roulement (BFR) ?',
    summary:
      'Managing the cash gap created between buying inventory, granting customer credit terms, and paying suppliers.',
    summaryFr:
      'Maîtriser le décalage de trésorerie entre constitution des stocks, délais clients et règlements fournisseurs.',
    readingTime: '4 min read',
    readingTimeFr: '4 min de lecture',
    relatedToolLabel: 'Calculate Your WCR',
    relatedToolLabelFr: 'Calculer votre BFR',
    relatedToolTo: '/resources?tab=tools&tool=bfr',
    sections: [
      {
        heading: 'The operating cash timing gap',
        headingFr: 'Le décalage financier du cycle d’exploitation',
        body: 'Most growing SMEs experience cash strain not because they are unprofitable, but because rapid growth expands inventory and customer receivables faster than supplier payment terms. WCR = Inventory + Trade Receivables - Operating Payables.',
        bodyFr:
          'De nombreuses PME rentables subissent des tensions de trésorerie lorsque la croissance augmente les stocks et créances clients plus vite que les délais fournisseurs. BFR = Stocks + Créances clients - Dettes d’exploitation.',
      },
      {
        heading: 'Financing WCR appropriately',
        headingFr: 'Financer durablement son BFR',
        body: 'A recurring positive Working Capital Requirement should be funded by permanent long-term capital or a dedicated revolving credit line rather than emergency short-term overdrafts.',
        bodyFr:
          'Un BFR structurellement positif doit être financé par le Fonds de Roulement permanent ou une ligne de trésorerie dédiée plutôt que par des découverts ponctuels coûteux.',
      },
    ],
  },
  {
    id: 'cash-flow',
    topic: 'Treasury & Cash',
    topicFr: 'Trésorerie et flux',
    title: 'Understanding Cash Flow',
    titleFr: 'Comprendre les flux de trésorerie',
    summary:
      'Why profitable companies can still run out of liquidity, and how Operating, Investing, and Financing cash flows differ.',
    summaryFr:
      'Pourquoi une entreprise bénéficiaire peut manquer de liquidités et comment lire les trois familles de flux.',
    readingTime: '4 min read',
    readingTimeFr: '4 min de lecture',
    relatedToolLabel: 'Open Cash Flow Planner',
    relatedToolLabelFr: 'Ouvrir le plan de trésorerie',
    relatedToolTo: '/resources?tab=tools&tool=cashflow',
    sections: [
      {
        heading: 'Profit is not cash in the bank',
        headingFr: 'Résultat comptable n’égale pas trésorerie',
        body: 'Recording an invoice boosts revenue and net profit today, yet cash only arrives when the client settles. Meanwhile, equipment investments and loan principal repayments reduce bank cash without appearing directly on the income statement.',
        bodyFr:
          'Une facture émise augmente le chiffre d’affaires dès son émission, mais la trésorerie n’arrive qu’au règlement client. À l’inverse, les remboursements de capital d’emprunt et investissements pèsent sur le compte bancaire hors compte de résultat.',
      },
      {
        heading: 'Three cash flow buckets',
        headingFr: 'Trois catégories de flux',
        body: 'Operating Cash Flow tracks daily business liquidity; Investing Cash Flow tracks equipment and asset purchases; Financing Cash Flow tracks new loans, repayments, capital injections, and dividends.',
        bodyFr:
          'Les flux d’exploitation retracent la trésorerie courante ; les flux d’investissement suivent les acquisitions d’actifs ; les flux de financement couvrent emprunts, remboursements et apports.',
      },
    ],
  },
  {
    id: 'bank-evaluation',
    topic: 'Credit Underwriting',
    topicFr: 'Analyse crédit',
    title: 'How Banks Evaluate Businesses',
    titleFr: 'Comment les banques évaluent une entreprise',
    summary:
      'What credit analysts review across repayment capacity, equity cushion, sector stability, and documentation quality.',
    summaryFr:
      'Les critères clés analysés : capacité de remboursement, fonds propres, stabilité du modèle et qualité documentaire.',
    readingTime: '5 min read',
    readingTimeFr: '5 min de lecture',
    relatedToolLabel: 'Review Platform Workflow',
    relatedToolLabelFr: 'Voir le parcours plateforme',
    relatedToolTo: '/how-it-works',
    sections: [
      {
        heading: 'Four core credit pillars',
        headingFr: 'Quatre piliers d’analyse',
        body: 'Lenders assess historical cash generation (DSCR & EBITDA), capital structure (Equity / Total Assets), project feasibility (Sources & Uses), and management transparency (verified statements and clear explanations for anomalies).',
        bodyFr:
          'Les analystes examinent la génération de trésorerie (DSCR et EBITDA), la structure financière (Capitaux propres / Total bilan), la cohérence du projet (Emplois et Ressources) et la transparence des justificatifs.',
      },
      {
        heading: 'Why company readiness differs from bank scoring',
        headingFr: 'Préparation vs notation bancaire interne',
        body: 'Preparing clear financial data improves dialogue and reduces review cycles, while each participating bank retains its own confidential credit policy, risk appetite, and collateral requirements.',
        bodyFr:
          'Un dossier structuré accélère le dialogue avec votre interlocuteur, tout en laissant à chaque banque la maîtrise de sa politique d’octroi et de ses exigences de garanties.',
      },
    ],
  },
  {
    id: 'prepare-application',
    topic: 'Financing Preparation',
    topicFr: 'Préparation du financement',
    title: 'How to Prepare a Financing Application',
    titleFr: 'Préparer une demande de financement solide',
    summary:
      'A practical checklist covering project budget, own equity contribution, multi-year statements, and supporting documents.',
    summaryFr:
      'Liste pratique : budget du projet, apport en fonds propres, comptes pluriannuels et pièces justificatives.',
    readingTime: '4 min read',
    readingTimeFr: '4 min de lecture',
    relatedToolLabel: 'Open Business Plan Starter',
    relatedToolLabelFr: 'Ouvrir le guide Business Plan',
    relatedToolTo: '/resources?tab=blueprint',
    sections: [
      {
        heading: 'Match financing type to asset life',
        headingFr: 'Aligner la durée du financement sur l’actif',
        body: 'Match long-term machinery and real estate investments with multi-year term loans or leasing, and fund seasonal stock cycles with short-term working capital or factoring.',
        bodyFr:
          'Financez les machines et locaux sur le moyen/long terme via prêt d’investissement ou crédit-bail, et réservez les lignes court terme ou l’affacturage aux cycles de stock et créances.',
      },
      {
        heading: 'Present a complete Sources & Uses table',
        headingFr: 'Présenter un plan de financement équilibré',
        body: 'Show clearly how much the total project costs, how much shareholder equity or internal cash you contribute, and the exact facility size requested.',
        bodyFr:
          'Indiquez clairement le coût total du programme, l’apport personnel ou autofinancement mobilisé et le montant exact sollicité.',
      },
    ],
  },
  {
    id: 'debt-repayment',
    topic: 'Debt Capacity',
    topicFr: 'Capacité de remboursement',
    title: 'Understanding Debt and Repayment Capacity',
    titleFr: 'Comprendre la dette et le ratio DSCR',
    summary:
      'How Debt Service Coverage Ratio (DSCR) measures safety headroom above annual principal and interest commitments.',
    summaryFr:
      'Comment le ratio de couverture du service de la dette mesure votre marge de sécurité annuelle.',
    readingTime: '4 min read',
    readingTimeFr: '4 min de lecture',
    relatedToolLabel: 'Use Loan Repayment Calculator',
    relatedToolLabelFr: 'Simulateur de prêt',
    relatedToolTo: '/resources?tab=tools&tool=loan',
    sections: [
      {
        heading: 'Reading DSCR plainly',
        headingFr: 'Interpréter simplement le DSCR',
        body: 'DSCR compares Cash Flow Available for Debt Service (CFADS) against scheduled annual principal plus interest payments. A DSCR of 1.35x means the company generates 35% more available cash flow than required to service debt.',
        bodyFr:
          'Le DSCR compare la trésorerie disponible pour le service de la dette (CFADS) aux échéances annuelles (capital + intérêts). Un DSCR de 1,35x signifie que l’entreprise génère 35 % de marge au-dessus des annuités.',
      },
      {
        heading: 'Stress-testing before borrowing',
        headingFr: 'Tester la résistance avant d’emprunter',
        body: 'Before signing a new credit line, stress-test both a modest revenue dip and higher interest rates to confirm instalments remain manageable.',
        bodyFr:
          'Simulez un ralentissement d’activité et une hausse de taux avant de vous engager afin de vérifier que les échéances restent soutenables.',
      },
    ],
  },
  {
    id: 'evaluate-investment',
    topic: 'Capital Allocation',
    topicFr: 'Choix d’investissement',
    title: 'How to Evaluate an Investment',
    titleFr: 'Évaluer la rentabilité d’un investissement',
    summary:
      'Using Payback Period, ROI, Net Present Value (NPV), and IRR to compare capital projects objectively.',
    summaryFr:
      'Utiliser délai de récupération, ROI, VAN et TRI pour comparer objectivement vos projets.',
    readingTime: '5 min read',
    readingTimeFr: '5 min de lecture',
    relatedToolLabel: 'Use Investment Calculator',
    relatedToolLabelFr: 'Calculateur d’investissement',
    relatedToolTo: '/resources?tab=tools&tool=investment',
    sections: [
      {
        heading: 'Beyond simple payback',
        headingFr: 'Au-delà du délai de récupération simple',
        body: 'Payback period tells you how quickly initial outlay returns in cash, while NPV accounts for the time value of money and opportunity cost. Combining both protects liquidity while filtering for genuine long-term value.',
        bodyFr:
          'Le délai de récupération mesure la vitesse de retour du capital investi, tandis que la VAN intègre le coût du financement dans le temps. Associer les deux protège la trésorerie tout en sélectionnant les projets créateurs de valeur.',
      },
    ],
  },
  {
    id: 'international-trade-export',
    topic: 'International Trade & Export',
    topicFr: 'Commerce international & Export',
    title: 'Structuring Cross-Border Trade Financing & Export Cycles',
    titleFr: 'Structurer le financement du commerce international et de l’export',
    summary:
      'How documentary credits, pre-export facilities, and supplier payment instruments manage currency and counterparty timing abroad.',
    summaryFr:
      'Comment les crédits documentaires, le préfinancement export et les instruments commerciaux sécurisent vos opérations transfrontalières.',
    readingTime: '5 min read',
    readingTimeFr: '5 min de lecture',
    relatedToolLabel: 'Explore Country Expansion Guides',
    relatedToolLabelFr: 'Explorer les guides d’expansion pays',
    relatedToolTo: '/expansion/guides',
    sections: [
      {
        heading: 'Bridging production and international delivery',
        headingFr: 'Couvrir le cycle entre production et livraison à l’export',
        body: 'Cross-border contracts extend shipping, customs clearance, and settlement cycles. Trade finance instruments—such as Letters of Credit, documentary collections, and export working capital lines—align financing with shipping milestones rather than tying up domestic cash.',
        bodyFr:
          'Les contrats à l’export allongent les délais logistiques, douaniers et d’encaissement. Les instruments de trade finance (crédit documentaire, remise documentaire, préfinancement export) alignent le financement sur les étapes d’expédition sans immobiliser la trésorerie domestique.',
      },
      {
        heading: 'Separating FX, country, and buyer risks',
        headingFr: 'Distinguer risque de change, risque pays et risque acheteur',
        body: 'Confirm settlement currency early, check whether export credit agencies cover your buyer’s jurisdiction, and coordinate bank guarantees or performance bonds before signing international tenders.',
        bodyFr:
          'Validez dès l’amont la devise de facturation, vérifiez l’éligibilité du pays acheteur auprès des agences export et anticipez les cautions de soumission ou de bonne exécution.',
      },
    ],
  },
  {
    id: 'risk-guarantees-protection',
    topic: 'Risk, Insurance & Guarantees',
    topicFr: 'Risques, assurances & garanties',
    title: 'Credit Guarantees, Collateral & Trade Credit Insurance Explained',
    titleFr: 'Garanties de crédit, sûretés et assurance-crédit : comprendre les rôles',
    summary:
      'Why public loan guarantees, asset collateral, and receivables insurance perform distinct legal functions alongside bank credit.',
    summaryFr:
      'Pourquoi garanties publiques, sûretés réelles et assurance-crédit jouent des rôles juridiques et financiers complémentaires.',
    readingTime: '4 min read',
    readingTimeFr: '4 min de lecture',
    relatedToolLabel: 'Open Guarantees & Protection Hub',
    relatedToolLabelFr: 'Ouvrir l’espace Garanties & Protection',
    relatedToolTo: '/guarantees',
    sections: [
      {
        heading: 'A guarantee is not a loan',
        headingFr: 'Une garantie n’est pas un financement',
        body: 'Public or mutual guarantee schemes share credit risk with your lending bank so the bank can approve a loan when physical collateral is limited. They do not disburse cash directly; your commercial bank remains the lender.',
        bodyFr:
          'Un fonds de garantie partage le risque avec votre banque pour faciliter l’octroi du crédit lorsque les sûretés matérielles sont limitées. Il ne verse pas de trésorerie directe : la banque reste l’établissement prêteur.',
      },
      {
        heading: 'Trade credit insurance protects receivables',
        headingFr: 'L’assurance-crédit protège le poste clients',
        body: 'Trade credit insurance indemnifies unpaid B2B invoices in the event of buyer insolvency or protracted default, strengthening both balance-sheet resilience and factoring eligibility.',
        bodyFr:
          'L’assurance-crédit indemnise vos factures impayées en cas de défaillance d’un acheteur, renforçant à la fois votre bilan et votre éligibilité à l’affacturage.',
      },
    ],
  },
  {
    id: 'business-growth-development',
    topic: 'Business Growth & Development',
    topicFr: 'Croissance & Développement',
    title: 'Preparing Your Company for Expansion, Acquisition or Capital Raising',
    titleFr: 'Préparer son entreprise à l’expansion, la reprise ou l’ouverture de capital',
    summary:
      'Aligning multi-year financial plans, governance documentation, and financing mix when scaling across markets.',
    summaryFr:
      'Aligner prévisions financières, gouvernance documentaire et structure de financement lors d’une phase de croissance ou d’implantation.',
    readingTime: '5 min read',
    readingTimeFr: '5 min de lecture',
    relatedToolLabel: 'Explore Business Development Hub',
    relatedToolLabelFr: 'Ouvrir Développement de l’entreprise',
    relatedToolTo: '/growth',
    sections: [
      {
        heading: 'Combining equity, senior debt, and advisory preparation',
        headingFr: 'Combiner fonds propres, dette senior et préparation stratégique',
        body: 'Major expansion steps—new facilities, foreign subsidiaries, or acquisitions—often exceed what short-term credit lines can support. Combining an audited multi-year diagnostic, a coherent business plan, and diversified funding layers prepares management for serious institutional review.',
        bodyFr:
          'Les étapes majeures de croissance (nouvelle usine, filiale à l’étranger, acquisition) exigent une préparation rigoureuse : diagnostic pluriannuel vérifié, business plan cohérent et combinaison équilibrée entre apports, dette moyen terme et quasi-fonds propres.',
      },
    ],
  },
];

export const FinancialEducationReader: React.FC = () => {
  const { lang, tr } = useLanguage();
  const [searchParams, setSearchParams] = useSearchParams();
  const [activeArticle, setActiveArticle] = useState<EducationArticle | null>(null);

  const articleParam = searchParams.get('article');
  useEffect(() => {
    if (articleParam) {
      const match = EDUCATION_ARTICLES.find((a) => a.id === articleParam);
      if (match) setActiveArticle(match);
    }
  }, [articleParam]);

  const handleCloseArticle = () => {
    setActiveArticle(null);
    if (searchParams.has('article')) {
      const next = new URLSearchParams(searchParams);
      next.delete('article');
      setSearchParams(next, { replace: true });
    }
  };

  return (
    <div>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
        {EDUCATION_ARTICLES.map((art, idx) => (
          <article
            key={art.id}
            className="bg-[#FAFAF8] border border-slate-200 rounded-xl p-6 flex flex-col justify-between gap-5 hover:border-[#102440] transition-colors"
          >
            <div className="space-y-2.5">
              <div className="flex items-center gap-2 text-xs text-slate-500">
                <span className="font-mono font-semibold text-[#A48449]">{String(idx + 1).padStart(2, '0')}</span>
                <span aria-hidden="true">·</span>
                <span>{lang === 'fr' ? art.topicFr : art.topic}</span>
                <span aria-hidden="true">·</span>
                <span>{lang === 'fr' ? art.readingTimeFr : art.readingTime}</span>
              </div>
              <h3 className="font-display text-base font-semibold text-[#102440] leading-snug">
                {lang === 'fr' ? art.titleFr : art.title}
              </h3>
              <p className="text-xs text-slate-600 leading-relaxed">{lang === 'fr' ? art.summaryFr : art.summary}</p>
            </div>
            <button
              type="button"
              onClick={() => setActiveArticle(art)}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#102440] hover:underline self-start"
            >
              <span>{tr('Read article', 'Lire l’article')}</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </article>
        ))}
      </div>

      {activeArticle && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/55 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label={lang === 'fr' ? activeArticle.titleFr : activeArticle.title}
        >
          <div className="bg-white border border-slate-200 rounded-xl max-w-2xl w-full max-h-[85vh] overflow-y-auto p-6 sm:p-8 space-y-5">
            <div className="flex items-start justify-between gap-4 border-b border-slate-100 pb-4">
              <div>
                <div className="text-xs text-slate-500">
                  {lang === 'fr' ? activeArticle.topicFr : activeArticle.topic} ·{' '}
                  {lang === 'fr' ? activeArticle.readingTimeFr : activeArticle.readingTime}
                </div>
                <h3 className="mt-1 font-display text-2xl font-bold text-[#102440]">
                  {lang === 'fr' ? activeArticle.titleFr : activeArticle.title}
                </h3>
              </div>
              <button
                type="button"
                onClick={handleCloseArticle}
                aria-label={tr('Close article', 'Fermer l’article')}
                className="p-1.5 text-slate-500 hover:text-[#102440] rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-4">
              {activeArticle.sections.map((sec) => (
                <div key={sec.heading} className="space-y-1.5">
                  <h4 className="font-display text-base font-semibold text-[#102440] flex items-center gap-2">
                    <BookOpen className="w-4 h-4 text-[#C6A66A]" />
                    <span>{lang === 'fr' ? sec.headingFr : sec.heading}</span>
                  </h4>
                  <p className="text-sm text-slate-700 leading-relaxed">{lang === 'fr' ? sec.bodyFr : sec.body}</p>
                </div>
              ))}
            </div>

            <div className="pt-4 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3">
              <Link
                to={activeArticle.relatedToolTo}
                onClick={handleCloseArticle}
                className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-[#102440] rounded-lg hover:bg-[#142C4B]"
              >
                <span>{lang === 'fr' ? activeArticle.relatedToolLabelFr : activeArticle.relatedToolLabel}</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
              <button
                type="button"
                onClick={handleCloseArticle}
                className="px-4 py-2 text-xs font-medium text-slate-700 border border-slate-300 rounded-lg"
              >
                {tr('Close', 'Fermer')}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
