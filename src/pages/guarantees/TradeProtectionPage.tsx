import React, { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { ExternalLink, ShieldCheck } from 'lucide-react';
import { CurrencyRequiredBanner, CurrencySelector } from '../../components/CurrencySelector.tsx';
import { GuaranteeDemoBadge, GuaranteesShell } from '../../components/guarantees/GuaranteesShell.tsx';
import { useLanguage } from '../../context/LanguageContext.tsx';
import { useGuaranteesCatalogue } from '../../hooks/useGuaranteesCatalogue.ts';
import type { InsuranceProduct, InsuranceProvider } from '../../types/guarantees.ts';
import { isValidCurrencyCode } from '../../utils/currencies.ts';

export const TradeProtectionPage: React.FC = () => {
  const { tr } = useLanguage();
  const { catalogue, includeDemo, setIncludeDemo, compareIds } = useGuaranteesCatalogue();
  const [searchParams] = useSearchParams();
  const paramCountry = searchParams.get('country');
  const paramNeed = searchParams.get('need') as 'domestic' | 'export' | 'both' | null;

  const [protectionNeed, setProtectionNeed] = useState<'domestic' | 'export' | 'both'>(
    paramNeed && ['domestic', 'export', 'both'].includes(paramNeed) ? paramNeed : 'export'
  );
  const [countryCode, setCountryCode] = useState(paramCountry || 'CH');

  useEffect(() => {
    if (paramCountry) setCountryCode(paramCountry.toUpperCase());
    if (paramNeed && ['domestic', 'export', 'both'].includes(paramNeed)) {
      setProtectionNeed(paramNeed);
    }
  }, [paramCountry, paramNeed]);
  const [annualTurnover, setAnnualTurnover] = useState<string>('');
  const [turnoverCurrency, setTurnoverCurrency] = useState<string>('');
  const [matching, setMatching] = useState(false);
  const [matchResult, setMatchResult] = useState<{
    products: InsuranceProduct[];
    providers: InsuranceProvider[];
    verifiedMatchCount: number;
    message: string;
  } | null>(null);

  const handleMatch = async (e: React.FormEvent) => {
    e.preventDefault();
    setMatching(true);
    try {
      const res = await fetch('/api/guarantees/trade-protection/match', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          protectionNeed,
          countryCode,
          annualTurnover: annualTurnover.trim() === '' ? null : Number(annualTurnover),
          turnoverCurrency,
          includeDemo,
        }),
      });
      const json = await res.json();
      setMatchResult(json);
    } finally {
      setMatching(false);
    }
  };

  return (
    <GuaranteesShell
      title={tr('Trade Credit Protection & Export Cover', 'Assurance-crédit et couverture export')}
      subtitle={tr(
        'Evaluate domestic and export invoice protection, compare 5 trade finance risk instruments, and access official Export Credit Agency country-risk portals.',
        'Évaluez la protection des créances domestiques et export, comparez 5 instruments de risque commercial et accédez aux portails officiels des agences de crédit à l’exportation.'
      )}
      includeDemo={includeDemo}
      onToggleDemo={setIncludeDemo}
      compareCount={compareIds.length}
    >
      {/* Interactive Trade Protection Matcher */}
      <form onSubmit={handleMatch} className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
        <div className="flex items-center gap-2 text-sm font-semibold text-[#102440]">
          <ShieldCheck className="w-4 h-4 text-[#A48449]" />
          <span>
            {tr(
              'Trade Credit Protection Matcher (Zero Fabricated Premium Estimates)',
              'Sélecteur d’assurance-crédit (aucune estimation de prime fictive)'
            )}
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 text-xs">
          <div>
            <label className="block font-medium text-slate-700 mb-1">
              {tr('Protection Scope', 'Périmètre de couverture')}
            </label>
            <select
              value={protectionNeed}
              onChange={(e) => setProtectionNeed(e.target.value as 'domestic' | 'export' | 'both')}
              className="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg"
            >
              <option value="domestic">{tr('Protect domestic invoices', 'Protéger les factures domestiques')}</option>
              <option value="export">{tr('Protect export sales', 'Protéger les ventes à l’export')}</option>
              <option value="both">{tr('Protect both domestic & export invoices', 'Protéger factures domestiques et export')}</option>
            </select>
          </div>
          <div>
            <label className="block font-medium text-slate-700 mb-1">
              {tr('Company / Policy Country', 'Pays de l’entreprise / police')}
            </label>
            <select
              value={countryCode}
              onChange={(e) => setCountryCode(e.target.value)}
              className="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg"
            >
              {(catalogue?.countries ?? []).map((c) => (
                <option key={c.code} value={c.code}>
                  {c.code} — {c.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block font-medium text-slate-700 mb-1">
              {tr('Insurable Annual B2B Turnover', 'Chiffre d’affaires B2B assurable')}
            </label>
            <input
              type="number"
              min={0}
              value={annualTurnover}
              placeholder={tr('Optional', 'Optionnel')}
              onChange={(e) => setAnnualTurnover(e.target.value)}
              className="w-full px-3 py-2 font-mono border border-slate-300 rounded-lg"
            />
          </div>
          <CurrencySelector
            id="trade-turnover-currency"
            label={tr('Turnover Currency', 'Devise du chiffre d’affaires')}
            value={turnoverCurrency}
            onChange={(next) => setTurnoverCurrency(next)}
          />
        </div>

        {annualTurnover.trim() !== '' && !isValidCurrencyCode(turnoverCurrency) && (
          <CurrencyRequiredBanner
            message={tr(
              'Select a currency for your turnover figure before running matching.',
              'Sélectionnez la devise de votre chiffre d’affaires avant de lancer la recherche.'
            )}
          />
        )}

        <div className="flex items-center justify-between gap-4">
          <span className="text-xs text-slate-500">
            {tr(
              'Returns verified catalogue products only (or clearly badged DEMO samples when toggle is active). Premium quotes always come directly from underwriters.',
              'Renvoie uniquement les produits vérifiés du catalogue (ou des exemples DÉMO clairement identifiés lorsque le mode démo est activé). Les devis proviennent toujours directement des assureurs.'
            )}
          </span>
          <button
            type="submit"
            disabled={matching || (annualTurnover.trim() !== '' && !isValidCurrencyCode(turnoverCurrency))}
            className="px-4 py-2 text-xs font-semibold text-white bg-[#102440] rounded-lg hover:bg-[#142C4B] disabled:opacity-50 whitespace-nowrap"
          >
            {matching ? tr('Matching...', 'Recherche...') : tr('Check Verified Coverage Options', 'Vérifier les options vérifiées')}
          </button>
        </div>

        {matchResult && (
          <div className="pt-4 border-t border-slate-200 space-y-3">
            <div className="text-xs font-medium text-[#102440]">{matchResult.message}</div>
            {matchResult.products.length > 0 && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {matchResult.products.map((prod) => (
                  <div key={prod.id} className="border border-slate-200 rounded-lg p-4 space-y-1.5 text-xs">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold text-[#102440]">{prod.name}</span>
                      <GuaranteeDemoBadge isDemo={prod.isDemo} />
                    </div>
                    <p className="text-slate-600">{prod.summary}</p>
                    <div className="text-[11px] text-slate-500 font-mono">
                      {tr('Domestic:', 'Domestique :')} {prod.coversDomestic ? tr('Yes', 'Oui') : tr('No', 'Non')} ·{' '}
                      {tr('Export:', 'Export :')} {prod.coversExport ? tr('Yes', 'Oui') : tr('No', 'Non')}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </form>

      {/* Named Major Trade Credit Insurers (per-country availability marked Requires Confirmation) */}
      <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
        <h2 className="font-display text-base font-semibold text-[#102440]">
          {tr(
            `Named Trade Credit Insurers — Availability Status (${countryCode})`,
            `Principaux assureurs-crédit — Statut de disponibilité (${countryCode})`
          )}
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {(catalogue?.insuranceProviders ?? [])
            .filter((p) => p.providerKind === 'trade_credit_insurer' || (includeDemo && p.isDemo))
            .map((prov) => {
              const avail = prov.countryAvailability[countryCode] ?? 'requires_confirmation';
              return (
                <div key={prov.id} className="border border-slate-200 rounded-lg p-4 space-y-2 text-xs">
                  <div className="flex items-center justify-between gap-2">
                    <div className="font-semibold text-[#102440]">{prov.name}</div>
                    <GuaranteeDemoBadge isDemo={prov.isDemo} />
                  </div>
                  <div className="text-slate-500 font-mono">{prov.officialDomain}</div>
                  <div>
                    {countryCode} {tr('availability:', 'disponibilité :')}{' '}
                    <strong className={avail === 'verified' ? 'text-emerald-700' : 'text-amber-700'}>
                      {avail === 'verified'
                        ? tr('Verified', 'Vérifié')
                        : avail === 'unavailable'
                        ? tr('Unavailable', 'Indisponible')
                        : tr('Requires Confirmation', 'À confirmer')}
                    </strong>
                  </div>
                  <p className="text-slate-600 leading-relaxed">{prov.notes}</p>
                  {prov.officialUrl !== 'https://example.invalid' && (
                    <a
                      href={prov.officialUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 text-[#102440] font-medium hover:underline"
                    >
                      <span>{tr('Official website', 'Site officiel')}</span>
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  )}
                </div>
              );
            })}
        </div>
      </div>

      {/* 5-Instrument Comparison Table */}
      <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4 overflow-x-auto">
        <h2 className="font-display text-base font-semibold text-[#102440]">
          {tr('Trade Protection & Risk Instruments Comparison', 'Comparaison des instruments de protection commerciale')}
        </h2>
        <table className="w-full text-left text-xs border-collapse">
          <thead>
            <tr className="border-b border-slate-200 text-slate-500">
              <th className="py-2.5 pr-4 font-medium">{tr('Instrument', 'Instrument')}</th>
              <th className="py-2.5 pr-4 font-medium">{tr('What It Covers', 'Ce qu’il couvre')}</th>
              <th className="py-2.5 pr-4 font-medium">{tr('Who Initiates / Pays', 'Qui souscrit / paie')}</th>
              <th className="py-2.5 pr-4 font-medium">{tr('Typical Use Case', 'Cas d’usage typique')}</th>
              <th className="py-2.5 font-medium">{tr('Key Difference', 'Différence clé')}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {(catalogue?.tradeExplainer ?? []).map((row) => (
              <tr key={row.instrument}>
                <td className="py-3 pr-4 font-semibold text-[#102440] whitespace-nowrap">{row.instrument}</td>
                <td className="py-3 pr-4 text-slate-700">{row.coversWhat}</td>
                <td className="py-3 pr-4 text-slate-600">{row.whoPays}</td>
                <td className="py-3 pr-4 text-slate-600">{row.typicalUseCase}</td>
                <td className="py-3 text-slate-600">{row.keyDifference}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Official Export Country-Risk References */}
      <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
        <div>
          <h2 className="font-display text-base font-semibold text-[#102440]">
            {tr('Official Country-Risk & Export Credit Agency References', 'Références officielles risque-pays et agences de crédit export')}
          </h2>
          <p className="text-xs text-slate-600 mt-0.5">
            {tr(
              'We never invent sovereign risk scores or approval ratings. Consult the official national Export Credit Agency directly.',
              'Nous n’inventons jamais de notes de risque souverain ni de taux d’acceptation. Consultez directement l’agence nationale officielle.'
            )}
          </p>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
          {(catalogue?.exportRiskReferences ?? []).map((ref) => (
            <a
              key={ref.countryCode}
              href={ref.officialUrl}
              target="_blank"
              rel="noreferrer"
              className="border border-slate-200 rounded-lg p-3.5 hover:border-[#102440] transition-colors flex flex-col justify-between gap-2 text-xs"
            >
              <div>
                <div className="font-mono font-bold text-[#102440]">
                  {ref.countryCode} · {ref.agencyName}
                </div>
                <div className="text-slate-600 mt-1">{ref.note}</div>
              </div>
              <span className="inline-flex items-center gap-1 text-[#102440] font-medium">
                <span>{tr('Open official ECA site', 'Ouvrir le site officiel')}</span>
                <ExternalLink className="w-3 h-3" />
              </span>
            </a>
          ))}
        </div>
      </div>
    </GuaranteesShell>
  );
};
