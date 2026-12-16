import type { CanonicalGoalId } from './solutionsSupportData.ts';

export interface HomeImageSlot {
  src: string;
  alt: string;
  altFr: string;
  focalPoint: string;
}

export const HOME_IMAGES = {
  'hero-1': {
    src: '/src/assets/images/hero_alpine_skyline_1796748307622.jpg',
    alt: 'Alpine lake city skyline at dawn with calm water reflections and historic stone bridges',
    altFr: 'Panorama d’une ville financière alpine au lever du jour reflétée dans un lac calme',
    focalPoint: '50% 45%',
  },
  'hero-2': {
    src: '/src/assets/images/hero_financial_advisory_1795441260607.jpg',
    alt: 'Two professionals reviewing structured financial documents in a sunlit contemporary office',
    altFr: 'Deux professionnels examinant des documents financiers structurés dans un bureau lumineux',
    focalPoint: '50% 35%',
  },
  'hero-3': {
    src: '/src/assets/images/hero_financial_papers_1796748309223.jpg',
    alt: 'Close-up of hands resting beside printed balance sheet statements on a natural oak desk',
    altFr: 'Gros plan sur des mains consultant un bilan financier imprimé sur un bureau en chêne',
    focalPoint: '50% 50%',
  },
  'hero-4': {
    src: '/src/assets/images/industrial_logistics_hub_1794909924601.jpg',
    alt: 'Wide calm view of an international trade logistics hub and industrial facility',
    altFr: 'Vue large et paisible d’une plateforme logistique et industrielle internationale',
    focalPoint: '50% 45%',
  },
  'hero-5': {
    src: '/src/assets/images/hero_european_street_1796748309129.jpg',
    alt: 'Historic European limestone boulevard beside contemporary institutional glass architecture',
    altFr: 'Boulevard européen historique en pierre bordé d’immeubles institutionnels contemporains',
    focalPoint: '50% 45%',
  },
  'hero-6': {
    src: '/src/assets/images/hero_architect_desk_1796748309888.jpg',
    alt: 'Advisory and architectural workspace desk with floor plans and bound project dossier',
    altFr: 'Bureau de conseil et d’architecture présentant plans détaillés et dossier de projet relié',
    focalPoint: '50% 45%',
  },
  'hero-7': {
    src: '/src/assets/images/corporate_team_consult_1795441260423.jpg',
    alt: 'Financial advisors and company executives seated around a meeting table in natural daylight',
    altFr: 'Conseillers financiers et dirigeants réunis autour d’une table en lumière naturelle',
    focalPoint: '50% 35%',
  },
  introCollage: [
    {
      src: '/src/assets/images/intro_stone_arch_detail_1796748309698.jpg',
      alt: 'Architectural detail of fluted limestone column and bronze glass atrium',
      altFr: 'Détail architectural d’une colonne en pierre calcaire et verrière en bronze',
      focalPoint: '50% 50%',
    },
    {
      src: '/src/assets/images/bank_building_exterior_1794909923789.jpg',
      alt: 'Classical stone facade of a European banking headquarters',
      altFr: 'Façade classique en pierre d’un siège bancaire européen',
      focalPoint: '50% 40%',
    },
    {
      src: '/src/assets/images/company_campus_glass_1794909924642.jpg',
      alt: 'Contemporary glass corporate headquarters in soft morning light',
      altFr: 'Siège d’entreprise contemporain en verre baigné d’une lumière matinale douce',
      focalPoint: '50% 45%',
    },
  ],
  howItWorks: {
    understand: {
      src: '/src/assets/images/hero_financial_papers_1796748309223.jpg',
      alt: 'Hands reviewing printed corporate financial statements and working notes',
      altFr: 'Analyse attentive d’états financiers imprimés et de notes de gestion',
      focalPoint: '50% 50%',
    },
    prepare: {
      src: '/src/assets/images/hero_architect_desk_1796748309888.jpg',
      alt: 'Structured project plans and bound corporate financing dossier on oak desk',
      altFr: 'Plans de projet structurés et dossier de financement relié sur un bureau',
      focalPoint: '50% 45%',
    },
    share: {
      src: '/src/assets/images/business_owner_office_1795441259990.jpg',
      alt: 'Company director preparing institutional disclosures in a quiet private office',
      altFr: 'Dirigeant d’entreprise préparant le partage confidentiel de son dossier',
      focalPoint: '50% 35%',
    },
  },
  transactionsExperts: {
    src: '/src/assets/images/corporate_team_consult_1795441260423.jpg',
    alt: 'Senior corporate finance consultants and executives reviewing transaction terms',
    altFr: 'Conseillers en finance d’entreprise et dirigeants examinant une opération stratégique',
    focalPoint: '50% 35%',
  },
  cityStrip: [
    {
      city: 'Zurich / Lucerne',
      cityFr: 'Zurich / Lucerne',
      src: '/src/assets/images/hero_alpine_skyline_1796748307622.jpg',
      alt: 'Swiss Alpine waterfront district at dawn',
      altFr: 'Quartier suisse au bord du lac à l’aube',
      focalPoint: '50% 50%',
    },
    {
      city: 'Paris / Brussels',
      cityFr: 'Paris / Bruxelles',
      src: '/src/assets/images/hero_european_street_1796748309129.jpg',
      alt: 'European limestone avenue and modern glass institutions',
      altFr: 'Avenue européenne en pierre de taille et façades institutionnelles',
      focalPoint: '50% 50%',
    },
    {
      city: 'Frankfurt / Luxembourg',
      cityFr: 'Francfort / Luxembourg',
      src: '/src/assets/images/hero_corporate_building_1794909923311.jpg',
      alt: 'Modern European corporate architecture in morning daylight',
      altFr: 'Architecture financière européenne contemporaine à la lumière du matin',
      focalPoint: '50% 40%',
    },
    {
      city: 'Amsterdam / Rotterdam',
      cityFr: 'Amsterdam / Rotterdam',
      src: '/src/assets/images/industrial_logistics_hub_1794909924601.jpg',
      alt: 'European industrial logistics corridor at sunrise',
      altFr: 'Corridor logistique et industriel européen au lever du soleil',
      focalPoint: '50% 50%',
    },
    {
      city: 'Geneva / Basel',
      cityFr: 'Genève / Bâle',
      src: '/src/assets/images/bank_building_exterior_1794909923789.jpg',
      alt: 'Historic institutional facade in calm morning light',
      altFr: 'Façade institutionnelle historique baignée d’une lumière matinale',
      focalPoint: '50% 40%',
    },
    {
      city: 'European Financial Dusk',
      cityFr: 'Horizon financier européen',
      src: '/src/assets/images/final_cta_european_dusk_1796748309702.jpg',
      alt: 'European riverfront skyline at dusk',
      altFr: 'Panorama fluvial européen au crépuscule',
      focalPoint: '50% 55%',
    },
  ],
  finalCta: {
    src: '/src/assets/images/final_cta_european_dusk_1796748309702.jpg',
    alt: 'Wide European riverfront skyline bathed in golden twilight',
    altFr: 'Panorama fluvial européen baigné d’une lumière dorée au crépuscule',
    focalPoint: '50% 55%',
  },
} as const;

export type HeroImageKey = 'hero-1' | 'hero-2' | 'hero-3' | 'hero-4' | 'hero-5' | 'hero-6' | 'hero-7';

export const GOAL_TO_HERO_KEY: Record<CanonicalGoalId, HeroImageKey> = {
  'find-financing': 'hero-1',
  'understand-financial-health': 'hero-2',
  'protect-my-business': 'hero-3',
  'expand-abroad': 'hero-4',
  'find-partner-subcontractor': 'hero-5',
  'buy-sell-value-company': 'hero-6',
  'find-professional-support': 'hero-7',
};
