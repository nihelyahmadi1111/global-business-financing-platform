import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { GuidedNeedsAssessment } from '../../components/solutions/GuidedNeedsAssessment.tsx';
import { MODULE_STRINGS, SolutionsShell, useModuleLang } from '../../components/solutions/SolutionsShell.tsx';

export const FindSolutionPage: React.FC = () => {
  const [lang, setLang] = useModuleLang();
  const strings = MODULE_STRINGS[lang];

  return (
    <SolutionsShell
      kicker={lang === 'fr' ? 'Parcours guidé · Orientation entreprise' : 'Guided Discovery'}
      title={
        lang === 'fr'
          ? 'Trouvons la solution adaptée à votre entreprise.'
          : "Let's find the right solution for your business."
      }
      subtitle={
        lang === 'fr'
          ? 'Répondez à quelques questions simples sur vos objectifs. Nous vous aiderons à identifier les services et solutions à explorer.'
          : "Answer a few simple questions about your objectives. We'll help you identify the services and solutions worth exploring."
      }
      breadcrumbs={[
        { label: strings.home, to: '/' },
        { label: lang === 'fr' ? 'Parcours guidé' : 'Guided Solution Finder' },
      ]}
      backTo="/"
      lang={lang}
      onChangeLang={setLang}
      actions={
        <Link
          to="/financing-solutions"
          className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-[#10233F] bg-white border border-[#E4DED2] rounded-[2px] hover:border-[#10233F] transition-colors"
        >
          <span>{lang === 'fr' ? 'Explorer toutes les solutions' : 'Explore All Solutions'}</span>
          <ArrowRight className="w-3.5 h-3.5 text-[#A07F4F]" />
        </Link>
      }
    >
      <GuidedNeedsAssessment lang={lang} />
    </SolutionsShell>
  );
};
