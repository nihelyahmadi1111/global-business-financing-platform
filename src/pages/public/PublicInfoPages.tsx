import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { PublicLayout } from '../../components/LayoutShell.tsx';
import { useLanguage } from '../../context/LanguageContext.tsx';
import { useWorkspace } from '../../context/WorkspaceContext.tsx';

export const HowItWorksPage: React.FC = () => {
  const { tr } = useLanguage();
  const tracks = [
    {
      title: tr('01. For Businesses', '01. Pour les entreprises'),
      steps: [
        tr('Register business account & configure country/currency', 'Créez un compte entreprise et configurez votre pays et devise'),
        tr('Complete legal entity & verification checklist (demo)', 'Complétez l’identification légale et la liste de vérification (démo)'),
        tr('Build multi-step financing request with Sources & Uses', 'Structurez votre demande de financement avec emplois et ressources'),
        tr('Upload financial statements & supporting documents', 'Importez vos états financiers et pièces justificatives'),
        tr('Select targeted institutions or marketplace visibility', 'Choisissez les établissements ciblés ou la visibilité place de marché'),
        tr('Approve/revoke access requests & track offers', 'Approuvez ou révoquez les demandes d’accès et suivez les offres'),
      ],
      to: '/auth/sign-up?type=business',
      cta: tr('Onboard as business', 'Créer un compte entreprise'),
    },
    {
      title: tr('02. For Banks & Lenders', '02. Pour les banques et prêteurs'),
      steps: [
        tr('Register lending organization & credit mandate', 'Enregistrez votre établissement et votre mandat d’intervention'),
        tr('Screen anonymized marketplace teasers', 'Consultez des fiches anonymisées conformes à vos critères'),
        tr('Request access to confidential borrower packages', 'Demandez l’accès aux dossiers confidentiels avec consentement'),
        tr('Validate extracted document items with lineage', 'Validez les postes financiers extraits avec traçabilité source'),
        tr('Run deterministic ratios, simulations & heuristic risk', 'Analysez les ratios déterministes, simulations et indicateurs de risque'),
        tr('Submit committee recommendation & monitor loan portfolio', 'Enregistrez les recommandations comité et suivez votre portefeuille'),
      ],
      to: '/auth/sign-up?type=lender',
      cta: tr('Onboard as lender', 'Inscrire un prêteur'),
    },
    {
      title: tr('03. For Investors', '03. Pour les investisseurs'),
      steps: [
        tr('Set investor profile, instrument types & return horizon', 'Définissez votre profil, vos instruments et votre horizon de placement'),
        tr('Discover equity, revenue-based, and private credit deals', 'Explorez des opérations en capital, financement sur revenus et dette privée'),
        tr('Request due diligence data room access', 'Demandez l’accès à la salle de données de due diligence'),
        tr('Complete structured diligence checklist & notes', 'Complétez votre grille d’analyse et vos notes internes'),
        tr('Record non-binding interest separately from commitments', 'Distinguez les marques d’intérêt indicatives des engagements'),
        tr('Track demo investment commitments & alerts', 'Suivez vos engagements de démonstration et alertes'),
      ],
      to: '/auth/sign-up?type=investor',
      cta: tr('Onboard as investor', 'Créer un compte investisseur'),
    },
  ];

  return (
    <PublicLayout>
      <div className="max-w-[1100px] mx-auto px-6 py-14 space-y-12">
        <div>
          <div className="text-xs font-medium text-[#9C7A3E]">{tr('Platform Process', 'Fonctionnement de la plateforme')}</div>
          <h1 className="mt-2 font-display text-3xl sm:text-4xl font-bold text-[#10233F]">
            {tr(
              'How the financing & underwriting workflow operates',
              'Comment fonctionne le parcours de financement et d’analyse'
            )}
          </h1>
          <p className="mt-3 text-slate-600 max-w-2xl leading-relaxed">
            {tr(
              'Each participant type follows a structured, consent-governed workflow. Businesses retain control over disclosure, while lenders and investors receive standardized data packages for independent assessment.',
              'Chaque participant suit un parcours structuré et régi par le consentement. Les entreprises gardent la maîtrise de leurs données, tandis que prêteurs et investisseurs reçoivent des éléments normalisés pour leur analyse indépendante.'
            )}
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {tracks.map((track) => (
            <div key={track.title} className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col justify-between">
              <div>
                <h2 className="font-display text-lg font-semibold text-[#10233F]">{track.title}</h2>
                <ol className="mt-4 space-y-2.5 text-sm text-slate-600 list-decimal list-inside">
                  {track.steps.map((s) => (
                    <li key={s} className="leading-snug">{s}</li>
                  ))}
                </ol>
              </div>
              <Link
                to={track.to}
                className="mt-6 inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium text-white bg-[#10233F] rounded-lg hover:bg-[#183256]"
              >
                <span>{track.cta}</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          ))}
        </div>
      </div>
    </PublicLayout>
  );
};

