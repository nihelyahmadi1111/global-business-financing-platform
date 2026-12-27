import React, { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ArrowRight, Building2, Coins, Compass, Factory, Globe, Layers, RefreshCw, Truck, Wallet } from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext.tsx';
import { trackEvent } from '../../services/analytics.ts';
import { FINANCING_TAXONOMY_BY_ID, type FinancingFamilyId } from '../../config/financingTaxonomy.ts';

export interface FinancingCategoryItem {
  key: string;
  title: string;
  titleFr: string;
  explanation: string;
  explanationFr: string;
  typicalUseCase: string;
  typicalUseCaseFr: string;
  typicalTerm: string;
  typicalTermFr: string;
  prepChecklist: string[];
  prepChecklistFr: string[];
  icon: React.FC<{ className?: string }>;
}

export const FINANCING_CATEGORIES: FinancingCategoryItem[] = [
  {
    key: 'investment_loan',
    title: 'Investment Loans',
    titleFr: 'Prêts d’investissement',
    explanation: 'Medium-to-long-term amortising facilities designed to finance productive assets and facility upgrades.',
    explanationFr: 'Financements amortissables à moyen et long terme destinés aux actifs productifs et équipements.',
    typicalUseCase: 'New production lines, real estate build-outs, energy efficiency retrofits, or software infrastructure.',
    typicalUseCaseFr: 'Nouvelles lignes de production, locaux, transition énergétique ou infrastructure informatique.',
    typicalTerm: '24 to 84+ months (indicative market structure)',
    typicalTermFr: '24 à 84 mois et plus (durée indicative de marché)',
    prepChecklist: ['Investment budget & vendor quotes', '3-year financial statements', 'Projected DSCR coverage'],
    prepChecklistFr: ['Budget et devis fournisseurs', 'Bilans et comptes sur 3 ans', 'Couverture prévisionnelle DSCR'],
    icon: Factory,
  },
  {
    key: 'working_capital',
    title: 'Working Capital Financing',
    titleFr: 'Financement du besoin en fonds de roulement',
    explanation: 'Revolving lines or short-term loans covering day-to-day operating timing gaps between suppliers and customers.',
    explanationFr: 'Lignes renouvelables ou crédits court terme couvrant les décalages de trésorerie d’exploitation.',
    typicalUseCase: 'Funding elevated receivables during growth periods, payroll continuity, and stock replenishment.',
    typicalUseCaseFr: 'Financement de l’encours clients en phase de croissance, masse salariale et réapprovisionnement.',
    typicalTerm: '3 to 24 months / revolving',
    typicalTermFr: '3 à 24 mois / renouvelable',
    prepChecklist: ['Working capital (WCR) calculation', 'Aged receivables & payables summary', 'Recent cash flow plan'],
    prepChecklistFr: ['Calcul du BFR', 'Balance âgée clients et fournisseurs', 'Plan de trésorerie récent'],
    icon: Wallet,
  },
  {
    key: 'equipment_finance',
    title: 'Equipment Financing',
    titleFr: 'Financement d’équipement',
    explanation: 'Asset-backed loans aligned with the economic lifespan of specific machinery, vehicles, or technical gear.',
    explanationFr: 'Crédits adossés à la durée de vie économique de machines, véhicules ou matériels spécialisés.',
    typicalUseCase: 'CNC machines, medical devices, commercial fleets, or automated packaging units.',
    typicalUseCaseFr: 'Machines-outils, équipements médicaux, flottes utilitaires ou chaînes automatisées.',
    typicalTerm: '24 to 60 months',
    typicalTermFr: '24 à 60 mois',
    prepChecklist: ['Pro-forma supplier invoice', 'Expected payback / ROI calculation', 'Maintenance & insurance plan'],
    prepChecklistFr: ['Facture pro-forma fournisseur', 'Calcul de retour sur investissement', 'Assurance et maintenance'],
    icon: Layers,
  },
  {
    key: 'leasing',
    title: 'Leasing',
    titleFr: 'Crédit-bail / Leasing',
    explanation: 'Structured asset usage agreements preserving upfront liquidity instead of tying cash into outright ownership.',
    explanationFr: 'Locations avec option d’achat préservant votre trésorerie initiale plutôt que d’immobiliser des capitaux.',
    typicalUseCase: 'Industrial machinery, logistics vehicles, IT hardware, and modular manufacturing installations.',
    typicalUseCaseFr: 'Outillage industriel, véhicules logistiques, parc informatique et unités modulaires.',
    typicalTerm: '24 to 60 months',
    typicalTermFr: '24 à 60 mois',
    prepChecklist: ['Equipment specification sheet', 'Operating cash flow capacity', 'Residual purchase preference'],
    prepChecklistFr: ['Fiche technique du matériel', 'Capacité d’autofinancement', 'Option de valeur résiduelle'],
    icon: Truck,
  },
  {
    key: 'factoring',
    title: 'Factoring',
    titleFr: 'Affacturage',
    explanation: 'Convert verified outstanding B2B customer invoices into immediate working liquidity without waiting for 60–90 day terms.',
    explanationFr: 'Transformez vos factures B2B validées en trésorerie immédiate sans attendre les délais de règlement.',
    typicalUseCase: 'Wholesale suppliers, B2B manufacturers, and staffing firms serving creditworthy enterprise buyers.',
    typicalUseCaseFr: 'Fournisseurs industriels, grossistes B2B et sociétés de services facturant des grands comptes.',
    typicalTerm: 'Aligned to invoice collection cycle (30–120 days)',
    typicalTermFr: 'Aligné sur le délai de règlement (30–120 jours)',
    prepChecklist: ['Customer concentration breakdown', 'Sample invoices & delivery proofs', 'Historical DSO trend'],
    prepChecklistFr: ['Répartition du poste clients', 'Exemples de factures et bons de livraison', 'Délai moyen de règlement'],
    icon: Coins,
  },
  {
    key: 'seasonal_financing',
    title: 'Seasonal Financing',
    titleFr: 'Crédit de campagne / saisonnier',
    explanation: 'Temporary credit buffers matched to predictable annual peak-production, harvest, or retail inventory build-ups.',
    explanationFr: 'Facilités temporaires calées sur les pics annuels de production, d’approvisionnement ou d’activité.',
    typicalUseCase: 'Pre-season raw material purchasing, hospitality refurbishments, or peak-quarter retail stock.',
    typicalUseCaseFr: 'Achats de matières avant saison, hôtellerie-tourisme ou constitution de stocks saisonniers.',
    typicalTerm: '3 to 12 months',
    typicalTermFr: '3 à 12 mois',
    prepChecklist: ['12-month cash flow seasonality table', 'Prior year seasonal revenue proof', 'Repayment peak window'],
    prepChecklistFr: ['Plan de trésorerie mensuel sur 12 mois', 'Historique saisonnier N-1', 'Calendrier de remboursement'],
    icon: RefreshCw,
  },
  {
    key: 'trade_finance',
    title: 'Trade Finance',
    titleFr: 'Financement du commerce international',
    explanation: 'Cross-border payment, documentary credit, and supply-chain instruments reducing international transaction risk.',
    explanationFr: 'Crédits documentaires et instruments de financement sécurisant vos échanges import-export.',
    typicalUseCase: 'Letters of credit, import/export working cycles, and multi-currency supplier settlement.',
    typicalUseCaseFr: 'Crédits documentaires, préfinancement export et règlements fournisseurs multidevises.',
    typicalTerm: 'Transaction cycle (30–180 days)',
    typicalTermFr: 'Cycle de transaction (30–180 jours)',
    prepChecklist: ['Export/import contract summaries', 'Counterparty jurisdictions', 'Multi-currency settlement needs'],
    prepChecklistFr: ['Contrats export/import', 'Pays des contreparties', 'Devises de règlement'],
    icon: Globe,
  },
  {
    key: 'business_expansion',
    title: 'Business Expansion Financing',
    titleFr: 'Financement de croissance et d’expansion',
    explanation: 'Blended senior debt, subordinated tranches, or growth capital supporting new branches, acquisitions, or market entry.',
    explanationFr: 'Combinaison de dette senior, quasi-fonds propres ou capital développement pour croissance externe ou filiales.',
    typicalUseCase: 'Opening regional subsidiaries, acquiring a complementary competitor, or scaling commercial distribution.',
    typicalUseCaseFr: 'Ouverture de filiales à l’étranger, croissance externe ou déploiement commercial.',
    typicalTerm: '36 to 84 months / tailored',
    typicalTermFr: '36 à 84 mois / sur mesure',
    prepChecklist: ['Complete 5-year Business Plan', 'Sources & Uses financing plan', 'Management track record'],
    prepChecklistFr: ['Business plan complet à 5 ans', 'Plan de financement emplois/ressources', 'Parcours de l’équipe dirigeante'],
    icon: Building2,
  },
];

