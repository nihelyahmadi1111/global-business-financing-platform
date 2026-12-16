import React from 'react';
import { NavLink } from 'react-router-dom';
import {
  Briefcase,
  Calculator,
  ClipboardCheck,
  Compass,
  FolderCheck,
  Globe,
  Layers,
  Shield,
  ShieldCheck,
  Sliders,
} from 'lucide-react';
import { PortalLayout, PublicLayout, resolvePortalType } from '../LayoutShell.tsx';
import { useLanguage } from '../../context/LanguageContext.tsx';
import { useWorkspace } from '../../context/WorkspaceContext.tsx';
import type { EligibilityOutcome, ProgrammeStatus } from '../../types/guarantees.ts';

export const GuaranteeDemoBadge: React.FC<{ isDemo?: boolean }> = ({ isDemo = true }) => {
  const { tr } = useLanguage();
  if (!isDemo) return null;
  return (
    <span className="inline-flex items-center px-1.5 py-0.5 rounded border border-[#B89555]/60 bg-[#F6EFE2] text-[#102440] text-[10px] font-mono font-semibold uppercase tracking-wide whitespace-nowrap shrink-0">
      {tr('DEMO', 'DÉMO')}
    </span>
  );
};

export const GuaranteeProgrammeStatusText: React.FC<{ status: ProgrammeStatus }> = ({ status }) => {
  const { tr } = useLanguage();
  const map: Record<ProgrammeStatus, { label: string; cls: string }> = {
    active: { label: tr('Verified Active', 'Actif vérifié'), cls: 'text-emerald-700 font-semibold' },
    requires_confirmation: { label: tr('Requires Confirmation', 'À confirmer'), cls: 'text-amber-700 font-semibold' },
    paused: { label: tr('Paused', 'En pause'), cls: 'text-amber-700 font-semibold' },
    closed: { label: tr('Closed', 'Fermé'), cls: 'text-red-700 font-semibold' },
    expired: { label: tr('Expired', 'Expiré'), cls: 'text-red-700 font-semibold' },
    suspended: { label: tr('Suspended', 'Suspendu'), cls: 'text-red-700 font-semibold' },
  };
  const info = map[status] ?? { label: status, cls: 'text-slate-600' };
  return <span className={`text-xs whitespace-nowrap ${info.cls}`}>{info.label}</span>;
};

export const GuaranteeOutcomeLabel: React.FC<{ outcome: EligibilityOutcome }> = ({ outcome }) => {
  const { tr } = useLanguage();
  const translated =
    outcome === 'Potential Match'
      ? tr('Potential Match', 'Éligibilité potentielle')
      : outcome === 'Further Information Required'
      ? tr('Further Information Required', 'Informations complémentaires requises')
      : outcome === 'Not Matching Current Criteria'
      ? tr('Not Matching Current Criteria', 'Hors critères actuels')
      : tr('Requires Confirmation', 'À confirmer');

  const cls =
    outcome === 'Potential Match'
      ? 'text-emerald-700 font-semibold'
      : outcome === 'Further Information Required'
      ? 'text-amber-700 font-semibold'
      : outcome === 'Not Matching Current Criteria'
      ? 'text-slate-600 font-semibold'
      : 'text-red-700 font-semibold';
  return <span className={`text-xs whitespace-nowrap ${cls}`}>{translated}</span>;
};

export const GuaranteeDisclaimerBar: React.FC<{ lastVerifiedAt?: string | null }> = ({ lastVerifiedAt }) => {
  const { tr } = useLanguage();
  return (
    <div className="rounded-lg border border-slate-200 bg-slate-50 px-4 py-2.5 text-xs text-slate-600 leading-relaxed">
      <strong className="text-[#102440]">{tr('Indicative Notice:', 'Mention indicative :')}</strong>{' '}
      {tr(
        'Indicative result based on catalogue data last verified on ',
        'Résultat indicatif fondé sur les données du catalogue vérifiées le '
      )}
      <span className="font-mono tabular-nums text-[#102440]">
        {lastVerifiedAt ? lastVerifiedAt.slice(0, 10) : tr('Requires Confirmation', 'À confirmer')}
      </span>
      {tr(
        '. Final eligibility, guarantee percentage, fee rate, and approval are decided solely by the guarantee institution and participating lender.',
        '. L’éligibilité finale, le taux de couverture, la commission et l’accord relèvent exclusivement de l’organisme de garantie et de la banque.'
      )}
    </div>
  );
};