export const AudienceInfoPage: React.FC<{ audience: 'businesses' | 'lenders' | 'investors' }> = ({ audience }) => {
  const { tr } = useLanguage();
  const content = {
    businesses: {
      kicker: tr('For Businesses & Companies', 'Pour les entreprises et dirigeants'),
      title: tr(
        'Present clear, lender-ready financing requests globally',
        'Présentez des demandes de financement claires à l’international'
      ),
      summary: tr(
        'Organize company registration details, historical financials, project Sources & Uses, and supporting documents in one place—while keeping full authority over who sees confidential records.',
        'Rassemblez vos données d’entreprise, états financiers, emplois et ressources et justificatifs en un seul endroit, tout en gardant un contrôle total sur les droits d’accès.'
      ),
      points: [
        tr(
          'Configurable jurisdiction, currency (ISO 4217), and generic registration/tax identifier templates.',
          'Juridiction, devise (ISO 4217) et formats d’immatriculation adaptés à chaque pays.'
        ),
        tr(
          '8-step Financing Request Wizard supporting working capital loans, credit lines, equipment finance, invoice finance, and equity.',
          'Parcours en 8 étapes pour crédits de trésorerie, lignes de crédit, équipement, affacturage et fonds propres.'
        ),
        tr(
          'Consent ledger showing pending access requests, active grants, purpose, expiry dates, and instant revoke controls.',
          'Registre de consentement détaillant demandes en attente, accès actifs, motifs, échéances et révocation immédiate.'
        ),
        tr(
          'Direct secure messaging and document-request tracking with reviewing institutions.',
          'Messagerie sécurisée et suivi direct des pièces demandées avec les établissements.'
        ),
      ],
      primaryTo: '/auth/sign-up?type=business',
      primaryLabel: tr('Create business account', 'Créer un compte entreprise'),
      demoTo: '/business/dashboard',
    },
    lenders: {
      kicker: tr('For Banks, Guarantee Funds & Financial Institutions', 'Pour les banques, fonds de garantie et institutions'),
      title: tr(
        'Structured underwriting, collateral review, and capital deployment in one institutional portal',
        'Instruction de crédit, analyse des sûretés et déploiement de capitaux dans un portail institutionnel unique'
      ),
      summary: tr(
        'Unifying commercial and development banks, credit guarantee agencies, leasing/factoring houses, and private capital partners through consent-gated borrower dossiers, per-bank review isolation, and configurable credit rules.',
        'Réunissez banques commerciales, agences de garantie, sociétés de crédit-bail/affacturage et partenaires financiers autour de dossiers autorisés par consentement, avec cloisonnement strict par établissement.'
      ),
      points: [
        tr(
          'Strict per-bank review isolation: each institution maintains confidential underwriting statuses, officer assignments, collateral assessments, document requests, and committee decisions independently.',
          'Cloisonnement strict par banque : statuts d’instruction, analystes assignés, sûretés, demandes de pièces et décisions de comité restent strictement privés.'
        ),
        tr(
          'Dynamic institution document requirements and server-side Document Intelligence extraction with mandatory analyst review and override audit trails.',
          'Exigences documentaires configurables et extraction assistée avec revue analytique obligatoire et piste d’audit.'
        ),
        tr(
          'Deterministic DSCR (strict CFADS numerator), Current Ratio, Debt/Equity, Sources & Uses reconciliation, and Base/Downside/Rate-shock stress simulations.',
          'Calculs déterministes (DSCR sur CFADS, liquidité, levier, équilibre emplois/ressources) et tests de résistance.'
        ),
        tr(
          'Guarantee pipeline & co-financing support alongside equity, revenue-based, and private credit marketplace screening.',
          'Suivi du pipeline de garanties et cofinancements aux côtés de la sélection d’opérations de place de marché.'
        ),
      ],
      primaryTo: '/auth/sign-up?type=lender',
      primaryLabel: tr('Onboard Financial Institution', 'Inscrire un établissement'),
      demoTo: '/lender/dashboard',
    },
    investors: {
      kicker: tr('For Investors & Capital Partners', 'Pour les investisseurs et partenaires en capital'),
      title: tr(
        'Discover eligible opportunities across debt, equity, and revenue-based instruments',
        'Identifiez des opportunités éligibles en dette, capital et financement sur revenus'
      ),
      summary: tr(
        'Screen anonymized marketplace teasers aligned with your mandate, request due diligence access, and cleanly separate non-binding interest from executed commitments.',
        'Consultez des fiches anonymisées conformes à votre mandat, demandez l’accès de due diligence et distinguez clairement marques d’intérêt et engagements.'
      ),
      points: [
        tr(
          'Strict visual and structural distinction between Equity, Revenue-Based Financing, Convertible, and Debt notes.',
          'Distinction claire entre actions, financement sur revenus, obligations convertibles et dette.'
        ),
        tr(
          'Mandate configuration across regions, sectors, ticket ranges, accepted currencies, and investment horizon.',
          'Paramétrage du mandat par régions, secteurs, tickets, devises acceptées et horizon.'
        ),
        tr(
          'Interactive due diligence checklists, private analyst notes, and consent-gated financial inspection.',
          'Grilles de due diligence, notes internes confidentielles et consultation financière sur consentement.'
        ),
        tr(
          'Currency-separated portfolio and commitment tracking explicitly marked as demo records.',
          'Suivi de portefeuille séparé par devise avec mention explicite des données de démonstration.'
        ),
      ],
      primaryTo: '/auth/sign-up?type=investor',
      primaryLabel: tr('Create investor account', 'Créer un compte investisseur'),
      demoTo: '/investor/dashboard',
    },
  }[audience];

  return (
    <PublicLayout>
      <div className="max-w-[1000px] mx-auto px-6 py-14">
        <div className="text-xs font-medium text-[#9C7A3E]">{content.kicker}</div>
        <h1 className="mt-2 font-display text-3xl sm:text-4xl font-bold text-[#10233F] [text-wrap:balance]">
          {content.title}
        </h1>
        <p className="mt-4 text-base text-slate-600 leading-relaxed max-w-2xl">{content.summary}</p>

        <div className="mt-10 bg-white border border-slate-200 rounded-xl p-8 space-y-4">
          <h2 className="font-display text-lg font-semibold text-[#10233F]">
            {tr('Key workspace capabilities', 'Capacités clés de l’espace')}
          </h2>
          <ul className="space-y-3 text-sm text-slate-700">
            {content.points.map((pt) => (
              <li key={pt} className="pb-3 border-b border-slate-100 last:border-b-0 last:pb-0">
                {pt}
              </li>
            ))}
          </ul>
          <div className="pt-4 flex flex-wrap items-center gap-4">
            <Link
              to={content.primaryTo}
              className="px-5 py-2.5 text-sm font-medium text-white bg-[#10233F] rounded-lg hover:bg-[#183256]"
            >
              {content.primaryLabel}
            </Link>
            {audience === 'lenders' && (
              <Link
                to="/auth/sign-up?type=investor"
                className="px-5 py-2.5 text-sm font-medium text-[#10233F] bg-[#F6F8FB] border border-slate-300 rounded-lg hover:bg-slate-100"
              >
                {tr('Onboard Capital / Equity Partner', 'Inscrire un partenaire en capital')}
              </Link>
            )}
            <Link
              to={content.demoTo}
              className="px-5 py-2.5 text-sm font-medium text-[#10233F] border border-slate-300 rounded-lg hover:bg-slate-50"
            >
              {tr('Open demo workspace', 'Ouvrir l’espace démo')}
            </Link>
          </div>
        </div>
      </div>
    </PublicLayout>
  );
};

