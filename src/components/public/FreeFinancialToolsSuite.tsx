import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  BarChart3,
  Calculator,
  Calendar,
  Download,
  RotateCcw,
  Scale,
  TrendingUp,
  Wallet,
} from 'lucide-react';
import {
  CurrencyRequiredBanner,
  CurrencySelector,
  CurrencySwitchConfirmPanel,
} from '../CurrencySelector.tsx';
import { useLanguage } from '../../context/LanguageContext.tsx';
import { useWorkflowCurrency } from '../../context/WorkflowCurrencyContext.tsx';
import { trackEvent } from '../../services/analytics.ts';
import {
  calculateBfr,
  calculateBreakEven,
  calculateFinancialHealthOverview,
  calculateInvestmentProfitability,
  calculateLoanRepayment,
  calculateMonthlyCashFlowPlan,
  type MonthlyCashFlowInput,
  type RepaymentFrequency,
} from '../../services/freeCalculators.ts';
import { formatIntlCurrency, isValidCurrencyCode } from '../../utils/currencies.ts';

export type CalculatorToolKey = 'loan' | 'health' | 'bfr' | 'breakeven' | 'investment' | 'cashflow';

interface CashFlowDraftMonth {
  monthLabel: string;
  revenue: string;
  operatingExpenses: string;
  salaries: string;
  loanRepayments: string;
  investmentExpenses: string;
  otherMovements: string;
}

const makeEmptyCashFlowMonths = (prefix: string): CashFlowDraftMonth[] =>
  Array.from({ length: 6 }, (_, i) => ({
    monthLabel: `${prefix} ${i + 1}`,
    revenue: '',
    operatingExpenses: '',
    salaries: '',
    loanRepayments: '',
    investmentExpenses: '',
    otherMovements: '',
  }));

const SAMPLE_CASHFLOW_BASE = [
  { revenue: '42000', operatingExpenses: '16000', salaries: '15000', loanRepayments: '3200', investmentExpenses: '4000', otherMovements: '0' },
  { revenue: '44500', operatingExpenses: '16500', salaries: '15000', loanRepayments: '3200', investmentExpenses: '0', otherMovements: '0' },
  { revenue: '47000', operatingExpenses: '17000', salaries: '15000', loanRepayments: '3200', investmentExpenses: '2500', otherMovements: '0' },
  { revenue: '51000', operatingExpenses: '18000', salaries: '15500', loanRepayments: '3200', investmentExpenses: '0', otherMovements: '0' },
  { revenue: '53000', operatingExpenses: '18500', salaries: '15500', loanRepayments: '3200', investmentExpenses: '0', otherMovements: '0' },
  { revenue: '56000', operatingExpenses: '19000', salaries: '15500', loanRepayments: '3200', investmentExpenses: '1500', otherMovements: '0' },
];

function parseNumeric(raw: string): number | null {
  const trimmed = raw.trim();
  if (trimmed === '') return null;
  const parsed = Number(trimmed);
  return Number.isFinite(parsed) ? parsed : null;
}

