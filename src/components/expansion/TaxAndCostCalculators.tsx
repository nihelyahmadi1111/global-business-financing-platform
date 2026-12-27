import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Calculator,
  CheckCircle2,
  ExternalLink,
  Search,
  Sparkles,
} from 'lucide-react';
import {
  CurrencyRequiredBanner,
  CurrencySelector,
} from '../CurrencySelector.tsx';
import { useLanguage } from '../../context/LanguageContext.tsx';
import {
  estimateCorporateTaxes,
  estimateInvestmentCosts,
  evaluateIncentiveEligibility,
} from '../../services/expansionEngine.ts';
import type {
  CostEstimatorSnapshot,
  DestinationCountryCode,
  ExpansionCountry,
  ExpansionIndustryId,
  InvestmentIncentive,
} from '../../types/expansion.ts';
import { isValidCurrencyCode } from '../../utils/currencies.ts';
import { formatMoney } from '../../utils/localization.ts';
import { VerificationLabel } from './ExpansionShell.tsx';

export const TaxEstimatorWidget: React.FC<{
  country: ExpansionCountry;
  legalStructureId: string;
}> = ({ country, legalStructureId }) => {
  const { tr } = useLanguage();
  const [currency, setCurrency] = useState<string>('');
  const [structureId, setStructureId] = useState<string>(legalStructureId || country.legalStructures[0]?.id || '');
  const [annualRevenue, setAnnualRevenue] = useState<string>('1200000');
  const [annualOpex, setAnnualOpex] = useState<string>('920000');
  const [profitOverride, setProfitOverride] = useState<string>('');
  const [employees, setEmployees] = useState<number>(12);
  const [locationNote, setLocationNote] = useState<string>(country.capital);

  const hasCurrency = isValidCurrencyCode(currency);

  const result = useMemo(() => {
    if (!hasCurrency) return null;
    return estimateCorporateTaxes({
      countryCode: country.code,
      legalStructureId: structureId,
      annualRevenue: Math.max(0, Number(annualRevenue) || 0),
      annualOperatingExpenses: Math.max(0, Number(annualOpex) || 0),
      estimatedProfitOverride: profitOverride.trim() === '' ? null : Math.max(0, Number(profitOverride) || 0),
      employeeCount: employees,
      locationNote,
      currency,
    });
  }, [annualOpex, annualRevenue, country.code, currency, employees, hasCurrency, locationNote, profitOverride, structureId]);

  return (
    <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-4">
        <div>
          <h3 className="font-display text-base font-semibold text-[#102440] flex items-center gap-2">
            <Calculator className="w-4 h-4 text-[#A48449]" />
            <span>
              {tr('Interactive Illustrative Corporate Tax Estimator', 'Simulateur indicatif d’impôt sur les sociétés')} — {country.name}
            </span>
          </h3>
          <p className="text-xs text-slate-600 mt-0.5">
            {tr(
              'Select your working currency first, then enter illustrative operating figures to estimate headline corporate tax.',
              'Sélectionnez d’abord votre devise de travail, puis saisissez vos hypothèses d’exploitation pour estimer l’impôt sur les sociétés.'
            )}
          </p>
        </div>
        <CurrencySelector
          id={`tax-est-currency-${country.code}`}
          label={tr('Select your currency', 'Sélectionnez votre devise')}
          value={currency}
          onChange={setCurrency}
          compact
        />
      </div>

      {!hasCurrency && (
        <CurrencyRequiredBanner
          message={tr(
            'Please select a currency to start using this financial tool.',
            'Sélectionnez une devise pour utiliser cet outil financier.'
          )}
        />
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 text-xs">
        <label className="space-y-1.5">
          <span className="font-semibold text-[#102440]">{tr('Legal Structure', 'Forme juridique')}</span>
          <select
            value={structureId}
            onChange={(e) => setStructureId(e.target.value)}
            className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white text-[#102440]"
          >
            {country.legalStructures.map((s) => (
              <option key={s.id} value={s.id}>
                {s.localLabel} — {s.name}
              </option>
            ))}
          </select>
        </label>
        <label className="space-y-1.5">
          <span className="font-semibold text-[#102440]">{tr('Location / City', 'Implantation / Ville')}</span>
          <input
            type="text"
            value={locationNote}
            onChange={(e) => setLocationNote(e.target.value)}
            className="w-full px-3 py-2 border border-slate-300 rounded-lg text-[#102440]"
          />
        </label>
        <label className="space-y-1.5">
          <span className="font-semibold text-[#102440]">{tr('Planned Employees', 'Effectif prévu')}</span>
          <input
            type="number"
            min={0}
            value={employees}
            onChange={(e) => setEmployees(Math.max(0, Number(e.target.value) || 0))}
            className="w-full px-3 py-2 border border-slate-300 rounded-lg font-mono tabular-nums text-[#102440]"
          />
        </label>
        <label className="space-y-1.5">
          <span className="font-semibold text-[#102440]">
            {tr('Annual Revenue', 'Chiffre d’affaires annuel')} {hasCurrency ? `(${currency})` : ''}
          </span>
          <input
            type="number"
            min={0}
            disabled={!hasCurrency}
            value={annualRevenue}
            onChange={(e) => setAnnualRevenue(e.target.value)}
            className="w-full px-3 py-2 border border-slate-300 rounded-lg font-mono tabular-nums text-[#102440] disabled:bg-slate-100"
          />
        </label>
        <label className="space-y-1.5">
          <span className="font-semibold text-[#102440]">
            {tr('Annual Operating Expenses', 'Charges d’exploitation annuelles')} {hasCurrency ? `(${currency})` : ''}
          </span>
          <input
            type="number"
            min={0}
            disabled={!hasCurrency}
            value={annualOpex}
            onChange={(e) => setAnnualOpex(e.target.value)}
            className="w-full px-3 py-2 border border-slate-300 rounded-lg font-mono tabular-nums text-[#102440] disabled:bg-slate-100"
          />
        </label>
        <label className="space-y-1.5">
          <span className="font-semibold text-[#102440]">
            {tr('Profit Override', 'Résultat imposable forcé')}{' '}
            {hasCurrency ? tr(`(${currency}, optional)`, `(${currency}, optionnel)`) : tr('(optional)', '(optionnel)')}
          </span>
          <input
            type="number"
            min={0}
            disabled={!hasCurrency}
            value={profitOverride}
            onChange={(e) => setProfitOverride(e.target.value)}
            placeholder={tr('Auto: Revenue - Expenses', 'Auto : CA - Charges')}
            className="w-full px-3 py-2 border border-slate-300 rounded-lg font-mono tabular-nums text-[#102440] disabled:bg-slate-100"
          />
        </label>
      </div>

      {result && (
        <div className="space-y-4 pt-2 border-t border-slate-100">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            <div className="p-3.5 rounded-lg bg-[#F6F8FB] border border-slate-200">
              <div className="text-[11px] text-slate-500">{tr('Estimated Taxable Profit', 'Résultat imposable estimé')}</div>
              <div className="mt-1 font-mono tabular-nums text-base font-bold text-[#102440]">
                {formatMoney(result.taxableProfit, result.currency)}
              </div>
            </div>
            <div className="p-3.5 rounded-lg bg-[#F6F8FB] border border-slate-200">
              <div className="text-[11px] text-slate-500">{tr('Illustrative CIT Benchmark', 'Taux nominal IS de référence')}</div>
              <div className="mt-1 font-mono tabular-nums text-base font-bold text-[#102440]">
                {result.headlineRatePct}%
              </div>
            </div>
            <div className="p-3.5 rounded-lg bg-[#F6F8FB] border border-slate-200">
              <div className="text-[11px] text-slate-500">{tr('Estimated Corporate Tax', 'Impôt sur les sociétés estimé')}</div>
              <div className="mt-1 font-mono tabular-nums text-base font-bold text-[#102440]">
                {formatMoney(result.estimatedCorporateTax, result.currency)}
              </div>
            </div>
            <div className="p-3.5 rounded-lg bg-[#F6F8FB] border border-slate-200">
              <div className="text-[11px] text-slate-500">{tr('Effective CIT Rate', 'Taux effectif IS')}</div>
              <div className="mt-1 font-mono tabular-nums text-base font-bold text-[#102440]">
                {result.effectiveTaxRatePct}%
              </div>
            </div>
          </div>

          <div className="p-4 rounded-lg bg-slate-50 border border-slate-200 text-xs space-y-1.5">
            <div className="font-semibold text-[#102440]">
              {tr('Visible Assumptions & Additional Obligations', 'Hypothèses affichées et obligations complémentaires')}
            </div>
            <ul className="list-disc pl-4 space-y-1 text-slate-600">
              {result.assumptions.map((a, idx) => (
                <li key={idx}>{a}</li>
              ))}
            </ul>
            <p className="pt-2 text-amber-800 font-medium flex items-start gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{result.disclaimer}</span>
            </p>
          </div>
        </div>
      )}
    </div>
  );
};

export const InvestmentCostEstimatorWidget: React.FC<{
  country: ExpansionCountry;
  industryId: ExpansionIndustryId;
  legalStructureId: string;
  regions: string[];
  onSaveSnapshot?: (snapshot: CostEstimatorSnapshot) => Promise<void>;
}> = ({ country, industryId, legalStructureId, regions, onSaveSnapshot }) => {
  const { tr } = useLanguage();
  const [currency, setCurrency] = useState<string>('');
  const [regionName, setRegionName] = useState<string>(regions[0] || country.capital);
  const [premisesType, setPremisesType] = useState<CostEstimatorSnapshot['premisesType']>('Commercial Office');
  const [premisesSqm, setPremisesSqm] = useState<number>(180);
  const [employees, setEmployees] = useState<number>(8);
  const [budgetAmount, setBudgetAmount] = useState<string>('1500000');
  const [equipmentBudget, setEquipmentBudget] = useState<string>('220000');
  const [monthlyOpex, setMonthlyOpex] = useState<string>('28000');
  const [saving, setSaving] = useState(false);

  const hasCurrency = isValidCurrencyCode(currency);

  const estimate = useMemo(() => {
    if (!hasCurrency) return null;
    return estimateInvestmentCosts({
      countryCode: country.code,
      regionName,
      industryId,
      legalStructureId,
      currency,
      budgetAmount: Math.max(0, Number(budgetAmount) || 0),
      employeeCount: employees,
      premisesType,
      premisesSqm,
      equipmentBudget: Math.max(0, Number(equipmentBudget) || 0),
      monthlyOperatingExpense: Math.max(0, Number(monthlyOpex) || 0),
    });
  }, [budgetAmount, country.code, currency, employees, equipmentBudget, hasCurrency, industryId, legalStructureId, monthlyOpex, premisesSqm, premisesType, regionName]);

  const handleSave = async (
    currentEstimate: CostEstimatorSnapshot,
    saveSnapshot: (snapshot: CostEstimatorSnapshot) => Promise<void> | void
  ) => {
    setSaving(true);
    try {
      await saveSnapshot(currentEstimate);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-4">
        <div>
          <h3 className="font-display text-base font-semibold text-[#102440]">
            {tr('Investment Establishment Cost Estimator', 'Simulateur de coûts d’implantation')} — {country.name}
          </h3>
          <p className="text-xs text-slate-600 mt-0.5">
            {tr(
              'Distinguishes official government/registry statutory tariffs from illustrative advisory, premises, staffing, and working-capital estimates.',
              'Distingue les tarifs légaux officiels des estimations indicatives de conseil, locaux, masse salariale et besoin en fonds de roulement.'
            )}
          </p>
        </div>
        <CurrencySelector
          id={`cost-est-currency-${country.code}`}
          label={tr('Select your currency', 'Sélectionnez votre devise')}
          value={currency}
          onChange={setCurrency}
          compact
        />
      </div>

      {!hasCurrency && (
        <CurrencyRequiredBanner
          message={tr(
            'Please select a currency to calculate establishment costs and working capital needs.',
            'Sélectionnez une devise pour estimer les coûts d’implantation et le fonds de roulement.'
          )}
        />
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 text-xs">
        <label className="space-y-1.5">
          <span className="font-semibold text-[#102440]">{tr('Target Region / City', 'Région / Ville cible')}</span>
          <select
            value={regionName}
            onChange={(e) => setRegionName(e.target.value)}
            className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white text-[#102440]"
          >
            {regions.map((r) => (
              <option key={r} value={r}>
                {r}
              </option>
            ))}
            <option value={country.capital}>{country.capital}</option>
          </select>
        </label>
        <label className="space-y-1.5">
          <span className="font-semibold text-[#102440]">{tr('Premises Type', 'Type de locaux')}</span>
          <select
            value={premisesType}
            onChange={(e) => setPremisesType(e.target.value as CostEstimatorSnapshot['premisesType'])}
            className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white text-[#102440]"
          >
            <option value="Virtual / Serviced Office">{tr('Virtual / Serviced Office', 'Bureau virtuel / Centre d’affaires')}</option>
            <option value="Commercial Office">{tr('Commercial Office', 'Bureau commercial')}</option>
            <option value="Industrial / Warehouse">{tr('Industrial / Warehouse', 'Site industriel / Entrepôt')}</option>
          </select>
        </label>
        <label className="space-y-1.5">
          <span className="font-semibold text-[#102440]">{tr('Premises Size (m²)', 'Surface des locaux (m²)')}</span>
          <input
            type="number"
            min={20}
            value={premisesSqm}
            onChange={(e) => setPremisesSqm(Math.max(0, Number(e.target.value) || 0))}
            className="w-full px-3 py-2 border border-slate-300 rounded-lg font-mono tabular-nums text-[#102440]"
          />
        </label>
        <label className="space-y-1.5">
          <span className="font-semibold text-[#102440]">{tr('Local Headcount (Year 1)', 'Effectif local (Année 1)')}</span>
          <input
            type="number"
            min={0}
            value={employees}
            onChange={(e) => setEmployees(Math.max(0, Number(e.target.value) || 0))}
            className="w-full px-3 py-2 border border-slate-300 rounded-lg font-mono tabular-nums text-[#102440]"
          />
        </label>
        <label className="space-y-1.5">
          <span className="font-semibold text-[#102440]">
            {tr('Target Budget', 'Budget cible')} {hasCurrency ? `(${currency})` : ''}
          </span>
          <input
            type="number"
            min={0}
            disabled={!hasCurrency}
            value={budgetAmount}
            onChange={(e) => setBudgetAmount(e.target.value)}
            className="w-full px-3 py-2 border border-slate-300 rounded-lg font-mono tabular-nums text-[#102440] disabled:bg-slate-100"
          />
        </label>
        <label className="space-y-1.5">
          <span className="font-semibold text-[#102440]">
            {tr('Equipment / Fit-Out Capex', 'Équipement / Aménagement')} {hasCurrency ? `(${currency})` : ''}
          </span>
          <input
            type="number"
            min={0}
            disabled={!hasCurrency}
            value={equipmentBudget}
            onChange={(e) => setEquipmentBudget(e.target.value)}
            className="w-full px-3 py-2 border border-slate-300 rounded-lg font-mono tabular-nums text-[#102440] disabled:bg-slate-100"
          />
        </label>
        <label className="space-y-1.5 sm:col-span-2">
          <span className="font-semibold text-[#102440]">
            {tr('Expected Monthly Operational Expenses', 'Charges opérationnelles mensuelles estimées')} {hasCurrency ? `(${currency})` : ''}
          </span>
          <input
            type="number"
            min={0}
            disabled={!hasCurrency}
            value={monthlyOpex}
            onChange={(e) => setMonthlyOpex(e.target.value)}
            className="w-full px-3 py-2 border border-slate-300 rounded-lg font-mono tabular-nums text-[#102440] disabled:bg-slate-100"
          />
        </label>
      </div>

      {estimate && (
        <div className="space-y-4 pt-3 border-t border-slate-100">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-slate-200 bg-[#F6F8FB] font-semibold text-[#102440]">
                  <th className="py-2.5 px-3">{tr('Cost Component', 'Poste de coût')}</th>
                  <th className="py-2.5 px-3">{tr('Basis Classification', 'Nature de l’estimation')}</th>
                  <th className="py-2.5 px-3 text-right">{tr('Amount', 'Montant')} ({estimate.currency})</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 font-mono tabular-nums">
                <tr>
                  <td className="py-2.5 px-3 font-sans font-medium text-[#102440]">
                    {tr(
                      `1. Statutory Company Formation & Registry Tariffs (${country.localCurrencyCode} nominal ref)`,
                      `1. Frais légaux de création & registre (${country.localCurrencyCode} réf. nominale)`
                    )}
                  </td>
                  <td className="py-2.5 px-3 font-sans text-emerald-700 font-medium">{tr('Official Government Reference', 'Référence officielle')}</td>
                  <td className="py-2.5 px-3 text-right font-semibold">{formatMoney(estimate.officialRegistryFeesTotal, estimate.currency)}</td>
                </tr>
                <tr>
                  <td className="py-2.5 px-3 font-sans text-slate-700">{tr('2. Legal, Notary & Setup Advisory', '2. Conseil juridique, notaire & constitution')}</td>
                  <td className="py-2.5 px-3 font-sans text-amber-700">{tr('Illustrative Estimate', 'Estimation indicative')}</td>
                  <td className="py-2.5 px-3 text-right">{formatMoney(estimate.estimatedAdvisoryAndLegalFees, estimate.currency)}</td>
                </tr>
                <tr>
                  <td className="py-2.5 px-3 font-sans text-slate-700">{tr('3. Annual Statutory Accounting & Tax Compliance', '3. Comptabilité légale & conformité fiscale annuelle')}</td>
                  <td className="py-2.5 px-3 font-sans text-amber-700">{tr('Illustrative Estimate', 'Estimation indicative')}</td>
                  <td className="py-2.5 px-3 text-right">{formatMoney(estimate.estimatedAccountingAnnual, estimate.currency)}</td>
                </tr>
                <tr>
                  <td className="py-2.5 px-3 font-sans text-slate-700">{tr(`4. Premises Lease (Annual · ${premisesType})`, `4. Loyer des locaux (Annuel · ${premisesType})`)}</td>
                  <td className="py-2.5 px-3 font-sans text-amber-700">{tr('Illustrative Estimate', 'Estimation indicative')}</td>
                  <td className="py-2.5 px-3 text-right">{formatMoney(estimate.estimatedPremisesAnnual, estimate.currency)}</td>
                </tr>
                <tr>
                  <td className="py-2.5 px-3 font-sans text-slate-700">{tr('5. Equipment & Site Fit-Out', '5. Équipement & aménagement')}</td>
                  <td className="py-2.5 px-3 font-sans text-slate-600">{tr('User Input', 'Saisie utilisateur')}</td>
                  <td className="py-2.5 px-3 text-right">{formatMoney(estimate.equipmentBudget, estimate.currency)}</td>
                </tr>
                <tr>
                  <td className="py-2.5 px-3 font-sans text-slate-700">
                    {tr(`6. Annual Employee Costs (${employees} FTEs incl. employer charges)`, `6. Masse salariale annuelle (${employees} ETP charges comprises)`)}
                  </td>
                  <td className="py-2.5 px-3 font-sans text-amber-700">{tr('Illustrative Estimate', 'Estimation indicative')}</td>
                  <td className="py-2.5 px-3 text-right">{formatMoney(estimate.estimatedEmployeeCostAnnual, estimate.currency)}</td>
                </tr>
                <tr>
                  <td className="py-2.5 px-3 font-sans text-slate-700">{tr('7. Initial 6-Month Operational Expenses', '7. Dépenses opérationnelles initiales (6 mois)')}</td>
                  <td className="py-2.5 px-3 font-sans text-slate-600">{tr('Derived from User Input', 'Calculé d’après votre saisie')}</td>
                  <td className="py-2.5 px-3 text-right">{formatMoney(estimate.estimatedInitialOpex6m, estimate.currency)}</td>
                </tr>
                <tr>
                  <td className="py-2.5 px-3 font-sans text-slate-700">{tr('8. Estimated Payroll / Property Taxes & Contributions', '8. Impôts locaux & cotisations estimés')}</td>
                  <td className="py-2.5 px-3 font-sans text-amber-700">{tr('Illustrative Estimate', 'Estimation indicative')}</td>
                  <td className="py-2.5 px-3 text-right">{formatMoney(estimate.estimatedTaxesAndContributions, estimate.currency)}</td>
                </tr>
                <tr>
                  <td className="py-2.5 px-3 font-sans text-slate-700">{tr('9. Recommended Working Capital Buffer (~3 Months)', '9. Trésorerie de sécurité recommandée (~3 mois)')}</td>
                  <td className="py-2.5 px-3 font-sans text-amber-700">{tr('Illustrative Estimate', 'Estimation indicative')}</td>
                  <td className="py-2.5 px-3 text-right">{formatMoney(estimate.estimatedWorkingCapitalBuffer, estimate.currency)}</td>
                </tr>
                <tr className="bg-[#F6F8FB] font-bold text-[#102440]">
                  <td className="py-3 px-3 font-sans">{tr('Estimated First-Year Total Establishment Need', 'Besoin total estimé pour la 1re année d’implantation')}</td>
                  <td className="py-3 px-3 font-sans text-xs font-normal text-slate-500">
                    {tr('Budget entered:', 'Budget saisi :')} {formatMoney(estimate.budgetAmount, estimate.currency)}
                  </td>
                  <td className="py-3 px-3 text-right text-sm">{formatMoney(estimate.estimatedTotalEstablishmentNeed, estimate.currency)}</td>
                </tr>
              </tbody>
            </table>
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 rounded-lg bg-slate-50 border border-slate-200 text-xs">
            <ul className="list-disc pl-4 space-y-1 text-slate-600">
              {estimate.assumptions.map((a, idx) => (
                <li key={idx}>{a}</li>
              ))}
            </ul>
            {onSaveSnapshot && (
              <button
                type="button"
                disabled={saving}
                onClick={() => handleSave(estimate, onSaveSnapshot)}
                className="px-4 py-2 text-xs font-semibold text-white bg-[#102440] rounded-lg hover:bg-[#142C4B] shrink-0 disabled:opacity-60"
              >
                {saving ? tr('Saving...', 'Enregistrement...') : tr('Save Estimate to Project', 'Enregistrer dans le projet')}
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export const IncentivesAndEligibilitySection: React.FC<{
  countryCode: DestinationCountryCode;
  industryId: ExpansionIndustryId;
  incentives: InvestmentIncentive[];
}> = ({ countryCode, industryId, incentives }) => {
  const { tr } = useLanguage();
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<string>('ALL');
  const [checkerOpen, setCheckerOpen] = useState(false);

  const [companySize, setCompanySize] = useState<'micro' | 'small' | 'medium' | 'large'>('small');
  const [conductsRnd, setConductsRnd] = useState(true);
  const [plansHiring, setPlansHiring] = useState(true);
  const [greenInvestment, setGreenInvestment] = useState(false);

  const filtered = useMemo(() => {
    return incentives.filter((inc) => {
      if (categoryFilter !== 'ALL' && inc.category !== categoryFilter) return false;
      if (search.trim()) {
        const q = search.toLowerCase();
        return (
          inc.programmeName.toLowerCase().includes(q) ||
          inc.provider.toLowerCase().includes(q) ||
          inc.financialBenefits.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [categoryFilter, incentives, search]);

  const eligibilityResults = useMemo(() => {
    if (!checkerOpen) return [];
    return evaluateIncentiveEligibility({
      countryCode,
      industryId,
      companySize,
      conductsRnd,
      plansHiring,
      greenInvestment,
    });
  }, [checkerOpen, companySize, conductsRnd, countryCode, greenInvestment, industryId, plansHiring]);

  const categories = Array.from(new Set(incentives.map((i) => i.category)));

  return (
    <div className="space-y-5">
      <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h3 className="font-display text-base font-semibold text-[#102440]">
            {tr('Incentives, Grants & Investment Benefits', 'Aides publiques, subventions & incitations fiscales')}
          </h3>
          <p className="text-xs text-slate-600 mt-0.5">
            {tr(
              'Search candidate programmes or run the interactive pre-screening questionnaire. Funding awards are never guaranteed and depend on formal authority approval.',
              'Recherchez des programmes ou utilisez le questionnaire de pré-éligibilité. L’octroi dépend toujours de l’examen officiel des autorités.'
            )}
          </p>
        </div>
        <button
          type="button"
          onClick={() => setCheckerOpen((p) => !p)}
          className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold text-white bg-[#102440] rounded-lg hover:bg-[#142C4B] whitespace-nowrap shrink-0"
        >
          <Sparkles className="w-3.5 h-3.5 text-[#C6A66A]" />
          <span>{tr('CHECK MY ELIGIBILITY', 'VÉRIFIER MON ÉLIGIBILITÉ')}</span>
        </button>
      </div>

      {checkerOpen && (
        <div className="bg-[#F6F8FB] border border-slate-300 rounded-xl p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h4 className="font-display text-sm font-bold text-[#102440]">
              {tr('Interactive Candidate Eligibility Check', 'Pré-évaluation interactive d’éligibilité')}
            </h4>
            <button
              type="button"
              onClick={() => setCheckerOpen(false)}
              className="text-xs text-slate-600 hover:text-[#102440]"
            >
              {tr('Close', 'Fermer')}
            </button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
            <label className="space-y-1 bg-white p-3 rounded-lg border border-slate-200">
              <span className="font-semibold text-[#102440]">{tr('Company Size', 'Taille d’entreprise')}</span>
              <select
                value={companySize}
                onChange={(e) => setCompanySize(e.target.value as 'micro' | 'small' | 'medium' | 'large')}
                className="w-full px-2.5 py-1.5 border border-slate-300 rounded text-xs bg-white"
              >
                <option value="micro">{tr('Micro (<10 staff)', 'Micro (<10 sal.)')}</option>
                <option value="small">{tr('Small (10–49 staff)', 'Petite (10–49 sal.)')}</option>
                <option value="medium">{tr('Medium (50–249 staff)', 'Moyenne (50–249 sal.)')}</option>
                <option value="large">{tr('Large (250+ staff)', 'Grande (250+ sal.)')}</option>
              </select>
            </label>
            <label className="flex items-center gap-2.5 bg-white p-3 rounded-lg border border-slate-200 cursor-pointer">
              <input type="checkbox" checked={conductsRnd} onChange={(e) => setConductsRnd(e.target.checked)} />
              <span className="font-medium text-[#102440]">
                {tr('Conducts technical R&D / software engineering locally', 'Mène de la R&D ou de l’ingénierie localement')}
              </span>
            </label>
            <label className="flex items-center gap-2.5 bg-white p-3 rounded-lg border border-slate-200 cursor-pointer">
              <input type="checkbox" checked={plansHiring} onChange={(e) => setPlansHiring(e.target.checked)} />
              <span className="font-medium text-[#102440]">
                {tr('Plans net local job creation', 'Prévoit des créations nettes d’emplois')}
              </span>
            </label>
            <label className="flex items-center gap-2.5 bg-white p-3 rounded-lg border border-slate-200 cursor-pointer">
              <input type="checkbox" checked={greenInvestment} onChange={(e) => setGreenInvestment(e.target.checked)} />
              <span className="font-medium text-[#102440]">
                {tr('Includes energy-efficiency / clean-tech capex', 'Inclut des investissements de transition énergétique')}
              </span>
            </label>
          </div>

          <div className="space-y-2">
            <div className="text-xs font-semibold text-[#102440]">
              {tr(`Potentially Relevant Candidate Programmes (${eligibilityResults.length})`, `Programmes potentiellement pertinents (${eligibilityResults.length})`)}
            </div>
            {eligibilityResults.length === 0 ? (
              <p className="text-xs text-slate-600 bg-white p-4 rounded-lg border border-slate-200">
                {tr(
                  'No direct programme matches under the selected profile criteria. Adjust criteria or consult the National Investment Promotion Agency directly.',
                  'Aucune correspondance directe selon ces critères. Ajustez vos critères ou contactez l’agence nationale de promotion.'
                )}
              </p>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {eligibilityResults.map((m) => (
                  <div key={m.incentive.id} className="bg-white border border-slate-200 rounded-lg p-4 space-y-2 text-xs">
                    <div className="flex items-start justify-between gap-2">
                      <span className="font-semibold text-[#102440]">{m.incentive.programmeName}</span>
                      <span className="font-mono font-bold text-emerald-700 shrink-0">{m.matchScore}% {tr('fit', 'adéq.')}</span>
                    </div>
                    <p className="text-slate-600">{m.incentive.financialBenefits}</p>
                    <ul className="space-y-0.5 text-[11px] text-slate-600">
                      {m.matchReasons.map((r, i) => (
                        <li key={i} className="flex items-center gap-1.5">
                          <CheckCircle2 className="w-3 h-3 text-emerald-600 shrink-0" />
                          <span>{r}</span>
                        </li>
                      ))}
                    </ul>
                    <div className="text-[11px] text-amber-800 pt-1 border-t border-slate-100">{m.caveat}</div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Search & Category Filter */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={tr('Search programmes by name, provider, or benefit...', 'Rechercher par nom, organisme ou avantage...')}
            className="w-full pl-9 pr-3 py-2 text-xs bg-white border border-slate-200 rounded-lg"
          />
        </div>
        <select
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value)}
          className="px-3 py-2 text-xs bg-white border border-slate-200 rounded-lg text-[#102440]"
        >
          <option value="ALL">{tr('All Incentive Categories', 'Toutes les catégories')}</option>
          {categories.map((cat) => (
            <option key={cat} value={cat}>
              {cat}
            </option>
          ))}
        </select>
      </div>

      {/* Programmes List */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {filtered.map((inc) => (
          <div key={inc.id} className="bg-white border border-slate-200 rounded-xl p-5 space-y-3 text-xs">
            <div className="flex items-start justify-between gap-2">
              <div>
                <div className="text-[11px] font-medium text-[#A48449]">{inc.category}</div>
                <h4 className="font-display text-sm font-bold text-[#102440] mt-0.5">{inc.programmeName}</h4>
                <div className="text-[11px] text-slate-500 mt-0.5">{tr('Provider:', 'Organisme :')} {inc.provider}</div>
              </div>
            </div>
            <div className="space-y-1.5 text-slate-700">
              <div><strong className="text-[#102440]">{tr('Financial benefit:', 'Avantage financier :')}</strong> {inc.financialBenefits}</div>
              <div><strong className="text-[#102440]">{tr('Eligible companies:', 'Entreprises éligibles :')}</strong> {inc.eligibleCompanies}</div>
              <div><strong className="text-[#102440]">{tr('Requirements:', 'Critères :')}</strong> {inc.eligibilityRequirements}</div>
              <div><strong className="text-[#102440]">{tr('Process & timing:', 'Procédure & calendrier :')}</strong> {inc.applicationProcess} ({inc.applicationDeadlineLabel})</div>
              <div><strong className="text-[#102440]">{tr('Required documents:', 'Documents requis :')}</strong> {inc.requiredDocuments.join('; ')}</div>
            </div>
            <div className="pt-2 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2">
              <VerificationLabel status={inc.verificationStatus} date={inc.lastVerificationDate} />
              <a
                href={inc.officialApplicationUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 font-semibold text-[#102440] hover:underline"
              >
                <span>{tr('Official Programme Page', 'Page officielle du programme')}</span>
                <ExternalLink className="w-3 h-3" />
              </a>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
