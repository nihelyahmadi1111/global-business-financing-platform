import React, { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { BookOpen, Calculator, Compass, GraduationCap, Users } from 'lucide-react';
import { PortalLayout, PublicLayout, resolvePortalType } from '../../components/LayoutShell.tsx';
import { BusinessPlanningSuite } from '../../components/public/BusinessPlanningSuite.tsx';
import { BusinessSupportCentre } from '../../components/public/BusinessSupportCentre.tsx';
import { FinancialEducationReader } from '../../components/public/FinancialEducationReader.tsx';
import {
  FreeFinancialToolsSuite,
  type CalculatorToolKey,
} from '../../components/public/FreeFinancialToolsSuite.tsx';
import { useLanguage } from '../../context/LanguageContext.tsx';
import { useWorkspace } from '../../context/WorkspaceContext.tsx';

export type ResourcesTabKey = 'tools' | 'support' | 'education' | 'blueprint' | 'experts';

export const ResourcesHubPage: React.FC<{ defaultTab?: ResourcesTabKey }> = ({ defaultTab = 'tools' }) => {
  const { tr } = useLanguage();
  const { session, workspace } = useWorkspace();
  const [searchParams, setSearchParams] = useSearchParams();
  const paramTab = searchParams.get('tab') as ResourcesTabKey | null;
  const paramTool = searchParams.get('tool') as CalculatorToolKey | null;
  const validTools: CalculatorToolKey[] = ['loan', 'health', 'bfr', 'breakeven', 'investment', 'cashflow'];
  const initialTool: CalculatorToolKey = paramTool && validTools.includes(paramTool) ? paramTool : 'loan';

  const tabs: { key: ResourcesTabKey; label: string; icon: React.FC<{ className?: string }> }[] = [
    { key: 'tools', label: tr('Financial Calculators', 'Calculateurs financiers'), icon: Calculator },
    { key: 'support', label: tr('Business Support', 'Accompagnement'), icon: Compass },
    { key: 'education', label: tr('Financial Education', 'Éducation financière'), icon: GraduationCap },
    { key: 'blueprint', label: tr('Business Plan Guide', 'Guide Business Plan'), icon: BookOpen },
    { key: 'experts', label: tr('Expert Directory', 'Annuaire d’experts'), icon: Users },
  ];

  const [activeTab, setActiveTab] = useState<ResourcesTabKey>(
    paramTab && tabs.some((t) => t.key === paramTab) ? paramTab : defaultTab
  );

  useEffect(() => {
    if (paramTab && tabs.some((t) => t.key === paramTab)) {
      setActiveTab(paramTab);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [paramTab]);

  const handleSelectTab = (key: ResourcesTabKey) => {
    setActiveTab(key);
    setSearchParams({ tab: key });
  };

  const inner = (
    <div className="space-y-6">
      <div className="bg-[#10233F] text-white rounded-2xl p-6 sm:p-8 border border-[#142C4B]">
        <div className="text-xs font-semibold text-[#B89555] uppercase tracking-wider">
          {tr('Resources, Education & Free Financial Services', 'Ressources, éducation et outils gratuits')}
        </div>
        <h1 className="mt-2 font-display text-2xl sm:text-3xl font-bold tracking-tight">
          {tr(
            'Business Support, Financial Calculators & Advisory Resources',
            'Accompagnement d’entreprise, calculateurs financiers et ressources conseil'
          )}
        </h1>
        <p className="mt-2 text-sm text-slate-300 max-w-3xl leading-relaxed">
          {tr(
            'Practical resources for running and developing a business: free interactive financial calculators, structured business playbooks, plain-language finance guides, the 10-part Business Plan blueprint, and verified advisory specialists.',
            'Ressources pratiques pour piloter et développer votre activité : calculateurs financiers interactifs gratuits, guides opérationnels, éducation financière, trame de business plan en 10 parties et spécialistes qualifiés.'
          )}
        </p>
      </div>

      {/* Unified Horizontal Tab Bar */}
      <div className="border-b border-slate-200 flex overflow-x-auto gap-6 bg-white px-5 rounded-t-xl border-x border-t">
        {tabs.map((t) => {
          const Icon = t.icon;
          const active = activeTab === t.key;
          return (
            <button
              key={t.key}
              type="button"
              onClick={() => handleSelectTab(t.key)}
              className={`py-3.5 text-xs sm:text-sm font-medium whitespace-nowrap border-b-2 transition-colors inline-flex items-center gap-2 ${
                active
                  ? 'border-[#10233F] text-[#10233F] font-semibold'
                  : 'border-transparent text-slate-500 hover:text-[#10233F]'
              }`}
            >
              <Icon className="w-4 h-4 shrink-0" />
              <span>{t.label}</span>
            </button>
          );
        })}
      </div>

      <div>
        {activeTab === 'tools' && <FreeFinancialToolsSuite initialTool={initialTool} />}
        {activeTab === 'support' && <BusinessSupportCentre initialPillar="start" />}
        {activeTab === 'education' && <FinancialEducationReader />}
        {activeTab === 'blueprint' && <BusinessPlanningSuite />}
        {activeTab === 'experts' && <BusinessSupportCentre initialPillar="experts" />}
      </div>
    </div>
  );

  if (session && workspace) {
    return <PortalLayout portalType={resolvePortalType(workspace)}>{inner}</PortalLayout>;
  }

  return (
    <PublicLayout>
      <div className="max-w-[1280px] mx-auto px-4 sm:px-6 py-10">{inner}</div>
    </PublicLayout>
  );
};
