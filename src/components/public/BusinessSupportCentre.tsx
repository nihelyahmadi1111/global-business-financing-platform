import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, BookOpen, Briefcase, Compass, GraduationCap, Users, X } from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext.tsx';
import { useWorkspace } from '../../context/WorkspaceContext.tsx';
import { trackEvent } from '../../services/analytics.ts';
import { ArchitecturalImage, PLATFORM_IMAGES } from '../MediaVisuals.tsx';

export type SupportPillarKey = 'start' | 'manage' | 'grow' | 'learn' | 'experts';

type ExpertCategory =
  | 'all'
  | 'accountants'
  | 'chartered_accountants'
  | 'financial_consultants'
  | 'business_consultants'
  | 'strategy_consultants'
  | 'business_trainers';

interface DemoExpertProfile {
  id: string;
  name: string;
  nameFr: string;
  category: Exclude<ExpertCategory, 'all'>;
  serviceType: string;
  serviceTypeFr: string;
  focusAreas: string[];
  focusAreasFr: string[];
  regionScope: string;
  regionScopeFr: string;
  languages: string;
  languagesFr: string;
  summary: string;
  summaryFr: string;
}

const DEMO_EXPERTS: DemoExpertProfile[] = [
  {
    id: 'demo-exp-1',
    name: 'Helvetia Audit & Advisory (Demo Profile)',
    nameFr: 'Helvetia Audit & Conseil (Profil démo)',
    category: 'chartered_accountants',
    serviceType: 'Paid Professional Service (Demo)',
    serviceTypeFr: 'Service professionnel payant (Démo)',
    focusAreas: ['Multi-year Balance Sheet review', 'Statutory audit readiness', 'Tax compliance'],
    focusAreasFr: ['Revue du bilan pluriannuel', 'Préparation à l’audit légal', 'Conformité fiscale'],
    regionScope: 'Switzerland & Cross-Border Europe',
    regionScopeFr: 'Suisse et Europe transfrontalière',
    languages: 'English, French, German',
    languagesFr: 'Anglais, français, allemand',
    summary:
      'Illustrative chartered accounting practice profile supporting SME financial statement validation and lender reporting.',
    summaryFr:
      'Profil illustratif de cabinet d’expertise comptable accompagnant la validation des états financiers et la présentation aux banques.',
  },
  {
    id: 'demo-exp-2',
    name: 'EuroMed Corporate Finance Advisors (Demo Profile)',
    nameFr: 'EuroMed Finance d’Entreprise (Profil démo)',
    category: 'financial_consultants',
    serviceType: 'Paid Professional Service (Demo)',
    serviceTypeFr: 'Service professionnel payant (Démo)',
    focusAreas: ['Debt structuring', 'DSCR & WCR optimization', 'Bank dossier preparation'],
    focusAreasFr: ['Structuration de dette', 'Optimisation DSCR et BFR', 'Préparation de dossier bancaire'],
    regionScope: 'Europe & Mediterranean Trade',
    regionScopeFr: 'Europe et échanges méditerranéens',
    languages: 'French, English',
    languagesFr: 'Français, anglais',
    summary:
      'Illustrative corporate finance advisory profile preparing investment loan memoranda and working capital models.',
    summaryFr:
      'Profil illustratif de conseil financier préparant des dossiers d’investissement et modèles de trésorerie.',
  },
  {
    id: 'demo-exp-3',
    name: 'Meridian SME Accounting Group (Demo Profile)',
    nameFr: 'Groupe Comptable Meridian PME (Profil démo)',
    category: 'accountants',
    serviceType: 'Paid Professional Service (Demo)',
    serviceTypeFr: 'Service professionnel payant (Démo)',
    focusAreas: ['Bookkeeping setup', 'Payroll & VAT controls', 'Monthly management reporting'],
    focusAreasFr: ['Tenue comptable', 'Paie et contrôles TVA', 'Suivi mensuel de gestion'],
    regionScope: 'International Remote',
    regionScopeFr: 'International à distance',
    languages: 'English, French',
    languagesFr: 'Anglais, français',
    summary:
      'Illustrative accounting partner profile specializing in transition from manual spreadsheets to structured reporting.',
    summaryFr:
      'Profil illustratif de partenaire comptable spécialisé dans la structuration des tableaux de gestion.',
  },
  {
    id: 'demo-exp-4',
    name: 'Nordic Growth & Export Practice (Demo Profile)',
    nameFr: 'Cabinet Croissance & Export (Profil démo)',
    category: 'strategy_consultants',
    serviceType: 'Paid Professional Service (Demo)',
    serviceTypeFr: 'Service professionnel payant (Démo)',
    focusAreas: ['Market entry strategy', 'Competitive positioning', 'Export financing readiness'],
    focusAreasFr: ['Stratégie d’entrée marché', 'Positionnement concurrentiel', 'Financement export'],
    regionScope: 'Europe & North America',
    regionScopeFr: 'Europe et Amérique du Nord',
    languages: 'English, French',
    languagesFr: 'Anglais, français',
    summary:
      'Illustrative strategy consultancy helping industrial and B2B services companies prepare international expansion plans.',
    summaryFr:
      'Profil illustratif de conseil stratégique accompagnant les entreprises industrielles et B2B à l’international.',
  },
  {
    id: 'demo-exp-5',
    name: 'Enterprise Operations Advisory (Demo Profile)',
    nameFr: 'Conseil Opérationnel Entreprise (Profil démo)',
    category: 'business_consultants',
    serviceType: 'Paid Professional Service (Demo)',
    serviceTypeFr: 'Service professionnel payant (Démo)',
    focusAreas: ['Unit economics', 'Cost discipline', 'Supply chain & capacity planning'],
    focusAreasFr: ['Marges unitaires', 'Maîtrise des coûts', 'Chaîne logistique et capacités'],
    regionScope: 'Global Configurable',
    regionScopeFr: 'Couverture internationale',
    languages: 'English, French',
    languagesFr: 'Anglais, français',
    summary:
      'Illustrative operational consulting profile supporting business owners ahead of major capital expenditures.',
    summaryFr:
      'Profil illustratif de conseil opérationnel accompagnant les dirigeants avant un programme d’investissement.',
  },
  {
    id: 'demo-exp-6',
    name: 'SME Financial Literacy Academy (Demo Profile)',
    nameFr: 'Académie Financière PME (Profil démo)',
    category: 'business_trainers',
    serviceType: 'Introductory Session (Demo)',
    serviceTypeFr: 'Session introductive (Démo)',
    focusAreas: ['Balance sheet workshops', 'Cash flow forecasting', 'Credit committee preparation'],
    focusAreasFr: ['Ateliers lecture du bilan', 'Prévisions de trésorerie', 'Préparation comité bancaire'],
    regionScope: 'Online Cohorts (Global)',
    regionScopeFr: 'Sessions en ligne',
    languages: 'English, French',
    languagesFr: 'Anglais, français',
    summary:
      'Illustrative training partner offering structured workshops for founders and finance managers.',
    summaryFr:
      'Profil illustratif de partenaire formation proposant des ateliers pratiques pour dirigeants et responsables financiers.',
  },
];

