import React, { useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { ArrowRight, Compass, Layers } from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext.tsx';
import { useWorkspace } from '../../context/WorkspaceContext.tsx';
import type { GuideRole } from '../../config/guideFlowsConfig.ts';
import { useGuide } from './GuideContext.tsx';

const WELCOME_STORAGE_KEY = 'gbfp_welcome_choice_v1';

interface WelcomeChoiceRecord {
  [userRoleKey: string]: 'menu' | 'guide';
}

function readWelcomeChoices(): WelcomeChoiceRecord {
  try {
    const raw = window.localStorage.getItem(WELCOME_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? (parsed as WelcomeChoiceRecord) : {};
  } catch {
    return {};
  }
}

function writeWelcomeChoice(key: string, choice: 'menu' | 'guide') {
  try {
    const existing = readWelcomeChoices();
    existing[key] = choice;
    window.localStorage.setItem(WELCOME_STORAGE_KEY, JSON.stringify(existing));
  } catch {
    // non-fatal
  }
}

function isWorkspaceModalPath(pathname: string): boolean {
  return (
    pathname.startsWith('/business/') ||
    pathname.startsWith('/lender/') ||
    pathname.startsWith('/investor/') ||
    pathname.startsWith('/admin/') ||
    pathname.startsWith('/guarantees/applications') ||
    pathname === '/expansion/projects' ||
    ['/documents', '/messages', '/notifications', '/audit-log', '/settings'].includes(pathname)
  );
}

export const FirstLoginWelcomeModal: React.FC<{ portalRole: GuideRole }> = ({
  portalRole,
}) => {
  const { tr } = useLanguage();
  const { pathname } = useLocation();
  const { session, activeUser, loading } = useWorkspace();
  const { openGuide, triggerFullMenu } = useGuide();
  const [visible, setVisible] = useState(false);

  const storageKey = `${activeUser?.id || session?.userId || 'guest'}:${portalRole}`;
  const allowedRoute = isWorkspaceModalPath(pathname);

  useEffect(() => {
    if (loading || !session || !allowedRoute) {
      setVisible(false);
      return;
    }
    const records = readWelcomeChoices();
    setVisible(!records[storageKey]);
  }, [loading, session, storageKey, allowedRoute]);

  if (!visible || !allowedRoute) return null;

  const handleGoToModule = () => {
    writeWelcomeChoice(storageKey, 'menu');
    setVisible(false);
    triggerFullMenu();
  };

  const handleHelpMeFind = () => {
    writeWelcomeChoice(storageKey, 'guide');
    setVisible(false);
    openGuide(portalRole);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#10233F]/55 backdrop-blur-[2px] p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="welcome-choice-title"
    >
      <div className="w-full max-w-xl bg-white rounded-2xl border border-slate-200 shadow-2xl overflow-hidden">
        <div className="px-6 py-5 bg-[#10233F] text-white">
          <div className="text-[11px] font-semibold tracking-wider uppercase text-[#D6B178]">
            {portalRole === 'lender'
              ? tr('Bank / Institution Space', 'Espace Établissement / Banque')
              : portalRole === 'partner'
              ? tr('Advisor / Expert Space', 'Espace Conseil / Expert')
              : portalRole === 'investor'
              ? tr('Private Capital / Investor Space', 'Espace Capital & Investisseur')
              : tr('Company Space', 'Espace Entreprise')}
          </div>
          <h2
            id="welcome-choice-title"
            className="mt-1 font-display text-xl font-bold text-white"
          >
            {tr('How would you like to navigate?', 'Comment souhaitez-vous naviguer ?')}
          </h2>
          <p className="mt-1 text-xs text-slate-300">
            {tr(
              'Both modes open the exact same workspace modules and data. You can switch anytime using "Guide me" in the header.',
              'Les deux modes ouvrent exactement les mêmes modules et données. Vous pouvez basculer à tout moment via « Me guider » en haut de l’écran.'
            )}
          </p>
        </div>

        <div className="p-6 grid grid-cols-1 sm:grid-cols-2 gap-4 bg-[#FAF8F3]/60">
          <button
            type="button"
            onClick={handleGoToModule}
            className="group text-left bg-white border border-slate-200 hover:border-[#10233F] rounded-xl p-5 flex flex-col justify-between gap-4 transition-all"
          >
            <div className="space-y-2">
              <div className="w-9 h-9 rounded-lg bg-[#F6F8FB] border border-slate-200 flex items-center justify-center text-[#10233F]">
                <Layers className="w-4 h-4 text-[#9C7A3E]" />
              </div>
              <div className="text-sm font-semibold text-[#10233F] group-hover:underline">
                {tr('Go to a module', 'Accéder à un module')}
              </div>
              <p className="text-xs text-slate-600 leading-relaxed">
                {tr(
                  'Use the direct navigation menu on the left to jump straight into a tool or file.',
                  'Utilisez le menu de navigation direct à gauche pour ouvrir directement un outil ou un dossier.'
                )}
              </p>
            </div>
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#10233F]">
              <span>{tr('Show me the full menu', 'Menu complet')}</span>
              <ArrowRight className="w-3.5 h-3.5 text-[#9C7A3E]" />
            </span>
          </button>

          <button
            type="button"
            onClick={handleHelpMeFind}
            className="group text-left bg-white border-2 border-[#B89555] hover:border-[#10233F] rounded-xl p-5 flex flex-col justify-between gap-4 transition-all"
          >
            <div className="space-y-2">
              <div className="w-9 h-9 rounded-lg bg-[#10233F] flex items-center justify-center text-white">
                <Compass className="w-4 h-4 text-[#D6B178]" />
              </div>
              <div className="text-sm font-semibold text-[#10233F] group-hover:underline">
                {tr('Help me find what I need', 'M’aider à trouver ce dont j’ai besoin')}
              </div>
              <p className="text-xs text-slate-600 leading-relaxed">
                {tr(
                  'Answer 2 to 3 structured questions to reach the right module or financing solution.',
                  'Répondez à 2 ou 3 questions structurées pour accéder au bon module ou financement.'
                )}
              </p>
            </div>
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#10233F]">
              <span>{tr('Guide me', 'Me guider')}</span>
              <ArrowRight className="w-3.5 h-3.5 text-[#9C7A3E]" />
            </span>
          </button>
        </div>
      </div>
    </div>
  );
};
