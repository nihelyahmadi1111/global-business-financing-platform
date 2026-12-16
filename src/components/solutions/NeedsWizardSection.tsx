import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import {
  PUBLIC_7_GOALS,
  SUPPORTED_12_COUNTRIES,
  getCountryDisplayName,
  getSavedSessionCountry,
  saveSessionCountry,
  type CountrySelection,
} from '../../data/solutionsSupportData.ts';
import { MODULE_STRINGS, type ModuleLang } from './SolutionsShell.tsx';

export const NeedsWizardSection: React.FC<{
  lang: ModuleLang;
  compact?: boolean;
}> = ({ lang, compact = false }) => {
  const strings = MODULE_STRINGS[lang];
  const [sessionCountry, setSessionCountry] = useState<CountrySelection | ''>(() => getSavedSessionCountry());
  const [changingCountry, setChangingCountry] = useState(false);

  return (
    <div className="bg-white border border-[#E4DED2] rounded-[3px] p-6 sm:p-8 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-5 border-b border-[#E4DED2]">
        <div className="space-y-1.5">
          <h2 className="font-display text-2xl sm:text-3xl font-semibold text-[#10233F]">
            {strings.whatDoYouNeedHelpWith}
          </h2>
          {!compact && (
            <p className="text-xs sm:text-sm text-[#1F2933]/80 max-w-2xl leading-relaxed">
              {strings.wizardSubtitle}
            </p>
          )}
        </div>

        <div className="shrink-0">
          {!changingCountry ? (
            <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-[3px] bg-[#FAF8F3] border border-[#E4DED2] text-xs text-[#1F2933]">
              <span>
                {lang === 'fr' ? 'Pays :' : 'Country:'}{' '}
                <strong className="text-[#10233F]">
                  {sessionCountry
                    ? getCountryDisplayName(sessionCountry, lang)
                    : lang === 'fr'
                    ? 'Non sélectionné'
                    : 'Optional'}
                </strong>
              </span>
              <button
                type="button"
                onClick={() => setChangingCountry(true)}
                className="text-[#A07F4F] font-semibold hover:underline"
              >
                {sessionCountry ? (lang === 'fr' ? 'Modifier' : 'Change') : lang === 'fr' ? 'Choisir' : 'Set'}
              </button>
            </div>
          ) : (
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <label htmlFor="session-country-edit" className="font-medium text-[#10233F]">
                {strings.countryQuestion}:
              </label>
              <select
                id="session-country-edit"
                value={sessionCountry}
                onChange={(e) => {
                  const next = e.target.value as CountrySelection | '';
                  setSessionCountry(next);
                  saveSessionCountry(next);
                  setChangingCountry(false);
                }}
                className="px-3 py-1.5 bg-white border border-[#E4DED2] rounded-[3px] text-[#10233F]"
              >
                <option value="">{lang === 'fr' ? 'Tous les pays' : 'All countries'}</option>
                {SUPPORTED_12_COUNTRIES.map((c) => (
                  <option key={c.code} value={c.code}>
                    {lang === 'fr' ? c.nameFr : c.name}
                  </option>
                ))}
                <option value="OTHER">{strings.otherCountry}</option>
              </select>
              <button
                type="button"
                onClick={() => setChangingCountry(false)}
                className="text-[#1F2933]/65 hover:text-[#10233F]"
              >
                {lang === 'fr' ? 'Fermer' : 'Close'}
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Exact 7 Public Goals — editorial list without workspace shortcuts */}
      <div className="divide-y divide-[#E4DED2] border-t border-b border-[#E4DED2]">
        {PUBLIC_7_GOALS.map((goal) => {
          const targetUrl = sessionCountry
            ? `/find-solution/${goal.id}?country=${encodeURIComponent(sessionCountry)}`
            : `/find-solution/${goal.id}`;

          return (
            <Link
              key={goal.id}
              to={targetUrl}
              className="group py-5 px-2 sm:px-4 grid grid-cols-1 md:grid-cols-12 gap-3 md:gap-6 items-center hover:bg-[#FAF8F3] transition-colors focus-visible:outline-2 focus-visible:outline-[#10233F]"
            >
              <div className="md:col-span-1 font-mono text-xs font-medium text-[#A07F4F]">
                {goal.number}
              </div>
              <div className="md:col-span-4 font-display text-lg font-semibold text-[#10233F] group-hover:underline">
                {lang === 'fr' ? goal.titleFr : goal.title}
              </div>
              <div className="md:col-span-5 text-xs sm:text-sm text-[#1F2933]/80 leading-relaxed">
                {lang === 'fr' ? goal.summaryFr : goal.summary}
              </div>
              <div className="md:col-span-2 flex md:justify-end">
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#10233F] group-hover:text-[#A07F4F] whitespace-nowrap">
                  <span>{lang === 'fr' ? 'Explorer' : 'Explore'}</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </span>
              </div>
            </Link>
          );
        })}
      </div>
    </div>
  );
};