export const BusinessSupportCentre: React.FC<{
  initialPillar?: SupportPillarKey;
}> = ({ initialPillar = 'start' }) => {
  const { lang, tr } = useLanguage();
  const { apiRequest, toast } = useWorkspace();
  const [activePillar, setActivePillar] = useState<SupportPillarKey>(initialPillar);
  const [expertCategory, setExpertCategory] = useState<ExpertCategory>('all');
  const [consultTarget, setConsultTarget] = useState<DemoExpertProfile | null>(null);
  const [consultForm, setConsultForm] = useState({ name: '', email: '', company: '', topic: '' });
  const [submitting, setSubmitting] = useState(false);
  const [submittedRef, setSubmittedRef] = useState<string | null>(null);

  const pillars = [
    {
      key: 'start' as const,
      title: tr('A. Start Your Business', 'A. Créer votre entreprise'),
      subtitle: tr(
        'Foundational resources to turn a concept into a bankable commercial entity.',
        'Ressources essentielles pour transformer un projet en entreprise structurée.'
      ),
      tierLabel: tr('Free Platform Resources', 'Ressources gratuites'),
      icon: Compass,
      items: [
        {
          title: tr('Business Creation Guide', 'Guide de création d’entreprise'),
          detail: tr(
            'Step-by-step structuring of legal form, ownership, and registration.',
            'Structuration étape par étape de la forme juridique, de l’actionnariat et de l’immatriculation.'
          ),
          to: '/resources?tab=blueprint',
        },
        {
          title: tr('Business Model Resources', 'Modèle économique (Canvas)'),
          detail: tr(
            'Interactive 9-block canvas for value, customers, and revenue streams.',
            'Canevas interactif en 9 blocs pour la proposition de valeur, les clients et les revenus.'
          ),
          to: '/resources?tab=blueprint',
        },
        {
          title: tr('Business Plan Templates', 'Modèles de Business Plan'),
          detail: tr(
            '10-section starter blueprint connected to your platform workspace.',
            'Trame structurée en 10 parties reliée à votre espace entreprise.'
          ),
          to: '/business/business-plan',
        },
        {
          title: tr('Initial Financial Planning', 'Prévisions financières initiales'),
          detail: tr(
            'Estimate break-even volume, launch capex, and initial cash runway.',
            'Estimez votre seuil de rentabilité, vos investissements de départ et votre trésorerie.'
          ),
          to: '/resources?tab=tools&tool=breakeven',
        },
        {
          title: tr('Company Profile Guidance', 'Fiche profil entreprise'),
          detail: tr(
            'Organize legal details and readiness milestones for partners.',
            'Rassemblez vos données juridiques et jalons clés pour vos partenaires.'
          ),
          to: '/auth/sign-up?type=business',
        },
      ],
    },
    {
      key: 'manage' as const,
      title: tr('B. Manage Your Business', 'B. Piloter votre activité'),
      subtitle: tr(
        'Day-to-day financial governance, liquidity control, and operational discipline.',
        'Pilotage financier courant, suivi de liquidité et discipline opérationnelle.'
      ),
      tierLabel: tr('Free Platform Resources', 'Ressources gratuites'),
      icon: Briefcase,
      items: [
        {
          title: tr('Financial Management Guides', 'Guides de gestion financière'),
          detail: tr(
            'Track margins, debt coverage, and balance sheet health monthly.',
            'Suivez marges, couverture de dette et équilibre du bilan chaque mois.'
          ),
          to: '/resources?tab=education',
        },
        {
          title: tr('Cash-Flow Management', 'Gestion de trésorerie'),
          detail: tr(
            'Simulate 6-month operating inflows, payroll, and debt instalments.',
            'Simulez sur 6 mois encaissements, charges de personnel et échéances de crédit.'
          ),
          to: '/resources?tab=tools&tool=cashflow',
        },
        {
          title: tr('Understanding Financial Statements', 'Comprendre les états financiers'),
          detail: tr(
            'Clear guidance on Assets, Liabilities, Income Statement, and Cash Flow.',
            'Lecture claire de l’Actif, du Passif, du Compte de Résultat et des Flux de Trésorerie.'
          ),
          to: '/business/diagnostic',
        },
        {
          title: tr('Budgeting & Cost Control', 'Budget et maîtrise des coûts'),
          detail: tr(
            'Monitor fixed overhead vs. variable unit costs.',
            'Suivez l’équilibre entre charges fixes et coûts variables unitaires.'
          ),
          to: '/resources?tab=tools&tool=breakeven',
        },
        {
          title: tr('Managing Employees & Administration', 'Organisation et équipes'),
          detail: tr(
            'Align workforce productivity ratios with revenue growth.',
            'Alignez l’évolution des effectifs et des charges de structure sur le chiffre d’affaires.'
          ),
          to: '/business/profile',
        },
      ],
    },
    {
      key: 'grow' as const,
      title: tr('C. Grow Your Business', 'C. Développer votre entreprise'),
      subtitle: tr(
        'Analytical planning tools for expansion, new equipment, and international markets.',
        'Outils d’analyse pour vos investissements, équipements et développements export.'
      ),
      tierLabel: tr('Free Platform Resources', 'Ressources gratuites'),
      icon: BookOpen,
      items: [
        {
          title: tr('Market Research & Competitor Analysis', 'Étude de marché et concurrence'),
          detail: tr(
            'Document addressable demand and peer positioning in your plan.',
            'Documentez la demande cible et le positionnement concurrentiel dans votre dossier.'
          ),
          to: '/business/business-plan?tab=swot',
        },
        {
          title: tr('SWOT & Strategic Readiness', 'SWOT et diagnostic stratégique'),
          detail: tr(
            'Evaluate internal strengths, operational risks, and market threats.',
            'Évaluez forces internes, vulnérabilités opérationnelles et opportunités marché.'
          ),
          to: '/business/business-plan?tab=swot',
        },
        {
          title: tr('Marketing Strategy Framework', 'Plan d’action commercial'),
          detail: tr(
            'Connect commercial pipeline investments to expected turnover.',
            'Reliez vos efforts commerciaux à la trajectoire de chiffre d’affaires.'
          ),
          to: '/business/business-plan',
        },
        {
          title: tr('Investment Planning & ROI', 'Plan d’investissement et ROI'),
          detail: tr(
            'Compute payback period, NPV, and IRR before borrowing.',
            'Calculez délai de récupération, VAN et TRI avant de solliciter un crédit.'
          ),
          to: '/resources?tab=tools&tool=investment',
        },
        {
          title: tr('Export Preparation & Trade Finance', 'Préparation export et financement du commerce'),
          detail: tr(
            'Prepare multi-currency financing needs for cross-border trade.',
            'Structurez vos besoins multidevises pour le négoce et l’international.'
          ),
          to: '/financing-solutions',
        },
      ],
    },
    {
      key: 'learn' as const,
      title: tr('D. Learn and Develop', 'D. Apprendre et progresser'),
      subtitle: tr(
        'Practical financial education designed for entrepreneurs and finance teams.',
        'Contenus pédagogiques pratiques conçus pour dirigeants et responsables financiers.'
      ),
      tierLabel: tr('Free Educational Library', 'Bibliothèque éducative gratuite'),
      icon: GraduationCap,
      items: [
        {
          title: tr('Financial Education Library', 'Bibliothèque d’éducation financière'),
          detail: tr(
            'Plain-language articles on Balance Sheet, EBITDA, WCR, and DSCR.',
            'Articles accessibles sur le Bilan, l’EBITDA, le BFR et le DSCR.'
          ),
          to: '/resources?tab=education',
        },
        {
          title: tr('Business Finance Tutorials', 'Guides d’analyse bancaire'),
          detail: tr(
            'Practical walkthroughs of how credit analysts review dossiers.',
            'Décryptage des critères retenus par les analystes lors de l’étude d’un dossier.'
          ),
          to: '/resources?tab=education',
        },
        {
          title: tr('Interactive Video & Webinar Series', 'Ateliers et webinaires'),
          detail: tr(
            'Scheduled cohort topics on cash planning and bank preparation (Demo schedule).',
            'Sessions thématiques sur le pilotage de trésorerie et la relation bancaire (calendrier démo).'
          ),
          to: '/contact',
        },
        {
          title: tr('Downloadable Preparation Checklists', 'Listes de préparation'),
          detail: tr(
            'Pre-application document and financial statement checklists.',
            'Listes de contrôle des pièces comptables et justificatifs avant soumission.'
          ),
          to: '/how-it-works',
        },
      ],
    },
    {
      key: 'experts' as const,
      title: tr('E. Find Professional Support', 'E. Trouver un expert'),
      subtitle: tr(
        'Connect with accountants, financial consultants, strategy advisors, and trainers.',
        'Échangez avec des comptables, consultants financiers, conseillers en stratégie et formateurs.'
      ),
      tierLabel: tr('Paid Advisory Directory (Demo Profiles)', 'Annuaire de conseil (Profils démo)'),
      icon: Users,
      items: [],
    },
  ];

  const categoryLabels: { id: ExpertCategory; label: string }[] = [
    { id: 'all', label: tr('All', 'Tous') },
    { id: 'accountants', label: tr('Accountants', 'Comptables') },
    { id: 'chartered_accountants', label: tr('Chartered Accountants', 'Experts-comptables') },
    { id: 'financial_consultants', label: tr('Financial Consultants', 'Consultants financiers') },
    { id: 'business_consultants', label: tr('Business Consultants', 'Conseils en gestion') },
    { id: 'strategy_consultants', label: tr('Strategy Consultants', 'Consultants stratégie') },
    { id: 'business_trainers', label: tr('Business Trainers', 'Formateurs') },
  ];

  const categoryLabelMap = Object.fromEntries(
    categoryLabels.map((c) => [c.id, c.label])
  ) as Record<ExpertCategory, string>;

  const getCategoryLabel = (cat: ExpertCategory) => categoryLabelMap[cat];

  const filteredExperts = useMemo(() => {
    if (expertCategory === 'all') return DEMO_EXPERTS;
    return DEMO_EXPERTS.filter((e) => e.category === expertCategory);
  }, [expertCategory]);

  const currentPillar = pillars.find((p) => p.key === activePillar) || pillars[0];

  const handleSelectPillar = (key: SupportPillarKey) => {
    setActivePillar(key);
    if (key === 'experts') {
      trackEvent('expert_directory_open', { source: 'support_centre' });
    }
  };

  const handleSubmitConsult = async (e: React.FormEvent, target: DemoExpertProfile) => {
    e.preventDefault();
    if (!consultForm.name.trim() || !consultForm.email.includes('@') || !consultForm.topic.trim()) {
      toast(
        tr(
          'Please complete your name, valid email, and consultation topic.',
          'Veuillez renseigner votre nom, un e-mail valide et le sujet de la consultation.'
        ),
        'error'
      );
      return;
    }
    setSubmitting(true);
    try {
      const targetName = lang === 'fr' ? target.nameFr : target.name;
      const res = await apiRequest<{ inquiry: { id: string } }>('/api/public/contact', {
        method: 'POST',
        body: JSON.stringify({
          name: consultForm.name.trim(),
          email: consultForm.email.trim(),
          organization: consultForm.company.trim() || undefined,
          subject: `Consultation Request — ${targetName}`,
          message: consultForm.topic.trim(),
        }),
      });
      setSubmittedRef(res.inquiry.id);
      toast(
        tr('Demo consultation inquiry logged in support queue.', 'Demande de consultation enregistrée.'),
        'success'
      );
    } catch {
      // handled
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center bg-[#FAFAF8] border border-slate-200 rounded-xl p-5 sm:p-6">
        <div className="lg:col-span-8 space-y-1.5">
          <div className="text-xs font-semibold text-[#A48449]">
            {tr('International Business Support Centre', 'Centre international d’accompagnement')}
          </div>
          <h3 className="font-display text-xl font-semibold text-[#102440]">
            {tr(
              'Structured guidance from startup planning to institutional financing readiness',
              'Un accompagnement structuré de la création d’entreprise au financement bancaire'
            )}
          </h3>
          <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
            {tr(
              'Educational guides, calculators, and planning templates are free to use. Independent accounting, audit, and consulting engagements with third-party professionals are separate paid advisory services governed by your consent.',
              'Les guides pratiques, calculateurs et trames sont gratuits. Les missions comptables, d’audit ou de conseil avec des professionnels tiers relèvent de prestations indépendantes soumises à votre accord.'
            )}
          </p>
        </div>
        <div className="lg:col-span-4 h-36 rounded-lg overflow-hidden border border-slate-200">
          <ArchitecturalImage
            src={PLATFORM_IMAGES.corporateTeamConsult}
            alt={tr(
              'Financial consultants reviewing project blueprints and statements with business executive',
              'Conseillers financiers examinant des états financiers avec un dirigeant'
            )}
            className="w-full h-full object-cover"
          />
        </div>
      </div>

      <div className="flex flex-wrap gap-2 border-b border-slate-200 pb-4">
        {pillars.map((p) => {
          const Icon = p.icon;
          const active = activePillar === p.key;
          return (
            <button
              key={p.key}
              type="button"
              onClick={() => handleSelectPillar(p.key)}
              className={`inline-flex items-center gap-2 px-4 py-2 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 ${
                active
                  ? 'bg-[#102440] text-white'
                  : 'bg-white text-[#263445] border border-slate-200 hover:border-[#102440]'
              }`}
            >
              <Icon className={`w-3.5 h-3.5 ${active ? 'text-[#C6A66A]' : 'text-slate-500'}`} />
              <span>{p.title}</span>
            </button>
          );
        })}
      </div>

      <div className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-4">
          <div>
            <div className="text-xs font-medium text-[#A48449]">{currentPillar.tierLabel}</div>
            <h4 className="mt-1 font-display text-xl font-semibold text-[#102440]">{currentPillar.title}</h4>
            <p className="mt-1 text-sm text-slate-600">{currentPillar.subtitle}</p>
          </div>
          {activePillar !== 'experts' && (
            <button
              type="button"
              onClick={() => handleSelectPillar('experts')}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#102440] underline whitespace-nowrap shrink-0"
            >
              <span>{tr('Browse Professional Directory', 'Parcourir l’annuaire d’experts')}</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        {activePillar !== 'experts' ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {currentPillar.items.map((item) => (
              <Link
                key={item.title}
                to={item.to}
                className="group p-5 rounded-lg bg-[#FAFAF8] border border-slate-200 hover:border-[#102440] transition-colors flex flex-col justify-between gap-3"
              >
                <div>
                  <div className="text-sm font-semibold text-[#102440] group-hover:underline">{item.title}</div>
                  <p className="mt-1.5 text-xs text-slate-600 leading-relaxed">{item.detail}</p>
                </div>
                <span className="inline-flex items-center gap-1 text-xs font-medium text-[#102440]">
                  <span>{tr('Open resource', 'Ouvrir la ressource')}</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </span>
              </Link>
            ))}
          </div>
        ) : (
          <div className="space-y-5">
            <div className="p-3.5 rounded-lg bg-[#F2F4F7] border border-slate-200 text-xs text-slate-700">
              <strong>{tr('Transparency Notice:', 'Mention de transparence :')}</strong>{' '}
              {tr(
                'The entries below are clearly labelled demonstration profiles showing how verified Chartered Accountants, Consultants, and Trainers appear once onboarded. No real practitioner credentials or ratings are fabricated.',
                'Les fiches ci-dessous sont des profils de démonstration illustrant la présentation des experts-comptables, consultants et formateurs habilités.'
              )}
            </div>

            <div className="flex flex-wrap gap-1.5">
              {categoryLabels.map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setExpertCategory(cat.id)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                    expertCategory === cat.id
                      ? 'bg-[#102440] text-white'
                      : 'bg-[#F2F4F7] text-[#263445] hover:bg-slate-200'
                  }`}
                >
                  {cat.label}
                </button>
              ))}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {filteredExperts.map((exp) => (
                <div
                  key={exp.id}
                  className="p-5 rounded-lg bg-[#FAFAF8] border border-slate-200 flex flex-col justify-between gap-4"
                >
                  <div className="space-y-2">
                    <div className="text-[11px] font-medium text-[#A48449]">
                      {getCategoryLabel(exp.category)} · {lang === 'fr' ? exp.serviceTypeFr : exp.serviceType}
                    </div>
                    <h5 className="font-display text-base font-semibold text-[#102440]">
                      {lang === 'fr' ? exp.nameFr : exp.name}
                    </h5>
                    <p className="text-xs text-slate-600 leading-relaxed">
                      {lang === 'fr' ? exp.summaryFr : exp.summary}
                    </p>
                    <div className="pt-2 border-t border-slate-200/80 space-y-1 text-xs text-slate-700">
                      <div>
                        <span className="text-slate-500">{tr('Expertise:', 'Domaines :')} </span>
                        {(lang === 'fr' ? exp.focusAreasFr : exp.focusAreas).join(' · ')}
                      </div>
                      <div>
                        <span className="text-slate-500">{tr('Coverage:', 'Zone :')} </span>
                        {lang === 'fr' ? exp.regionScopeFr : exp.regionScope} ({lang === 'fr' ? exp.languagesFr : exp.languages})
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-200">
                    <button
                      type="button"
                      onClick={() => {
                        setConsultTarget(exp);
                        setSubmittedRef(null);
                      }}
                      className="px-3.5 py-2 text-xs font-semibold text-white bg-[#102440] rounded-lg hover:bg-[#142C4B]"
                    >
                      {tr('Request Consultation', 'Demander un rendez-vous')}
                    </button>
                    <Link
                      to="/auth/sign-up?type=partner"
                      className="text-xs font-medium text-[#102440] hover:underline"
                    >
                      {tr('Join as Partner', 'Devenir partenaire')}
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {consultTarget && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/55 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label={tr('Request Consultation', 'Demande de consultation')}
        >
          <div className="bg-white border border-slate-200 rounded-xl max-w-lg w-full p-6 space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <div className="text-xs font-medium text-[#A48449]">
                  {getCategoryLabel(consultTarget.category)} · {tr('Demo Inquiry', 'Demande démo')}
                </div>
                <h4 className="mt-1 font-display text-lg font-semibold text-[#102440]">
                  {lang === 'fr' ? consultTarget.nameFr : consultTarget.name}
                </h4>
              </div>
              <button
                type="button"
                onClick={() => setConsultTarget(null)}
                aria-label={tr('Close modal', 'Fermer la fenêtre')}
                className="p-1.5 text-slate-500 hover:text-[#102440] rounded-lg"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {submittedRef ? (
              <div className="space-y-3 py-2">
                <p className="text-sm text-[#102440] font-medium">
                  {tr(`Consultation request recorded (${submittedRef}).`, `Demande enregistrée (${submittedRef}).`)}
                </p>
                <p className="text-xs text-slate-600">
                  {tr(
                    'In this demonstration environment, consultation requests are persisted in the platform support queue. Once registered, you can also authorize your Chartered Accountant directly inside Company Profile.',
                    'Dans cet environnement de démonstration, la demande est transmise à la file support. Une fois inscrit, vous pouvez également habiliter votre expert-comptable dans votre profil entreprise.'
                  )}
                </p>
                <button
                  type="button"
                  onClick={() => setConsultTarget(null)}
                  className="px-4 py-2 text-xs font-semibold text-white bg-[#102440] rounded-lg"
                >
                  {tr('Done', 'Fermer')}
                </button>
              </div>
            ) : (
              <form onSubmit={(e) => handleSubmitConsult(e, consultTarget)} className="space-y-3.5">
                <p className="text-xs text-slate-600">
                  {tr(
                    'Submit a consultation inquiry. Paid professional services are scoped directly between your company and the advisor.',
                    'Envoyez une demande de prise de contact. Les modalités d’intervention sont convenues directement avec le conseiller.'
                  )}
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-[#263445] mb-1">
                      {tr('Your Name *', 'Votre nom *')}
                    </label>
                    <input
                      type="text"
                      required
                      value={consultForm.name}
                      onChange={(e) => setConsultForm((f) => ({ ...f, name: e.target.value }))}
                      className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#263445] mb-1">
                      {tr('Work Email *', 'E-mail professionnel *')}
                    </label>
                    <input
                      type="email"
                      required
                      value={consultForm.email}
                      onChange={(e) => setConsultForm((f) => ({ ...f, email: e.target.value }))}
                      className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#263445] mb-1">
                    {tr('Company Name (Optional)', 'Entreprise (optionnel)')}
                  </label>
                  <input
                    type="text"
                    value={consultForm.company}
                    onChange={(e) => setConsultForm((f) => ({ ...f, company: e.target.value }))}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#263445] mb-1">
                    {tr('Advisory Topic *', 'Sujet de la consultation *')}
                  </label>
                  <textarea
                    rows={3}
                    required
                    value={consultForm.topic}
                    onChange={(e) => setConsultForm((f) => ({ ...f, topic: e.target.value }))}
                    placeholder={tr(
                      'e.g. Review FY 2025 balance sheet & prepare equipment loan request',
                      'ex. Revue du bilan 2025 et préparation d’un dossier d’investissement matériel'
                    )}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                  />
                </div>
                <div className="flex justify-end gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => setConsultTarget(null)}
                    className="px-4 py-2 text-xs font-medium text-slate-700 border border-slate-300 rounded-lg"
                  >
                    {tr('Cancel', 'Annuler')}
                  </button>
                  <button
                    type="submit"
                    disabled={submitting}
                    className="px-4 py-2 text-xs font-semibold text-white bg-[#102440] rounded-lg hover:bg-[#142C4B] disabled:opacity-50"
                  >
                    {submitting ? tr('Sending...', 'Envoi...') : tr('Send Consultation Request', 'Envoyer la demande')}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
