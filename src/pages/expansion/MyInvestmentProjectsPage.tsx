import React, { useMemo, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import {
  Activity,
  ArrowRight,
  BookOpen,
  FileSpreadsheet,
  FileText,
  FolderKanban,
  Globe,
  Plus,
  Trash2,
} from 'lucide-react';
import { CurrencySelector } from '../../components/CurrencySelector.tsx';
import { CountryFlag } from '../../components/expansion/CountryFlag.tsx';
import {
  ExpansionShell,
  useExpansionCatalog,
} from '../../components/expansion/ExpansionShell.tsx';
import { useLanguage } from '../../context/LanguageContext.tsx';
import { useWorkspace } from '../../context/WorkspaceContext.tsx';
import { getFormationStepsForCountryAndStructure } from '../../data/expansionRulesTaxesAndDirectories.ts';
import type {
  DestinationCountryCode,
  ExpansionIndustryId,
  InvestmentObjectiveId,
  InvestmentProject,
} from '../../types/expansion.ts';
import { isValidCurrencyCode } from '../../utils/currencies.ts';
import { formatMoney } from '../../utils/localization.ts';

const PROJECT_STATUSES: InvestmentProject['status'][] = [
  'Researching destinations',
  'Comparing countries',
  'Reviewing regulations & formation',
  'Preparing company formation',
  'Preparing business plan & financing',
  'Ready for financing request',
];

const PROJECT_STATUS_LABELS_FR: Record<InvestmentProject['status'], string> = {
  'Researching destinations': 'Exploration des destinations',
  'Comparing countries': 'Comparaison des pays',
  'Reviewing regulations & formation': 'Analyse réglementaire & création',
  'Preparing company formation': 'Préparation de la création',
  'Preparing business plan & financing': 'Business plan & financement',
  'Ready for financing request': 'Prêt pour demande de financement',
};

export const MyInvestmentProjectsPage: React.FC = () => {
  const { lang, tr } = useLanguage();
  const { workspace, activeUser, apiRequest, toast } = useWorkspace();
  const { catalog } = useExpansionCatalog();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  const projects = workspace?.investmentProjects ?? [];
  const company = workspace?.companies?.[0];
  const highlightId = searchParams.get('highlight') || '';

  const [selectedId, setSelectedId] = useState<string>(highlightId || projects[0]?.id || '');
  const [creatingOpen, setCreatingOpen] = useState(false);

  // New project form state (no default CHF!)
  const [newTitle, setNewTitle] = useState('');
  const [newCountry, setNewCountry] = useState<DestinationCountryCode>('NL');
  const [newIndustry, setNewIndustry] = useState<ExpansionIndustryId>('healthcare');
  const [newObjective, setNewObjective] = useState<InvestmentObjectiveId>('manufacturing_facility');
  const [newCurrency, setNewCurrency] = useState('');
  const [newBudget, setNewBudget] = useState('');
  const [newNotes, setNewNotes] = useState('');
  const [saving, setSaving] = useState(false);

  const activeProject = useMemo(
    () => projects.find((p) => p.id === selectedId) || projects[0] || null,
    [projects, selectedId]
  );

  const translateProjectStatus = (status: InvestmentProject['status']) =>
    lang === 'fr' ? (PROJECT_STATUS_LABELS_FR[status] ?? status) : status;

  const handleCreateProject = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const countryObj = catalog.countries.find((c) => c.code === newCountry);
      const res = await apiRequest<{ project: InvestmentProject }>('/api/expansion/projects', {
        method: 'POST',
        body: JSON.stringify({
          companyId: company?.id,
          title: newTitle.trim() || undefined,
          destinationCountryCode: newCountry,
          industryId: newIndustry,
          objectiveId: newObjective,
          legalStructureId: countryObj?.legalStructures[0]?.id,
          currency: newCurrency,
          budgetAmount: isValidCurrencyCode(newCurrency) && newBudget.trim() !== '' ? Number(newBudget) : null,
          notes: newNotes,
          status: 'Researching destinations',
        }),
      });
      setSelectedId(res.project.id);
      setCreatingOpen(false);
      setNewTitle('');
      setNewBudget('');
      setNewNotes('');
      toast(tr('Investment project created.', 'Projet d’implantation créé.'), 'success');
    } finally {
      setSaving(false);
    }
  };

  const handleUpdateProjectStatus = async (project: InvestmentProject, status: InvestmentProject['status']) => {
    await apiRequest(`/api/expansion/projects/${project.id}`, {
      method: 'PUT',
      body: JSON.stringify({ status }),
    });
    toast(
      tr(
        `Project status updated to "${status}".`,
        `Statut du projet mis à jour : « ${translateProjectStatus(status)} ».`
      ),
      'success'
    );
  };

  const handleUpdateNotes = async (project: InvestmentProject, notes: string) => {
    await apiRequest(`/api/expansion/projects/${project.id}`, {
      method: 'PUT',
      body: JSON.stringify({ notes }),
    });
    toast(tr('Project notes saved.', 'Notes du projet enregistrées.'), 'success');
  };

  const handleDeleteProject = async (id: string) => {
    await apiRequest(`/api/expansion/projects/${id}`, { method: 'DELETE' });
    setSelectedId('');
    toast(tr('Investment project deleted.', 'Projet d’implantation supprimé.'), 'info');
  };

  return (
    <ExpansionShell
      title={tr('My Investment Projects', 'Mes projets d’implantation')}
      subtitle={tr(
        'Manage multiple international expansion projects per company — connecting country research, formation checklists, cost estimates, business plans, financial diagnostics, and financing requests.',
        'Pilotez plusieurs projets d’implantation internationale par entreprise — en reliant recherche pays, création d’entreprise, estimation des coûts, business plans, diagnostics et demandes de financement.'
      )}
      countryCode={activeProject?.destinationCountryCode}
      industryId={activeProject?.industryId}
      actions={
        <button
          type="button"
          onClick={() => setCreatingOpen((p) => !p)}
          className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#102440] rounded-lg hover:bg-[#142C4B]"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>{tr('New Investment Project', 'Nouveau projet d’implantation')}</span>
        </button>
      }
    >
      {/* Create Project Drawer */}
      {creatingOpen && (
        <form onSubmit={handleCreateProject} className="bg-white border border-slate-300 rounded-xl p-6 space-y-4 text-xs">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <h2 className="font-display text-base font-bold text-[#102440]">
              {tr('Create International Investment Project', 'Créer un projet d’implantation internationale')}
            </h2>
            <button type="button" onClick={() => setCreatingOpen(false)} className="text-slate-500 hover:text-[#102440]">
              {tr('Cancel', 'Annuler')}
            </button>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            <label className="space-y-1">
              <span className="font-semibold text-[#102440]">{tr('Project Title (Optional)', 'Intitulé du projet (optionnel)')}</span>
              <input
                type="text"
                value={newTitle}
                onChange={(e) => setNewTitle(e.target.value)}
                placeholder={tr('e.g., Netherlands — MedTech Facility', 'ex. Pays-Bas — Site MedTech')}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg"
              />
            </label>
            <label className="space-y-1">
              <span className="font-semibold text-[#102440]">{tr('Destination Country', 'Pays de destination')}</span>
              <select
                value={newCountry}
                onChange={(e) => setNewCountry(e.target.value as DestinationCountryCode)}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white"
              >
                {catalog.countries.map((c) => (
                  <option key={c.code} value={c.code}>{c.name} ({c.code})</option>
                ))}
              </select>
            </label>
            <label className="space-y-1">
              <span className="font-semibold text-[#102440]">{tr('Industry Sector', 'Secteur d’activité')}</span>
              <select
                value={newIndustry}
                onChange={(e) => setNewIndustry(e.target.value as ExpansionIndustryId)}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white"
              >
                {catalog.industries.map((i) => (
                  <option key={i.id} value={i.id}>{i.name}</option>
                ))}
              </select>
            </label>
            <label className="space-y-1">
              <span className="font-semibold text-[#102440]">{tr('Investment Objective', 'Objectif d’implantation')}</span>
              <select
                value={newObjective}
                onChange={(e) => setNewObjective(e.target.value as InvestmentObjectiveId)}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white"
              >
                {catalog.objectives.map((o) => (
                  <option key={o.id} value={o.id}>{o.label}</option>
                ))}
              </select>
            </label>
            <CurrencySelector
              id="new-project-currency"
              label={tr('Select your currency', 'Sélectionnez votre devise')}
              value={newCurrency}
              onChange={setNewCurrency}
            />
            <label className="space-y-1">
              <span className="font-semibold text-[#102440]">
                {tr('Investment Budget', 'Budget d’investissement')}{' '}
                {isValidCurrencyCode(newCurrency) ? `(${newCurrency})` : tr('(Select currency first)', '(Choisir une devise d’abord)')}
              </span>
              <input
                type="number"
                min={0}
                disabled={!isValidCurrencyCode(newCurrency)}
                value={newBudget}
                onChange={(e) => setNewBudget(e.target.value)}
                placeholder={isValidCurrencyCode(newCurrency) ? tr(`Amount in ${newCurrency}`, `Montant en ${newCurrency}`) : tr('Select currency first', 'Choisir une devise')}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg font-mono tabular-nums disabled:bg-slate-100"
              />
            </label>
            <label className="md:col-span-2 lg:col-span-3 space-y-1">
              <span className="font-semibold text-[#102440]">{tr('Project Scope & Notes', 'Périmètre & notes du projet')}</span>
              <textarea
                rows={2}
                value={newNotes}
                onChange={(e) => setNewNotes(e.target.value)}
                placeholder={tr('Key milestones, target city, or regulatory notes...', 'Jalons clés, ville cible ou notes réglementaires...')}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg"
              />
            </label>
          </div>
          <div className="flex justify-end">
            <button
              type="submit"
              disabled={saving}
              className="px-5 py-2 bg-[#102440] text-white font-semibold rounded-lg hover:bg-[#142C4B] disabled:opacity-60"
            >
              {saving ? tr('Creating...', 'Création...') : tr('Create Project', 'Créer le projet')}
            </button>
          </div>
        </form>
      )}

      {projects.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-xl p-10 text-center space-y-3">
          <FolderKanban className="w-9 h-9 text-slate-400 mx-auto" />
          <div className="font-display text-base font-semibold text-[#102440]">
            {tr('No Investment Projects Yet', 'Aucun projet d’implantation pour le moment')}
          </div>
          <p className="text-xs text-slate-600 max-w-md mx-auto">
            {tr(
              'Start with Find the Best Country or create a new project directly to track destination research, company formation steps, cost estimates, and financing preparation.',
              'Commencez par l’assistant Trouver le meilleur pays ou créez un projet manuellement pour suivre vos analyses, démarches, estimations de coûts et financements.'
            )}
          </p>
          <div className="flex justify-center gap-3 pt-2">
            <Link
              to="/expansion/find-country"
              className="px-4 py-2 text-xs font-semibold text-white bg-[#102440] rounded-lg"
            >
              {tr('Find the Best Country', 'Trouver le meilleur pays')}
            </Link>
            <button
              type="button"
              onClick={() => setCreatingOpen(true)}
              className="px-4 py-2 text-xs font-medium text-[#102440] border border-slate-300 rounded-lg"
            >
              {tr('Create Project Manually', 'Créer un projet manuellement')}
            </button>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* Left Project Selector List */}
          <div className="lg:col-span-4 space-y-2.5">
            {projects.map((p) => {
              const c = catalog.countries.find((ct) => ct.code === p.destinationCountryCode);
              const ind = catalog.industries.find((i) => i.id === p.industryId);
              const active = activeProject?.id === p.id;
              return (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => setSelectedId(p.id)}
                  className={`w-full text-left p-4 rounded-xl border transition-colors space-y-2 ${
                    active
                      ? 'bg-[#102440] text-white border-[#102440]'
                      : 'bg-white text-[#102440] border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <CountryFlag code={p.destinationCountryCode} className="w-5 h-3.5 rounded-sm border border-white/20 shrink-0" />
                      <span className="font-display text-sm font-bold truncate">{p.title}</span>
                    </div>
                  </div>
                  <div className={`text-[11px] ${active ? 'text-slate-300' : 'text-slate-500'}`}>
                    {c?.name} · {ind?.name}
                  </div>
                  <div className="flex items-center justify-between text-[11px] pt-1">
                    <span className={active ? 'text-[#C6A66A] font-medium' : 'text-[#A48449] font-medium'}>
                      {translateProjectStatus(p.status)}
                    </span>
                    {p.budgetAmount !== null && p.currency && (
                      <span className="font-mono tabular-nums font-semibold">
                        {formatMoney(p.budgetAmount, p.currency, activeUser?.preferredLocale)}
                      </span>
                    )}
                  </div>
                </button>
              );
            })}
          </div>

          {/* Right Active Project Workspace */}
          {activeProject && (
            <ProjectWorkspaceDetail
              project={activeProject}
              catalog={catalog}
              locale={activeUser?.preferredLocale}
              onUpdateStatus={handleUpdateProjectStatus}
              onSaveNotes={handleUpdateNotes}
              onDelete={handleDeleteProject}
              onNavigate={navigate}
            />
          )}
        </div>
      )}
    </ExpansionShell>
  );
};

const ProjectWorkspaceDetail: React.FC<{
  project: InvestmentProject;
  catalog: ReturnType<typeof useExpansionCatalog>['catalog'];
  locale?: string;
  onUpdateStatus: (p: InvestmentProject, status: InvestmentProject['status']) => Promise<void>;
  onSaveNotes: (p: InvestmentProject, notes: string) => Promise<void>;
  onDelete: (id: string) => Promise<void>;
  onNavigate: (to: string) => void;
}> = ({ project, catalog, locale, onUpdateStatus, onSaveNotes, onDelete, onNavigate }) => {
  const { lang, tr } = useLanguage();
  const [notesDraft, setNotesDraft] = useState(project.notes);

  React.useEffect(() => {
    setNotesDraft(project.notes);
  }, [project.id, project.notes]);

  const country = catalog.countries.find((c) => c.code === project.destinationCountryCode);
  const industry = catalog.industries.find((i) => i.id === project.industryId);
  const objective = catalog.objectives.find((o) => o.id === project.objectiveId);
  const formationSteps = getFormationStepsForCountryAndStructure(
    project.destinationCountryCode,
    project.legalStructureId
  );
  const formationPct =
    formationSteps.length > 0
      ? Math.round((project.completedFormationStepIds.length / formationSteps.length) * 100)
      : 0;

  const matchedIncentives = catalog.incentives.filter(
    (inc) =>
      inc.countryCode === project.destinationCountryCode &&
      (inc.eligibleIndustries === 'all' || inc.eligibleIndustries.includes(project.industryId))
  );
  const countryBanks = catalog.banks.filter((b) => b.countryCode === project.destinationCountryCode);
  const countryContacts = catalog.contacts.filter((c) => c.countryCode === project.destinationCountryCode);

  return (
    <div className="lg:col-span-8 space-y-5">
      {/* Header & Progress Tracker */}
      <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
          <div className="flex items-start gap-3">
            <CountryFlag code={project.destinationCountryCode} className="w-10 h-7 rounded border border-slate-200 mt-0.5" />
            <div>
              <h2 className="font-display text-lg font-bold text-[#102440]">{project.title}</h2>
              <div className="text-xs text-slate-600 mt-0.5">
                {country?.name} {project.destinationRegion ? `(${project.destinationRegion})` : ''} · {industry?.name} · {objective?.label}
              </div>
              {project.budgetAmount !== null && project.currency && (
                <div className="mt-1 font-mono tabular-nums text-xs font-semibold text-[#102440]">
                  {tr('Target Budget:', 'Budget cible :')} {formatMoney(project.budgetAmount, project.currency, locale)}
                </div>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2">
            <select
              aria-label={tr('Project status', 'Statut du projet')}
              value={project.status}
              onChange={(e) => onUpdateStatus(project, e.target.value as InvestmentProject['status'])}
              className="px-3 py-1.5 text-xs font-semibold border border-slate-300 rounded-lg bg-[#F6F8FB] text-[#102440]"
            >
              {PROJECT_STATUSES.map((s) => (
                <option key={s} value={s}>
                  {lang === 'fr' ? (PROJECT_STATUS_LABELS_FR[s] ?? s) : s}
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={() => onDelete(project.id)}
              className="p-2 text-slate-400 hover:text-red-700 rounded-lg border border-slate-200"
              aria-label={tr('Delete project', 'Supprimer le projet')}
            >
              <Trash2 className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Formation & Checklist Progress Bar */}
        <div className="p-4 rounded-xl bg-[#F6F8FB] border border-slate-200 space-y-2 text-xs">
          <div className="flex items-center justify-between">
            <span className="font-semibold text-[#102440]">{tr('Formation & Preparation Progress Tracker', 'Suivi des démarches & de la préparation')}</span>
            <span className="font-mono tabular-nums font-bold text-[#102440]">
              {project.completedFormationStepIds.length}/{formationSteps.length} {tr('formation steps', 'étapes')} ({formationPct}%) ·{' '}
              {project.checkedDocumentIds.length} {tr('docs checked', 'pièces cochées')}
            </span>
          </div>
          <div className="h-2 bg-slate-200 rounded-full overflow-hidden">
            <div className="h-full bg-[#102440] rounded-full transition-all" style={{ width: `${formationPct}%` }} />
          </div>
        </div>

        {/* Connected Existing Platform Workflows */}
        <div className="space-y-2">
          <div className="text-xs font-semibold text-[#102440]">
            {tr(
              'Connected Platform Execution Workflows (Reuse Existing Company Profile & Financial Data)',
              'Parcours connectés de la plateforme (réutilisation du profil et des données financières)'
            )}
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-2.5 text-xs">
            <button
              type="button"
              onClick={() => onNavigate(`/business/business-plan?projectId=${project.id}`)}
              className="p-3 rounded-lg border border-slate-200 hover:border-[#102440] hover:bg-slate-50 text-left space-y-1 transition-colors"
            >
              <div className="flex items-center justify-between font-semibold text-[#102440]">
                <span className="inline-flex items-center gap-1.5"><BookOpen className="w-3.5 h-3.5 text-[#A48449]" /> {tr('Business Plan', 'Business Plan')}</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </div>
              <div className="text-[11px] text-slate-500">{tr('Draft expansion forecasts', 'Élaborer les prévisions')}</div>
            </button>

            <button
              type="button"
              onClick={() => onNavigate('/business/diagnostic')}
              className="p-3 rounded-lg border border-slate-200 hover:border-[#102440] hover:bg-slate-50 text-left space-y-1 transition-colors"
            >
              <div className="flex items-center justify-between font-semibold text-[#102440]">
                <span className="inline-flex items-center gap-1.5"><Activity className="w-3.5 h-3.5 text-[#A48449]" /> {tr('Financial Diagnostic', 'Diagnostic financier')}</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </div>
              <div className="text-[11px] text-slate-500">{tr('Review group solvency', 'Évaluer la solvabilité')}</div>
            </button>

            <button
              type="button"
              onClick={() => onNavigate('/documents')}
              className="p-3 rounded-lg border border-slate-200 hover:border-[#102440] hover:bg-slate-50 text-left space-y-1 transition-colors"
            >
              <div className="flex items-center justify-between font-semibold text-[#102440]">
                <span className="inline-flex items-center gap-1.5"><FileSpreadsheet className="w-3.5 h-3.5 text-[#A48449]" /> {tr('Document Centre', 'Centre documentaire')}</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </div>
              <div className="text-[11px] text-slate-500">{tr('Upload legal & KYC files', 'Déposer pièces juridiques & KYC')}</div>
            </button>

            <button
              type="button"
              onClick={() => onNavigate(`/business/financing-requests?wizard=open&projectId=${project.id}`)}
              className="p-3 rounded-lg border border-[#102440] bg-[#102440] text-white text-left space-y-1 hover:bg-[#142C4B] transition-colors"
            >
              <div className="flex items-center justify-between font-semibold">
                <span className="inline-flex items-center gap-1.5"><FileText className="w-3.5 h-3.5 text-[#C6A66A]" /> {tr('Request Financing', 'Demander un financement')}</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </div>
              <div className="text-[11px] text-slate-300">{tr('Open Financing Marketplace', 'Ouvrir la place de marché')}</div>
            </button>
          </div>
        </div>
      </div>

      {/* Research, Comparisons, Cost Snapshot, Incentives, Banks & Contacts */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
        <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="font-display text-sm font-bold text-[#102440]">{tr('Destination Guide & Comparisons', 'Guide pays & Comparatifs')}</h3>
            <Link
              to={`/expansion/guides?country=${project.destinationCountryCode}&industry=${project.industryId}`}
              className="font-semibold text-[#102440] hover:underline inline-flex items-center gap-1"
            >
              <Globe className="w-3.5 h-3.5" /> {tr('Open Guide', 'Ouvrir le guide')}
            </Link>
          </div>
          <div>
            <strong className="text-[#102440]">{tr('Compared markets:', 'Marchés comparés :')}</strong> {project.comparedCountries.join(', ')}
          </div>
          {project.savedComparisonNote && (
            <p className="text-slate-600 bg-[#F6F8FB] p-2.5 rounded border border-slate-200">{project.savedComparisonNote}</p>
          )}
          <div className="flex flex-wrap gap-2 pt-1">
            <Link
              to={`/expansion/formation?country=${project.destinationCountryCode}&industry=${project.industryId}`}
              className="px-3 py-1.5 border border-slate-300 rounded-lg font-medium text-[#102440] hover:bg-slate-50"
            >
              {tr('Formation Steps', 'Étapes de création')}
            </Link>
            <Link
              to={`/expansion/laws?country=${project.destinationCountryCode}&industry=${project.industryId}`}
              className="px-3 py-1.5 border border-slate-300 rounded-lg font-medium text-[#102440] hover:bg-slate-50"
            >
              {tr('Laws & Documents', 'Lois & Documents')}
            </Link>
            <Link
              to={`/expansion/tax-incentives?country=${project.destinationCountryCode}&industry=${project.industryId}`}
              className="px-3 py-1.5 border border-slate-300 rounded-lg font-medium text-[#102440] hover:bg-slate-50"
            >
              {tr('Taxes & Costs', 'Fiscalité & Coûts')}
            </Link>
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-3">
          <h3 className="font-display text-sm font-bold text-[#102440]">{tr('Saved Cost Snapshot & Incentives', 'Estimation des coûts & Aides')}</h3>
          {project.costEstimateSnapshot ? (
            <div className="p-3 rounded-lg bg-[#F6F8FB] border border-slate-200 space-y-1 font-mono tabular-nums">
              <div className="font-sans text-[11px] text-slate-500">{tr('Latest Saved Establishment Cost Estimate', 'Dernière estimation des coûts d’implantation')}</div>
              <div className="text-base font-bold text-[#102440]">
                {formatMoney(project.costEstimateSnapshot.estimatedTotalEstablishmentNeed, project.costEstimateSnapshot.currency, locale)}
              </div>
              <div className="font-sans text-[11px] text-slate-600">
                {tr('Includes', 'Inclut')}{' '}
                {formatMoney(project.costEstimateSnapshot.officialRegistryFeesTotal, project.costEstimateSnapshot.currency, locale)}{' '}
                {tr('statutory fees ref', 'frais légaux')} + {project.costEstimateSnapshot.employeeCount} {tr('FTEs', 'ETP')}
              </div>
            </div>
          ) : (
            <p className="text-slate-500">
              {tr('No cost estimate snapshot saved yet. Run the', 'Aucune estimation enregistrée. Lancez le')}{' '}
              <Link to={`/expansion/tax-incentives?country=${project.destinationCountryCode}&industry=${project.industryId}`} className="text-[#102440] font-semibold underline">
                {tr('Investment Cost Estimator', 'Simulateur de coûts d’implantation')}
              </Link>{' '}
              {tr('and click “Save Estimate to Project”.', 'et cliquez sur « Enregistrer dans le projet ».')}
            </p>
          )}
          <div>
            <div className="font-semibold text-[#102440] mb-1">
              {tr(`Candidate Programmes (${matchedIncentives.length})`, `Programmes identifiés (${matchedIncentives.length})`)}
            </div>
            <ul className="space-y-1 text-slate-600">
              {matchedIncentives.slice(0, 3).map((inc) => (
                <li key={inc.id}>• {inc.programmeName}</li>
              ))}
            </ul>
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-2">
          <div className="flex items-center justify-between">
            <h3 className="font-display text-sm font-bold text-[#102440]">
              {tr(`Relevant Country Banks (${countryBanks.length})`, `Banques dans le pays (${countryBanks.length})`)}
            </h3>
            <Link to={`/expansion/banks?country=${project.destinationCountryCode}`} className="text-[#102440] font-semibold hover:underline">
              {tr('Directory →', 'Annuaire →')}
            </Link>
          </div>
          <ul className="space-y-1 text-slate-600">
            {countryBanks.slice(0, 4).map((b) => (
              <li key={b.id}>• <strong className="text-[#102440]">{b.institutionName}</strong> ({b.regulatorName})</li>
            ))}
          </ul>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-2">
          <div className="flex items-center justify-between">
            <h3 className="font-display text-sm font-bold text-[#102440]">
              {tr(`Support Agencies (${countryContacts.length})`, `Agences d’appui (${countryContacts.length})`)}
            </h3>
            <Link to={`/expansion/contacts?country=${project.destinationCountryCode}`} className="text-[#102440] font-semibold hover:underline">
              {tr('Contacts →', 'Contacts →')}
            </Link>
          </div>
          <ul className="space-y-1 text-slate-600">
            {countryContacts.map((c) => (
              <li key={c.id}>• <strong className="text-[#102440]">{c.name}</strong> ({c.organizationType})</li>
            ))}
          </ul>
        </div>
      </div>

      {/* Editable Notes */}
      <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-3 text-xs">
        <label className="block font-semibold text-[#102440]">{tr('Project Research & Execution Notes', 'Notes de recherche & d’exécution')}</label>
        <textarea
          rows={3}
          value={notesDraft}
          onChange={(e) => setNotesDraft(e.target.value)}
          className="w-full px-3 py-2 border border-slate-300 rounded-lg text-slate-700"
        />
        <div className="flex justify-end">
          <button
            type="button"
            onClick={() => onSaveNotes(project, notesDraft)}
            className="px-4 py-1.5 bg-[#102440] text-white font-semibold rounded-lg hover:bg-[#142C4B]"
          >
            {tr('Save Notes', 'Enregistrer les notes')}
          </button>
        </div>
      </div>
    </div>
  );
};