const FAMILY_TO_CATEGORY_KEY: Record<FinancingFamilyId, string> = {
  A: 'working_capital',
  B: 'factoring',
  C: 'investment_loan',
  D: 'leasing',
  E: 'trade_finance',
  F: 'business_expansion',
};

const FINANCING_CATEGORIES_BY_KEY: Record<string, FinancingCategoryItem> = Object.fromEntries(
  FINANCING_CATEGORIES.map((c) => [c.key, c])
);

function mapTaxonomyToCategoryKey(taxonomyId: string | null): string | null {
  if (!taxonomyId) return null;
  if (taxonomyId === 'seasonal-credit') return 'seasonal_financing';
  if (taxonomyId === 'equipment-machinery-loan') return 'equipment_finance';
  if (taxonomyId === 'business-acquisition-loan' || taxonomyId === 'participatory-subordinated-loan') {
    return 'business_expansion';
  }
  const item = FINANCING_TAXONOMY_BY_ID[taxonomyId];
  if (!item) return null;
  return FAMILY_TO_CATEGORY_KEY[item.familyId];
}

export const FinancingCategoriesShowcase: React.FC = () => {
  const { lang, tr } = useLanguage();
  const [searchParams] = useSearchParams();
  const mechanismParam = searchParams.get('mechanism');
  const selectedMechanism = mechanismParam ? FINANCING_TAXONOMY_BY_ID[mechanismParam] : undefined;
  const mappedCategory = mapTaxonomyToCategoryKey(mechanismParam);

  const [selectedKey, setSelectedKey] = useState<string>(
    mappedCategory || FINANCING_CATEGORIES[0].key
  );

  useEffect(() => {
    if (mappedCategory) {
      setSelectedKey(mappedCategory);
    }
  }, [mappedCategory]);

  const selectedItem = FINANCING_CATEGORIES_BY_KEY[selectedKey];

  const handleSelect = (item: FinancingCategoryItem) => {
    setSelectedKey(item.key);
    trackEvent('financing_product_view', { financing_category: item.key });
  };

  return (
    <div className="space-y-6">
      {selectedMechanism && (
        <div className="bg-[#FAF8F3] border border-[#E4DED2] border-t-2 border-t-[#A07F4F] rounded-[3px] p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1.5 max-w-3xl">
            <div className="text-[11px] font-semibold uppercase tracking-wider text-[#A07F4F]">
              {tr('Selected from Guided Discovery', 'Sélectionné depuis le parcours guidé')} ·{' '}
              {lang === 'fr' ? selectedMechanism.nature_fr : selectedMechanism.nature} ·{' '}
              {lang === 'fr' ? selectedMechanism.duration_fr : selectedMechanism.duration_en}
            </div>
            <h3 className="font-display text-xl font-semibold text-[#10233F]">
              {lang === 'fr' ? selectedMechanism.name_fr : selectedMechanism.name_en}
            </h3>
            <p className="text-xs sm:text-sm text-[#1F2933]/85 leading-relaxed">
              {lang === 'fr' ? selectedMechanism.plainExplanation_fr : selectedMechanism.plainExplanation_en}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <Link
              to="/find-solution?objective=find-financing"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-[#10233F] bg-white border border-[#E4DED2] rounded-[2px] hover:border-[#10233F]"
            >
              <Compass className="w-3.5 h-3.5 text-[#A07F4F]" />
              <span>{tr('Refine guided answers', 'Affiner mon besoin')}</span>
            </Link>
            <Link
              to={`/auth/sign-up?type=business&taxonomyId=${encodeURIComponent(selectedMechanism.id)}`}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#10233F] rounded-[2px] hover:bg-[#142C4B]"
            >
              <span>{tr('Prepare financing dossier', 'Préparer mon dossier')}</span>
              <ArrowRight className="w-3.5 h-3.5 text-[#D6B178]" />
            </Link>
          </div>
        </div>
      )}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {FINANCING_CATEGORIES.map((item) => {
          const Icon = item.icon;
          const active = selectedKey === item.key;
          return (
            <div
              key={item.key}
              className={`rounded-xl border p-5 flex flex-col justify-between gap-4 transition-colors ${
                active
                  ? 'bg-[#102440] text-white border-[#102440]'
                  : 'bg-white text-[#263445] border-slate-200 hover:border-[#102440]'
              }`}
            >
              <div className="space-y-2.5">
                <Icon className={`w-5 h-5 ${active ? 'text-[#C6A66A]' : 'text-[#102440]'}`} />
                <h3 className={`font-display text-base font-semibold ${active ? 'text-white' : 'text-[#102440]'}`}>
                  {lang === 'fr' ? item.titleFr : item.title}
                </h3>
                <p className={`text-xs leading-relaxed ${active ? 'text-slate-200' : 'text-slate-600'}`}>
                  {lang === 'fr' ? item.explanationFr : item.explanation}
                </p>
                <div className={`pt-2 border-t text-[11px] ${active ? 'border-white/15 text-slate-300' : 'border-slate-100 text-slate-500'}`}>
                  <strong className={active ? 'text-white' : 'text-[#102440]'}>
                    {tr('Typical use:', 'Usage courant :')}
                  </strong>{' '}
                  {lang === 'fr' ? item.typicalUseCaseFr : item.typicalUseCase}
                </div>
              </div>
              <div className="flex items-center justify-between gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => handleSelect(item)}
                  className={`text-xs font-semibold underline-offset-2 hover:underline ${
                    active ? 'text-[#C6A66A]' : 'text-[#102440]'
                  }`}
                >
                  {active ? tr('Viewing guide below', 'Guide affiché ci-dessous') : tr('Learn more', 'En savoir plus')}
                </button>
                <Link
                  to="/financing-solutions"
                  onClick={() => trackEvent('financing_product_view', { financing_category: item.key })}
                  className={`inline-flex items-center gap-1 text-xs font-medium ${
                    active ? 'text-white hover:text-[#C6A66A]' : 'text-slate-600 hover:text-[#102440]'
                  }`}
                >
                  <span>{tr('Marketplace', 'Place de marché')}</span>
                  <ArrowRight className="w-3 h-3" />
                </Link>
              </div>
            </div>
          );
        })}
      </div>

      <div className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
        <div className="space-y-2 max-w-2xl">
          <div className="text-xs font-medium text-[#A48449]">
            {tr('Financing Guide', 'Guide de financement')} · {lang === 'fr' ? selectedItem.titleFr : selectedItem.title} ·{' '}
            {lang === 'fr' ? selectedItem.typicalTermFr : selectedItem.typicalTerm}
          </div>
          <h4 className="font-display text-lg font-semibold text-[#102440]">
            {tr(
              'Preparation checklist before approaching participating lenders',
              'Pièces à préparer avant de solliciter un établissement prêteur'
            )}
          </h4>
          <ul className="flex flex-wrap gap-x-6 gap-y-1.5 text-xs text-slate-700 pt-1">
            {(lang === 'fr' ? selectedItem.prepChecklistFr : selectedItem.prepChecklist).map((pt) => (
              <li key={pt}>· {pt}</li>
            ))}
          </ul>
          <p className="text-[11px] text-slate-500 pt-1">
            {tr(
              'Product availability, pricing, and eligibility depend on participating institutions’ active mandates and independent underwriting in your jurisdiction.',
              'La disponibilité, la tarification et l’éligibilité dépendent de la politique de crédit de chaque établissement dans votre pays.'
            )}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <Link
            to="/financing-solutions"
            className="px-4 py-2.5 text-xs font-semibold text-[#102440] border border-slate-300 rounded-lg hover:bg-slate-50 whitespace-nowrap"
          >
            {tr('Explore Financing Solutions', 'Voir les solutions de financement')}
          </Link>
          <Link
            to="/auth/sign-up?type=business"
            onClick={() => trackEvent('financing_request_start', { category: selectedItem.key })}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 text-xs font-semibold text-white bg-[#102440] rounded-lg hover:bg-[#142C4B] whitespace-nowrap"
          >
            <span>{tr('Prepare Request', 'Préparer une demande')}</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      </div>
    </div>
  );
};
