import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Trash2, X } from 'lucide-react';
import {
  GuaranteeDemoBadge,
  GuaranteeProgrammeStatusText,
  GuaranteesShell,
} from '../../components/guarantees/GuaranteesShell.tsx';
import { useLanguage } from '../../context/LanguageContext.tsx';
import { useGuaranteesCatalogue } from '../../hooks/useGuaranteesCatalogue.ts';

export const GuaranteeComparePage: React.FC = () => {
  const { lang, tr } = useLanguage();
  const {
    catalogue,
    includeDemo,
    setIncludeDemo,
    compareIds,
    toggleCompare,
    clearCompare,
  } = useGuaranteesCatalogue();

  const [highlightDifferences, setHighlightDifferences] = useState(true);
  const [addProgrammeId, setAddProgrammeId] = useState('');
  const [limitError, setLimitError] = useState<string | null>(null);

  const selectedProgrammes = useMemo(() => {
    if (!catalogue) return [];
    return compareIds
      .map((id) => catalogue.programmes.find((p) => p.id === id))
      .filter((p): p is NonNullable<typeof p> => Boolean(p));
  }, [catalogue, compareIds]);

  const handleAdd = () => {
    if (!addProgrammeId) return;
    if (compareIds.includes(addProgrammeId)) return;
    const out = toggleCompare(addProgrammeId);
    if (!out.ok && out.reason) {
      setLimitError(out.reason);
    } else {
      setLimitError(null);
      setAddProgrammeId('');
    }
  };

  const rc = tr('Requires Confirmation', 'À confirmer');
  const numLocale = lang === 'fr' ? 'fr-FR' : 'en-GB';

  const comparisonRows: {
    key: string;
    label: string;
    render: (p: (typeof selectedProgrammes)[number]) => string;
  }[] = [
    {
      key: 'country',
      label: tr('Country', 'Pays'),
      render: (p) => p.countryCode,
    },
    {
      key: 'institution',
      label: tr('Institution', 'Institution'),
      render: (p) =>
        catalogue?.institutions.find((i) => i.id === p.institutionId)?.name || p.institutionId,
    },
    {
      key: 'status',
      label: tr('Verification Status', 'Statut de vérification'),
      render: (p) =>
        p.status === 'active'
          ? tr('Active (Verified)', 'Actif (vérifié)')
          : p.status === 'paused'
          ? tr('Paused', 'En pause')
          : p.status === 'closed'
          ? tr('Closed', 'Fermé')
          : p.status === 'expired'
          ? tr('Expired', 'Expiré')
          : p.status === 'suspended'
          ? tr('Suspended', 'Suspendu')
          : rc,
    },
    {
      key: 'instrument',
      label: tr('Instrument Type', 'Type d’instrument'),
      render: (p) => p.instrumentType.replace(/_/g, ' '),
    },
    {
      key: 'basis',
      label: tr('Coverage Basis', 'Base de couverture'),
      render: (p) =>
        p.coverageBasis === 'requires_confirmation'
          ? rc
          : p.coverageBasis === 'principal_based'
          ? tr('Principal-based', 'Sur le principal')
          : tr('Loss-based', 'Sur la perte nette'),
    },
    {
      key: 'coveragePct',
      label: tr('Coverage Range (%)', 'Fourchette de couverture (%)'),
      render: (p) =>
        p.coveragePctMax !== null
          ? p.coveragePctMin !== null && p.coveragePctMin !== p.coveragePctMax
            ? `${p.coveragePctMin}%–${p.coveragePctMax}%`
            : `${p.coveragePctMax}%`
          : rc,
    },
    {
      key: 'capAmount',
      label: tr('Maximum Guarantee Cap', 'Plafond maximal de garantie'),
      render: (p) =>
        p.capAmount !== null ? `${p.currency || ''} ${p.capAmount.toLocaleString(numLocale)}` : rc,
    },
    {
      key: 'maxTerm',
      label: tr('Maximum Term', 'Durée maximale'),
      render: (p) => (p.maxTermMonths !== null ? `${p.maxTermMonths} ${tr('months', 'mois')}` : rc),
    },
    {
      key: 'fee',
      label: tr('Guarantee Fee / Commission', 'Commission / frais de garantie'),
      render: (p) =>
        p.feeDescription || (p.feeRatePct !== null ? `${p.feeRatePct}% ${tr('p.a.', '/ an')}` : rc),
    },
    {
      key: 'sizes',
      label: tr('Eligible Company Sizes', 'Tailles d’entreprises éligibles'),
      render: (p) => (p.eligibleCompanySizes ? p.eligibleCompanySizes.join(', ') : rc),
    },
    {
      key: 'lastVerified',
      label: tr('Last Verified Date', 'Dernière vérification'),
      render: (p) => (p.lastVerifiedAt ? p.lastVerifiedAt.slice(0, 10) : rc),
    },
  ];

  return (
    <GuaranteesShell
      title={tr('Compare Guarantee Programmes (Up to 4)', 'Comparer les programmes de garantie (jusqu’à 4)')}
      subtitle={tr(
        'Side-by-side comparison across coverage basis, caps, terms, fees, and verification timestamps. Unconfirmed attributes explicitly display Requires Confirmation.',
        'Comparaison côte à côte selon la base de couverture, les plafonds, les durées, les frais et la date de vérification. Les attributs non confirmés affichent explicitement À confirmer.'
      )}
      includeDemo={includeDemo}
      onToggleDemo={setIncludeDemo}
      compareCount={compareIds.length}
      actions={
        compareIds.length > 0 ? (
          <button
            type="button"
            onClick={() => {
              clearCompare();
              setLimitError(null);
            }}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-red-700 bg-white border border-slate-200 rounded-lg hover:bg-red-50"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>{tr(`Clear comparison (${compareIds.length})`, `Effacer la comparaison (${compareIds.length})`)}</span>
          </button>
        ) : undefined
      }
    >
      {/* Add to comparison selector + Highlight Differences toggle */}
      <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-2 flex-1">
          <select
            value={addProgrammeId}
            onChange={(e) => setAddProgrammeId(e.target.value)}
            className="flex-1 min-w-[240px] max-w-md px-3 py-2 text-xs bg-white border border-slate-300 rounded-lg text-[#102440]"
          >
            <option value="">
              {tr(
                `Select a programme to add to comparison (${selectedProgrammes.length}/4)...`,
                `Sélectionnez un programme à ajouter (${selectedProgrammes.length}/4)...`
              )}
            </option>
            {(catalogue?.programmes ?? [])
              .filter((p) => !compareIds.includes(p.id))
              .map((p) => (
                <option key={p.id} value={p.id}>
                  {p.isDemo ? '[DEMO] ' : ''}{p.name} ({p.countryCode})
                </option>
              ))}
          </select>
          <button
            type="button"
            onClick={handleAdd}
            disabled={!addProgrammeId}
            className="px-4 py-2 text-xs font-semibold text-white bg-[#102440] rounded-lg hover:bg-[#142C4B] disabled:opacity-50"
          >
            {tr('Add Programme', 'Ajouter un programme')}
          </button>
        </div>

        <label className="inline-flex items-center gap-2 text-xs font-medium text-[#102440] cursor-pointer">
          <input
            type="checkbox"
            checked={highlightDifferences}
            onChange={(e) => setHighlightDifferences(e.target.checked)}
            className="rounded border-slate-300 text-[#102440]"
          />
          <span>{tr('Highlight differences across columns', 'Mettre en évidence les différences entre colonnes')}</span>
        </label>
      </div>

      {limitError && (
        <div className="rounded-lg border border-amber-300 bg-[#F6EFE2] px-4 py-2.5 text-xs text-[#102440]">
          {limitError}
        </div>
      )}

      {selectedProgrammes.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-xl p-10 text-center space-y-3">
          <h2 className="font-display text-base font-semibold text-[#102440]">
            {tr('No programmes selected for comparison', 'Aucun programme sélectionné pour la comparaison')}
          </h2>
          <p className="text-xs text-slate-600 max-w-md mx-auto">
            {tr(
              'Select up to 4 programmes above or click "+ Compare" from the Guarantee Finder or Country Explorer.',
              'Sélectionnez jusqu’à 4 programmes ci-dessus ou cliquez sur « + Comparer » depuis le sélecteur ou l’explorateur pays.'
            )}
          </p>
          <Link
            to="/guarantees/finder"
            className="inline-block px-4 py-2 text-xs font-semibold text-white bg-[#102440] rounded-lg"
          >
            {tr('Browse & Filter Programmes', 'Parcourir et filtrer les programmes')}
          </Link>
        </div>
      ) : (
        <div className="bg-white border border-slate-200 rounded-xl overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="border-b border-slate-200 bg-[#FAFAF8]">
                <th className="p-4 font-semibold text-[#102440] w-52 align-top">{tr('Attribute', 'Attribut')}</th>
                {selectedProgrammes.map((p) => (
                  <th key={p.id} className="p-4 min-w-[220px] align-top border-l border-slate-200">
                    <div className="flex items-start justify-between gap-2">
                      <div className="space-y-1">
                        <Link
                          to={`/guarantees/programmes/${p.id}`}
                          className="font-display text-sm font-semibold text-[#102440] hover:underline block"
                        >
                          {p.name}
                        </Link>
                        <div className="flex items-center gap-2">
                          <GuaranteeDemoBadge isDemo={p.isDemo} />
                          <GuaranteeProgrammeStatusText status={p.status} />
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          toggleCompare(p.id);
                          setLimitError(null);
                        }}
                        className="p-1 text-slate-400 hover:text-red-700"
                        aria-label={tr(`Remove ${p.name} from comparison`, `Retirer ${p.name} de la comparaison`)}
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {comparisonRows.map((row) => {
                const values = selectedProgrammes.map((p) => row.render(p));
                const differs = selectedProgrammes.length > 1 && new Set(values).size > 1;
                return (
                  <tr
                    key={row.key}
                    className={highlightDifferences && differs ? 'bg-[#F6EFE2]/55' : ''}
                  >
                    <td className="p-4 font-medium text-slate-700">
                      {row.label}
                      {highlightDifferences && differs && (
                        <span className="block text-[10px] font-semibold text-[#A48449]">{tr('Differs', 'Différent')}</span>
                      )}
                    </td>
                    {values.map((val, idx) => (
                      <td
                        key={`${row.key}-${selectedProgrammes[idx].id}`}
                        className="p-4 border-l border-slate-100 font-mono text-[#102440]"
                      >
                        {val === rc ? <span className="text-amber-700 font-sans">{rc}</span> : val}
                      </td>
                    ))}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </GuaranteesShell>
  );
};
