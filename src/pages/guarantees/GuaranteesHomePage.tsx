import React from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Briefcase,
  Calculator,
  Compass,
  FolderCheck,
  Globe,
  Layers,
  Shield,
  ShieldCheck,
} from 'lucide-react';
import { GuaranteesShell, GuaranteeDemoBadge } from '../../components/guarantees/GuaranteesShell.tsx';
import { useLanguage } from '../../context/LanguageContext.tsx';
import { useWorkspace } from '../../context/WorkspaceContext.tsx';
import { useGuaranteesCatalogue } from '../../hooks/useGuaranteesCatalogue.ts';

export const GuaranteesHomePage: React.FC = () => {
  const { tr } = useLanguage();
  const { workspace, session } = useWorkspace();
  const { catalogue, includeDemo, setIncludeDemo, compareIds } = useGuaranteesCatalogue();

  const countries = catalogue?.countries ?? [];
  const totalInstitutions = (catalogue?.institutions ?? []).filter((i) => !i.isDemo).length;
  const verifiedProgrammes = (catalogue?.programmes ?? []).filter((p) => !p.isDemo && p.isVerified).length;
  const catalogueProgrammes = (catalogue?.programmes ?? []).filter((p) => !p.isDemo).length;
  const demoProgrammes = (catalogue?.programmes ?? []).filter((p) => p.isDemo);
  const myAppsCount = (workspace?.guaranteeApplications ?? []).length;

  return (
    <GuaranteesShell
      title={tr('Guarantees, Trade Protection & Business Risk Coverage', 'Garanties, Protection commerciale & Couverture des risques')}
      subtitle={tr(
        'Explore public credit guarantees, export credit agencies, trade credit protection, and commercial business insurance across 12 priority jurisdictions—without fabricated eligibility promises.',
        'Explorez les garanties publiques de crédit, agences de crédit-export, assurance-crédit commerciale et assurances d’entreprise sur 12 pays prioritaires — sans promesse d’éligibilité fabriquée.'
      )}
      includeDemo={includeDemo}
      onToggleDemo={setIncludeDemo}
      compareCount={compareIds.length}
      actions={
        <Link
          to="/guarantees/finder"
          className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-[#102440] rounded-lg hover:bg-[#142C4B] whitespace-nowrap"
        >
          <Compass className="w-4 h-4" />
          <span>{tr('Run Guided Eligibility Check', 'Lancer la vérification d’éligibilité')}</span>
        </Link>
      }
    >
      {/* Honest Snapshot KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="text-xs text-slate-500">{tr('Covered jurisdictions', 'Juridictions couvertes')}</div>
          <div className="mt-2 font-mono text-2xl font-bold text-[#102440] tabular-nums">
            {countries.length || 12}
          </div>
          <div className="mt-1 text-xs text-slate-600">
            {tr('Includes Swiss cantons & Belgian regions', 'Inclut les cantons suisses & régions belges')}
          </div>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="text-xs text-slate-500">{tr('Named official institutions', 'Institutions officielles recensées')}</div>
          <div className="mt-2 font-mono text-2xl font-bold text-[#102440] tabular-nums">
            {totalInstitutions}
          </div>
          <div className="mt-1 text-xs text-slate-600">
            {tr('Official-domain public & export entities', 'Organismes publics et crédit-export officiels')}
          </div>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="text-xs text-slate-500">{tr('Verified active programmes', 'Programmes actifs vérifiés')}</div>
          <div className="mt-2 font-mono text-2xl font-bold text-[#102440] tabular-nums">
            {verifiedProgrammes}
          </div>
          <div className="mt-1 text-xs text-slate-600">
            {tr('Out of', 'Sur')} <span className="font-mono">{catalogueProgrammes}</span>{' '}
            {tr('catalogue entries requiring confirmation', 'entrées au catalogue à confirmer')}
          </div>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="text-xs text-slate-500">
            {session ? tr('My guarantee checklists', 'Mes dossiers de garantie') : tr('Comparison tray', 'Comparateur')}
          </div>
          <div className="mt-2 font-mono text-2xl font-bold text-[#102440] tabular-nums">
            {session ? myAppsCount : `${compareIds.length}/4`}
          </div>
          <div className="mt-1 text-xs text-slate-600">
            {session
              ? tr('Self-reported & consent-managed', 'Déclaratifs & soumis au consentement')
              : tr('Side-by-side programme comparison', 'Comparaison de programmes côte à côte')}
          </div>
        </div>
      </div>

      {/* Clear Instrument Distinction Cards */}
      <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
        <div>
          <h2 className="font-display text-lg font-semibold text-[#102440]">
            {tr('Three distinct protection pillars — never conflated', 'Trois piliers de protection distincts — jamais confondus')}
          </h2>
          <p className="mt-1 text-xs text-slate-600">
            {tr(
              'Loan guarantees back a bank facility; trade credit insurance protects B2B receivables against buyer default; business insurance covers operational liabilities and assets.',
              'Les garanties de prêt sécurisent un crédit bancaire ; l’assurance-crédit couvre les créances B2B contre l’impayé ; l’assurance entreprise couvre les responsabilités et actifs opérationnels.'
            )}
          </p>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="border border-slate-200 rounded-lg p-4 space-y-2">
            <div className="flex items-center gap-2 text-sm font-semibold text-[#102440]">
              <Shield className="w-4 h-4 text-[#A48449]" />
              <span>{tr('1. Loan & Credit Guarantees', '1. Garanties de prêt & de crédit')}</span>
            </div>
            <p className="text-xs text-slate-600 leading-relaxed">
              {tr(
                'Public guarantee cooperatives, development banks, or export agencies underwrite a share of lender principal or net loss. They reduce bank collateral gaps, but never grant automatic approval.',
                'Coopératives de cautionnement, banques publiques ou agences export garantissent une quote-part du principal ou de la perte nette. Elles comblent un manque de sûretés sans octroi automatique.'
              )}
            </p>
          </div>
          <div className="border border-slate-200 rounded-lg p-4 space-y-2">
            <div className="flex items-center gap-2 text-sm font-semibold text-[#102440]">
              <ShieldCheck className="w-4 h-4 text-[#A48449]" />
              <span>{tr('2. Trade Credit Insurance', '2. Assurance-crédit commerciale')}</span>
            </div>
            <p className="text-xs text-slate-600 leading-relaxed">
              {tr(
                'Covers unpaid B2B invoices (domestic or export) due to commercial insolvency or protracted default. Helps unlock factoring or export working capital lines.',
                'Couvre les factures B2B impayées (domestiques ou export) en cas d’insolvabilité ou de carence prolongée du client. Facilite l’affacturage et les lignes export.'
              )}
            </p>
          </div>
          <div className="border border-slate-200 rounded-lg p-4 space-y-2">
            <div className="flex items-center gap-2 text-sm font-semibold text-[#102440]">
              <Briefcase className="w-4 h-4 text-[#A48449]" />
              <span>{tr('3. Business & Operational Insurance', '3. Assurances professionnelles & opérationnelles')}</span>
            </div>
            <p className="text-xs text-slate-600 leading-relaxed">
              {tr(
                'Covers general liability, professional indemnity, machinery breakdown, cargo transit, cyber incidents, D&O, and business interruption—distinct from bank debt guarantees.',
                'Couvre responsabilité civile, RC professionnelle, bris de machine, transport de marchandises, cyber-risques, dirigeants et perte d’exploitation — distinct des garanties bancaires.'
              )}
            </p>
          </div>
        </div>
      </div>

      {/* Primary Workflows */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {[
          {
            to: '/guarantees/countries',
            title: tr('Country Guarantee Explorer', 'Explorateur pays des garanties'),
            desc: tr(
              'Browse the 12 supported jurisdictions, official guarantee entities, Swiss canton routing, and Belgian regional funds.',
              'Parcourez les 12 pays couverts, organismes officiels, routage cantonal suisse et fonds régionaux belges.'
            ),
            icon: Globe,
            cta: tr('Explore 12 countries', 'Explorer les 12 pays'),
          },
          {
            to: '/guarantees/finder',
            title: tr('16-Question Guided Eligibility Check', 'Vérification d’éligibilité (16 questions)'),
            desc: tr(
              'Rule-by-rule indicative check prefilled from your company profile and latest financial diagnostic.',
              'Analyse indicative règle par règle pré-remplie depuis votre profil entreprise et votre dernier diagnostic.'
            ),
            icon: Compass,
            cta: tr('Start Guided Check', 'Démarrer le test'),
          },
          {
            to: '/guarantees/calculator',
            title: tr('Principal & Loss Coverage Calculator', 'Calculateur de couverture principal & perte'),
            desc: tr(
              'Model principal-based guarantees (Mode A) or net-loss guarantees after asset recovery (Mode B) in your selected currency.',
              'Simulez une garantie sur principal (Mode A) ou sur perte nette après réalisation des sûretés (Mode B) dans votre devise.'
            ),
            icon: Calculator,
            cta: tr('Open Calculator', 'Ouvrir le calculateur'),
          },
          {
            to: '/guarantees/compare',
            title: tr('Side-by-Side Programme Compare', 'Comparateur de programmes'),
            desc: tr(
              'Compare up to 4 guarantee programmes across coverage basis, caps, terms, fees, and verification timestamps.',
              'Comparez jusqu’à 4 programmes sur l’assiette de couverture, les plafonds, durées, commissions et dates de vérification.'
            ),
            icon: Layers,
            cta: tr(`Compare (${compareIds.length}/4)`, `Comparer (${compareIds.length}/4)`),
          },
          {
            to: '/guarantees/trade-protection',
            title: tr('Trade Protection & Export Cover', 'Protection commerciale & Couverture export'),
            desc: tr(
              'Domestic vs export credit protection matcher, official ECA references, and 5-instrument comparison table.',
              'Comparateur couverture domestique vs export, agences crédit-export officielles et tableau comparatif en 5 instruments.'
            ),
            icon: ShieldCheck,
            cta: tr('Explore Trade Cover', 'Explorer la protection'),
          },
          {
            to: session ? '/guarantees/applications' : '/guarantees/insurance-directory',
            title: session
              ? tr('My Guarantee Checklists & Applications', 'Mes dossiers & checklists de garantie')
              : tr('Business Insurance Directory', 'Annuaire des assurances entreprise'),
            desc: session
              ? tr(
                  'Manage self-reported guarantee checklists, link Document Vault files without duplication, and control bank sharing consent.',
                  'Gérez vos dossiers déclaratifs, liez les pièces du Centre documentaire sans doublon et contrôlez le partage bancaire.'
                )
              : tr(
                  'Review the 7 core commercial business insurance categories separate from public credit guarantees.',
                  'Consultez les 7 grandes familles d’assurances commerciales distinctes des garanties publiques de crédit.'
                ),
            icon: session ? FolderCheck : Briefcase,
            cta: session ? tr('Open My Checklists', 'Ouvrir mes dossiers') : tr('View Directory', 'Voir l’annuaire'),
          },
        ].map((card) => {
          const Icon = card.icon;
          return (
            <Link
              key={card.to}
              to={card.to}
              className="group bg-white border border-slate-200 rounded-xl p-5 hover:border-[#102440] transition-colors flex flex-col justify-between gap-4"
            >
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <Icon className="w-5 h-5 text-[#102440]" />
                </div>
                <h3 className="font-display text-base font-semibold text-[#102440] group-hover:underline">
                  {card.title}
                </h3>
                <p className="text-xs text-slate-600 leading-relaxed">{card.desc}</p>
              </div>
              <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#102440]">
                <span>{card.cta}</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </div>
            </Link>
          );
        })}
      </div>

      {/* Isolated DEMO sample preview */}
      {includeDemo && demoProgrammes.length > 0 && (
        <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <GuaranteeDemoBadge />
              <h2 className="font-display text-base font-semibold text-[#102440]">
                {tr('Isolated DEMO Sample Programmes (for interactive testing)', 'Programmes démo isolés (pour tests interactifs)')}
              </h2>
            </div>
            <span className="text-xs text-slate-500">
              {tr('Excluded from verified catalogue counts · Removable by Catalogue Curator', 'Exclus des statistiques vérifiées · Modifiables par l’administrateur')}
            </span>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {demoProgrammes.map((prog) => (
              <Link
                key={prog.id}
                to={`/guarantees/programmes/${prog.id}`}
                className="border border-slate-200 rounded-lg p-4 hover:border-[#102440] transition-colors space-y-2"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-mono text-slate-500">{prog.countryCode}</span>
                  <GuaranteeDemoBadge />
                </div>
                <div className="text-sm font-semibold text-[#102440]">{prog.name}</div>
                <div className="text-xs text-slate-600 font-mono tabular-nums">
                  {prog.coveragePctMin !== null && prog.coveragePctMax !== null
                    ? `${prog.coveragePctMin === prog.coveragePctMax ? `${prog.coveragePctMax}%` : `${prog.coveragePctMin}–${prog.coveragePctMax}%`}`
                    : tr('Requires Confirmation', 'À confirmer')}{' '}
                  · {tr('Cap', 'Plafond')}{' '}
                  {prog.capAmount !== null && prog.currency
                    ? `${prog.currency} ${prog.capAmount.toLocaleString()}`
                    : tr('Requires Confirmation', 'À confirmer')}
                </div>
              </Link>
            ))}
          </div>
        </div>
      )}
    </GuaranteesShell>
  );
};
