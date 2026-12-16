import React, { useState } from 'react';
import { Send } from 'lucide-react';
import { PortalLayout } from '../../components/LayoutShell.tsx';
import { DemoNoticeBanner, EmptyStateBlock } from '../../components/UiPrimitives.tsx';
import { useLanguage } from '../../context/LanguageContext.tsx';
import { useWorkspace } from '../../context/WorkspaceContext.tsx';
import { translateRoleLabel } from '../../i18n/portalCopy.ts';
import { formatLocalizedDateTime } from '../../utils/localization.ts';

export const MessagesPage: React.FC = () => {
  const { workspace, activeUser, apiRequest, toast } = useWorkspace();
  const { lang, tr } = useLanguage();
  const messages = workspace?.messages ?? [];
  const orgs = (workspace?.organizations ?? []).filter((o) => o.id !== workspace?.actor.organizationId);

  const [recipientOrgId, setRecipientOrgId] = useState(orgs[0]?.id || 'org-biz-northstar');
  const [subject, setSubject] = useState(tr('APP-2026-014 · Clarification', 'APP-2026-014 · Précisions'));
  const [body, setBody] = useState('');

  const accountTypeLabel = (t: string) => {
    if (lang === 'en') return t;
    const map: Record<string, string> = {
      business: 'entreprise',
      lender: 'établissement prêteur',
      investor: 'investisseur',
      partner: 'partenaire conseil',
      admin: 'administration',
    };
    return map[t] ?? t;
  };

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!body.trim()) return;
    await apiRequest('/api/messages', {
      method: 'POST',
      body: JSON.stringify({
        applicationId: 'APP-2026-014',
        threadSubject: subject,
        recipientOrgId,
        body,
      }),
    });
    setBody('');
    toast(tr('Secure demo message sent and audit logged.', 'Message sécurisé (démo) envoyé et journalisé.'), 'success');
  };

  return (
    <PortalLayout portalType="shared">
      <div className="space-y-6">
        <div>
          <h1 className="font-display text-2xl font-bold text-[#10233F]">
            {tr('Secure-Message Demo Inbox', 'Messagerie sécurisée (démonstration)')}
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            {tr(
              'Organization-scoped messaging between businesses, lenders, and investors.',
              'Échanges cloisonnés par organisation entre entreprises, établissements prêteurs et investisseurs.'
            )}
          </p>
        </div>

        <DemoNoticeBanner
          text={tr(
            'Demo Messaging Only: Messages are scoped to participating organizations and logged in the audit trail. Production deployments require end-to-end encryption and retention controls.',
            'Messagerie de démonstration uniquement : les messages sont limités aux organisations participantes et tracés dans le journal d’audit. Un déploiement en production requiert un chiffrement de bout en bout et des règles d’archivage.'
          )}
        />

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-6 space-y-4">
            <h2 className="font-display text-base font-semibold text-[#10233F]">{tr('Message History', 'Historique des messages')}</h2>
            {messages.length === 0 ? (
              <EmptyStateBlock
                title={tr('No messages yet', 'Aucun message pour le moment')}
                description={tr(
                  'Send a message to a counterparty organization using the composer.',
                  'Envoyez un message à une organisation partenaire à l’aide du formulaire.'
                )}
              />
            ) : (
              <div className="space-y-3">
                {messages.map((m) => (
                  <div key={m.id} className="p-4 rounded-lg bg-[#F6F8FB] border border-slate-200 text-sm">
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
                      <span className="font-semibold text-[#10233F]">{m.threadSubject}</span>
                      <span className="tabular-nums">
                        {formatLocalizedDateTime(m.sentAt, activeUser?.preferredDateFormat, activeUser?.preferredTimeZone)}
                      </span>
                    </div>
                    <div className="mt-1 text-xs text-slate-500">
                      {tr('From:', 'De :')} {m.senderName} ({translateRoleLabel(m.senderRole, lang)}) → {tr('To:', 'À :')} {m.recipientName}
                    </div>
                    <p className="mt-2 text-slate-700 text-xs leading-relaxed">{m.body}</p>
                  </div>
                ))}
              </div>
            )}
          </div>

          <form onSubmit={handleSend} className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-6 space-y-4 h-fit">
            <h2 className="font-display text-base font-semibold text-[#10233F]">{tr('Compose Message', 'Nouveau message')}</h2>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                {tr('Recipient Organization', 'Organisation destinataire')}
              </label>
              <select
                value={recipientOrgId}
                onChange={(e) => setRecipientOrgId(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white"
              >
                {orgs.map((o) => (
                  <option key={o.id} value={o.id}>
                    {o.name} ({accountTypeLabel(o.accountType)})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">{tr('Subject', 'Objet')}</label>
              <input
                type="text"
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">{tr('Message', 'Message')}</label>
              <textarea
                rows={4}
                value={body}
                onChange={(e) => setBody(e.target.value)}
                placeholder={tr(
                  'Write a clarification, document follow-up, or covenant question...',
                  'Rédigez une précision, une relance documentaire ou une question sur les engagements...'
                )}
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
              />
            </div>
            <button
              type="submit"
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-medium text-white bg-[#10233F] rounded-lg hover:bg-[#183256]"
            >
              <Send className="w-3.5 h-3.5" />
              <span>{tr('Send secure message (demo)', 'Envoyer le message sécurisé (démo)')}</span>
            </button>
          </form>
        </div>
      </div>
    </PortalLayout>
  );
};
