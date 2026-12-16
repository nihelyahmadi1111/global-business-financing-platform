import React from 'react';
import { Link } from 'react-router-dom';
import { PortalLayout } from '../../components/LayoutShell.tsx';
import { EmptyStateBlock, StatusText } from '../../components/UiPrimitives.tsx';
import { useLanguage } from '../../context/LanguageContext.tsx';
import { useWorkspace } from '../../context/WorkspaceContext.tsx';
import { formatLocalizedDateTime } from '../../utils/localization.ts';

export const NotificationsPage: React.FC = () => {
  const { workspace, activeUser, apiRequest, toast } = useWorkspace();
  const { tr } = useLanguage();
  const notifications = workspace?.notifications ?? [];

  const handleMarkAllRead = async () => {
    await apiRequest('/api/notifications/read-all', { method: 'POST' });
    toast(tr('All notifications marked as read.', 'Toutes les notifications ont été marquées comme lues.'), 'success');
  };

  return (
    <PortalLayout portalType="shared">
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="font-display text-2xl font-bold text-[#10233F]">{tr('Notifications', 'Notifications')}</h1>
            <p className="mt-1 text-sm text-slate-600">
              {tr(
                'Organization-scoped alerts for access requests, document submissions, and decision updates.',
                'Alertes propres à votre organisation pour les demandes d’accès, dépôts de documents et décisions.'
              )}
            </p>
          </div>
          {notifications.some((n) => !n.read) && (
            <button
              type="button"
              onClick={handleMarkAllRead}
              className="px-4 py-2 text-xs font-medium text-[#10233F] bg-white border border-slate-300 rounded-lg hover:bg-slate-50"
            >
              {tr('Mark all as read', 'Tout marquer comme lu')}
            </button>
          )}
        </div>

        {notifications.length === 0 ? (
          <EmptyStateBlock
            title={tr('No notifications', 'Aucune notification')}
            description={tr(
              "Alerts related to your organization's financing requests, access consents, and documents will appear here.",
              'Les alertes liées aux demandes de financement, consentements d’accès et documents de votre organisation apparaîtront ici.'
            )}
          />
        ) : (
          <div className="bg-white border border-slate-200 rounded-xl divide-y divide-slate-100">
            {notifications.map((n) => (
              <div key={n.id} className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <div className="flex items-center gap-2.5">
                    <span className="text-sm font-semibold text-[#10233F]">{n.title}</span>
                    <StatusText
                      label={n.read ? tr('Read', 'Lu') : tr('Unread', 'Non lu')}
                      tone={n.read ? 'neutral' : 'info'}
                    />
                  </div>
                  <p className="mt-1 text-xs text-slate-600">{n.description}</p>
                  <div className="mt-1 text-[11px] text-slate-400 tabular-nums">
                    {formatLocalizedDateTime(n.createdAt, activeUser?.preferredDateFormat, activeUser?.preferredTimeZone)}
                  </div>
                </div>
                <Link
                  to={n.linkTo}
                  className="px-3.5 py-1.5 text-xs font-medium text-[#10233F] border border-slate-200 rounded-lg hover:bg-slate-50 shrink-0"
                >
                  {tr('Open', 'Ouvrir')}
                </Link>
              </div>
            ))}
          </div>
        )}
      </div>
    </PortalLayout>
  );
};
