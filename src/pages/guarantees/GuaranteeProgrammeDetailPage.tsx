import React, { useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Calculator,
  ExternalLink,
  FolderPlus,
  Layers,
  Shield,
} from 'lucide-react';
import {
  GuaranteeDemoBadge,
  GuaranteeProgrammeStatusText,
  GuaranteesShell,
} from '../../components/guarantees/GuaranteesShell.tsx';
import { useLanguage } from '../../context/LanguageContext.tsx';
import { useWorkspace } from '../../context/WorkspaceContext.tsx';
import { useGuaranteesCatalogue, type EnrichedGuaranteeProgramme } from '../../hooks/useGuaranteesCatalogue.ts';

export const GuaranteeProgrammeDetailPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { lang, tr } = useLanguage();
  const { session, workspace, apiRequest, toast } = useWorkspace();
  const { catalogue, loading, includeDemo, setIncludeDemo, compareIds, toggleCompare } =
    useGuaranteesCatalogue();

  const [creatingChecklist, setCreatingChecklist] = useState(false);
  const [compareMsg, setCompareMsg] = useState<string | null>(null);

  const numLocale = lang === 'fr' ? 'fr-FR' : 'en-GB';

  const programme = useMemo(
    () => catalogue?.programmes.find((p) => p.id === id) ?? null,
    [catalogue, id]
  );
  const institution = useMemo(
    () => (programme ? catalogue?.institutions.find((i) => i.id === programme.institutionId) ?? null : null),
    [catalogue, programme]
  );
  const rules = useMemo(
    () => (programme ? (catalogue?.rules ?? []).filter((r) => r.programmeId === programme.id) : []),
    [catalogue, programme]
  );
  const docs = useMemo(
    () => (programme ? (catalogue?.documents ?? []).filter((d) => d.programmeId === programme.id) : []),
    [catalogue, programme]
  );
  const banks = useMemo(
    () => (programme ? (catalogue?.banks ?? []).filter((b) => b.programmeId === programme.id) : []),
    [catalogue, programme]
  );
  const versions = useMemo(
    () => (programme ? (catalogue?.versions ?? []).filter((v) => v.programmeId === programme.id) : []),
    [catalogue, programme]
  );
  const statusHistory = useMemo(
    () => (programme ? (catalogue?.statusHistory ?? []).filter((s) => s.programmeId === programme.id) : []),
    [catalogue, programme]
  );

  const handleCreateChecklist = async (prog: EnrichedGuaranteeProgramme) => {
    if (!session) {
      navigate('/auth/sign-in');
      return;
    }
    setCreatingChecklist(true);
    try {
      const res = await apiRequest<{ guaranteeApplication: { id: string } }>('/api/guarantees/applications', {
        method: 'POST',
        body: JSON.stringify({
          programmeId: prog.id,
          notes: tr(
            `Checklist started from Programme Details (${prog.name}).`,
            `Liste de contrôle démarrée depuis la fiche programme (${prog.name}).`
          ),
        }),
      });
      toast(
        tr(
          'Guarantee application checklist created (Self-Reported).',
          'Liste de contrôle de demande de garantie créée (déclarative).'
        ),
        'success'
      );
      navigate(`/guarantees/applications/${res.guaranteeApplication.id}`);
    } catch {
      // handled
    } finally {
      setCreatingChecklist(false);
    }
  };

  if (!loading && !programme) {
    return (
      <GuaranteesShell
        title={tr('Programme Not Found', 'Programme introuvable')}
        subtitle={tr(
          'The requested guarantee programme could not be located (it may belong to removed DEMO data).',
          'Le programme de garantie demandé est introuvable (il appartient peut-être à des données DÉMO supprimées).'
        )}
        includeDemo={includeDemo}
        onToggleDemo={setIncludeDemo}
        compareCount={compareIds.length}
      >
        <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-3">
          <Link to="/guarantees/finder" className="text-sm font-medium text-[#102440] underline">
            {tr('Return to Guarantee Finder', 'Retour au sélecteur de garanties')}
          </Link>
        </div>
      </GuaranteesShell>
    );
  }

  const inCompare = programme ? compareIds.includes(programme.id) : false;
  const rc = tr('Requires Confirmation', 'À confirmer');

  return (
    <GuaranteesShell
      title={programme ? programme.name : tr('Loading programme...', 'Chargement du programme...')}
      subtitle={programme?.summary || ''}
      includeDemo={includeDemo}
      onToggleDemo={setIncludeDemo}
      compareCount={compareIds.length}
      lastVerifiedAt={programme?.lastVerifiedAt}
      actions={
        programme ? (
          <div className="flex flex-wrap items-center gap-2">
            <Link
              to={`/guarantees/countries/${programme.countryCode}`}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-[#102440] bg-white border border-slate-200 rounded-lg hover:bg-slate-50"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>{programme.countryCode} {tr('Overview', 'Aperçu')}</span>
            </Link>
            <button
              type="button"
              onClick={() => {
                const r = toggleCompare(programme.id);
                if (!r.ok && r.reason) setCompareMsg(r.reason);
                else setCompareMsg(null);
              }}
              className={`inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg border ${
                inCompare
                  ? 'bg-[#102440] text-white border-[#102440]'
                  : 'bg-white text-[#102440] border-slate-200 hover:bg-slate-50'
              }`}
            >
              <Layers className="w-3.5 h-3.5" />
              <span>
                {inCompare
                  ? tr('Selected for Compare', 'Sélectionné pour comparaison')
                  : tr('Add to Compare', 'Ajouter à la comparaison')}
              </span>
            </button>
            <Link
              to={`/guarantees/calculator?programmeId=${programme.id}`}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-[#102440] bg-white border border-slate-200 rounded-lg hover:bg-slate-50"
            >
              <Calculator className="w-3.5 h-3.5" />
              <span>{tr('Model in Calculator', 'Simuler dans le calculateur')}</span>
            </Link>
            {(!session || workspace?.actor.accountType === 'business' || workspace?.actor.role === 'operations_admin') && (
              <button
                type="button"
                disabled={creatingChecklist}
                onClick={() => handleCreateChecklist(programme)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-white bg-[#102440] rounded-lg hover:bg-[#142C4B] disabled:opacity-50"
              >
                <FolderPlus className="w-3.5 h-3.5" />
                <span>
                  {creatingChecklist
                    ? tr('Creating...', 'Création...')
                    : tr('Start Application Checklist', 'Démarrer la liste de contrôle')}
                </span>
              </button>
            )}
          </div>
        ) : undefined
      }
    >
      {compareMsg && (
        <div className="rounded-lg border border-amber-300 bg-[#F6EFE2] px-4 py-2.5 text-xs text-[#102440]">
          {compareMsg}
        </div>
      )}

      {programme && (
        <div className="space-y-6">
          {/* Status & Provenance Header Strip */}
          <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-wrap items-center justify-between gap-4">
            <div className="flex flex-wrap items-center gap-3">
              <Shield className="w-5 h-5 text-[#A48449]" />
              <GuaranteeProgrammeStatusText status={programme.status} />
              <GuaranteeDemoBadge isDemo={programme.isDemo} />
              {programme.isStale && !programme.isDemo && (
                <span className="text-xs font-medium text-amber-700">
                  {tr(
                    `Verification older than ${catalogue?.config.staleThresholdDays ?? 90} days or unverified`,
                    `Vérification antérieure à ${catalogue?.config.staleThresholdDays ?? 90} jours ou non vérifiée`
                  )}
                </span>
              )}
            </div>
            <div className="text-xs text-slate-600 flex flex-wrap items-center gap-4">
              <span>
                {tr('Institution:', 'Institution :')}{' '}
                <strong className="text-[#102440]">{institution?.name || programme.institutionId}</strong>
              </span>
              {programme.officialSourceUrl ? (
                <a
                  href={programme.officialSourceUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 text-[#102440] font-medium hover:underline"
                >
                  <span>{tr('Official Source', 'Source officielle')}</span>
                  <ExternalLink className="w-3 h-3" />
                </a>
              ) : (
                <span className="text-slate-500">{tr('Official Source:', 'Source officielle :')} {rc}</span>
              )}
            </div>
          </div>

          {/* Structured Terms Table */}
          <div className="bg-white border border-slate-200 rounded-xl p-6">
            <h2 className="font-display text-base font-semibold text-[#102440] mb-4">
              {tr('Programme Parameters & Limits', 'Paramètres et plafonds du programme')}
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 text-xs">
              {[
                { label: tr('Instrument Type', 'Type d’instrument'), value: programme.instrumentType.replace(/_/g, ' ') },
                {
                  label: tr('Coverage Basis', 'Base de couverture'),
                  value:
                    programme.coverageBasis === 'requires_confirmation'
                      ? rc
                      : programme.coverageBasis === 'principal_based'
                      ? tr('Principal-based (% of loan)', 'Sur le principal (% du prêt)')
                      : tr('Loss-based (% of net loss after recovery)', 'Sur la perte nette (% après recouvrement)'),
                },
                {
                  label: tr('Coverage Range (%)', 'Fourchette de couverture (%)'),
                  value:
                    programme.coveragePctMax !== null
                      ? programme.coveragePctMin !== null && programme.coveragePctMin !== programme.coveragePctMax
                        ? `${programme.coveragePctMin}% – ${programme.coveragePctMax}%`
                        : `${programme.coveragePctMax}%`
                      : rc,
                },
                {
                  label: tr('Maximum Guarantee Cap', 'Plafond maximal de garantie'),
                  value:
                    programme.capAmount !== null
                      ? `${programme.currency || ''} ${programme.capAmount.toLocaleString(numLocale)}`
                      : rc,
                },
                {
                  label: tr('Loan Range (Min / Max)', 'Montant du prêt (Min / Max)'),
                  value:
                    programme.minLoanAmount !== null || programme.maxLoanAmount !== null
                      ? `${programme.currency || ''} ${programme.minLoanAmount?.toLocaleString(numLocale) ?? '—'} ${tr('to', 'à')} ${programme.maxLoanAmount?.toLocaleString(numLocale) ?? '—'}`
                      : rc,
                },
                {
                  label: tr('Fee / Guarantee Commission', 'Frais / Commission de garantie'),
                  value:
                    programme.feeDescription ||
                    (programme.feeRatePct !== null ? `${programme.feeRatePct}% ${tr('p.a.', '/ an')}` : rc),
                },
                {
                  label: tr('Maximum Term', 'Durée maximale'),
                  value: programme.maxTermMonths !== null ? `${programme.maxTermMonths} ${tr('months', 'mois')}` : rc,
                },
                {
                  label: tr('Application Deadline', 'Date limite de dépôt'),
                  value: programme.deadlineDate || rc,
                },
                {
                  label: tr('Eligible Company Sizes', 'Tailles d’entreprises éligibles'),
                  value: programme.eligibleCompanySizes ? programme.eligibleCompanySizes.join(', ') : rc,
                },
                {
                  label: tr('Eligible Sectors', 'Secteurs éligibles'),
                  value: programme.eligibleSectors ? programme.eligibleSectors.join(', ') : rc,
                },
                {
                  label: tr('Last Verified', 'Dernière vérification'),
                  value: programme.lastVerifiedAt
                    ? `${programme.lastVerifiedAt.slice(0, 10)} (${programme.verifiedBy || tr('Curator', 'Curateur')})`
                    : rc,
                },
                {
                  label: tr('Catalogue Version', 'Version du catalogue'),
                  value: `v${programme.version}`,
                },
              ].map((row) => (
                <div key={row.label} className="border border-slate-200 rounded-lg p-3.5">
                  <div className="text-slate-500">{row.label}</div>
                  <div className="mt-1 font-mono font-semibold text-[#102440]">{row.value}</div>
                </div>
              ))}
            </div>
            {programme.curatorNotes && (
              <div className="mt-4 pt-4 border-t border-slate-100 text-xs text-slate-600">
                <strong className="text-[#102440]">{tr('Curator Note:', 'Note du curateur :')}</strong> {programme.curatorNotes}
              </div>
            )}
          </div>

          {/* Rules & Required Documents */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-3">
              <h2 className="font-display text-base font-semibold text-[#102440]">
                {tr(
                  `Eligibility Rules Evaluated in Guided Check (${rules.length})`,
                  `Règles d’éligibilité évaluées dans le test guidé (${rules.length})`
                )}
              </h2>
              {rules.length === 0 ? (
                <p className="text-xs text-slate-500">
                  {tr(
                    'No structured eligibility rules verified yet. All quantitative criteria show "Requires Confirmation".',
                    'Aucune règle d’éligibilité structurée n’a encore été vérifiée. Tous les critères quantitatifs affichent « À confirmer ».'
                  )}
                </p>
              ) : (
                <ul className="divide-y divide-slate-100 text-xs">
                  {rules.map((r) => (
                    <li key={r.id} className="py-2.5 flex items-start justify-between gap-3">
                      <div>
                        <div className="font-medium text-[#102440]">{r.label}</div>
                        <div className="text-slate-500 font-mono mt-0.5">
                          {r.fieldKey} {r.operator} {JSON.stringify(r.value)} {r.currency || ''}
                        </div>
                      </div>
                      <span className="text-[11px] text-slate-500 whitespace-nowrap">
                        {r.isRequired ? tr('Mandatory', 'Obligatoire') : tr('Preference', 'Préférence')}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-3">
              <h2 className="font-display text-base font-semibold text-[#102440]">
                {tr(
                  `Required Application Checklist Documents (${docs.length})`,
                  `Documents requis dans la liste de contrôle (${docs.length})`
                )}
              </h2>
              {docs.length === 0 ? (
                <p className="text-xs text-slate-500">
                  {tr(
                    'Standard checklist templates apply until official institution document list is confirmed.',
                    'Les modèles de liste de contrôle standard s’appliquent tant que la liste officielle de l’institution n’est pas confirmée.'
                  )}
                </p>
              ) : (
                <ul className="divide-y divide-slate-100 text-xs">
                  {docs.map((d) => (
                    <li key={d.id} className="py-2.5 flex items-start justify-between gap-3">
                      <div>
                        <div className="font-medium text-[#102440]">{d.documentName}</div>
                        <div className="text-slate-500 mt-0.5">{tr('Category:', 'Catégorie :')} {d.category}</div>
                      </div>
                      <span className="text-[11px] font-medium text-[#102440] whitespace-nowrap">
                        {d.isMandatory ? tr('Mandatory', 'Obligatoire') : tr('Optional', 'Facultatif')}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>

          {/* Participating Banks & Audit/Version History */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-3">
              <h2 className="font-display text-base font-semibold text-[#102440]">
                {tr(`Participating Banks (${banks.length})`, `Banques participantes (${banks.length})`)}
              </h2>
              {banks.length === 0 ? (
                <p className="text-xs text-slate-500">
                  {tr(
                    `Participating lender roster requires confirmation directly with ${institution?.shortName || 'the institution'}.`,
                    `La liste des prêteurs participants doit être confirmée directement auprès de ${institution?.shortName || 'l’institution'}.`
                  )}
                </p>
              ) : (
                <ul className="divide-y divide-slate-100 text-xs">
                  {banks.map((b) => (
                    <li key={b.id} className="py-2.5 flex items-center justify-between gap-2">
                      <div>
                        <div className="font-medium text-[#102440] flex items-center gap-2">
                          <span>{b.bankName}</span>
                          <GuaranteeDemoBadge isDemo={b.isDemo} />
                        </div>
                        {b.notes && <div className="text-slate-500 mt-0.5">{b.notes}</div>}
                      </div>
                      <span className="text-[11px] font-mono text-slate-600">{b.participationStatus}</span>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-3">
              <h2 className="font-display text-base font-semibold text-[#102440]">
                {tr('Status & Version History', 'Historique des statuts et versions')}
              </h2>
              {versions.length === 0 && statusHistory.length === 0 ? (
                <p className="text-xs text-slate-500">
                  {tr(
                    `Initial unverified catalogue record (v${programme.version}).`,
                    `Entrée initiale du catalogue non vérifiée (v${programme.version}).`
                  )}
                </p>
              ) : (
                <ul className="divide-y divide-slate-100 text-xs">
                  {statusHistory.map((h) => (
                    <li key={h.id} className="py-2">
                      <div className="font-medium text-[#102440]">
                        {tr('Status:', 'Statut :')} {h.previousStatus || tr('none', 'aucun')} → {h.newStatus}
                      </div>
                      <div className="text-slate-500">
                        {h.changedAt.slice(0, 10)} · {h.changedBy} · {h.reason}
                      </div>
                    </li>
                  ))}
                  {versions.map((v) => (
                    <li key={v.id} className="py-2">
                      <div className="font-mono font-medium text-[#102440]">v{v.version} — {v.changeSummary}</div>
                      <div className="text-slate-500">
                        {v.changedAt.slice(0, 10)} · {v.changedBy}
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        </div>
      )}
    </GuaranteesShell>
  );
};
