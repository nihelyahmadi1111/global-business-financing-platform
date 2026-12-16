import React from 'react';
import { Link } from 'react-router-dom';
import { ClipboardCheck } from 'lucide-react';
import { GuaranteeDemoBadge, GuaranteesShell } from '../../components/guarantees/GuaranteesShell.tsx';
import { useLanguage } from '../../context/LanguageContext.tsx';
import { useWorkspace } from '../../context/WorkspaceContext.tsx';
import { useGuaranteesCatalogue } from '../../hooks/useGuaranteesCatalogue.ts';

const MANUAL_STATUS_FR: Record<string, string> = {
  draft_checklist: 'liste de contrôle brouillon',
  prepared: 'prête pour dépôt',
  submitted_to_bank_partner: 'soumise via banque partenaire',
  submitted_to_institution: 'soumise à l’institution',
  under_partner_review: 'en examen partenaire',
  self_reported_approved: 'approuvée / émise',
  self_reported_declined: 'refusée',
  withdrawn: 'retirée',
};

export const LenderGuaranteesPipelinePage: React.FC = () => {
  const { lang, tr } = useLanguage();
  const { workspace } = useWorkspace();
  const { includeDemo, setIncludeDemo, compareIds } = useGuaranteesCatalogue();

  const guaranteeApps = workspace?.guaranteeApplications ?? [];
  const reviews = workspace?.bankGuaranteeReviews ?? [];
  const companies = workspace?.companies ?? [];

  return (
    <GuaranteesShell
      title={tr('Bank Guarantee Underwriting Pipeline', 'Pipeline d’instruction des garanties bancaires')}
      subtitle={tr(
        'Candidate guarantees shared with explicit borrower consent. Risk mitigation stays unverified until your bank records an independent confirmation.',
        'Garanties candidates partagées avec consentement explicite de l’emprunteur. L’atténuation du risque reste non vérifiée tant que votre banque n’enregistre pas de confirmation indépendante.'
      )}
      includeDemo={includeDemo}
      onToggleDemo={setIncludeDemo}
      compareCount={compareIds.length}
    >
      <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-sm font-semibold text-[#102440]">
            <ClipboardCheck className="w-4 h-4 text-[#A48449]" />
            <span>
              {tr(
                `Consent-Shared Guarantee Submissions (${guaranteeApps.length})`,
                `Dossiers de garantie partagés avec consentement (${guaranteeApps.length})`
              )}
            </span>
          </div>
          <span className="text-xs text-slate-500">
            {tr(
              'Bank guarantee reviews never overwrite the borrower credit ML risk score.',
              'Les examens de garantie bancaires n’écrasent jamais le score de risque crédit.'
            )}
          </span>
        </div>

        {guaranteeApps.length === 0 ? (
          <p className="text-xs text-slate-500 py-4">
            {tr(
              'No candidate guarantees have been shared with your institution yet.',
              'Aucune garantie candidate n’a encore été partagée avec votre institution.'
            )}
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b border-slate-200 text-slate-500">
                  <th className="py-2.5 pr-4 font-medium">{tr('Company', 'Entreprise')}</th>
                  <th className="py-2.5 pr-4 font-medium">{tr('Candidate Programme', 'Programme candidat')}</th>
                  <th className="py-2.5 pr-4 font-medium">{tr('Financing Case', 'Dossier de financement')}</th>
                  <th className="py-2.5 pr-4 font-medium">{tr('Borrower Status', 'Statut emprunteur')}</th>
                  <th className="py-2.5 pr-4 font-medium">{tr('Bank Review', 'Examen bancaire')}</th>
                  <th className="py-2.5 text-right font-medium">{tr('Open Case', 'Ouvrir le dossier')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {guaranteeApps.map((ga) => {
                  const comp = companies.find((c) => c.id === ga.companyId);
                  const rev = reviews.find(
                    (r) =>
                      r.guaranteeApplicationId === ga.id ||
                      (ga.linkedFinancingApplicationId && r.financingApplicationId === ga.linkedFinancingApplicationId)
                  );
                  return (
                    <tr key={ga.id} className="hover:bg-slate-50/70">
                      <td className="py-3 pr-4 font-semibold text-[#102440]">
                        {comp?.legalName || ga.companyId}
                      </td>
                      <td className="py-3 pr-4">
                        <div className="flex items-center gap-2">
                          <span className="font-medium text-[#102440]">{ga.programmeName}</span>
                          <GuaranteeDemoBadge isDemo={ga.isDemo} />
                        </div>
                        <div className="text-[11px] text-slate-500">{ga.institutionName}</div>
                      </td>
                      <td className="py-3 pr-4 font-mono">
                        {ga.linkedFinancingApplicationId || '—'}
                      </td>
                      <td className="py-3 pr-4">
                        <span>
                          {lang === 'fr'
                            ? MANUAL_STATUS_FR[ga.manualStatus] || ga.manualStatus.replace(/_/g, ' ')
                            : ga.manualStatus.replace(/_/g, ' ')}
                        </span>
                        <div className="text-[11px] text-slate-500">
                          {ga.statusReportingLabel === 'Self-Reported'
                            ? tr('Self-Reported', 'Déclaratif')
                            : ga.statusReportingLabel}
                        </div>
                      </td>
                      <td className="py-3 pr-4">
                        {rev ? (
                          <span className="font-semibold text-emerald-700">
                            {rev.reviewStatus.replace(/_/g, ' ')}
                            {rev.confirmedCoveragePct !== null ? ` (${rev.confirmedCoveragePct}%)` : ''}
                          </span>
                        ) : (
                          <span className="text-amber-700 font-medium">
                            {tr('Risk Mitigation (Unverified Until Bank Review)', 'Atténuation du risque (non vérifiée avant examen bancaire)')}
                          </span>
                        )}
                      </td>
                      <td className="py-3 text-right">
                        {ga.linkedFinancingApplicationId ? (
                          <Link
                            to={`/lender/applications/${ga.linkedFinancingApplicationId}`}
                            className="px-3 py-1.5 rounded border border-slate-200 text-[#102440] font-medium hover:bg-slate-50"
                          >
                            {tr('Review in Case', 'Examiner dans le dossier')}
                          </Link>
                        ) : (
                          <span className="text-slate-400">{tr('No linked case', 'Aucun dossier lié')}</span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </GuaranteesShell>
  );
};