export const FreeFinancialToolsSuite: React.FC<{
  initialTool?: CalculatorToolKey;
}> = ({ initialTool = 'loan' }) => {
  const { lang, tr } = useLanguage();
  const [activeTool, setActiveTool] = useState<CalculatorToolKey>(initialTool);
  const { workflowCurrency: currency, setWorkflowCurrency } = useWorkflowCurrency();
  const hasCurrency = isValidCurrencyCode(currency);
  const [pendingCurrencySwitch, setPendingCurrencySwitch] = useState<string | null>(null);

  const monthWord = tr('Month', 'Mois');

  const toolTabs: {
    key: CalculatorToolKey;
    label: string;
    icon: React.FC<{ className?: string }>;
  }[] = [
    { key: 'loan', label: tr('Loan Calculator', 'Simulateur de prêt'), icon: Calculator },
    { key: 'bfr', label: tr('WCR Calculator', 'Calculateur BFR'), icon: Wallet },
    { key: 'breakeven', label: tr('Break-even Calculator', 'Seuil de rentabilité'), icon: Scale },
    { key: 'investment', label: tr('Investment Calculator', 'Rentabilité d’investissement'), icon: TrendingUp },
    { key: 'cashflow', label: tr('Cash Flow Planner', 'Plan de trésorerie'), icon: Calendar },
  ];

  useEffect(() => {
    setActiveTool(initialTool);
  }, [initialTool]);

  const handleSelectTool = (tool: CalculatorToolKey) => {
    setActiveTool(tool);
    trackEvent('free_tool_open', { tool_name: tool });
    if (tool === 'health') {
      trackEvent('financial_health_check_start', { source: 'free_tools' });
    }
  };

  const fmt = (n: number | null | undefined, decimals = 0) =>
    formatIntlCurrency(n, currency, decimals, lang === 'fr' ? 'fr-FR' : 'en-US');

  const [loanAmountRaw, setLoanAmountRaw] = useState<string>('');
  const [loanRateRaw, setLoanRateRaw] = useState<string>('4.8');
  const [loanMonthsRaw, setLoanMonthsRaw] = useState<string>('48');
  const [loanFrequency, setLoanFrequency] = useState<RepaymentFrequency>('monthly');
  const [showFullSchedule, setShowFullSchedule] = useState<boolean>(false);

  const loanAmount = parseNumeric(loanAmountRaw);
  const loanRate = parseNumeric(loanRateRaw);
  const loanMonths = parseNumeric(loanMonthsRaw);

  const loanResult = useMemo(() => {
    if (!hasCurrency || loanAmount === null || loanRate === null || loanMonths === null) {
      return null;
    }
    return calculateLoanRepayment({
      amount: loanAmount,
      annualInterestRatePct: loanRate,
      durationMonths: loanMonths,
      frequency: loanFrequency,
    });
  }, [hasCurrency, loanAmount, loanRate, loanMonths, loanFrequency]);

  const [beFixedCostsRaw, setBeFixedCostsRaw] = useState<string>('');
  const [beVariableCostRaw, setBeVariableCostRaw] = useState<string>('');
  const [beSellingPriceRaw, setBeSellingPriceRaw] = useState<string>('');

  const beFixedCosts = parseNumeric(beFixedCostsRaw);
  const beVariableCost = parseNumeric(beVariableCostRaw);
  const beSellingPrice = parseNumeric(beSellingPriceRaw);

  const beResult = useMemo(() => {
    if (!hasCurrency || beFixedCosts === null || beVariableCost === null || beSellingPrice === null) {
      return null;
    }
    return calculateBreakEven({
      fixedCosts: beFixedCosts,
      variableCostPerUnit: beVariableCost,
      sellingPricePerUnit: beSellingPrice,
    });
  }, [hasCurrency, beFixedCosts, beVariableCost, beSellingPrice]);

  const [bfrInventoryRaw, setBfrInventoryRaw] = useState<string>('');
  const [bfrReceivablesRaw, setBfrReceivablesRaw] = useState<string>('');
  const [bfrPayablesRaw, setBfrPayablesRaw] = useState<string>('');

  const bfrInventory = parseNumeric(bfrInventoryRaw);
  const bfrReceivables = parseNumeric(bfrReceivablesRaw);
  const bfrPayables = parseNumeric(bfrPayablesRaw);

  const bfrResult = useMemo(() => {
    if (!hasCurrency || (bfrInventory === null && bfrReceivables === null && bfrPayables === null)) {
      return null;
    }
    return calculateBfr({
      inventory: bfrInventory ?? 0,
      tradeReceivables: bfrReceivables ?? 0,
      operatingPayables: bfrPayables ?? 0,
      lang,
    });
  }, [hasCurrency, bfrInventory, bfrReceivables, bfrPayables, lang]);

  const [invInitialRaw, setInvInitialRaw] = useState<string>('');
  const [invYearsCount, setInvYearsCount] = useState<number>(4);
  const [invCashFlowsRaw, setInvCashFlowsRaw] = useState<string[]>(['', '', '', '', '', '']);
  const [invDiscountRateRaw, setInvDiscountRateRaw] = useState<string>('');

  const invInitial = parseNumeric(invInitialRaw);
  const invDiscountRate = parseNumeric(invDiscountRateRaw);
  const hasAnyInvFlow = invCashFlowsRaw.slice(0, invYearsCount).some((s) => parseNumeric(s) !== null);

  const invResult = useMemo(() => {
    if (!hasCurrency || invInitial === null || !hasAnyInvFlow) {
      return null;
    }
    return calculateInvestmentProfitability({
      initialInvestment: invInitial,
      annualCashFlows: invCashFlowsRaw.slice(0, invYearsCount).map((s) => parseNumeric(s) ?? 0),
      discountRatePct: invDiscountRate,
    });
  }, [hasCurrency, invInitial, hasAnyInvFlow, invCashFlowsRaw, invYearsCount, invDiscountRate]);

  const [cfOpeningCashRaw, setCfOpeningCashRaw] = useState<string>('');
  const [cfMonthsRaw, setCfMonthsRaw] = useState<CashFlowDraftMonth[]>(() => makeEmptyCashFlowMonths('Month'));

  const cfOpeningCash = parseNumeric(cfOpeningCashRaw);
  const hasAnyCfInput =
    cfOpeningCash !== null ||
    cfMonthsRaw.some(
      (m) =>
        m.revenue.trim() !== '' ||
        m.operatingExpenses.trim() !== '' ||
        m.salaries.trim() !== '' ||
        m.loanRepayments.trim() !== '' ||
        m.investmentExpenses.trim() !== '' ||
        m.otherMovements.trim() !== ''
    );

  const cfResult = useMemo(() => {
    if (!hasCurrency || !hasAnyCfInput) return null;
    const numericMonths: MonthlyCashFlowInput[] = cfMonthsRaw.map((m, idx) => ({
      monthLabel: `${monthWord} ${idx + 1}`,
      revenue: parseNumeric(m.revenue) ?? 0,
      operatingExpenses: parseNumeric(m.operatingExpenses) ?? 0,
      salaries: parseNumeric(m.salaries) ?? 0,
      loanRepayments: parseNumeric(m.loanRepayments) ?? 0,
      investmentExpenses: parseNumeric(m.investmentExpenses) ?? 0,
      otherMovements: parseNumeric(m.otherMovements) ?? 0,
    }));
    return calculateMonthlyCashFlowPlan(cfOpeningCash ?? 0, numericMonths);
  }, [hasCurrency, hasAnyCfInput, cfOpeningCash, cfMonthsRaw, monthWord]);

  const [hcRevenue, setHcRevenue] = useState<string>('');
  const [hcNetProfit, setHcNetProfit] = useState<string>('');
  const [hcDebt, setHcDebt] = useState<string>('');
  const [hcCurrentAssets, setHcCurrentAssets] = useState<string>('');
  const [hcCurrentLiabilities, setHcCurrentLiabilities] = useState<string>('');
  const [hcTotalEquity, setHcTotalEquity] = useState<string>('');
  const [hcTotalAssets, setHcTotalAssets] = useState<string>('');
  const [hcCash, setHcCash] = useState<string>('');

  const healthIndicators = useMemo(
    () =>
      calculateFinancialHealthOverview({
        currency,
        revenue: parseNumeric(hcRevenue),
        netProfit: parseNumeric(hcNetProfit),
        debt: parseNumeric(hcDebt),
        currentAssets: parseNumeric(hcCurrentAssets),
        currentLiabilities: parseNumeric(hcCurrentLiabilities),
        totalEquity: parseNumeric(hcTotalEquity),
        totalAssets: parseNumeric(hcTotalAssets),
        cashPosition: parseNumeric(hcCash),
      }),
    [currency, hcRevenue, hcNetProfit, hcDebt, hcCurrentAssets, hcCurrentLiabilities, hcTotalEquity, hcTotalAssets, hcCash]
  );

  const hasEnteredMonetaryAmounts = useMemo(() => {
    return (
      loanAmountRaw.trim() !== '' ||
      beFixedCostsRaw.trim() !== '' ||
      beVariableCostRaw.trim() !== '' ||
      beSellingPriceRaw.trim() !== '' ||
      bfrInventoryRaw.trim() !== '' ||
      bfrReceivablesRaw.trim() !== '' ||
      bfrPayablesRaw.trim() !== '' ||
      invInitialRaw.trim() !== '' ||
      invCashFlowsRaw.some((s) => s.trim() !== '') ||
      hasAnyCfInput ||
      [hcRevenue, hcNetProfit, hcDebt, hcCurrentAssets, hcCurrentLiabilities, hcTotalEquity, hcTotalAssets, hcCash].some(
        (s) => s.trim() !== ''
      )
    );
  }, [
    loanAmountRaw,
    beFixedCostsRaw,
    beVariableCostRaw,
    beSellingPriceRaw,
    bfrInventoryRaw,
    bfrReceivablesRaw,
    bfrPayablesRaw,
    invInitialRaw,
    invCashFlowsRaw,
    hasAnyCfInput,
    hcRevenue,
    hcNetProfit,
    hcDebt,
    hcCurrentAssets,
    hcCurrentLiabilities,
    hcTotalEquity,
    hcTotalAssets,
    hcCash,
  ]);

  const clearAllMonetaryInputs = () => {
    setLoanAmountRaw('');
    setBeFixedCostsRaw('');
    setBeVariableCostRaw('');
    setBeSellingPriceRaw('');
    setBfrInventoryRaw('');
    setBfrReceivablesRaw('');
    setBfrPayablesRaw('');
    setInvInitialRaw('');
    setInvCashFlowsRaw(['', '', '', '', '', '']);
    setCfOpeningCashRaw('');
    setCfMonthsRaw(makeEmptyCashFlowMonths(monthWord));
    setHcRevenue('');
    setHcNetProfit('');
    setHcDebt('');
    setHcCurrentAssets('');
    setHcCurrentLiabilities('');
    setHcTotalEquity('');
    setHcTotalAssets('');
    setHcCash('');
  };

  const handleLoadSampleForActiveTool = () => {
    if (!hasCurrency) return;
    if (activeTool === 'loan') {
      setLoanAmountRaw('40000');
      setLoanRateRaw('5.5');
      setLoanMonthsRaw('36');
    } else if (activeTool === 'health') {
      setHcRevenue('1450000');
      setHcNetProfit('110000');
      setHcDebt('420000');
      setHcCurrentAssets('480000');
      setHcCurrentLiabilities('310000');
      setHcTotalEquity('520000');
      setHcTotalAssets('1250000');
      setHcCash('135000');
    } else if (activeTool === 'bfr') {
      setBfrInventoryRaw('145000');
      setBfrReceivablesRaw('210000');
      setBfrPayablesRaw('165000');
    } else if (activeTool === 'breakeven') {
      setBeFixedCostsRaw('180000');
      setBeVariableCostRaw('45');
      setBeSellingPriceRaw('95');
    } else if (activeTool === 'investment') {
      setInvInitialRaw('300000');
      setInvYearsCount(4);
      setInvCashFlowsRaw(['95000', '115000', '130000', '140000', '145000', '150000']);
      setInvDiscountRateRaw('6.5');
    } else if (activeTool === 'cashflow') {
      setCfOpeningCashRaw('65000');
      setCfMonthsRaw(
        SAMPLE_CASHFLOW_BASE.map((m, idx) => ({
          ...m,
          monthLabel: `${monthWord} ${idx + 1}`,
        }))
      );
    }
  };

  const handleCurrencyChangeRequest = (nextCurrency: string) => {
    if (nextCurrency === currency) return;
    if (hasCurrency && hasEnteredMonetaryAmounts) {
      setPendingCurrencySwitch(nextCurrency);
      return;
    }
    setWorkflowCurrency(nextCurrency);
    setPendingCurrencySwitch(null);
  };

  const handleDownloadReport = () => {
    if (!hasCurrency) return;
    const generatedAt = new Date().toISOString();
    let filename = `financial_${activeTool}_${currency.toLowerCase()}.json`;
    let content = '';
    let mime = 'application/json';

    if (activeTool === 'loan' && loanResult?.valid && loanAmount !== null) {
      filename = `loan_amortisation_schedule_${currency.toLowerCase()}.csv`;
      mime = 'text/csv';
      const lines = [
        `Tool,Currency,Principal,AnnualInterestRatePct,DurationMonths,Frequency,PeriodicPayment,TotalRepayment,TotalInterest,Source,NoConversionApplied`,
        `Loan Calculator,${currency},${loanAmount},${loanRate},${loanMonths},${loanFrequency},${loanResult.periodicPayment},${loanResult.totalRepayment},${loanResult.totalInterest},"Free Financial Tools",true`,
        '',
        `Period,Currency,Instalment,Principal,Interest,RemainingBalance`,
        ...loanResult.schedule.map(
          (r) => `${r.period},${currency},${r.payment},${r.principal},${r.interest},${r.remainingBalance}`
        ),
      ];
      content = lines.join('\n');
    } else if (activeTool === 'cashflow' && cfResult) {
      filename = `cash_flow_plan_6m_${currency.toLowerCase()}.csv`;
      mime = 'text/csv';
      const lines = [
        `Month,Currency,OpeningCashReference,Revenue,OperatingExpenses,Salaries,LoanRepayments,InvestmentExpenses,OtherMovements,NetCashFlow,ClosingBalance`,
        ...cfResult.rows.map(
          (r, idx) =>
            `${r.monthLabel},${currency},${idx === 0 ? cfOpeningCash ?? 0 : ''},${r.revenue},${r.operatingExpenses},${r.salaries},${r.loanRepayments},${r.investmentExpenses},${r.otherMovements},${r.netCashFlow},${r.closingBalance}`
        ),
      ];
      content = lines.join('\n');
    } else {
      const payload = {
        tool: activeTool,
        currency,
        source: 'Free Financial Tools',
        noConversionApplied: true,
        generatedAt,
        data:
          activeTool === 'health'
            ? {
                inputs: {
                  revenue: parseNumeric(hcRevenue),
                  netProfit: parseNumeric(hcNetProfit),
                  debt: parseNumeric(hcDebt),
                  currentAssets: parseNumeric(hcCurrentAssets),
                  currentLiabilities: parseNumeric(hcCurrentLiabilities),
                  totalEquity: parseNumeric(hcTotalEquity),
                  totalAssets: parseNumeric(hcTotalAssets),
                  cashPosition: parseNumeric(hcCash),
                },
                indicators: healthIndicators,
              }
            : activeTool === 'bfr'
            ? {
                inputs: { inventory: bfrInventory, tradeReceivables: bfrReceivables, operatingPayables: bfrPayables },
                result: bfrResult,
              }
            : activeTool === 'breakeven'
            ? {
                inputs: { fixedCosts: beFixedCosts, variableCostPerUnit: beVariableCost, sellingPricePerUnit: beSellingPrice },
                result: beResult,
              }
            : {
                inputs: {
                  initialInvestment: invInitial,
                  horizonYears: invYearsCount,
                  discountRatePct: invDiscountRate,
                  annualCashFlows: invCashFlowsRaw.slice(0, invYearsCount).map((s) => parseNumeric(s)),
                },
                result: invResult,
              },
      };
      content = JSON.stringify(payload, null, 2);
    }

    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  const canDownloadReport =
    hasCurrency &&
    ((activeTool === 'loan' && Boolean(loanResult?.valid)) ||
      (activeTool === 'health' && healthIndicators.some((i) => i.status === 'supported')) ||
      (activeTool === 'bfr' && Boolean(bfrResult?.valid)) ||
      (activeTool === 'breakeven' && Boolean(beResult?.valid)) ||
      (activeTool === 'investment' && Boolean(invResult?.valid)) ||
      (activeTool === 'cashflow' && Boolean(cfResult)));

  const visibleSchedule = loanResult ? (showFullSchedule ? loanResult.schedule : loanResult.schedule.slice(0, 6)) : [];
  const currencyTag = hasCurrency ? currency : tr('Currency required', 'Devise requise');

  return (
    <div className="space-y-6">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-slate-200 pb-4">
        <div className="flex flex-wrap gap-1.5" role="tablist" aria-label={tr('Free financial calculators', 'Calculateurs financiers gratuits')}>
          {toolTabs.map((t) => {
            const Icon = t.icon;
            const active = activeTool === t.key;
            return (
              <button
                key={t.key}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => handleSelectTool(t.key)}
                className={`inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 ${
                  active
                    ? 'bg-[#102440] text-white'
                    : 'bg-white text-[#263445] border border-slate-200 hover:border-[#102440]'
                }`}
              >
                <Icon className={`w-3.5 h-3.5 ${active ? 'text-[#C6A66A]' : 'text-slate-500'}`} />
                <span>{t.label}</span>
              </button>
            );
          })}
        </div>

        <CurrencySelector
          id="free-tools-currency"
          label={tr('Select your currency', 'Choisissez votre devise')}
          value={currency}
          onChange={handleCurrencyChangeRequest}
          compact
        />
      </div>

      {pendingCurrencySwitch !== null && (
        <CurrencySwitchConfirmPanel
          fromCurrency={currency}
          toCurrency={pendingCurrencySwitch}
          onClearAndSwitch={() => {
            clearAllMonetaryInputs();
            setWorkflowCurrency(pendingCurrencySwitch);
            setPendingCurrencySwitch(null);
          }}
          onConfirmKeepNominal={() => {
            setWorkflowCurrency(pendingCurrencySwitch);
            setPendingCurrencySwitch(null);
          }}
          onCancel={() => setPendingCurrencySwitch(null)}
        />
      )}

      <div className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8 space-y-6">
        {!hasCurrency && (
          <CurrencyRequiredBanner
            message={tr(
              'Please select a currency to start using this financial tool.',
              'Veuillez sélectionner une devise pour utiliser cet outil financier.'
            )}
          />
        )}

        {hasCurrency && (
          <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-100">
            <div className="text-xs text-slate-600">
              {tr('Active tool currency:', 'Devise active :')}{' '}
              <span className="font-mono font-semibold text-[#102440]">{currency}</span> ·{' '}
              {tr(
                `Amounts are stored and calculated strictly in ${currency} with no automatic FX conversion.`,
                `Les montants sont calculés strictement en ${currency} sans conversion automatique.`
              )}
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleLoadSampleForActiveTool}
                className="px-3 py-1.5 text-xs font-medium text-[#102440] bg-[#FAFAF8] border border-slate-200 rounded-lg hover:border-[#102440]"
              >
                {tr(`Fill sample figures (${currency})`, `Remplir avec un exemple (${currency})`)}
              </button>
              {hasEnteredMonetaryAmounts && (
                <button
                  type="button"
                  onClick={clearAllMonetaryInputs}
                  className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium text-slate-600 border border-slate-200 rounded-lg hover:text-[#102440]"
                >
                  <RotateCcw className="w-3 h-3" />
                  <span>{tr('Clear amounts', 'Effacer')}</span>
                </button>
              )}
              <button
                type="button"
                disabled={!canDownloadReport}
                onClick={handleDownloadReport}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-white bg-[#102440] rounded-lg hover:bg-[#142C4B] disabled:opacity-40"
              >
                <Download className="w-3.5 h-3.5" />
                <span>{tr('Download Report', 'Télécharger le rapport')}</span>
              </button>
            </div>
          </div>
        )}

        {activeTool === 'loan' && (
          <div className="space-y-6">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
              <div className="lg:col-span-5 space-y-4">
                <div>
                  <h3 className="font-display text-lg font-semibold text-[#102440]">
                    {tr('Loan Repayment Calculator', 'Simulateur de remboursement d’emprunt')}
                  </h3>
                  <p className="mt-1 text-xs text-slate-600">
                    {tr(
                      'Fixed-rate annuity estimate across monthly, quarterly, semi-annual, or annual repayment schedules.',
                      'Calcul d’annuités constantes selon une périodicité mensuelle, trimestrielle, semestrielle ou annuelle.'
                    )}
                  </p>
                </div>

                <div className="space-y-3.5">
                  <div>
                    <label htmlFor="loan-amount-input" className="block text-xs font-medium text-[#263445] mb-1">
                      {tr('Financing amount', 'Montant emprunté')} ({currencyTag})
                    </label>
                    <input
                      id="loan-amount-input"
                      type="number"
                      min={1}
                      disabled={!hasCurrency}
                      placeholder={hasCurrency ? tr(`Enter amount in ${currency}`, `Montant en ${currency}`) : tr('Select a currency first', 'Choisissez une devise')}
                      value={loanAmountRaw}
                      onChange={(e) => {
                        setLoanAmountRaw(e.target.value);
                        if (hasCurrency) trackEvent('loan_calculator_use', { frequency: loanFrequency, currency });
                      }}
                      className="w-full px-3.5 py-2 text-sm font-mono tabular-nums border border-slate-300 rounded-lg focus:outline-none focus:border-[#102440] disabled:bg-slate-100 disabled:text-slate-400"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label htmlFor="loan-rate-input" className="block text-xs font-medium text-[#263445] mb-1">
                        {tr('Annual interest rate (%)', 'Taux annuel (%)')}
                      </label>
                      <input
                        id="loan-rate-input"
                        type="number"
                        step="0.1"
                        min={0}
                        max={60}
                        disabled={!hasCurrency}
                        value={loanRateRaw}
                        onChange={(e) => {
                          setLoanRateRaw(e.target.value);
                          if (hasCurrency) trackEvent('loan_calculator_use', { frequency: loanFrequency, currency });
                        }}
                        className="w-full px-3.5 py-2 text-sm font-mono tabular-nums border border-slate-300 rounded-lg focus:outline-none focus:border-[#102440] disabled:bg-slate-100 disabled:text-slate-400"
                      />
                    </div>
                    <div>
                      <label htmlFor="loan-months-input" className="block text-xs font-medium text-[#263445] mb-1">
                        {tr('Duration (months)', 'Durée (mois)')}
                      </label>
                      <input
                        id="loan-months-input"
                        type="number"
                        min={1}
                        max={360}
                        disabled={!hasCurrency}
                        value={loanMonthsRaw}
                        onChange={(e) => {
                          setLoanMonthsRaw(e.target.value);
                          if (hasCurrency) trackEvent('loan_calculator_use', { frequency: loanFrequency, currency });
                        }}
                        className="w-full px-3.5 py-2 text-sm font-mono tabular-nums border border-slate-300 rounded-lg focus:outline-none focus:border-[#102440] disabled:bg-slate-100 disabled:text-slate-400"
                      />
                    </div>
                  </div>
                  <div>
                    <label htmlFor="loan-frequency-select" className="block text-xs font-medium text-[#263445] mb-1">
                      {tr('Repayment frequency', 'Périodicité des échéances')}
                    </label>
                    <select
                      id="loan-frequency-select"
                      disabled={!hasCurrency}
                      value={loanFrequency}
                      onChange={(e) => {
                        const freq = e.target.value as RepaymentFrequency;
                        setLoanFrequency(freq);
                        if (hasCurrency) trackEvent('loan_calculator_use', { frequency: freq, currency });
                      }}
                      className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg bg-white text-[#102440] disabled:bg-slate-100 disabled:text-slate-400"
                    >
                      <option value="monthly">{tr('Monthly instalments', 'Échéances mensuelles')}</option>
                      <option value="quarterly">{tr('Quarterly instalments', 'Échéances trimestrielles')}</option>
                      <option value="semi_annual">{tr('Semi-annual instalments', 'Échéances semestrielles')}</option>
                      <option value="annual">{tr('Annual instalments', 'Échéances annuelles')}</option>
                    </select>
                  </div>
                </div>
              </div>

              <div className="lg:col-span-7 space-y-5">
                {!hasCurrency ? (
                  <div className="p-6 rounded-lg border border-slate-200 bg-[#FAFAF8] text-xs text-slate-600">
                    {tr(
                      'Loan calculation and amortisation schedule are disabled until you select a working currency above.',
                      'Le calcul d’échéance et le tableau d’amortissement s’activent après sélection d’une devise.'
                    )}
                  </div>
                ) : !loanResult ? (
                  <div className="p-6 rounded-lg border border-slate-200 bg-[#FAFAF8] text-xs text-slate-600">
                    {tr(
                      `Enter your financing amount in ${currency}, interest rate, and duration to compute instalments and schedule.`,
                      `Saisissez le montant en ${currency}, le taux et la durée pour calculer les échéances.`
                    )}
                  </div>
                ) : !loanResult.valid ? (
                  <div className="p-4 rounded-lg border border-amber-300 bg-[#F6EFE2] text-xs font-medium text-[#102440]">
                    {loanResult.error}
                  </div>
                ) : (
                  <>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                      <div className="p-4 rounded-lg bg-[#102440] text-white">
                        <div className="text-[11px] text-slate-300">
                          {tr('Estimated instalment', 'Échéance estimée')} ({currency})
                        </div>
                        <div className="mt-1 font-mono text-xl font-bold tabular-nums">
                          {fmt(loanResult.periodicPayment, 2)}
                        </div>
                        <div className="mt-1 text-[11px] text-[#C6A66A]">
                          {loanResult.periodsCount} {tr('periods', 'échéances')}
                        </div>
                      </div>
                      <div className="p-4 rounded-lg bg-[#F2F4F7] border border-slate-200">
                        <div className="text-[11px] text-slate-600">
                          {tr('Total repayment', 'Coût total remboursé')} ({currency})
                        </div>
                        <div className="mt-1 font-mono text-xl font-bold text-[#102440] tabular-nums">
                          {fmt(loanResult.totalRepayment, 0)}
                        </div>
                        <div className="mt-1 text-[11px] text-slate-500">
                          {tr('Principal + interest', 'Capital + intérêts')}
                        </div>
                      </div>
                      <div className="p-4 rounded-lg bg-[#F2F4F7] border border-slate-200">
                        <div className="text-[11px] text-slate-600">
                          {tr('Estimated total interest', 'Intérêts totaux estimés')} ({currency})
                        </div>
                        <div className="mt-1 font-mono text-xl font-bold text-[#102440] tabular-nums">
                          {fmt(loanResult.totalInterest, 0)}
                        </div>
                        <div className="mt-1 text-[11px] text-slate-500">
                          {loanAmount && loanAmount > 0
                            ? `${((loanResult.totalInterest / loanAmount) * 100).toFixed(1)}% ${tr('of principal', 'du capital')}`
                            : '—'}
                        </div>
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <div className="flex justify-between text-xs text-slate-600">
                        <span>{tr('Principal', 'Capital')} ({fmt(loanAmount, 0)})</span>
                        <span>{tr('Interest', 'Intérêts')} ({fmt(loanResult.totalInterest, 0)})</span>
                      </div>
                      <div className="h-2.5 w-full bg-slate-100 rounded-full overflow-hidden flex">
                        <div
                          className="bg-[#102440] h-full"
                          style={{
                            width: `${loanResult.totalRepayment > 0 && loanAmount ? (loanAmount / loanResult.totalRepayment) * 100 : 100}%`,
                          }}
                        />
                        <div
                          className="bg-[#C6A66A] h-full"
                          style={{
                            width: `${loanResult.totalRepayment > 0 ? (loanResult.totalInterest / loanResult.totalRepayment) * 100 : 0}%`,
                          }}
                        />
                      </div>
                    </div>

                    <div className="border border-slate-200 rounded-lg overflow-hidden">
                      <div className="px-4 py-2.5 bg-[#FAFAF8] border-b border-slate-200 flex items-center justify-between">
                        <span className="text-xs font-semibold text-[#102440]">
                          {tr(
                            `Amortisation Schedule (${currency}) — ${visibleSchedule.length} of ${loanResult.schedule.length} periods`,
                            `Tableau d’amortissement (${currency}) — ${visibleSchedule.length} sur ${loanResult.schedule.length} échéances`
                          )}
                        </span>
                        {loanResult.schedule.length > 6 && (
                          <button
                            type="button"
                            onClick={() => setShowFullSchedule((s) => !s)}
                            className="text-xs font-medium text-[#102440] underline"
                          >
                            {showFullSchedule
                              ? tr('Show first 6 periods', 'Afficher 6 échéances')
                              : tr(`View all ${loanResult.schedule.length} periods`, `Voir les ${loanResult.schedule.length} échéances`)}
                          </button>
                        )}
                      </div>
                      <div className="overflow-x-auto max-h-60">
                        <table className="w-full text-left border-collapse text-xs">
                          <thead>
                            <tr className="bg-[#F2F4F7] border-b border-slate-200 text-slate-600">
                              <th className="py-2 px-3">{tr('Period', 'N°')}</th>
                              <th className="py-2 px-3 text-right">{tr('Instalment', 'Échéance')} ({currency})</th>
                              <th className="py-2 px-3 text-right">{tr('Principal', 'Capital')} ({currency})</th>
                              <th className="py-2 px-3 text-right">{tr('Interest', 'Intérêts')} ({currency})</th>
                              <th className="py-2 px-3 text-right">{tr('Balance', 'Capital restant')} ({currency})</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-100 font-mono tabular-nums">
                            {visibleSchedule.map((row) => (
                              <tr key={row.period}>
                                <td className="py-2 px-3 text-slate-600">#{row.period}</td>
                                <td className="py-2 px-3 text-right font-medium text-[#102440]">{fmt(row.payment, 2)}</td>
                                <td className="py-2 px-3 text-right text-slate-700">{fmt(row.principal, 2)}</td>
                                <td className="py-2 px-3 text-right text-slate-600">{fmt(row.interest, 2)}</td>
                                <td className="py-2 px-3 text-right text-slate-700">{fmt(row.remainingBalance, 2)}</td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </div>

                    <p className="text-xs text-slate-500">
                      {tr(
                        `Illustrative annuity calculation in ${currency}. Actual bank credit terms, origination fees, collateral insurance, variable rate indexes, and local taxes may differ.`,
                        `Simulation indicative en ${currency}. Les conditions bancaires effectives, frais de dossier, assurances et taxes locales peuvent différer.`
                      )}
                    </p>
                  </>
                )}
              </div>
            </div>
          </div>
        )}

        {activeTool === 'health' && (
          <div className="p-6 rounded-xl border border-slate-200 bg-[#FAFAF8] flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="space-y-1.5 max-w-2xl">
              <div className="text-xs font-semibold uppercase tracking-wider text-[#A48449]">
                {tr('Merged Module', 'Module intégré')}
              </div>
              <h3 className="font-display text-lg font-semibold text-[#102440]">
                {tr(
                  'Financial Health Check is now part of Financial Diagnostic',
                  'Le bilan de santé financière est intégré au Diagnostic financier'
                )}
              </h3>
              <p className="text-xs text-slate-600 leading-relaxed">
                {tr(
                  'Analyze liquidity, profitability, debt ratios, and multi-period growth in one unified Financial Diagnostic workspace — with manual entry or AI-assisted document extraction.',
                  'Analysez liquidité, rentabilité, ratios d’endettement et évolution pluriannuelle dans le Diagnostic financier unifié.'
                )}
              </p>
            </div>
            <Link
              to="/business/diagnostic"
              className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold text-white bg-[#102440] rounded-lg hover:bg-[#142C4B] whitespace-nowrap shrink-0"
            >
              <span>{tr('Open Financial Diagnostic', 'Ouvrir le Diagnostic financier')}</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        )}

        {activeTool === 'bfr' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            <div className="lg:col-span-5 space-y-4">
              <div>
                <h3 className="font-display text-lg font-semibold text-[#102440]">
                  {tr('Working Capital Requirement (WCR) Calculator', 'Calculateur de Besoin en Fonds de Roulement (BFR)')}
                </h3>
                <p className="mt-1 text-xs text-slate-600">
                  {tr(
                    'Calculate the operating cash needed to cover timing differences between inventory, customer payments, and supplier bills.',
                    'Calculez la trésorerie nécessaire pour absorber le décalage entre stocks, créances clients et dettes fournisseurs.'
                  )}
                </p>
              </div>
              <div className="space-y-3">
                <div>
                  <label htmlFor="bfr-inventory" className="block text-xs font-medium text-[#263445] mb-1">
                    {tr('Inventory & Stock', 'Stocks et en-cours')} ({currencyTag})
                  </label>
                  <input
                    id="bfr-inventory"
                    type="number"
                    min={0}
                    disabled={!hasCurrency}
                    placeholder={hasCurrency ? tr(`Enter inventory in ${currency}`, `Montant en ${currency}`) : tr('Select currency first', 'Choisissez une devise')}
                    value={bfrInventoryRaw}
                    onChange={(e) => setBfrInventoryRaw(e.target.value)}
                    className="w-full px-3.5 py-2 text-sm font-mono tabular-nums border border-slate-300 rounded-lg disabled:bg-slate-100 disabled:text-slate-400"
                  />
                </div>
                <div>
                  <label htmlFor="bfr-receivables" className="block text-xs font-medium text-[#263445] mb-1">
                    {tr('Trade Receivables', 'Créances clients')} ({currencyTag})
                  </label>
                  <input
                    id="bfr-receivables"
                    type="number"
                    min={0}
                    disabled={!hasCurrency}
                    placeholder={hasCurrency ? tr(`Enter receivables in ${currency}`, `Montant en ${currency}`) : tr('Select currency first', 'Choisissez une devise')}
                    value={bfrReceivablesRaw}
                    onChange={(e) => setBfrReceivablesRaw(e.target.value)}
                    className="w-full px-3.5 py-2 text-sm font-mono tabular-nums border border-slate-300 rounded-lg disabled:bg-slate-100 disabled:text-slate-400"
                  />
                </div>
                <div>
                  <label htmlFor="bfr-payables" className="block text-xs font-medium text-[#263445] mb-1">
                    {tr('Operating & Supplier Payables', 'Dettes fournisseurs et d’exploitation')} ({currencyTag})
                  </label>
                  <input
                    id="bfr-payables"
                    type="number"
                    min={0}
                    disabled={!hasCurrency}
                    placeholder={hasCurrency ? tr(`Enter payables in ${currency}`, `Montant en ${currency}`) : tr('Select currency first', 'Choisissez une devise')}
                    value={bfrPayablesRaw}
                    onChange={(e) => setBfrPayablesRaw(e.target.value)}
                    className="w-full px-3.5 py-2 text-sm font-mono tabular-nums border border-slate-300 rounded-lg disabled:bg-slate-100 disabled:text-slate-400"
                  />
                </div>
              </div>
            </div>

            <div className="lg:col-span-7 space-y-5">
              {!hasCurrency ? (
                <div className="p-6 rounded-lg border border-slate-200 bg-[#FAFAF8] text-xs text-slate-600">
                  {tr(
                    'Working capital calculations require selecting a currency first.',
                    'Le calcul du BFR nécessite la sélection préalable d’une devise.'
                  )}
                </div>
              ) : !bfrResult ? (
                <div className="p-6 rounded-lg border border-slate-200 bg-[#FAFAF8] text-xs text-slate-600">
                  {tr(
                    `Enter inventory, trade receivables, and supplier payables in ${currency} to calculate working capital needs.`,
                    `Saisissez vos stocks, créances clients et dettes fournisseurs en ${currency} pour calculer le BFR.`
                  )}
                </div>
              ) : (
                <>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="p-5 rounded-lg bg-[#102440] text-white">
                      <div className="text-xs text-slate-300">
                        {tr('Estimated WCR', 'BFR estimé')} ({currency})
                      </div>
                      <div className="mt-1.5 font-mono text-2xl font-bold tabular-nums">{fmt(bfrResult.bfr, 0)}</div>
                      <div className="mt-1.5 text-xs text-[#C6A66A]">
                        {tr(
                          'Formula: Inventory + Receivables - Operating Payables',
                          'Formule : Stocks + Créances clients - Dettes d’exploitation'
                        )}
                      </div>
                    </div>
                    <div className="p-5 rounded-lg bg-[#F2F4F7] border border-slate-200">
                      <div className="text-xs text-slate-600">
                        {tr('Gross Operating Cycle Assets', 'Actif circulant d’exploitation')} ({currency})
                      </div>
                      <div className="mt-1.5 font-mono text-2xl font-bold text-[#102440] tabular-nums">
                        {fmt(bfrResult.operatingAssets, 0)}
                      </div>
                      <div className="mt-1.5 text-xs text-slate-500">
                        {tr('Offset by', 'Compensé par')} {fmt(bfrPayables ?? 0, 0)} {tr('in supplier payables', 'de crédit fournisseurs')}
                      </div>
                    </div>
                  </div>
                  <div className="p-5 rounded-lg bg-[#FAFAF8] border border-slate-200 space-y-2">
                    <div className="text-xs font-semibold text-[#102440]">
                      {tr('Plain-language financial interpretation', 'Interprétation financière')} ({currency})
                    </div>
                    <p className="text-sm text-slate-700 leading-relaxed">{bfrResult.interpretation}</p>
                  </div>
                </>
              )}
            </div>
          </div>
        )}

        {activeTool === 'breakeven' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            <div className="lg:col-span-5 space-y-4">
              <div>
                <h3 className="font-display text-lg font-semibold text-[#102440]">
                  {tr('Break-Even Point Calculator', 'Calculateur de seuil de rentabilité')}
                </h3>
                <p className="mt-1 text-xs text-slate-600">
                  {tr(
                    'Find the minimum sales volume and turnover required so revenue covers both fixed and variable operating costs.',
                    'Déterminez le volume et le chiffre d’affaires minimal nécessaires pour couvrir charges fixes et charges variables.'
                  )}
                </p>
              </div>
              <div className="space-y-3">
                <div>
                  <label htmlFor="be-fixed" className="block text-xs font-medium text-[#263445] mb-1">
                    {tr('Annual Fixed Costs', 'Charges fixes annuelles')} ({currencyTag})
                  </label>
                  <input
                    id="be-fixed"
                    type="number"
                    min={0}
                    disabled={!hasCurrency}
                    placeholder={hasCurrency ? tr(`Enter fixed costs in ${currency}`, `Montant en ${currency}`) : tr('Select currency first', 'Choisissez une devise')}
                    value={beFixedCostsRaw}
                    onChange={(e) => setBeFixedCostsRaw(e.target.value)}
                    className="w-full px-3.5 py-2 text-sm font-mono tabular-nums border border-slate-300 rounded-lg disabled:bg-slate-100 disabled:text-slate-400"
                  />
                </div>
                <div>
                  <label htmlFor="be-var" className="block text-xs font-medium text-[#263445] mb-1">
                    {tr('Variable Cost per Unit', 'Coût variable unitaire')} ({currencyTag})
                  </label>
                  <input
                    id="be-var"
                    type="number"
                    min={0}
                    step="0.5"
                    disabled={!hasCurrency}
                    placeholder={hasCurrency ? tr(`Enter unit variable cost in ${currency}`, `Montant en ${currency}`) : tr('Select currency first', 'Choisissez une devise')}
                    value={beVariableCostRaw}
                    onChange={(e) => setBeVariableCostRaw(e.target.value)}
                    className="w-full px-3.5 py-2 text-sm font-mono tabular-nums border border-slate-300 rounded-lg disabled:bg-slate-100 disabled:text-slate-400"
                  />
                </div>
                <div>
                  <label htmlFor="be-price" className="block text-xs font-medium text-[#263445] mb-1">
                    {tr('Selling Price per Unit', 'Prix de vente unitaire')} ({currencyTag})
                  </label>
                  <input
                    id="be-price"
                    type="number"
                    min={0.01}
                    step="0.5"
                    disabled={!hasCurrency}
                    placeholder={hasCurrency ? tr(`Enter unit price in ${currency}`, `Montant en ${currency}`) : tr('Select currency first', 'Choisissez une devise')}
                    value={beSellingPriceRaw}
                    onChange={(e) => setBeSellingPriceRaw(e.target.value)}
                    className="w-full px-3.5 py-2 text-sm font-mono tabular-nums border border-slate-300 rounded-lg disabled:bg-slate-100 disabled:text-slate-400"
                  />
                </div>
              </div>
            </div>

            <div className="lg:col-span-7 space-y-4">
              {!hasCurrency ? (
                <div className="p-6 rounded-lg border border-slate-200 bg-[#FAFAF8] text-xs text-slate-600">
                  {tr('Break-even calculations require selecting a currency first.', 'Sélectionnez d’abord une devise.')}
                </div>
              ) : !beResult ? (
                <div className="p-6 rounded-lg border border-slate-200 bg-[#FAFAF8] text-xs text-slate-600">
                  {tr(
                    `Enter fixed costs, unit variable cost, and unit selling price in ${currency} to calculate your break-even point.`,
                    `Saisissez vos charges fixes, coût variable et prix de vente en ${currency} pour obtenir votre point mort.`
                  )}
                </div>
              ) : !beResult.valid ? (
                <div className="p-4 rounded-lg border border-amber-300 bg-[#F6EFE2] text-xs font-medium text-[#102440]">
                  {beResult.error}
                </div>
              ) : (
                <>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <div className="p-4 rounded-lg bg-[#102440] text-white">
                      <div className="text-[11px] text-slate-300">{tr('Break-even quantity', 'Point mort en volume')}</div>
                      <div className="mt-1 font-mono text-xl font-bold tabular-nums">
                        {beResult.breakEvenUnits.toLocaleString()} {tr('units', 'unités')}
                      </div>
                    </div>
                    <div className="p-4 rounded-lg bg-[#F2F4F7] border border-slate-200">
                      <div className="text-[11px] text-slate-600">{tr('Break-even revenue', 'Seuil en chiffre d’affaires')} ({currency})</div>
                      <div className="mt-1 font-mono text-xl font-bold text-[#102440] tabular-nums">
                        {fmt(beResult.breakEvenRevenue, 0)}
                      </div>
                    </div>
                    <div className="p-4 rounded-lg bg-[#F2F4F7] border border-slate-200">
                      <div className="text-[11px] text-slate-600">{tr('Unit contribution margin', 'Marge sur coût variable')} ({currency})</div>
                      <div className="mt-1 font-mono text-xl font-bold text-[#102440] tabular-nums">
                        {fmt(beResult.contributionMarginPerUnit, 2)}
                      </div>
                      <div className="mt-0.5 text-[11px] text-slate-500">
                        {beResult.contributionMarginRatioPct}% {tr('of selling price', 'du prix de vente')}
                      </div>
                    </div>
                  </div>
                  <div className="p-4 rounded-lg bg-[#FAFAF8] border border-slate-200 text-sm text-slate-700 leading-relaxed">
                    {tr(
                      `Each unit sold contributes ${fmt(beResult.contributionMarginPerUnit, 2)} toward covering your ${fmt(beFixedCosts, 0)} in fixed costs. Beyond ${beResult.breakEvenUnits.toLocaleString()} units (${fmt(beResult.breakEvenRevenue, 0)} in sales), additional unit margin becomes operating profit.`,
                      `Chaque unité vendue dégage ${fmt(beResult.contributionMarginPerUnit, 2)} pour couvrir vos ${fmt(beFixedCosts, 0)} de charges fixes. Au-delà de ${beResult.breakEvenUnits.toLocaleString()} unités (${fmt(beResult.breakEvenRevenue, 0)} de ventes), chaque vente supplémentaire contribue au résultat.`
                    )}
                  </div>
                </>
              )}
            </div>
          </div>
        )}

        {activeTool === 'investment' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            <div className="lg:col-span-5 space-y-4">
              <div>
                <h3 className="font-display text-lg font-semibold text-[#102440]">
                  {tr('Investment Profitability Calculator', 'Calculateur de rentabilité d’investissement')}
                </h3>
                <p className="mt-1 text-xs text-slate-600">
                  {tr(
                    'Evaluate equipment purchases or expansion projects using ROI, Payback Period, NPV (with optional discount rate), and IRR.',
                    'Évaluez un projet d’équipement ou d’expansion grâce au ROI, délai de récupération, VAN et TRI.'
                  )}
                </p>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="inv-initial" className="block text-xs font-medium text-[#263445] mb-1">
                    {tr('Initial Investment', 'Investissement initial')} ({currencyTag})
                  </label>
                  <input
                    id="inv-initial"
                    type="number"
                    min={1}
                    disabled={!hasCurrency}
                    placeholder={hasCurrency ? tr(`Amount in ${currency}`, `En ${currency}`) : tr('Select currency', 'Devise')}
                    value={invInitialRaw}
                    onChange={(e) => setInvInitialRaw(e.target.value)}
                    className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-slate-300 rounded-lg disabled:bg-slate-100 disabled:text-slate-400"
                  />
                </div>
                <div>
                  <label htmlFor="inv-horizon" className="block text-xs font-medium text-[#263445] mb-1">
                    {tr('Horizon (Years)', 'Horizon (années)')}
                  </label>
                  <select
                    id="inv-horizon"
                    disabled={!hasCurrency}
                    value={invYearsCount}
                    onChange={(e) => setInvYearsCount(Number(e.target.value))}
                    className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg bg-white disabled:bg-slate-100 disabled:text-slate-400"
                  >
                    {[2, 3, 4, 5, 6].map((y) => (
                      <option key={y} value={y}>
                        {y} {tr('years', 'ans')}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              <div>
                <label htmlFor="inv-discount" className="block text-xs font-medium text-[#263445] mb-1">
                  {tr('Optional Discount Rate (% p.a. for NPV)', 'Taux d’actualisation optionnel (% / an pour la VAN)')}
                </label>
                <input
                  id="inv-discount"
                  type="number"
                  step="0.5"
                  disabled={!hasCurrency}
                  placeholder={tr('Optional (leave blank to omit NPV)', 'Optionnel (laisser vide pour omettre la VAN)')}
                  value={invDiscountRateRaw}
                  onChange={(e) => setInvDiscountRateRaw(e.target.value)}
                  className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-slate-300 rounded-lg disabled:bg-slate-100 disabled:text-slate-400"
                />
              </div>
              <div className="space-y-2">
                <div className="text-xs font-medium text-[#263445]">
                  {tr('Expected Net Annual Cash Flows', 'Flux nets annuels attendus')} ({currencyTag})
                </div>
                <div className="grid grid-cols-2 gap-2.5">
                  {Array.from({ length: invYearsCount }).map((_, idx) => (
                    <div key={idx}>
                      <label className="block text-[11px] text-slate-500 mb-0.5">
                        {tr('Year', 'Année')} {idx + 1}
                      </label>
                      <input
                        type="number"
                        disabled={!hasCurrency}
                        placeholder={hasCurrency ? `${currency}` : tr('Currency', 'Devise')}
                        value={invCashFlowsRaw[idx] ?? ''}
                        onChange={(e) => {
                          const next = [...invCashFlowsRaw];
                          next[idx] = e.target.value;
                          setInvCashFlowsRaw(next);
                        }}
                        className="w-full px-3 py-1.5 text-sm font-mono tabular-nums border border-slate-300 rounded-lg disabled:bg-slate-100 disabled:text-slate-400"
                      />
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <div className="lg:col-span-7 space-y-5">
              {!hasCurrency ? (
                <div className="p-6 rounded-lg border border-slate-200 bg-[#FAFAF8] text-xs text-slate-600">
                  {tr('Select a currency first to evaluate investment profitability.', 'Sélectionnez d’abord une devise.')}
                </div>
              ) : !invResult ? (
                <div className="p-6 rounded-lg border border-slate-200 bg-[#FAFAF8] text-xs text-slate-600">
                  {tr(
                    `Enter an initial investment and expected annual cash flows in ${currency} to evaluate profitability.`,
                    `Saisissez le montant initial et les flux annuels en ${currency}.`
                  )}
                </div>
              ) : !invResult.valid ? (
                <div className="p-4 rounded-lg border border-amber-300 bg-[#F6EFE2] text-xs font-medium text-[#102440]">
                  {invResult.error}
                </div>
              ) : (
                <>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3.5">
                    <div className="p-4 rounded-lg bg-[#102440] text-white">
                      <div className="text-[11px] text-slate-300">{tr('Simple ROI', 'ROI simple')}</div>
                      <div className="mt-1 font-mono text-xl font-bold tabular-nums">
                        {invResult.roiPct !== null ? `${invResult.roiPct}%` : '—'}
                      </div>
                    </div>
                    <div className="p-4 rounded-lg bg-[#F2F4F7] border border-slate-200">
                      <div className="text-[11px] text-slate-600">{tr('Payback Period', 'Délai de retour')}</div>
                      <div className="mt-1 font-mono text-xl font-bold text-[#102440] tabular-nums">
                        {invResult.paybackYears !== null ? `${invResult.paybackYears} ${tr('yrs', 'ans')}` : tr('Not recovered', 'Non couvert')}
                      </div>
                    </div>
                    <div className="p-4 rounded-lg bg-[#F2F4F7] border border-slate-200">
                      <div className="text-[11px] text-slate-600">{tr('Net Present Value', 'VAN')} ({currency})</div>
                      <div className="mt-1 font-mono text-lg font-bold text-[#102440] tabular-nums">
                        {invResult.npv !== null ? fmt(invResult.npv, 0) : tr('Rate omitted', 'Taux non saisi')}
                      </div>
                    </div>
                    <div className="p-4 rounded-lg bg-[#F2F4F7] border border-slate-200">
                      <div className="text-[11px] text-slate-600">{tr('Internal Rate (IRR)', 'TRI')}</div>
                      <div className="mt-1 font-mono text-xl font-bold text-[#102440] tabular-nums">
                        {invResult.irrPct !== null ? `${invResult.irrPct}%` : 'N/A'}
                      </div>
                    </div>
                  </div>
                  <div className="p-4 rounded-lg bg-[#FAFAF8] border border-slate-200 text-xs text-slate-700 leading-relaxed">
                    {tr(
                      `Cumulative projected cash inflows total ${fmt(invResult.totalCashInflows, 0)} against an initial outlay of ${fmt(invInitial, 0)} (net undiscounted gain: ${fmt(invResult.netProfit, 0)}).`,
                      `Les flux cumulés atteignent ${fmt(invResult.totalCashInflows, 0)} pour une mise initiale de ${fmt(invInitial, 0)} (gain net non actualisé : ${fmt(invResult.netProfit, 0)}).`
                    )}
                  </div>
                </>
              )}
            </div>
          </div>
        )}

        {activeTool === 'cashflow' && (
          <div className="space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-slate-100 pb-4">
              <div>
                <h3 className="font-display text-lg font-semibold text-[#102440]">
                  {tr('6-Month Cash Flow Planner', 'Plan de trésorerie prévisionnel à 6 mois')}
                </h3>
                <p className="mt-1 text-xs text-slate-600">
                  {tr(
                    'Enter monthly sales inflows, operating costs, salaries, loan repayments, and capex to preview ending cash headroom.',
                    'Saisissez vos encaissements, achats, salaires, remboursements d’emprunt et investissements mensuels.'
                  )}
                </p>
              </div>
              <div className="flex items-center gap-3">
                <label htmlFor="cf-opening" className="text-xs font-medium text-[#263445] whitespace-nowrap">
                  {tr('Opening cash', 'Trésorerie initiale')} ({currencyTag})
                </label>
                <input
                  id="cf-opening"
                  type="number"
                  disabled={!hasCurrency}
                  placeholder={hasCurrency ? tr(`Amount in ${currency}`, `En ${currency}`) : tr('Currency', 'Devise')}
                  value={cfOpeningCashRaw}
                  onChange={(e) => setCfOpeningCashRaw(e.target.value)}
                  className="w-36 px-3 py-1.5 text-sm font-mono tabular-nums border border-slate-300 rounded-lg disabled:bg-slate-100 disabled:text-slate-400"
                />
              </div>
            </div>

            {!hasCurrency ? (
              <div className="p-6 rounded-lg border border-slate-200 bg-[#FAFAF8] text-xs text-slate-600">
                {tr(
                  'Cash Flow Planner calculations and trajectory charts are disabled until you select a currency.',
                  'Sélectionnez d’abord une devise pour activer le plan de trésorerie.'
                )}
              </div>
            ) : (
              <>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div className="p-4 rounded-lg bg-[#102440] text-white">
                    <div className="text-[11px] text-slate-300">
                      {tr(`Projected Closing Cash (${monthWord} 6 · ${currency})`, `Solde final projeté (Mois 6 · ${currency})`)}
                    </div>
                    <div className="mt-1 font-mono text-xl font-bold tabular-nums">
                      {cfResult ? fmt(cfResult.endingCash, 0) : '—'}
                    </div>
                  </div>
                  <div className="p-4 rounded-lg bg-[#F2F4F7] border border-slate-200">
                    <div className="text-[11px] text-slate-600">
                      {tr('6-Month Net Cash Movement', 'Variation nette sur 6 mois')} ({currency})
                    </div>
                    <div className="mt-1 font-mono text-xl font-bold text-[#102440] tabular-nums">
                      {cfResult
                        ? cfResult.totalNetChange >= 0
                          ? `+${fmt(cfResult.totalNetChange, 0)}`
                          : fmt(cfResult.totalNetChange, 0)
                        : '—'}
                    </div>
                  </div>
                  <div className="p-4 rounded-lg bg-[#F2F4F7] border border-slate-200">
                    <div className="text-[11px] text-slate-600">
                      {tr('Lowest Cash Trough', 'Point bas de trésorerie')} ({currency})
                    </div>
                    <div
                      className={`mt-1 font-mono text-xl font-bold tabular-nums ${
                        cfResult && cfResult.lowestCash < 0 ? 'text-red-700' : 'text-[#102440]'
                      }`}
                    >
                      {cfResult ? fmt(cfResult.lowestCash, 0) : '—'}
                    </div>
                  </div>
                </div>

                {cfResult && (
                  <div className="p-4 rounded-lg bg-[#FAFAF8] border border-slate-200">
                    <div className="flex items-center justify-between mb-3">
                      <span className="text-xs font-semibold text-[#102440] flex items-center gap-1.5">
                        <BarChart3 className="w-3.5 h-3.5 text-[#C6A66A]" />
                        <span>{tr('Projected Closing Cash Trajectory', 'Évolution de la trésorerie de clôture')} ({currency})</span>
                      </span>
                      <span className="text-[11px] text-slate-500">
                        {tr('Updates live as table cells change', 'Mise à jour en direct')}
                      </span>
                    </div>
                    {(() => {
                      const values = cfResult.rows.map((r) => r.closingBalance);
                      const maxVal = Math.max(1, ...values.map((v) => Math.abs(v)));
                      return (
                        <div className="grid grid-cols-6 gap-3 items-end h-32 pt-4">
                          {cfResult.rows.map((row) => {
                            const heightPct = Math.max(10, Math.round((Math.abs(row.closingBalance) / maxVal) * 100));
                            const negative = row.closingBalance < 0;
                            return (
                              <div key={row.monthLabel} className="flex flex-col items-center justify-end h-full gap-1.5">
                                <span className="font-mono text-[10px] text-slate-600 tabular-nums">
                                  {fmt(row.closingBalance, 0)}
                                </span>
                                <div className="w-full max-w-[44px] flex-1 flex items-end">
                                  <div
                                    className={`w-full rounded-t transition-all ${negative ? 'bg-red-600' : 'bg-[#102440]'}`}
                                    style={{ height: `${heightPct}%` }}
                                  />
                                </div>
                                <span className="text-[11px] font-medium text-slate-600">{row.monthLabel}</span>
                              </div>
                            );
                          })}
                        </div>
                      );
                    })()}
                  </div>
                )}

                <div className="overflow-x-auto border border-slate-200 rounded-lg">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="bg-[#F2F4F7] border-b border-slate-200 text-slate-600">
                        <th className="py-2.5 px-3">{monthWord}</th>
                        <th className="py-2.5 px-3 text-right">{tr('Revenue', 'Encaissements')} ({currency})</th>
                        <th className="py-2.5 px-3 text-right">{tr('Operating Exp.', 'Charges exploit.')} ({currency})</th>
                        <th className="py-2.5 px-3 text-right">{tr('Salaries', 'Salaires')} ({currency})</th>
                        <th className="py-2.5 px-3 text-right">{tr('Loan Repay', 'Échéances prêts')} ({currency})</th>
                        <th className="py-2.5 px-3 text-right">{tr('Investments', 'Investissements')} ({currency})</th>
                        <th className="py-2.5 px-3 text-right">{tr('Other (+/-)', 'Autres (+/-)')} ({currency})</th>
                        <th className="py-2.5 px-3 text-right">{tr('Closing Cash', 'Solde fin')} ({currency})</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {cfMonthsRaw.map((row, idx) => {
                        const updateCell = (field: keyof CashFlowDraftMonth, val: string) => {
                          setCfMonthsRaw((prev) =>
                            prev.map((item, i) => (i === idx ? { ...item, [field]: val } : item))
                          );
                        };
                        const computedRow = cfResult?.rows[idx];
                        const displayMonth = `${monthWord} ${idx + 1}`;
                        return (
                          <tr key={idx}>
                            <td className="py-2 px-3 font-medium text-[#102440] whitespace-nowrap">{displayMonth}</td>
                            {(['revenue', 'operatingExpenses', 'salaries', 'loanRepayments', 'investmentExpenses', 'otherMovements'] as const).map(
                              (field) => (
                                <td key={field} className="py-1.5 px-2 text-right">
                                  <input
                                    type="number"
                                    disabled={!hasCurrency}
                                    aria-label={`${displayMonth} ${field}`}
                                    placeholder="0"
                                    value={cfMonthsRaw[idx][field]}
                                    onChange={(e) => updateCell(field, e.target.value)}
                                    className="w-24 px-2 py-1 text-right font-mono tabular-nums border border-slate-200 rounded focus:outline-none focus:border-[#102440] disabled:bg-slate-100"
                                  />
                                </td>
                              )
                            )}
                            <td
                              className={`py-2 px-3 text-right font-mono font-semibold tabular-nums whitespace-nowrap ${
                                computedRow && computedRow.closingBalance < 0 ? 'text-red-700' : 'text-[#102440]'
                              }`}
                            >
                              {computedRow ? fmt(computedRow.closingBalance, 0) : '—'}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </>
            )}
          </div>
        )}
      </div>

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-2">
        <p className="text-xs text-slate-600">
          {tr(
            'Ready to save multi-year financial statements, generate ratios automatically, and structure a bank-ready application?',
            'Prêt à enregistrer vos états financiers pluriannuels et suivre vos ratios dans votre espace ?'
          )}
        </p>
        <Link
          to="/auth/sign-up?type=business"
          onClick={() => trackEvent('business_plan_start', { source: 'free_tools_footer' })}
          className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-[#102440] rounded-lg hover:bg-[#142C4B] whitespace-nowrap shrink-0"
        >
          <span>{tr('Create Free Account & Save Analysis', 'Créer un compte et sauvegarder')}</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </Link>
      </div>
    </div>
  );
};