export const SecurityPage: React.FC = () => {
  const { tr } = useLanguage();
  const cards = [
    {
      title: tr('Organization-Level Isolation', 'Cloisonnement par organisation'),
      body: tr(
        'Server endpoints scope responses by active organization ID. Businesses cannot read another company’s applications, and lenders or investors only receive anonymized teaser fields until an active AccessGrant exists.',
        'Les points d’accès serveur filtrent chaque réponse par identifiant d’organisation actif. Une entreprise ne peut pas consulter les demandes d’une autre, et les institutions ne voient que des fiches anonymisées tant qu’un consentement actif n’a pas été accordé.'
      ),
    },
    {
      title: tr('Purpose-Bound Access & Revocation', 'Accès finalisé et révocation'),
      body: tr(
        'Access requests specify requested data categories and evaluation purpose. Businesses can approve, limit, reject, or revoke grants at any time, recording a consent timestamp.',
        'Chaque demande précise les catégories de documents demandées et la finalité de l’étude. L’entreprise peut approuver, restreindre, refuser ou révoquer l’accès à tout moment avec horodatage.'
      ),
    },
    {
      title: tr('Server-Side AI Processing', 'Traitement IA côté serveur'),
      body: tr(
        'Document Intelligence extraction executes strictly on the Node.js server using environment secrets. Extracted financial fields always require human analyst validation and are never auto-approved.',
        'L’extraction documentaire s’exécute exclusivement sur le serveur Node.js via des variables d’environnement protégées. Les postes financiers extraits exigent toujours une validation humaine.'
      ),
    },
    {
      title: tr('Production Hardening Requirements', 'Exigences de mise en production'),
      body: tr(
        'Before production launch in any market, deployments require formal security review, penetration testing, jurisdiction-specific legal/compliance validation, data residency configuration, retention policies, and independent credit model validation.',
        'Avant tout déploiement commercial, l’environnement requiert audit de sécurité, tests d’intrusion, conformité réglementaire locale, résidence des données, règles de conservation et validation indépendante des modèles.'
      ),
    },
  ];

  return (
    <PublicLayout>
      <div className="max-w-[1000px] mx-auto px-6 py-14 space-y-8">
        <div>
          <div className="text-xs font-medium text-[#9C7A3E]">
            {tr('Security, Privacy & Governance', 'Sécurité, confidentialité et gouvernance')}
          </div>
          <h1 className="mt-2 font-display text-3xl font-bold text-[#10233F]">
            {tr(
              'Consent-driven data separation and prototype boundaries',
              'Séparation des données par consentement et périmètre prototype'
            )}
          </h1>
          <p className="mt-3 text-slate-600 leading-relaxed">
            {tr(
              'This application demonstrates architectural patterns for controlled business-to-lender and business-to-investor data sharing. Please do not upload real sensitive personal or financial records in this prototype.',
              'Cette application illustre une architecture de partage contrôlé entre entreprises, prêteurs et investisseurs. Veuillez ne pas importer de données personnelles ou financières réelles sensibles dans cet environnement.'
            )}
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {cards.map((card) => (
            <div key={card.title} className="bg-white border border-slate-200 rounded-xl p-6">
              <h2 className="font-display text-base font-semibold text-[#10233F]">{card.title}</h2>
              <p className="mt-2 text-sm text-slate-600 leading-relaxed">{card.body}</p>
            </div>
          ))}
        </div>
      </div>
    </PublicLayout>
  );
};

