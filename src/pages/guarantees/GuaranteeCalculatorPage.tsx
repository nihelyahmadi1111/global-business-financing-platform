import React, { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { AlertTriangle, Calculator } from 'lucide-react';
import { CurrencyRequiredBanner, CurrencySelector } from '../../components/CurrencySelector.tsx';
import { GuaranteeDemoBadge, GuaranteesShell } from '../../components/guarantees/GuaranteesShell.tsx';
import { useLanguage } from '../../context/LanguageContext.tsx';
import { useGuaranteesCatalogue } from '../../hooks/useGuaranteesCatalogue.ts';
import { calculateGuaranteeExposure } from '../../services/guaranteeEngine.ts';
import { isValidCurrencyCode } from '../../utils/currencies.ts';

export const GuaranteeCalculatorPage: React.FC = () => {
  const [searchParams] = useSearchParams();
  const { lang, tr } = useLanguage();
  const presetId = searchParams.get('programmeId') || '';
  const { catalogue, includeDemo, setIncludeDemo, compareIds } = useGuaranteesCatalogue();

  // Never assume CHF or any default currency
  const [currency, setCurrency] = useState<string>('');
  const [selectedProgrammeId, setSelectedProgrammeId] = useState<string>(presetId);
  const [mode, setMode] = useState<'principal_based' | 'loss_based'>('principal_based');
  const [requestedLoanAmount, setRequestedLoanAmount] = useState<string>('200000');
  const [guaranteePct, setGuaranteePct] = useState<string>('70');
  const [capAmount, setCapAmount] = useState<string>('');
  const [capCurrency, setCapCurrency] = useState<string>('');
  const [explicitFxRate, setExplicitFxRate] = useState<string>('');
  const [recoveryAmount, setRecoveryAmount] = useState<string>('0');

  const numLocale = lang === 'fr' ? 'fr-FR' : 'en-GB';

  const selectableProgrammes = useMemo(
    () =>
      (catalogue?.programmes ?? []).filter(
        (p) => p.coveragePctMax !== null && (p.isVerified || p.isDemo)
      ),
    [catalogue]
  );

  useEffect(() => {
    if (!selectedProgrammeId || !catalogue) return;
    const prog = catalogue.programmes.find((p) => p.id === selectedProgrammeId);
    if (!prog) return;
    if (prog.coveragePctMax !== null) setGuaranteePct(String(prog.coveragePctMax));
    if (prog.coverageBasis === 'loss_percent') setMode('loss_based');
    else if (prog.coverageBasis === 'principal_based') setMode('principal_based');
    setCapAmount(prog.capAmount !== null ? String(prog.capAmount) : '');
    setCapCurrency(prog.currency || '');
  }, [selectedProgrammeId, catalogue]);

  const hasCurrency = isValidCurrencyCode(currency);

  const calculation = useMemo(() => {
    if (!hasCurrency) return null;
    const parsedCap = capAmount.trim() === '' ? null : Number(capAmount);
    const parsedFx = explicitFxRate.trim() === '' ? null : Number(explicitFxRate);
    return calculateGuaranteeExposure({
      currency,
      mode,
      requestedLoanAmount: Number(requestedLoanAmount),
      guaranteePct: Number(guaranteePct),
      capAmount: parsedCap,
      capCurrency: capCurrency.trim() || null,
      explicitFxRate: parsedFx,
      recoveryAmount: mode === 'loss_based' ? Number(recoveryAmount) : 0,
    });
  }, [hasCurrency, currency, mode, requestedLoanAmount, guaranteePct, capAmount, capCurrency, explicitFxRate, recoveryAmount]);

  const needsFxRate = Boolean(
    hasCurrency &&
      capAmount.trim() !== '' &&
      Number(capAmount) > 0 &&
      capCurrency.trim() !== '' &&
      capCurrency.trim().toUpperCase() !== currency.toUpperCase()
  );

  const coveredPctBar =
    calculation && calculation.valid && calculation.requestedLoanAmount > 0
      ? Math.min(100, Math.max(0, (calculation.effectiveCoveredAmount / calculation.requestedLoanAmount) * 100))
      : 0;

  return (
    <GuaranteesShell
      title={tr('Guarantee Coverage & Exposure Calculator', 'Calculateur de couverture et d’exposition')}
      subtitle={tr(
        'Model covered vs uncovered lender exposure in Mode A (Principal-Based Guarantee) or Mode B (Loss-Based Guarantee after collateral recovery).',
        'Modélisez l’exposition couverte et non couverte du prêteur en Mode A (garantie sur le principal) ou en Mode B (garantie sur la perte nette après recouvrement).'
      )}
      includeDemo={includeDemo}
      onToggleDemo={setIncludeDemo}
      compareCount={compareIds.length}
    >
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Input Form */}
        <div className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-6 space-y-5">
          <div className="flex items-center gap-2 text-sm font-semibold text-[#102440]">
            <Calculator className="w-4 h-4 text-[#A48449]" />
            <span>{tr('Calculator Parameters', 'Paramètres du calculateur')}</span>
          </div>

          <CurrencySelector
            id="guarantee-calc-currency"
            value={currency}
            onChange={(next) => setCurrency(next)}
          />

          {!hasCurrency && <CurrencyRequiredBanner />}

          <div>
            <label htmlFor="calc-prefill-programme" className="block text-xs font-semibold text-[#102440] mb-1.5">
              {tr('Optional: Prefill terms from Verified or DEMO Programme', 'Optionnel : préremplir depuis un programme vérifié ou DÉMO')}
            </label>
            <select
              id="calc-prefill-programme"
              name="prefillProgramme"
              value={selectedProgrammeId}
              onChange={(e) => setSelectedProgrammeId(e.target.value)}
              className="w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-lg text-[#102440]"
            >
              <option value="">{tr('Manual custom terms', 'Conditions personnalisées manuelles')}</option>
              {selectableProgrammes.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.isDemo ? '[DEMO] ' : ''}{p.name} ({p.countryCode}) — {p.coveragePctMax}%
                </option>
              ))}
            </select>
            {selectedProgrammeId && catalogue?.programmes.find((p) => p.id === selectedProgrammeId)?.isDemo && (
              <div className="mt-1.5 flex items-center gap-2">
                <GuaranteeDemoBadge />
                <span className="text-[11px] text-slate-500">
                  {tr('Illustrative DEMO parameters loaded', 'Paramètres DÉMO illustratifs chargés')}
                </span>
              </div>
            )}
          </div>

          <div>
            <div className="text-xs font-semibold text-[#102440] mb-1.5">{tr('Calculation Mode', 'Mode de calcul')}</div>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                disabled={!hasCurrency}
                onClick={() => setMode('principal_based')}
                className={`px-3 py-2 text-xs font-medium rounded-lg border text-left transition-colors disabled:opacity-50 ${
                  mode === 'principal_based'
                    ? 'bg-[#102440] text-white border-[#102440]'
                    : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
                }`}
              >
                <div className="font-semibold">{tr('Mode A · Principal-Based', 'Mode A · Sur le principal')}</div>
                <div className={`text-[11px] ${mode === 'principal_based' ? 'text-slate-300' : 'text-slate-500'}`}>
                  {tr('% of requested principal', '% du principal demandé')}
                </div>
              </button>
              <button
                type="button"
                disabled={!hasCurrency}
                onClick={() => setMode('loss_based')}
                className={`px-3 py-2 text-xs font-medium rounded-lg border text-left transition-colors disabled:opacity-50 ${
                  mode === 'loss_based'
                    ? 'bg-[#102440] text-white border-[#102440]'
                    : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
                }`}
              >
                <div className="font-semibold">{tr('Mode B · Loss-Based', 'Mode B · Sur la perte nette')}</div>
                <div className={`text-[11px] ${mode === 'loss_based' ? 'text-slate-300' : 'text-slate-500'}`}>
                  {tr('% of net loss after recovery', '% de la perte nette après recouvrement')}
                </div>
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="calc-loan-amount" className="block text-xs font-medium text-slate-700 mb-1">
                {tr('Loan Amount', 'Montant du prêt')} {hasCurrency ? `(${currency})` : ''}
              </label>
              <input
                id="calc-loan-amount"
                name="requestedLoanAmount"
                type="number"
                min={0}
                disabled={!hasCurrency}
                value={requestedLoanAmount}
                onChange={(e) => setRequestedLoanAmount(e.target.value)}
                className="w-full px-3 py-2 text-xs font-mono border border-slate-300 rounded-lg disabled:bg-slate-100"
              />
            </div>
            <div>
              <label htmlFor="calc-guarantee-pct" className="block text-xs font-medium text-slate-700 mb-1">
                {tr('Guarantee % (0–100)', '% de garantie (0–100)')}
              </label>
              <input
                id="calc-guarantee-pct"
                name="guaranteePct"
                type="number"
                min={0}
                max={100}
                step={0.5}
                disabled={!hasCurrency}
                value={guaranteePct}
                onChange={(e) => setGuaranteePct(e.target.value)}
                className="w-full px-3 py-2 text-xs font-mono border border-slate-300 rounded-lg disabled:bg-slate-100"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="calc-cap-amount" className="block text-xs font-medium text-slate-700 mb-1">
                {tr('Optional Cap Amount', 'Plafond optionnel')} {capCurrency ? `(${capCurrency})` : hasCurrency ? `(${currency})` : ''}
              </label>
              <input
                id="calc-cap-amount"
                name="capAmount"
                type="number"
                min={0}
                disabled={!hasCurrency}
                value={capAmount}
                placeholder={tr('No cap', 'Sans plafond')}
                onChange={(e) => setCapAmount(e.target.value)}
                className="w-full px-3 py-2 text-xs font-mono border border-slate-300 rounded-lg disabled:bg-slate-100"
              />
            </div>
            <div>
              <label htmlFor="calc-cap-currency" className="block text-xs font-medium text-slate-700 mb-1">
                {tr('Cap Currency (optional)', 'Devise du plafond (optionnel)')}
              </label>
              <input
                id="calc-cap-currency"
                name="capCurrency"
                type="text"
                maxLength={3}
                disabled={!hasCurrency}
                value={capCurrency}
                placeholder={currency || tr('e.g. EUR', 'ex. EUR')}
                onChange={(e) => setCapCurrency(e.target.value.toUpperCase())}
                className="w-full px-3 py-2 text-xs font-mono uppercase border border-slate-300 rounded-lg disabled:bg-slate-100"
              />
            </div>
          </div>

          {needsFxRate && (
            <div className="p-3.5 rounded-lg border border-amber-300 bg-[#F6EFE2] space-y-2">
              <label htmlFor="calc-explicit-fx-rate" className="block text-xs font-semibold text-[#102440]">
                {tr(`Explicit FX Rate Required (${capCurrency} → ${currency})`, `Taux de change explicite requis (${capCurrency} → ${currency})`)}
              </label>
              <p className="text-[11px] text-slate-700">
                {lang === 'fr' ? (
                  <>
                    Les devises ne sont jamais mélangées implicitement. Indiquez combien de <strong>{currency}</strong>{' '}
                    équivalent à 1 <strong>{capCurrency}</strong>.
                  </>
                ) : (
                  <>
                    Currencies are never mixed silently. Enter how many <strong>{currency}</strong> equal 1{' '}
                    <strong>{capCurrency}</strong>.
                  </>
                )}
              </p>
              <input
                id="calc-explicit-fx-rate"
                name="explicitFxRate"
                type="number"
                step="0.0001"
                min={0}
                value={explicitFxRate}
                onChange={(e) => setExplicitFxRate(e.target.value)}
                placeholder={`1 ${capCurrency} = ? ${currency}`}
                className="w-full px-3 py-2 text-xs font-mono bg-white border border-slate-300 rounded-lg"
              />
            </div>
          )}

          {mode === 'loss_based' && (
            <div>
              <label htmlFor="calc-recovery-amount" className="block text-xs font-medium text-slate-700 mb-1">
                {tr('Collateral / Recovery Amount', 'Montant des sûretés / recouvrement')} {hasCurrency ? `(${currency})` : ''}
              </label>
              <input
                id="calc-recovery-amount"
                name="recoveryAmount"
                type="number"
                min={0}
                disabled={!hasCurrency}
                value={recoveryAmount}
                onChange={(e) => setRecoveryAmount(e.target.value)}
                className="w-full px-3 py-2 text-xs font-mono border border-slate-300 rounded-lg disabled:bg-slate-100"
              />
            </div>
          )}
        </div>

        {/* Output Panel */}
        <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-6 space-y-6">
          <h2 className="font-display text-base font-semibold text-[#102440]">
            {tr('Calculated Exposure Breakdown', 'Détail de l’exposition calculée')}
          </h2>

          {!hasCurrency ? (
            <div className="py-12 text-center text-xs text-slate-500">
              {tr(
                'Select a working currency on the left to enable calculations.',
                'Sélectionnez une devise de travail à gauche pour activer les calculs.'
              )}
            </div>
          ) : calculation && !calculation.valid ? (
            <div className="p-4 rounded-lg border border-red-200 bg-red-50 text-xs text-red-800 space-y-1">
              <div className="font-semibold flex items-center gap-1.5">
                <AlertTriangle className="w-4 h-4 shrink-0" />
                <span>{tr('Invalid Calculator Input', 'Paramètres de calcul invalides')}</span>
              </div>
              {calculation.errors.map((err, i) => (
                <div key={i}>{err}</div>
              ))}
            </div>
          ) : calculation && calculation.valid ? (
            <div className="space-y-6">
              {/* Covered vs Uncovered Visual Bar */}
              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-medium text-emerald-700 font-mono tabular-nums">
                    {tr('Covered:', 'Couvert :')} {currency} {calculation.effectiveCoveredAmount.toLocaleString(numLocale)} ({calculation.effectiveCoveragePct}%)
                  </span>
                  <span className="font-medium text-slate-700 font-mono tabular-nums">
                    {tr('Uncovered Lender Risk:', 'Risque non couvert du prêteur :')} {currency}{' '}
                    {(mode === 'loss_based' ? calculation.lenderResidualLoss : calculation.uncoveredExposure).toLocaleString(numLocale)}
                  </span>
                </div>
                <div className="h-4 w-full bg-slate-200 rounded overflow-hidden flex">
                  <div
                    className="h-full bg-[#102440] transition-all"
                    style={{ width: `${coveredPctBar}%` }}
                  />
                </div>
                <div className="text-[11px] text-slate-500">
                  {calculation.capApplied && calculation.effectiveCapInLoanCurrency !== null
                    ? tr(
                        `Programme cap (${currency} ${calculation.effectiveCapInLoanCurrency.toLocaleString(numLocale)}) reduced effective coverage below raw percentage.`,
                        `Le plafond du programme (${currency} ${calculation.effectiveCapInLoanCurrency.toLocaleString(numLocale)}) a réduit la couverture effective en deçà du pourcentage nominal.`
                      )
                    : tr(
                        'Programme cap did not restrict effective coverage.',
                        'Le plafond du programme n’a pas limité la couverture effective.'
                      )}
                </div>
              </div>

              {/* Numeric Breakdown Table */}
              <table className="w-full text-xs border-collapse">
                <tbody className="divide-y divide-slate-100">
                  <tr>
                    <td className="py-2.5 text-slate-600">{tr('Requested Loan Facility', 'Ligne de prêt demandée')}</td>
                    <td className="py-2.5 text-right font-mono tabular-nums font-semibold text-[#102440]">
                      {currency} {calculation.requestedLoanAmount.toLocaleString(numLocale)}
                    </td>
                  </tr>
                  {mode === 'loss_based' && (
                    <>
                      <tr>
                        <td className="py-2.5 text-slate-600">{tr('Collateral / Asset Recovery', 'Sûretés / recouvrement d’actifs')}</td>
                        <td className="py-2.5 text-right font-mono tabular-nums text-slate-700">
                          {currency} {calculation.recoveryAmount.toLocaleString(numLocale)}
                        </td>
                      </tr>
                      <tr>
                        <td className="py-2.5 text-slate-600">{tr('Net Loss Before Guarantee', 'Perte nette avant garantie')}</td>
                        <td className="py-2.5 text-right font-mono tabular-nums font-medium text-[#102440]">
                          {currency} {calculation.netLossBeforeGuarantee.toLocaleString(numLocale)}
                        </td>
                      </tr>
                    </>
                  )}
                  <tr>
                    <td className="py-2.5 text-slate-600">
                      {tr(`Uncapped Guarantee Payout (${guaranteePct}%)`, `Indemnité sans plafond (${guaranteePct}%)`)}
                    </td>
                    <td className="py-2.5 text-right font-mono tabular-nums text-slate-700">
                      {currency} {calculation.rawGuaranteeAmount.toLocaleString(numLocale)}
                    </td>
                  </tr>
                  <tr>
                    <td className="py-2.5 text-slate-600">
                      {tr(`Effective Cap in ${currency}`, `Plafond effectif en ${currency}`)}
                    </td>
                    <td className="py-2.5 text-right font-mono tabular-nums text-slate-700">
                      {calculation.effectiveCapInLoanCurrency !== null
                        ? `${currency} ${calculation.effectiveCapInLoanCurrency.toLocaleString(numLocale)}`
                        : tr('Uncapped / Not specified', 'Sans plafond / Non spécifié')}
                    </td>
                  </tr>
                  <tr className="bg-[#FAFAF8]">
                    <td className="py-3 font-semibold text-[#102440]">
                      {tr('Effective Guaranteed Amount', 'Montant effectivement garanti')}
                    </td>
                    <td className="py-3 text-right font-mono tabular-nums font-bold text-emerald-700 text-sm">
                      {currency} {calculation.effectiveCoveredAmount.toLocaleString(numLocale)}
                    </td>
                  </tr>
                  <tr>
                    <td className="py-3 font-semibold text-[#102440]">
                      {mode === 'loss_based'
                        ? tr('Lender Residual Loss After Guarantee', 'Perte résiduelle du prêteur après garantie')
                        : tr('Uncovered Principal Exposure', 'Exposition en principal non couverte')}
                    </td>
                    <td className="py-3 text-right font-mono tabular-nums font-bold text-[#102440] text-sm">
                      {currency}{' '}
                      {(mode === 'loss_based' ? calculation.lenderResidualLoss : calculation.uncoveredExposure).toLocaleString(numLocale)}
                    </td>
                  </tr>
                </tbody>
              </table>

              <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3">
                <span className="text-xs text-slate-600">
                  {tr(
                    'Carry this currency and guarantee simulation directly into a free workspace without re-typing.',
                    'Transférez cette devise et cette simulation directement dans un espace gratuit sans ressaisie.'
                  )}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    try {
                      window.sessionStorage.setItem(
                        'gbfp_plg_handoff_v1',
                        JSON.stringify({
                          sourceTool: 'guarantee_calculator',
                          currency,
                          amount: calculation.requestedLoanAmount,
                          guaranteePct: Number(guaranteePct),
                          createdAtMs: Date.now(),
                        })
                      );
                    } catch {
                      // non-fatal
                    }
                    window.location.assign('/auth/sign-up?type=business&tool=guarantee_calculator');
                  }}
                  className="px-4 py-2 text-xs font-semibold text-white bg-[#102440] rounded-lg hover:bg-[#183256]"
                >
                  {tr('Save & Continue in Free Workspace', 'Enregistrer & Continuer dans un espace gratuit')}
                </button>
              </div>
            </div>
          ) : null}
        </div>
      </div>
    </GuaranteesShell>
  );
};
