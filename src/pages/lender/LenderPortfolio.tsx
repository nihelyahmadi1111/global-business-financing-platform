import React, { useState } from 'react';
import { ClipboardCheck } from 'lucide-react';
import { PortalLayout } from '../../components/LayoutShell.tsx';
import { DemoNoticeBanner, getApplicationStatusTone, StatusText } from '../../components/UiPrimitives.tsx';
import { useLanguage } from '../../context/LanguageContext.tsx';
import { useWorkspace } from '../../context/WorkspaceContext.tsx';
import type { PortfolioAlert } from '../../types/domain.ts';
import { formatLocalizedDateTime, formatMoney, getStatusLabel } from '../../utils/localization.ts';

export const LenderPortfolio: React.FC = () => {
  const { workspace, activeUser, apiRequest, toast } = useWorkspace();
  const { lang, tr } = useLanguage();
  const loans = workspace?.loans ?? [];
  const alerts = workspace?.portfolioAlerts ?? [];
  const thresholds = workspace?.earlyWarningThresholds;

  const translateAlertStatus = (s: string) => {
    if (lang === 'en') return s;
    const map: Record<string, string> = { open: 'ouvert', reviewed: 'examiné', resolved: 'résolu' };
    return map[s] ?? s;
  };
  const translateAlertSeverity = (sev: string) => {
    if (lang === 'en') return sev.replace(/_/g, ' ');
    const map: Record<string, string> = {
      normal: 'normal',
      attention_required: 'attention requise',
      high_risk: 'risque élevé',
      high: 'élevé',
      critical: 'critique',
    };
    return map[sev] ?? sev.replace(/_/g, ' ');
  };
  const translateIndicatorType = (ind: string) => {
    if (lang === 'en') return ind.replace(/_/g, ' ');
    const map: Record<string, string> = {
      dscr_breach: 'Baisse DSCR / flux négatif',
      revenue_decline: 'Baisse du chiffre d’affaires',
      cash_deterioration: 'Dégradation de trésorerie',
      debt_increase: 'Hausse d’endettement',
      overdue_installment: 'Échéance impayée',
      customer_loss: 'Perte d’un client majeur',
      collateral_deterioration: 'Dégradation de garantie',
      expiring_guarantee: 'Garantie arrivant à échéance',
    };
    return map[ind] ?? ind.replace(/_/g, ' ');
  };

  const [newAlertOpen, setNewAlertOpen] = useState(false);
  const [alertEntityId, setAlertEntityId] = useState(loans[0]?.id || 'LN-2025-CH09');
  const [indicatorType, setIndicatorType] = useState<PortfolioAlert['indicatorType']>('dscr_breach');
  const [severity, setSeverity] = useState<PortfolioAlert['severity']>('attention_required');
  const [metricValueLabel, setMetricValueLabel] = useState('DSCR fell to 1.05x');
  const [notes, setNotes] = useState('Schedule borrower cash flow review.');

  // Triage Edit Drawer State
  const [editingAlert, setEditingAlert] = useState<PortfolioAlert | null>(null);
  const [triageStatus, setTriageStatus] = useState<PortfolioAlert['status']>('open');
  const [triageSeverity, setTriageSeverity] = useState<PortfolioAlert['severity']>('high_risk');
  const [triageAssignedTo, setTriageAssignedTo] = useState('');
  const [triageFollowUp, setTriageFollowUp] = useState('');
  const [triageOutcome, setTriageOutcome] = useState('');
  const [triageNotes, setTriageNotes] = useState('');
  const [savingTriage, setSavingTriage] = useState(false);

  // Currency-aware grouping: NEVER silently sum across currencies!
  const exposureByCurrency = loans.reduce<Record<string, { count: number; principal: number; outstanding: number }>>(
    (acc, loan) => {
      if (!acc[loan.currency]) {
        acc[loan.currency] = { count: 0, principal: 0, outstanding: 0 };
      }
      acc[loan.currency].count += 1;
      acc[loan.currency].principal += loan.principalAmount;
      acc[loan.currency].outstanding += loan.outstandingPrincipal;
      return acc;
    },
    {}
  );

  const openTriageModal = (al: PortfolioAlert) => {
    setEditingAlert(al);
    setTriageStatus(al.status);
    setTriageSeverity(al.severity);
    setTriageAssignedTo(al.assignedTo || activeUser?.fullName || '');
    setTriageFollowUp(al.followUpTask || '');
    setTriageOutcome(al.reviewOutcome || '');
    setTriageNotes(al.notes || '');
  };

  const handleSaveTriage = async (e: React.FormEvent, alert: PortfolioAlert) => {
    e.preventDefault();
    setSavingTriage(true);
    try {
      await apiRequest(`/api/portfolio/alerts/${alert.id}`, {
        method: 'PATCH',
        body: JSON.stringify({
          status: triageStatus,
          severity: triageSeverity,
          assignedTo: triageAssignedTo,
          followUpTask: triageFollowUp,
          reviewOutcome: triageOutcome,
          notes: triageNotes,
        }),
      });
      toast(tr('Portfolio alert triage updated and audit logged.', 'Suivi d’alerte portefeuille mis à jour et journalisé.'), 'success');
      setEditingAlert(null);
    } catch {
      // handled by toast
    } finally {
      setSavingTriage(false);
    }
  };

  const handleCreateAlert = async (e: React.FormEvent) => {
    e.preventDefault();
    const loan = loans.find((l) => l.id === alertEntityId);
    if (!loan?.currency) {
      toast(tr('Select an active loan with a recorded currency before logging an alert.', 'Sélectionnez un prêt actif avec devise avant de créer une alerte.'), 'error');
      return;
    }
    await apiRequest('/api/portfolio/alerts', {
      method: 'POST',
      body: JSON.stringify({
        entityType: 'loan',
        entityId: alertEntityId,
        entityName: `${loan.borrowerName} (${loan.id})`,
        indicatorType,
        severity,
        currency: loan.currency,
        metricValueLabel,
        thresholdLabel: `${tr('Configured min DSCR', 'DSCR min configuré')} ${thresholds?.minDscr ?? 1.15}x`,
        notes,
      }),
    });
    setNewAlertOpen(false);
    toast(tr('Early-warning alert created and audit logged.', 'Alerte précoce créée et journalisée.'), 'success');
  };

  const handleUpdateAlertStatus = async (alertId: string, status: 'reviewed' | 'resolved') => {
    await apiRequest(`/api/portfolio/alerts/${alertId}`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    });
    toast(
      tr(`Alert marked ${status}.`, `Alerte marquée « ${translateAlertStatus(status)} ».`),
      'success'
    );
  };

  return (
    <PortalLayout portalType="lender">
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="font-display text-2xl font-bold text-[#10233F]">
              {tr('Approved Loan Portfolio & Early Warning', 'Portefeuille de prêts & Alertes précoces')}
            </h1>
            <p className="mt-1 text-sm text-slate-600">
              {tr(
                'Currency-separated exposure monitoring, DSCR covenant tracking, and interactive early-warning alert triage.',
                'Suivi des expositions par devise, contrôle des covenants DSCR et traitement interactif des alertes précoces.'
              )}
            </p>
          </div>
          <button
            type="button"
            onClick={() => setNewAlertOpen(true)}
            className="px-4 py-2 text-xs font-medium text-white bg-[#10233F] rounded-lg hover:bg-[#183256] shrink-0"
          >
            {tr('Create early-warning alert', 'Créer une alerte précoce')}
          </button>
        </div>

        <DemoNoticeBanner
          text={tr(
            'Currency Isolation Rule: Portfolio exposures are grouped strictly by ISO 4217 currency code and are never silently added across currencies. Early-warning indicators surface for analyst review and never trigger automated closure.',
            'Règle de séparation des devises : les expositions sont regroupées strictement par code ISO 4217 sans agrégation inter-devises. Les alertes précoces informent l’analyste sans clôture automatique.'
          )}
        />

        {/* Currency-Aware Exposure Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {Object.keys(exposureByCurrency).length === 0 ? (
            <div className="sm:col-span-2 lg:col-span-4 bg-white border border-slate-200 rounded-xl p-5 text-xs text-slate-500">
              {tr(
                'No active booked loans in this institution’s organization scope. Approved loans added from decisions appear here grouped strictly by ISO currency.',
                'Aucun prêt actif enregistré pour cet établissement. Les prêts approuvés apparaîtront ici regroupés strictement par devise ISO.'
              )}
            </div>
          ) : (
            Object.entries(exposureByCurrency).map(([currency, agg]) => (
              <div key={currency} className="bg-white border border-slate-200 rounded-xl p-5">
                <div className="flex items-center justify-between text-xs text-slate-500">
                  <span>{tr('Exposure', 'Exposition')} ({currency})</span>
                  <span className="font-mono">{agg.count} {tr('loan(s)', 'prêt(s)')}</span>
                </div>
                <div className="mt-2 font-mono text-xl font-bold text-[#10233F] tabular-nums">
                  {formatMoney(agg.outstanding, currency, activeUser?.preferredLocale)}
                </div>
                <div className="mt-1 text-[11px] text-slate-500 font-mono tabular-nums">
                  {tr('Original principal:', 'Capital initial :')} {formatMoney(agg.principal, currency, activeUser?.preferredLocale)}
                </div>
              </div>
            ))
          )}
        </div>

        {/* Approved Loans Table */}
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
            <h2 className="font-display text-base font-semibold text-[#10233F]">{tr('Active Loan Facilities (Demo)', 'Lignes de prêt actives (Démo)')}</h2>
            <span className="text-xs text-slate-500">
              {tr('Thresholds: Min DSCR', 'Seuils : DSCR min')} {thresholds?.minDscr ?? 1.15}x · {tr('Revenue decline trigger', 'Seuil baisse CA')} -{thresholds?.revenueDeclinePctTrigger ?? 10}%
            </span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="border-b border-slate-200 bg-[#F6F8FB] text-xs font-medium text-slate-600">
                  <th className="py-3 px-4">{tr('Loan ID / Borrower', 'Réf. prêt / Emprunteur')}</th>
                  <th className="py-3 px-4">{tr('Country', 'Pays')}</th>
                  <th className="py-3 px-4 text-right">{tr('Principal', 'Principal')}</th>
                  <th className="py-3 px-4 text-right">{tr('Outstanding', 'Encours')}</th>
                  <th className="py-3 px-4 text-right">{tr('Rate', 'Taux')}</th>
                  <th className="py-3 px-4 text-right">{tr('Covenant / Latest DSCR', 'Covenant / Dernier DSCR')}</th>
                  <th className="py-3 px-4">{tr('Maturity', 'Échéance')}</th>
                  <th className="py-3 px-4">{tr('Status', 'Statut')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {loans.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="py-6 px-4 text-center text-xs text-slate-500">
                      {tr('No booked loan facilities in this institution’s portfolio.', 'Aucun prêt comptabilisé dans le portefeuille de cet établissement.')}
                    </td>
                  </tr>
                ) : (
                  loans.map((loan) => (
                    <tr key={loan.id} className="hover:bg-slate-50/70">
                      <td className="py-3 px-4">
                        <div className="font-mono text-xs font-semibold text-[#10233F]">{loan.id}</div>
                        <div className="font-medium text-[#10233F]">{loan.borrowerName}</div>
                      </td>
                      <td className="py-3 px-4 text-xs text-slate-600">{loan.country}</td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums text-xs">
                        {formatMoney(loan.principalAmount, loan.currency, activeUser?.preferredLocale)}
                      </td>
                      <td className="py-3 px-4 text-right font-mono font-semibold tabular-nums text-[#10233F]">
                        {formatMoney(loan.outstandingPrincipal, loan.currency, activeUser?.preferredLocale)}
                      </td>
                      <td className="py-3 px-4 text-right font-mono text-xs tabular-nums">
                        {loan.interestRatePct.toFixed(2)}%
                      </td>
                      <td className="py-3 px-4 text-right font-mono text-xs tabular-nums">
                        {loan.covenantDscrMin.toFixed(2)}x /{' '}
                        <span className={loan.latestDscr <= loan.covenantDscrMin ? 'text-amber-700 font-bold' : 'text-emerald-700 font-semibold'}>
                          {loan.latestDscr.toFixed(2)}x
                        </span>
                      </td>
                      <td className="py-3 px-4 font-mono text-xs text-slate-500 tabular-nums">{loan.maturityDate}</td>
                      <td className="py-3 px-4">
                        <StatusText label={getStatusLabel(loan.status, lang)} tone={getApplicationStatusTone(loan.status)} />
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Early Warning Alerts & Interactive Triage History */}
        <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-base font-semibold text-[#10233F]">
              {tr('Early-Warning Indicators & Analyst Triage', 'Indicateurs d’alerte précoce & Traitement')}
            </h2>
            <span className="text-xs text-slate-500">{alerts.length} {tr('alert(s)', 'alerte(s)')}</span>
          </div>
          <div className="divide-y divide-slate-100">
            {alerts.length === 0 ? (
              <p className="text-xs text-slate-500 py-4">{tr('No early-warning alerts logged for this institution.', 'Aucune alerte précoce enregistrée pour cet établissement.')}</p>
            ) : (
              alerts.map((al) => (
                <div key={al.id} className="py-4 flex flex-col lg:flex-row lg:items-start justify-between gap-4">
                  <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2 text-sm font-semibold text-[#10233F]">
                      <span>{al.entityName}</span>
                      <span className="text-xs font-mono text-slate-500">· {al.currency}</span>
                      <StatusText
                        label={`${translateAlertSeverity(al.severity)} · ${translateAlertStatus(al.status)}`}
                        tone={
                          al.status === 'resolved'
                            ? 'success'
                            : al.severity === 'high' || al.severity === 'high_risk' || al.severity === 'critical'
                            ? 'danger'
                            : 'warning'
                        }
                      />
                    </div>
                    <div className="text-xs text-slate-700 font-medium">
                      {translateIndicatorType(al.indicatorType)}: {al.metricValueLabel} ({al.thresholdLabel})
                    </div>
                    {al.triggerDataSummary && (
                      <div className="text-xs text-slate-600">{tr('Trigger detail:', 'Détail déclencheur :')} {al.triggerDataSummary}</div>
                    )}
                    <div className="flex flex-wrap gap-x-5 gap-y-1 text-xs text-slate-600">
                      {al.assignedTo && (
                        <span>
                          {tr('Assigned officer:', 'Analyste assigné :')} <strong className="text-[#10233F]">{al.assignedTo}</strong>
                        </span>
                      )}
                      {al.followUpTask && (
                        <span>
                          {tr('Follow-up task:', 'Action de suivi :')} <strong className="text-[#10233F]">{al.followUpTask}</strong>
                        </span>
                      )}
                      {al.reviewOutcome && (
                        <span className="text-emerald-800">
                          {tr('Review outcome:', 'Conclusion :')} <strong>{al.reviewOutcome}</strong>
                        </span>
                      )}
                    </div>
                    {al.notes && <div className="text-xs text-slate-500">{tr('Analyst note:', 'Note analyste :')} {al.notes}</div>}
                    <div className="text-[11px] text-slate-400 tabular-nums">
                      {tr('Created', 'Créée le')} {formatLocalizedDateTime(al.createdAt, activeUser?.preferredDateFormat, activeUser?.preferredTimeZone)}
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => openTriageModal(al)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#10233F] bg-[#F6F8FB] border border-slate-300 rounded-lg hover:bg-slate-100"
                    >
                      <ClipboardCheck className="w-3.5 h-3.5 text-[#9C7A3E]" />
                      <span>{tr('Triage & Edit', 'Traiter & Modifier')}</span>
                    </button>
                    {al.status === 'open' && (
                      <button
                        type="button"
                        onClick={() => handleUpdateAlertStatus(al.id, 'reviewed')}
                        className="px-3 py-1.5 text-xs font-medium text-[#10233F] border border-slate-200 rounded-lg hover:bg-slate-50"
                      >
                        {tr('Mark reviewed', 'Marquer examinée')}
                      </button>
                    )}
                    {al.status !== 'resolved' && (
                      <button
                        type="button"
                        onClick={() => handleUpdateAlertStatus(al.id, 'resolved')}
                        className="px-3 py-1.5 text-xs font-medium text-white bg-[#10233F] rounded-lg hover:bg-[#183256]"
                      >
                        {tr('Resolve', 'Résoudre')}
                      </button>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Triage Edit Modal */}
        {editingAlert && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4" role="dialog" aria-modal="true">
            <form onSubmit={(e) => handleSaveTriage(e, editingAlert)} className="bg-white border border-slate-200 rounded-xl max-w-lg w-full p-6 space-y-4 shadow-xl">
              <div className="flex items-start justify-between border-b border-slate-100 pb-3">
                <div>
                  <h3 className="font-display text-lg font-semibold text-[#10233F]">{tr('Alert Triage & Follow-up', 'Traitement & Suivi de l’alerte')}</h3>
                  <p className="text-xs text-slate-500 mt-0.5">{editingAlert.entityName}</p>
                </div>
                <button
                  type="button"
                  onClick={() => setEditingAlert(null)}
                  className="text-xs text-slate-500 hover:text-[#10233F]"
                >
                  {tr('Close', 'Fermer')}
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                <div>
                  <label className="block font-medium text-slate-700 mb-1">{tr('Workflow Status', 'Statut de suivi')}</label>
                  <select
                    value={triageStatus}
                    onChange={(e) => setTriageStatus(e.target.value as PortfolioAlert['status'])}
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg bg-white"
                  >
                    <option value="open">{tr('Open', 'Ouverte')}</option>
                    <option value="reviewed">{tr('Reviewed', 'Examinée')}</option>
                    <option value="resolved">{tr('Resolved', 'Résolue')}</option>
                  </select>
                </div>
                <div>
                  <label className="block font-medium text-slate-700 mb-1">{tr('Severity Classification', 'Niveau de criticité')}</label>
                  <select
                    value={triageSeverity}
                    onChange={(e) => setTriageSeverity(e.target.value as PortfolioAlert['severity'])}
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg bg-white"
                  >
                    <option value="normal">{tr('Normal', 'Normal')}</option>
                    <option value="attention_required">{tr('Attention Required', 'Attention requise')}</option>
                    <option value="high_risk">{tr('High Risk', 'Risque élevé')}</option>
                    <option value="critical">{tr('Critical', 'Critique')}</option>
                  </select>
                </div>
              </div>

              <div className="text-xs">
                <label className="block font-medium text-slate-700 mb-1">{tr('Assigned Officer', 'Analyste assigné')}</label>
                <input
                  type="text"
                  value={triageAssignedTo}
                  onChange={(e) => setTriageAssignedTo(e.target.value)}
                  placeholder="e.g., Marc Zbinden"
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg"
                />
              </div>

              <div className="text-xs">
                <label className="block font-medium text-slate-700 mb-1">{tr('Follow-Up Action / Covenant Task', 'Action de suivi / Covenant')}</label>
                <input
                  type="text"
                  value={triageFollowUp}
                  onChange={(e) => setTriageFollowUp(e.target.value)}
                  placeholder={tr('e.g., Request Q4 cash-flow bridge & customer backlog', 'ex. : Demander prévisionnel de trésorerie T4 & carnet de commandes')}
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg"
                />
              </div>

              <div className="text-xs">
                <label className="block font-medium text-slate-700 mb-1">{tr('Review Outcome', 'Conclusion d’examen')}</label>
                <input
                  type="text"
                  value={triageOutcome}
                  onChange={(e) => setTriageOutcome(e.target.value)}
                  placeholder={tr('e.g., Placed on quarterly covenant watch; waiver under review', 'ex. : Placé sous surveillance trimestrielle ; dérogation à l’étude')}
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg"
                />
              </div>

              <div className="text-xs">
                <label className="block font-medium text-slate-700 mb-1">{tr('Analyst Notes', 'Notes de l’analyste')}</label>
                <textarea
                  rows={2}
                  value={triageNotes}
                  onChange={(e) => setTriageNotes(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg"
                />
              </div>

              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setEditingAlert(null)}
                  className="px-4 py-2 text-xs font-medium text-slate-700 border border-slate-200 rounded-lg"
                >
                  {tr('Cancel', 'Annuler')}
                </button>
                <button
                  type="submit"
                  disabled={savingTriage}
                  className="px-4 py-2 text-xs font-medium text-white bg-[#10233F] rounded-lg disabled:opacity-50"
                >
                  {savingTriage ? tr('Saving...', 'Enregistrement...') : tr('Save triage update', 'Enregistrer le suivi')}
                </button>
              </div>
            </form>
          </div>
        )}

        {/* Create Alert Modal */}
        {newAlertOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4" role="dialog" aria-modal="true">
            <form onSubmit={handleCreateAlert} className="bg-white border border-slate-200 rounded-xl max-w-md w-full p-6 space-y-4 shadow-xl">
              <h3 className="font-display text-lg font-semibold text-[#10233F]">{tr('Create Early-Warning Alert', 'Créer une alerte précoce')}</h3>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">{tr('Loan Facility / Monitored Entity', 'Prêt / Entité suivie')}</label>
                {loans.length > 0 ? (
                  <select
                    value={alertEntityId}
                    onChange={(e) => setAlertEntityId(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white"
                  >
                    {loans.map((l) => (
                      <option key={l.id} value={l.id}>
                        {l.id} · {l.borrowerName} ({l.currency})
                      </option>
                    ))}
                  </select>
                ) : (
                  <input
                    type="text"
                    value={alertEntityId}
                    onChange={(e) => setAlertEntityId(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
                  />
                )}
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">{tr('Indicator', 'Indicateur')}</label>
                  <select
                    value={indicatorType}
                    onChange={(e) => setIndicatorType(e.target.value as PortfolioAlert['indicatorType'])}
                    className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg bg-white"
                  >
                    <option value="dscr_breach">{tr('DSCR falls / OCF negative', 'Baisse DSCR / flux négatif')}</option>
                    <option value="revenue_decline">{tr('Revenue decline', 'Baisse du chiffre d’affaires')}</option>
                    <option value="cash_deterioration">{tr('Cash balance deterioration', 'Dégradation de trésorerie')}</option>
                    <option value="debt_increase">{tr('Debt increase', 'Hausse d’endettement')}</option>
                    <option value="overdue_installment">{tr('Overdue installment', 'Échéance impayée')}</option>
                    <option value="customer_loss">{tr('Major customer loss', 'Perte d’un client majeur')}</option>
                    <option value="collateral_deterioration">{tr('Collateral deterioration', 'Dégradation de garantie')}</option>
                    <option value="expiring_guarantee">{tr('Expiring guarantee', 'Garantie arrivant à échéance')}</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">{tr('Severity', 'Criticité')}</label>
                  <select
                    value={severity}
                    onChange={(e) => setSeverity(e.target.value as PortfolioAlert['severity'])}
                    className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg bg-white"
                  >
                    <option value="normal">{tr('Normal', 'Normal')}</option>
                    <option value="attention_required">{tr('Attention Required', 'Attention requise')}</option>
                    <option value="high_risk">{tr('High Risk', 'Risque élevé')}</option>
                    <option value="critical">{tr('Critical', 'Critique')}</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">{tr('Observed Metric Value', 'Valeur observée')}</label>
                <input
                  type="text"
                  value={metricValueLabel}
                  onChange={(e) => setMetricValueLabel(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">{tr('Analyst Notes', 'Notes de l’analyste')}</label>
                <textarea
                  rows={2}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
                />
              </div>
              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setNewAlertOpen(false)}
                  className="px-4 py-2 text-xs font-medium text-slate-700 border border-slate-200 rounded-lg"
                >
                  {tr('Cancel', 'Annuler')}
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 text-xs font-medium text-white bg-[#10233F] rounded-lg"
                >
                  {tr('Create alert', 'Créer l’alerte')}
                </button>
              </div>
            </form>
          </div>
        )}
      </div>
    </PortalLayout>
  );
};