export const FaqPage: React.FC = () => {
  const { tr } = useLanguage();
  const items: [string, string][] = [
    [
      tr(
        'Is this connected to real banks, credit bureaus, or live FX markets?',
        'La plateforme est-elle connectée à de vraies banques ou marchés des changes ?'
      ),
      tr(
        'No. All organizations, loans, investments, credit metrics, and FX rates are fictional demo records for workflow evaluation.',
        'Non. Les organisations, prêts, investissements, indicateurs et cours présentés dans l’espace de démonstration sont fictifs pour l’évaluation fonctionnelle.'
      ),
    ],
    [
      tr('How are currencies handled?', 'Comment les devises sont-elles gérées ?'),
      tr(
        'Every monetary record stores an explicit ISO 4217 currency code alongside its numeric value. Cross-currency totals are never silently summed without an explicitly disclosed illustrative conversion method.',
        'Chaque montant stocke un code devise ISO 4217 explicite. Les montants en devises différentes ne sont jamais additionnés sans mention claire.'
      ),
    ],
    [
      tr(
        'Are credit risk scores produced by a trained ML model?',
        'Les scores de risque sont-ils produits par un modèle d’apprentissage automatique ?'
      ),
      tr(
        'No. The Risk workspace uses a transparent, deterministic rule-based Demo Heuristic Score and displays explicit placeholders showing that no trained ML model or validated PD is present.',
        'Non. L’espace Risque utilise un score heuristique déterministe de démonstration basé sur des règles transparentes, sans modèle entraîné ni probabilité de défaut réglementaire.'
      ),
    ],
    [
      tr(
        'Can a frontend role switcher secure a real application?',
        'Un sélecteur de rôle côté navigateur suffit-il à sécuriser une application réelle ?'
      ),
      tr(
        'No. The demo switcher is a prototype testing aid only. Production authorization must be enforced on the server against verified identity tokens and organization memberships.',
        'Non. Le sélecteur de démonstration sert uniquement aux tests. En production, les droits sont contrôlés côté serveur via des jetons d’identité vérifiés.'
      ),
    ],
  ];

  return (
    <PublicLayout>
      <div className="max-w-[900px] mx-auto px-6 py-14 space-y-6">
        <h1 className="font-display text-3xl font-bold text-[#10233F]">
          {tr('Frequently Asked Questions', 'Foire aux questions')}
        </h1>
        <div className="space-y-4">
          {items.map(([q, a]) => (
            <div key={q} className="bg-white border border-slate-200 rounded-xl p-6">
              <h2 className="font-display text-base font-semibold text-[#10233F]">{q}</h2>
              <p className="mt-2 text-sm text-slate-600 leading-relaxed">{a}</p>
            </div>
          ))}
        </div>
      </div>
    </PublicLayout>
  );
};

