import React, { useState } from 'react';
import { PortalLayout } from '../../components/LayoutShell.tsx';
import { DemoNoticeBanner } from '../../components/UiPrimitives.tsx';
import { useLanguage } from '../../context/LanguageContext.tsx';
import { useWorkspace } from '../../context/WorkspaceContext.tsx';
import { translateRoleLabel } from '../../i18n/portalCopy.ts';
import { formatLocalizedDateTime } from '../../utils/localization.ts';

export const AuditLogPage: React.FC = () => {
  const { workspace, activeUser } = useWorkspace();
  const { lang, tr } = useLanguage();
  const [filterType, setFilterType] = useState('All');

  const logs = (workspace?.auditLogs ?? []).filter((l) => {
    if (filterType === 'All') return true;
    return l.actionType.startsWith(filterType);
  });

  return (
    <PortalLayout portalType="shared">
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="font-display text-2xl font-bold text-[#10233F]">
              {tr('Organization Audit Log', 'Journal d’audit de l’organisation')}
            </h1>
            <p className="mt-1 text-sm text-slate-600">
              {tr(
                'Chronological record of sign-ups, uploads, validations, access grants/revocations, assignments, and decisions.',
                'Historique chronologique des inscriptions, imports, validations, autorisations/révocations d’accès, affectations et décisions.'
              )}
            </p>
          </div>
          <select
            value={filterType}
            onChange={(e) => setFilterType(e.target.value)}
            className="px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white text-[#10233F]"
          >
            <option value="All">{tr('All event categories', 'Toutes les catégories d’événements')}</option>
            <option value="application">{tr('Applications & Status', 'Demandes & Statuts')}</option>
            <option value="document">{tr('Documents & Validations', 'Documents & Validations')}</option>
            <option value="access">{tr('Access Requests & Grants', 'Demandes & Droits d’accès')}</option>
            <option value="decision">{tr('Credit Decisions', 'Décisions de crédit')}</option>
            <option value="investor">{tr('Investor Pipeline', 'Pipeline investisseur')}</option>
            <option value="portfolio">{tr('Portfolio Alerts', 'Alertes portefeuille')}</option>
          </select>
        </div>

        <DemoNoticeBanner
          text={tr(
            'Audit entries are scoped to your active organization (or cross-organization under Operations Admin demo oversight).',
            'Les entrées d’audit sont limitées à votre organisation active (ou multi-organisations sous supervision Administrateur Opérations).'
          )}
        />

        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-slate-200 bg-[#F6F8FB] font-medium text-slate-600">
                  <th className="py-3 px-4">{tr('Timestamp', 'Horodatage')}</th>
                  <th className="py-3 px-4">{tr('Actor & Role', 'Acteur & Rôle')}</th>
                  <th className="py-3 px-4">{tr('Action', 'Action')}</th>
                  <th className="py-3 px-4">{tr('Entity', 'Entité')}</th>
                  <th className="py-3 px-4">{tr('Summary', 'Résumé')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {logs.map((log) => (
                  <tr key={log.id} className="hover:bg-slate-50/70">
                    <td className="py-3 px-4 font-mono text-slate-500 tabular-nums whitespace-nowrap">
                      {formatLocalizedDateTime(log.timestamp, activeUser?.preferredDateFormat, activeUser?.preferredTimeZone)}
                    </td>
                    <td className="py-3 px-4">
                      <div className="font-medium text-[#10233F]">{log.actorName}</div>
                      <div className="text-slate-500">{translateRoleLabel(log.actorRole, lang)}</div>
                    </td>
                    <td className="py-3 px-4 font-mono text-[#9C7A3E]">{log.actionType}</td>
                    <td className="py-3 px-4 font-mono text-slate-600">
                      {log.entityType} ({log.entityId})
                    </td>
                    <td className="py-3 px-4 text-slate-700">{log.summary}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </PortalLayout>
  );
};