export const GuaranteesShell: React.FC<{
  title: string;
  subtitle: string;
  includeDemo?: boolean;
  onToggleDemo?: (next: boolean) => void;
  compareCount?: number;
  actions?: React.ReactNode;
  lastVerifiedAt?: string | null;
  children: React.ReactNode;
}> = ({
  title,
  subtitle,
  includeDemo,
  onToggleDemo,
  compareCount = 0,
  actions,
  lastVerifiedAt,
  children,
}) => {
  const { tr } = useLanguage();
  const { session, workspace, activeUser } = useWorkspace();
  const isAuthenticated = Boolean(session && workspace);
  const role = workspace?.actor.role;
  const accountType = workspace?.actor.accountType;
  const isCurator = role === 'operations_admin' || Boolean(activeUser?.canCurateGuarantees);

  const navItems: {
    to: string;
    label: string;
    icon: React.FC<{ className?: string }>;
    end?: boolean;
  }[] = [
    { to: '/guarantees', label: tr('Guarantees Home', 'Accueil Garanties'), icon: Shield, end: true },
    { to: '/guarantees/countries', label: tr('Country Explorer', 'Explorateur pays'), icon: Globe },
    { to: '/guarantees/finder', label: tr('Finder & Guided Check', 'Assistant d’éligibilité'), icon: Compass },
    { to: '/guarantees/calculator', label: tr('Calculator', 'Calculateur'), icon: Calculator },
    { to: '/guarantees/compare', label: tr(`Compare (${compareCount}/4)`, `Comparer (${compareCount}/4)`), icon: Layers },
    { to: '/guarantees/trade-protection', label: tr('Trade Protection', 'Protection commerciale'), icon: ShieldCheck },
    { to: '/guarantees/insurance-directory', label: tr('Business Insurance', 'Assurances entreprise'), icon: Briefcase },
    ...(isAuthenticated && (accountType === 'business' || role === 'operations_admin')
      ? [{ to: '/guarantees/applications', label: tr('My Guarantee Checklists', 'Mes dossiers de garantie'), icon: FolderCheck }]
      : []),
    ...(isAuthenticated && (accountType === 'lender' || role === 'operations_admin')
      ? [{ to: '/lender/guarantees', label: tr('Bank Guarantee Pipeline', 'Dossiers garantie banque'), icon: ClipboardCheck }]
      : []),
    ...(isAuthenticated && isCurator
      ? [{ to: '/admin/guarantees', label: tr('Curator Console', 'Console gestion'), icon: Sliders }]
      : []),
  ];

  const inner = (
    <div className="space-y-6">
      {/* Sub-navigation bar */}
      <div className="bg-white border border-slate-200 rounded-xl p-2 overflow-x-auto">
        <div className="flex items-center justify-between gap-4 min-w-max">
          <div className="flex items-center gap-1">
            {navItems.map((item) => {
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.end}
                  className={({ isActive }) =>
                    `inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
                      isActive
                        ? 'bg-[#102440] text-white'
                        : 'text-slate-600 hover:bg-slate-100 hover:text-[#102440]'
                    }`
                  }
                >
                  <Icon className="w-3.5 h-3.5 shrink-0" />
                  <span>{item.label}</span>
                </NavLink>
              );
            })}
          </div>

          {typeof includeDemo === 'boolean' && onToggleDemo && (
            <label className="inline-flex items-center gap-2 px-3 py-1.5 text-xs text-slate-700 border-l border-slate-200 cursor-pointer select-none whitespace-nowrap shrink-0">
              <input
                type="checkbox"
                checked={includeDemo}
                onChange={(e) => onToggleDemo(e.target.checked)}
                className="rounded border-slate-300 text-[#102440] focus:ring-[#102440]"
              />
              <span>{tr('Show DEMO sample programmes', 'Afficher les programmes démo')}</span>
            </label>
          )}
        </div>
      </div>

      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <div className="text-[11px] font-semibold uppercase tracking-wider text-[#A48449]">
            {tr('Guarantees & Business Protection', 'Garanties & Protection des entreprises')}
          </div>
          <h1 className="mt-1 font-display text-2xl font-bold text-[#102440]">{title}</h1>
          <p className="mt-1 text-sm text-slate-600 max-w-3xl leading-relaxed">{subtitle}</p>
        </div>
        {actions && <div className="flex flex-wrap items-center gap-2 shrink-0">{actions}</div>}
      </div>

      <GuaranteeDisclaimerBar lastVerifiedAt={lastVerifiedAt} />

      {children}
    </div>
  );

  if (isAuthenticated) {
    return <PortalLayout portalType={resolvePortalType(workspace)}>{inner}</PortalLayout>;
  }

  return (
    <PublicLayout>
      <div className="max-w-[1280px] mx-auto px-6 py-8">{inner}</div>
    </PublicLayout>
  );
};