export const AboutPage: React.FC = () => {
  const { tr } = useLanguage();
  const pillars = [
    {
      title: tr('Consent-First Disclosure', 'Partage soumis au consentement'),
      body: tr(
        'Companies retain full ownership of confidential data rooms. External institutions only see anonymized summaries until an explicit access grant is approved.',
        'L’entreprise conserve la maîtrise de ses documents confidentiels. Les institutions externes ne consultent que des résumés anonymisés jusqu’à validation explicite.'
      ),
    },
    {
      title: tr('Multi-Currency Integrity', 'Intégrité multidevise'),
      body: tr(
        'Every facility, cash flow statement, and commitment tracks an explicit ISO 4217 currency code. Distinct currencies are never silently combined.',
        'Chaque ligne de crédit, flux de trésorerie et engagement porte un code devise ISO 4217 explicite sans agrégation implicite.'
      ),
    },
    {
      title: tr('Human Governance', 'Gouvernance humaine'),
      body: tr(
        'AI-assisted document parsing extracts candidate line items with source lineage, requiring analyst review before underwriting or committee decisions.',
        'L’analyse assistée extrait les postes financiers avec leur source documentaire tout en maintenant une revue humaine obligatoire.'
      ),
    },
  ];

  return (
    <PublicLayout>
      <div className="max-w-[1000px] mx-auto px-6 py-14 space-y-8">
        <div>
          <div className="text-xs font-medium text-[#9C7A3E]">{tr('About the Platform', 'À propos de la plateforme')}</div>
          <h1 className="mt-2 font-display text-3xl sm:text-4xl font-bold text-[#10233F]">
            {tr(
              'An international ecosystem connecting SMEs, institutions, and advisors',
              'Un écosystème international reliant PME, institutions et conseils'
            )}
          </h1>
          <p className="mt-3 text-slate-600 leading-relaxed max-w-2xl">
            {tr(
              'This digital environment connects businesses seeking financing, insurance, guarantees, partnerships, and expansion guidance with banks, insurers, and capital partners through consent-driven disclosure and deterministic financial analysis.',
              'Cet environnement met en relation les entreprises en recherche de financement, d’assurance, de garanties, de partenaires ou d’implantation internationale avec des banques, assureurs et investisseurs via un partage maîtrisé.'
            )}
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {pillars.map((item) => (
            <div key={item.title} className="bg-white border border-slate-200 rounded-xl p-6">
              <h2 className="font-display text-base font-semibold text-[#10233F]">{item.title}</h2>
              <p className="mt-2 text-sm text-slate-600 leading-relaxed">{item.body}</p>
            </div>
          ))}
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-6 flex flex-wrap items-center justify-between gap-4">
          <div className="text-sm text-slate-600">
            {tr(
              'Evaluation environment using demonstration entities and illustrative workflows. No claim of live regulatory licensing across jurisdictions.',
              'Environnement d’évaluation présentant des entités de démonstration et parcours illustratifs, sans statut d’établissement réglementé.'
            )}
          </div>
          <div className="flex items-center gap-3">
            <Link to="/contact" className="px-4 py-2 text-xs font-medium text-[#10233F] border border-slate-300 rounded-lg hover:bg-slate-50">
              {tr('Contact support', 'Contacter le support')}
            </Link>
            <Link to="/auth/sign-up?type=business" className="px-4 py-2 text-xs font-medium text-white bg-[#10233F] rounded-lg hover:bg-[#183256]">
              {tr('Get started', 'Commencer')}
            </Link>
          </div>
        </div>
      </div>
    </PublicLayout>
  );
};

