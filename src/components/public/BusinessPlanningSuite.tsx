import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, CheckCircle2, FileText, Layers, TrendingUp, Wallet } from 'lucide-react';
import {
  CurrencyRequiredBanner,
  CurrencySelector,
  CurrencySwitchConfirmPanel,
} from '../CurrencySelector.tsx';
import { useLanguage } from '../../context/LanguageContext.tsx';
import { trackEvent } from '../../services/analytics.ts';
import { formatIntlCurrency, isValidCurrencyCode } from '../../utils/currencies.ts';

type PlanningTab = 'starter' | 'canvas' | 'budget' | 'financing';

function parseNumeric(raw: string): number {
  const n = Number(raw);
  return Number.isFinite(n) ? Math.max(0, n) : 0;
}

export const BusinessPlanningSuite: React.FC = () => {
  const { lang, tr } = useLanguage();
  const [activeTab, setActiveTab] = useState<PlanningTab>('starter');
  const [currency, setCurrency] = useState<string>('');
  const hasCurrency = isValidCurrencyCode(currency);
  const [pendingSwitch, setPendingSwitch] = useState<string | null>(null);

  const starterModules = [
    {
      key: tr('Business description', 'Présentation de l’entreprise'),
      hint: tr(
        'Legal activity, history, mission, and value created.',
        'Activité légale, historique, mission et création de valeur.'
      ),
    },
    {
      key: tr('Products & services', 'Produits et services'),
      hint: tr(
        'Core product lines, pricing logic, and margin structure.',
        'Gammes principales, politique tarifaire et structure de marge.'
      ),
    },
    {
      key: tr('Target market', 'Marché cible'),
      hint: tr(
        'Geographic footprint, demand drivers, and market size.',
        'Zone géographique, moteurs de demande et taille de marché.'
      ),
    },
    {
      key: tr('Customers', 'Clientèle'),
      hint: tr(
        'B2B/B2C buyer profiles and revenue concentration.',
        'Segments de clientèle B2B/B2C et concentration du chiffre d’affaires.'
      ),
    },
    {
      key: tr('Competitors', 'Concurrence'),
      hint: tr(
        'Direct alternatives and measurable differentiation.',
        'Alternatives directes et avantages différenciants mesurables.'
      ),
    },
    {
      key: tr('Marketing strategy', 'Stratégie commerciale'),
      hint: tr(
        'Customer acquisition channels and commercial pipeline.',
        'Canaux d’acquisition et développement commercial.'
      ),
    },
    {
      key: tr('Operations', 'Exploitation'),
      hint: tr(
        'Facilities, supply chain, capacity, and delivery timeline.',
        'Locaux, approvisionnements, capacités et calendrier.'
      ),
    },
    {
      key: tr('Management team', 'Équipe dirigeante'),
      hint: tr(
        'Founders, governance, and key operational leadership.',
        'Fondateurs, gouvernance et compétences clés.'
      ),
    },
    {
      key: tr('Investment requirements', 'Programme d’investissement'),
      hint: tr(
        'Machinery, equipment, build-out, and working capital.',
        'Équipements, aménagements et besoin en fonds de roulement.'
      ),
    },
    {
      key: tr('Financial projections', 'Prévisions financières'),
      hint: tr(
        '3-to-5 year revenue, EBITDA, cash flow, and DSCR.',
        'Chiffre d’affaires, EBITDA, trésorerie et DSCR sur 3 à 5 ans.'
      ),
    },
  ];

  const canvasBlocks = [
    {
      id: 'partners',
      title: tr('Key Partners', 'Partenaires clés'),
      colClass: 'lg:col-span-2',
      prompt: tr('Suppliers, logistics carriers, technical allies', 'Fournisseurs, transporteurs, partenaires techniques'),
    },
    {
      id: 'activities',
      title: tr('Key Activities', 'Activités clés'),
      colClass: 'lg:col-span-2',
      prompt: tr('Production, quality assurance, client delivery', 'Production, contrôle qualité, livraison client'),
    },
    {
      id: 'value',
      title: tr('Value Proposition', 'Proposition de valeur'),
      colClass: 'lg:col-span-2',
      prompt: tr('Measurable speed, quality, cost or reliability gain', 'Gain mesurable de délai, qualité, coût ou fiabilité'),
    },
    {
      id: 'relationships',
      title: tr('Customer Relationships', 'Relation client'),
      colClass: 'lg:col-span-2',
      prompt: tr('Account management, contracts, SLA support', 'Suivi grand compte, contrats, support après-vente'),
    },
    {
      id: 'segments',
      title: tr('Customer Segments', 'Segments de clientèle'),
      colClass: 'lg:col-span-2',
      prompt: tr('Primary corporate or consumer buyer groups', 'Principaux profils d’acheteurs cibles'),
    },
    {
      id: 'resources',
      title: tr('Key Resources', 'Ressources clés'),
      colClass: 'lg:col-span-5',
      prompt: tr('Equipment, skilled staff, IP, working capital facilities', 'Équipements, équipes qualifiées, brevets, trésorerie'),
    },
    {
      id: 'channels',
      title: tr('Channels', 'Canaux de distribution'),
      colClass: 'lg:col-span-5',
      prompt: tr('Direct sales, B2B distribution, digital procurement', 'Vente directe, distributeurs B2B, portails digitaux'),
    },
    {
      id: 'costs',
      title: tr('Cost Structure', 'Structure de coûts'),
      colClass: 'lg:col-span-5',
      prompt: tr('Fixed payroll, rent, raw materials, depreciation', 'Masse salariale, loyers, achats matières, amortissements'),
    },
    {
      id: 'revenue',
      title: tr('Revenue Streams', 'Sources de revenus'),
      colClass: 'lg:col-span-5',
      prompt: tr('Unit sales, recurring contracts, maintenance retainers', 'Ventes unitaires, contrats récurrents, maintenance'),
    },
  ];

  const [budget, setBudget] = useState({
    equipment: '',
    machinery: '',
    construction: '',
    installation: '',
    personnel: '',
    workingCapital: '',
    otherExpenses: '',
  });

  const [ownContributionRaw, setOwnContributionRaw] = useState('');
  const [bankLoanRaw, setBankLoanRaw] = useState('');
  const [otherFinancingRaw, setOtherFinancingRaw] = useState('');

  const [canvasNotes, setCanvasNotes] = useState<Record<string, string>>({});

  const hasEnteredAmounts = useMemo(
    () =>
      Object.values(budget).some((v) => v.trim() !== '') ||
      ownContributionRaw.trim() !== '' ||
      bankLoanRaw.trim() !== '' ||
      otherFinancingRaw.trim() !== '',
    [budget, ownContributionRaw, bankLoanRaw, otherFinancingRaw]
  );

  const clearAmounts = () => {
    setBudget({
      equipment: '',
      machinery: '',
      construction: '',
      installation: '',
      personnel: '',
      workingCapital: '',
      otherExpenses: '',
    });
    setOwnContributionRaw('');
    setBankLoanRaw('');
    setOtherFinancingRaw('');
  };

  const handleCurrencyChange = (nextCurrency: string) => {
    if (nextCurrency === currency) return;
    if (hasCurrency && hasEnteredAmounts) {
      setPendingSwitch(nextCurrency);
      return;
    }
    setCurrency(nextCurrency);
    setPendingSwitch(null);
  };

  const totalProjectCost = useMemo(
    () => Object.values(budget).reduce((acc, v) => acc + parseNumeric(v), 0),
    [budget]
  );

  const ownContribution = parseNumeric(ownContributionRaw);
  const bankLoan = parseNumeric(bankLoanRaw);
  const otherFinancing = parseNumeric(otherFinancingRaw);

  const totalCommittedSources = useMemo(
    () => ownContribution + bankLoan + otherFinancing,
    [ownContribution, bankLoan, otherFinancing]
  );

  const financingGap = totalProjectCost - totalCommittedSources;
  const fmt = (n: number) => formatIntlCurrency(Math.round(n), currency, 0, lang === 'fr' ? 'fr-FR' : 'en-US');
  const currencyTag = hasCurrency ? currency : tr('Currency required', 'Devise requise');

  return (
    <div className="space-y-6">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-slate-200 pb-4">
        <div className="flex flex-wrap gap-1.5">
          {[
            { key: 'starter' as const, label: tr('Business Plan Starter', 'Trame Business Plan'), icon: FileText },
            { key: 'canvas' as const, label: tr('Business Model Canvas', 'Business Model Canvas'), icon: Layers },
            { key: 'budget' as const, label: tr('Investment Budget Template', 'Budget d’investissement'), icon: TrendingUp },
            { key: 'financing' as const, label: tr('Financing Plan & Gap', 'Plan de financement'), icon: Wallet },
          ].map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.key;
            return (
              <button
                key={tab.key}
                type="button"
                onClick={() => {
                  setActiveTab(tab.key);
                  trackEvent('business_plan_start', { module: tab.key });
                }}
                className={`inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 ${
                  active
                    ? 'bg-[#102440] text-white'
                    : 'bg-white text-[#263445] border border-slate-200 hover:border-[#102440]'
                }`}
              >
                <Icon className={`w-3.5 h-3.5 ${active ? 'text-[#C6A66A]' : 'text-slate-500'}`} />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        <CurrencySelector
          id="business-planning-currency"
          label={tr('Select your currency', 'Choisissez votre devise')}
          value={currency}
          onChange={handleCurrencyChange}
          compact
        />
      </div>

      {pendingSwitch !== null && (
        <CurrencySwitchConfirmPanel
          fromCurrency={currency}
          toCurrency={pendingSwitch}
          onClearAndSwitch={() => {
            clearAmounts();
            setCurrency(pendingSwitch);
            setPendingSwitch(null);
          }}
          onConfirmKeepNominal={() => {
            setCurrency(pendingSwitch);
            setPendingSwitch(null);
          }}
          onCancel={() => setPendingSwitch(null)}
        />
      )}

      <div className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8 space-y-6">
        {activeTab === 'starter' && (
          <div className="space-y-6">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
              <div>
                <h3 className="font-display text-lg font-semibold text-[#102440]">
                  {tr('10-Part Business Plan Starter Blueprint', 'Trame Business Plan en 10 parties')}
                </h3>
                <p className="mt-1 text-xs text-slate-600 max-w-2xl">
                  {tr(
                    'Structure every essential element expected by lenders and investment committees before drafting your full multi-year plan inside the Company Workspace.',
                    'Structurez chaque rubrique attendue par les prêteurs et comités d’investissement avant de rédiger votre plan complet dans votre espace.'
                  )}
                </p>
              </div>
              <Link
                to="/business/business-plan"
                onClick={() => trackEvent('business_plan_start', { source: 'starter_blueprint' })}
                className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-[#102440] rounded-lg hover:bg-[#142C4B] whitespace-nowrap shrink-0"
              >
                <span>{tr('Open Full Business Plan Generator', 'Ouvrir l’éditeur complet')}</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
              {starterModules.map((mod, idx) => (
                <div key={mod.key} className="p-4 rounded-lg bg-[#FAFAF8] border border-slate-200 space-y-1.5">
                  <div className="font-mono text-[11px] font-semibold text-[#A48449]">
                    {String(idx + 1).padStart(2, '0')}
                  </div>
                  <div className="text-sm font-semibold text-[#102440]">{mod.key}</div>
                  <p className="text-xs text-slate-600 leading-relaxed">{mod.hint}</p>
                </div>
              ))}
            </div>
          </div>
        )}

        {activeTab === 'canvas' && (
          <div className="space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h3 className="font-display text-lg font-semibold text-[#102440]">
                  {tr('Interactive Business Model Canvas', 'Business Model Canvas interactif')}
                </h3>
                <p className="mt-1 text-xs text-slate-600">
                  {tr(
                    'Draft your 9 strategic building blocks right here, then sign up to save and attach them to your business plan.',
                    'Esquissez vos 9 blocs stratégiques ici, puis créez un compte pour les enregistrer dans votre plan d’affaires.'
                  )}
                </p>
              </div>
              <Link
                to="/auth/sign-up?type=business"
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#102440] underline whitespace-nowrap"
              >
                <span>{tr('Save canvas in free workspace', 'Enregistrer dans votre espace')}</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-10 gap-3.5">
              {canvasBlocks.map((blk) => (
                <div
                  key={blk.id}
                  className={`${blk.colClass} p-3.5 rounded-lg bg-[#FAFAF8] border border-slate-200 flex flex-col gap-2`}
                >
                  <div className="text-xs font-semibold text-[#102440]">{blk.title}</div>
                  <textarea
                    rows={2}
                    value={canvasNotes[blk.id] ?? ''}
                    onChange={(e) => setCanvasNotes((prev) => ({ ...prev, [blk.id]: e.target.value }))}
                    placeholder={blk.prompt}
                    className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-200 rounded focus:outline-none focus:border-[#102440] resize-none"
                  />
                </div>
              ))}
            </div>
          </div>
        )}

        {activeTab === 'budget' && (
          <div className="space-y-5">
            {!hasCurrency && (
              <CurrencyRequiredBanner
                message={tr(
                  'Please select a currency to start using this financial tool.',
                  'Veuillez sélectionner une devise pour utiliser cet outil financier.'
                )}
              />
            )}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
              <div className="lg:col-span-7 space-y-4">
                <div>
                  <h3 className="font-display text-lg font-semibold text-[#102440]">
                    {tr('Investment Budget Template', 'Budget d’investissement prévisionnel')}
                  </h3>
                  <p className="mt-1 text-xs text-slate-600">
                    {tr(
                      'Itemize capital expenditure and working capital requirements to synchronize project uses with your financing request.',
                      'Détaillez vos dépenses d’investissement et besoins de trésorerie pour structurer vos emplois.'
                    )}
                  </p>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  {[
                    { key: 'equipment' as const, label: `${tr('Equipment', 'Équipements')} (${currencyTag})` },
                    { key: 'machinery' as const, label: `${tr('Machinery', 'Machines et outillage')} (${currencyTag})` },
                    { key: 'construction' as const, label: `${tr('Construction & Fit-Out', 'Travaux et aménagements')} (${currencyTag})` },
                    { key: 'installation' as const, label: `${tr('Installation & Commissioning', 'Installation et mise en service')} (${currencyTag})` },
                    { key: 'personnel' as const, label: `${tr('Initial Personnel / Training', 'Recrutement / formation initiale')} (${currencyTag})` },
                    { key: 'workingCapital' as const, label: `${tr('Working Capital Buffer', 'Dotation en fonds de roulement')} (${currencyTag})` },
                    { key: 'otherExpenses' as const, label: `${tr('Other Project Expenses', 'Autres frais d’investissement')} (${currencyTag})` },
                  ].map((item) => (
                    <div key={item.key}>
                      <label className="block text-xs font-medium text-[#263445] mb-1">{item.label}</label>
                      <input
                        type="number"
                        min={0}
                        disabled={!hasCurrency}
                        placeholder={hasCurrency ? tr(`Enter in ${currency}`, `Montant en ${currency}`) : tr('Select currency first', 'Choisissez une devise')}
                        value={budget[item.key]}
                        onChange={(e) => setBudget((prev) => ({ ...prev, [item.key]: e.target.value }))}
                        className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-slate-300 rounded-lg disabled:bg-slate-100 disabled:text-slate-400"
                      />
                    </div>
                  ))}
                </div>
              </div>

              <div className="lg:col-span-5 space-y-4">
                {!hasCurrency ? (
                  <div className="p-6 rounded-lg border border-slate-200 bg-[#FAFAF8] text-xs text-slate-600">
                    {tr(
                      'Investment budget totals and composition are disabled until you select a currency.',
                      'Les totaux et la répartition sont activés après sélection d’une devise.'
                    )}
                  </div>
                ) : (
                  <>
                    <div className="p-5 rounded-lg bg-[#102440] text-white">
                      <div className="text-xs text-slate-300">
                        {tr('Total Planned Investment Budget', 'Coût total du programme')} ({currency})
                      </div>
                      <div className="mt-1 font-mono text-2xl font-bold tabular-nums">{fmt(totalProjectCost)}</div>
                      <div className="mt-2 text-xs text-[#C6A66A]">
                        {tr('Feeds directly into your Sources & Uses table', 'Alimente directement votre plan de financement')}
                      </div>
                    </div>
                    <div className="p-4 rounded-lg bg-[#FAFAF8] border border-slate-200 space-y-2 text-xs">
                      <div className="font-semibold text-[#102440]">
                        {tr('Budget Composition', 'Répartition du budget')} ({currency})
                      </div>
                      {[
                        {
                          label: tr('Capex (Equipment, Machinery, Construction)', 'Investissements corporels et techniques'),
                          val:
                            parseNumeric(budget.equipment) +
                            parseNumeric(budget.machinery) +
                            parseNumeric(budget.construction) +
                            parseNumeric(budget.installation),
                        },
                        {
                          label: tr('Operating & Ramp-up (Personnel, WC, Other)', 'Démarrage et fonds de roulement'),
                          val:
                            parseNumeric(budget.personnel) +
                            parseNumeric(budget.workingCapital) +
                            parseNumeric(budget.otherExpenses),
                        },
                      ].map((row) => (
                        <div key={row.label} className="flex justify-between gap-2 text-slate-700">
                          <span>{row.label}</span>
                          <span className="font-mono font-medium tabular-nums text-[#102440]">{fmt(row.val)}</span>
                        </div>
                      ))}
                    </div>
                    <button
                      type="button"
                      onClick={() => setActiveTab('financing')}
                      className="w-full px-4 py-2.5 text-xs font-semibold text-white bg-[#102440] rounded-lg hover:bg-[#142C4B]"
                    >
                      {tr('Continue to Financing Plan & Gap', 'Passer au plan de financement')}
                    </button>
                  </>
                )}
              </div>
            </div>
          </div>
        )}

        {activeTab === 'financing' && (
          <div className="space-y-5">
            {!hasCurrency && (
              <CurrencyRequiredBanner
                message={tr(
                  'Please select a currency to start using this financial tool.',
                  'Veuillez sélectionner une devise pour utiliser cet outil financier.'
                )}
              />
            )}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
              <div className="lg:col-span-6 space-y-4">
                <div>
                  <h3 className="font-display text-lg font-semibold text-[#102440]">
                    {tr('Project Financing Plan & Gap Analysis', 'Plan de financement et solde à couvrir')}
                  </h3>
                  <p className="mt-1 text-xs text-slate-600">
                    {tr(
                      'Compare your total project budget against equity contribution, proposed bank debt, and complementary funding.',
                      'Comparez le coût du projet avec votre apport, l’emprunt sollicité et les autres ressources.'
                    )}
                  </p>
                </div>
                <div className="space-y-3">
                  <div>
                    <label className="block text-xs font-medium text-[#263445] mb-1">
                      {tr('Own / Shareholder Contribution', 'Apport personnel / capitaux propres')} ({currencyTag})
                    </label>
                    <input
                      type="number"
                      min={0}
                      disabled={!hasCurrency}
                      placeholder={hasCurrency ? tr(`Enter in ${currency}`, `Montant en ${currency}`) : tr('Select currency first', 'Choisissez une devise')}
                      value={ownContributionRaw}
                      onChange={(e) => setOwnContributionRaw(e.target.value)}
                      className="w-full px-3.5 py-2 text-sm font-mono tabular-nums border border-slate-300 rounded-lg disabled:bg-slate-100 disabled:text-slate-400"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#263445] mb-1">
                      {tr('Target Bank Loan / Leasing', 'Emprunt bancaire / crédit-bail visé')} ({currencyTag})
                    </label>
                    <input
                      type="number"
                      min={0}
                      disabled={!hasCurrency}
                      placeholder={hasCurrency ? tr(`Enter in ${currency}`, `Montant en ${currency}`) : tr('Select currency first', 'Choisissez une devise')}
                      value={bankLoanRaw}
                      onChange={(e) => setBankLoanRaw(e.target.value)}
                      className="w-full px-3.5 py-2 text-sm font-mono tabular-nums border border-slate-300 rounded-lg disabled:bg-slate-100 disabled:text-slate-400"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#263445] mb-1">
                      {tr('Other Financing (Grants, Subordinated, Investors)', 'Autres financements (subventions, quasi-fonds propres)')} ({currencyTag})
                    </label>
                    <input
                      type="number"
                      min={0}
                      disabled={!hasCurrency}
                      placeholder={hasCurrency ? tr(`Enter in ${currency}`, `Montant en ${currency}`) : tr('Select currency first', 'Choisissez une devise')}
                      value={otherFinancingRaw}
                      onChange={(e) => setOtherFinancingRaw(e.target.value)}
                      className="w-full px-3.5 py-2 text-sm font-mono tabular-nums border border-slate-300 rounded-lg disabled:bg-slate-100 disabled:text-slate-400"
                    />
                  </div>
                </div>
              </div>

              <div className="lg:col-span-6 space-y-4">
                {!hasCurrency ? (
                  <div className="p-6 rounded-lg border border-slate-200 bg-[#FAFAF8] text-xs text-slate-600">
                    {tr(
                      'Financing plan totals and gap analysis are disabled until you select a currency.',
                      'Les totaux et l’analyse d’équilibre sont activés après sélection d’une devise.'
                    )}
                  </div>
                ) : (
                  <>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div className="p-4 rounded-lg bg-[#F2F4F7] border border-slate-200">
                        <div className="text-xs text-slate-600">{tr('Total Project Cost', 'Total des emplois')} ({currency})</div>
                        <div className="mt-1 font-mono text-xl font-bold text-[#102440] tabular-nums">
                          {fmt(totalProjectCost)}
                        </div>
                      </div>
                      <div className="p-4 rounded-lg bg-[#F2F4F7] border border-slate-200">
                        <div className="text-xs text-slate-600">{tr('Total Planned Sources', 'Total des ressources')} ({currency})</div>
                        <div className="mt-1 font-mono text-xl font-bold text-[#102440] tabular-nums">
                          {fmt(totalCommittedSources)}
                        </div>
                        <div className="mt-0.5 text-[11px] text-slate-500">
                          {tr('Own equity share:', 'Part d’apport propre :')}{' '}
                          {totalProjectCost > 0 ? `${((ownContribution / totalProjectCost) * 100).toFixed(1)}%` : '—'}
                        </div>
                      </div>
                    </div>

                    <div
                      className={`p-5 rounded-lg border ${
                        financingGap <= 0
                          ? 'bg-emerald-50/70 border-emerald-200 text-emerald-950'
                          : 'bg-[#F6EFE2] border-amber-300 text-[#102440]'
                      }`}
                    >
                      <div className="flex items-center gap-2 text-sm font-semibold">
                        <CheckCircle2 className={`w-4 h-4 ${financingGap <= 0 ? 'text-emerald-700' : 'text-[#A48449]'}`} />
                        <span>
                          {financingGap > 0
                            ? tr(`Remaining Financing Gap: ${fmt(financingGap)}`, `Besoin restant à couvrir : ${fmt(financingGap)}`)
                            : financingGap < 0
                            ? tr(`Funding Surplus / Buffer: ${fmt(Math.abs(financingGap))}`, `Excédent / marge de trésorerie : ${fmt(Math.abs(financingGap))}`)
                            : tr('Project Sources & Uses Balanced', 'Plan de financement équilibré')}
                        </span>
                      </div>
                      <p className="mt-1.5 text-xs leading-relaxed">
                        {financingGap > 0
                          ? tr(
                              'Adjust your own contribution, target bank loan, or project budget before submitting your financing request.',
                              'Ajustez votre apport, l’emprunt envisagé ou le budget avant de déposer votre demande.'
                            )
                          : tr(
                              'Your financing sources fully cover the planned project budget.',
                              'Vos ressources prévues couvrent l’intégralité du programme.'
                            )}
                      </p>
                    </div>

                    <Link
                      to="/business/business-plan"
                      className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold text-white bg-[#102440] rounded-lg hover:bg-[#142C4B]"
                    >
                      <span>{tr('Build Full Plan & 5-Year Projections in Workspace', 'Élaborer le plan complet à 5 ans')}</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </Link>
                  </>
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