export const DemoLegalOrContactPage: React.FC<{ page: 'privacy' | 'terms' | 'risk-disclaimer' | 'cookies' | 'contact' }> = ({ page }) => {
  const { tr, lang } = useLanguage();
  const { apiRequest, toast } = useWorkspace();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [organization, setOrganization] = useState('');
  const [subject, setSubject] = useState(
    lang === 'fr' ? 'Demande d’information plateforme' : 'Platform workflow inquiry'
  );
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submittedId, setSubmittedId] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !email.includes('@') || !message.trim()) {
      toast(
        tr(
          'Please provide your name, a valid email address, and a message.',
          'Veuillez indiquer votre nom, une adresse e-mail valide et votre message.'
        ),
        'error'
      );
      return;
    }
    setSubmitting(true);
    try {
      const res = await apiRequest<{ inquiry: { id: string } }>('/api/public/contact', {
        method: 'POST',
        body: JSON.stringify({
          name: name.trim(),
          email: email.trim(),
          organization: organization.trim() || undefined,
          subject: subject.trim() || (lang === 'fr' ? 'Demande générale' : 'General inquiry'),
          message: message.trim(),
        }),
      });
      setSubmittedId(res.inquiry.id);
      toast(
        tr('Inquiry recorded in backend support queue.', 'Demande enregistrée dans la file de support.'),
        'success'
      );
    } catch {
      // toast handled by apiRequest
    } finally {
      setSubmitting(false);
    }
  };

  const title =
    page === 'privacy'
      ? tr('Privacy Policy', 'Politique de confidentialité')
      : page === 'terms'
      ? tr('Terms of Service', 'Conditions d’utilisation')
      : page === 'cookies'
      ? tr('Cookie & Measurement Policy', 'Politique de cookies et de mesure')
      : page === 'risk-disclaimer'
      ? tr('Credit & Investment Risk Disclaimer', 'Avertissement sur les risques financiers')
      : tr('Contact & Institutional Support', 'Contact et support institutionnel');

  return (
    <PublicLayout>
      <div className="max-w-[820px] mx-auto px-6 py-14">
        <div className="text-xs font-medium text-[#9C7A3E]">
          {page === 'contact'
            ? tr('Institutional Support Desk', 'Support et accompagnement')
            : tr('[Draft — Requires Professional Review]', '[Projet — Soumis à revue juridique]')}
        </div>
        <h1 className="mt-2 font-display text-3xl font-bold text-[#10233F]">{title}</h1>

        {page === 'contact' ? (
          <div className="mt-6 bg-white border border-slate-200 rounded-xl p-8">
            {submittedId ? (
              <div className="space-y-3">
                <h2 className="font-display text-lg font-semibold text-[#10233F]">
                  {tr(`Inquiry received (${submittedId})`, `Demande reçue (${submittedId})`)}
                </h2>
                <p className="text-sm text-slate-600">
                  {tr(
                    `Thank you, ${name}. Your message has been persisted to the Operations Admin inquiry queue for review.`,
                    `Merci ${name}. Votre message a bien été enregistré pour traitement par l’équipe d’exploitation.`
                  )}
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setSubmittedId(null);
                    setMessage('');
                  }}
                  className="px-4 py-2 text-xs font-medium text-white bg-[#10233F] rounded-lg"
                >
                  {tr('Send another message', 'Envoyer un autre message')}
                </button>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      {tr('Full name *', 'Nom complet *')}
                    </label>
                    <input
                      type="text"
                      required
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:border-[#10233F]"
                      placeholder="Alex Morgan"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      {tr('Work email *', 'E-mail professionnel *')}
                    </label>
                    <input
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:border-[#10233F]"
                      placeholder="alex@company.example"
                    />
                  </div>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      {tr('Organization (optional)', 'Organisation (optionnel)')}
                    </label>
                    <input
                      type="text"
                      value={organization}
                      onChange={(e) => setOrganization(e.target.value)}
                      className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:border-[#10233F]"
                      placeholder={tr('Company or Institution name', 'Entreprise ou établissement')}
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      {tr('Subject *', 'Objet *')}
                    </label>
                    <input
                      type="text"
                      required
                      value={subject}
                      onChange={(e) => setSubject(e.target.value)}
                      className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:border-[#10233F]"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    {tr('Message *', 'Message *')}
                  </label>
                  <textarea
                    rows={4}
                    required
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:border-[#10233F]"
                    placeholder={tr(
                      'Describe your question regarding jurisdiction setup, lending integration, or evaluation...',
                      'Décrivez votre question concernant votre pays, un partenariat financier ou une évaluation...'
                    )}
                  />
                </div>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-5 py-2.5 text-sm font-medium text-white bg-[#10233F] rounded-lg hover:bg-[#183256] disabled:opacity-50"
                >
                  {submitting ? tr('Submitting...', 'Envoi en cours...') : tr('Submit inquiry', 'Envoyer la demande')}
                </button>
              </form>
            )}
          </div>
        ) : (
          <div className="mt-6 bg-white border border-slate-200 rounded-xl p-8 space-y-4 text-sm text-slate-600 leading-relaxed">
            <div className="p-3.5 rounded-lg bg-[#F6EFE2] border border-amber-300 text-xs font-medium text-[#10233F]">
              {tr(
                'Draft Legal Notice — Requires Professional Review: The text below is a structured placeholder and must be reviewed and localized by qualified legal and compliance counsel before commercial operation in any jurisdiction.',
                'Projet de mention légale — À valider par un conseil juridique : ce texte constitue une base structurée devant être adaptée et validée avant toute exploitation commerciale.'
              )}
            </div>
            {page === 'privacy' && (
              <>
                <p>
                  {tr(
                    'This platform processes organization profile records, user identity data, financing applications, and uploaded financial documents strictly for consent-governed evaluation between businesses, lenders, and investors.',
                    'La plateforme traite les fiches d’organisations, identifiants, demandes de financement et documents financiers exclusivement dans le cadre d’échanges soumis au consentement.'
                  )}
                </p>
                <p>
                  {tr(
                    'Confidential documents and financial statements are inaccessible to external organizations unless explicitly authorized via an active, non-revoked access grant. Before production deployment, operators must finalize data residency, retention, deletion, and GDPR/CCPA/local privacy disclosures.',
                    'Les documents confidentiels demeurent inaccessibles aux tiers en l’absence d’autorisation active et non révoquée. Toute mise en production nécessite la définition des durées de conservation, localisation des données et mentions RGPD applicables.'
                  )}
                </p>
              </>
            )}
            {page === 'terms' && (
              <>
                <p>
                  {tr(
                    'Use of this platform is restricted to authorized representatives acting on behalf of verified businesses, lending institutions, or investors. The platform provides structured workflow, calculation, and information-exchange infrastructure and does not constitute a licensed bank, broker-dealer, or investment adviser.',
                    'L’accès est réservé aux représentants autorisés d’entreprises, d’établissements financiers ou d’investisseurs. La plateforme fournit une infrastructure de travail et de calcul et n’exerce pas d’activité réglementée de banque ou de conseil en investissement.'
                  )}
                </p>
                <p>
                  {tr(
                    'Neither indicative lender offers nor non-binding investor expressions of interest constitute binding legal agreements. Final facility documentation and execution take place subject to independent institutional underwriting and legal counsel.',
                    'Les propositions indicatives et marques d’intérêt ne constituent pas des engagements contractuels fermes. Toute conclusion définitive relève des contrats propres à chaque établissement.'
                  )}
                </p>
              </>
            )}
            {page === 'cookies' && (
              <>
                <p>
                  {tr(
                    'This platform uses strictly necessary browser storage for session authentication and workspace navigation preferences. Optional usage measurement loads only when configured and when you explicitly grant analytics consent.',
                    'La plateforme utilise un stockage navigateur strictement nécessaire à la session et aux préférences d’affichage. La mesure d’audience éventuelle ne s’active qu’après consentement explicite.'
                  )}
                </p>
                <p>
                  {tr(
                    'Confidential business financials, legal registration identifiers, loan amounts, documents, and personal email addresses are never transmitted to website analytics events.',
                    'Aucune donnée financière confidentielle, numéro légal, montant de financement ou document n’est transmis aux événements de mesure d’audience.'
                  )}
                </p>
              </>
            )}
            {page === 'risk-disclaimer' && (
              <>
                <p>
                  {tr(
                    'All financial ratios, repayment stress simulations, and rule-based credit risk scores shown on this platform are decision-support aids and must not be relied upon as a validated predictive model or an automated credit decision.',
                    'Les ratios financiers, simulations et indicateurs heuristiques affichés sont des outils d’aide à la décision et ne constituent ni un modèle prédictif certifié ni une décision automatisée d’octroi.'
                  )}
                </p>
                <p>
                  {tr(
                    'Corporate debt, equity, and revenue-based financing involve risk of capital loss and illiquidity. Participating institutions and investors remain solely responsible for independent due diligence, regulatory compliance in their operating countries, and final credit or investment decisions.',
                    'Le financement des entreprises en dette ou en capital comporte un risque de perte en capital et d’illiquidité. Chaque établissement demeure seul responsable de sa due diligence et de ses décisions.'
                  )}
                </p>
              </>
            )}
          </div>
        )}
      </div>
    </PublicLayout>
  );
};
