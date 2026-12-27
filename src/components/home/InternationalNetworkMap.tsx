import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import {
  SUPPORTED_12_COUNTRIES,
  getCountryVerificationBadge,
  type DestinationCountry,
} from '../../data/solutionsSupportData.ts';
import type { AppLanguage } from '../../context/LanguageContext.tsx';

interface CountryPin {
  code: DestinationCountry;
  x: number;
  y: number;
  region: 'north-america' | 'europe';
  noteEn: string;
  noteFr: string;
}

const COUNTRY_PINS: CountryPin[] = [
  {
    code: 'CA',
    x: 195,
    y: 128,
    region: 'north-america',
    noteEn: 'Federal & provincial incorporation, commercial banks, and trade support frameworks.',
    noteFr: 'Immatriculation fédérale/provinciale, banques commerciales et dispositifs d’exportation.',
  },
  {
    code: 'US',
    x: 215,
    y: 185,
    region: 'north-america',
    noteEn: 'Verified EXIM trade credit programmes alongside state-level corporate banking guides.',
    noteFr: 'Programmes EXIM vérifiés et repères bancaires et fiscaux par État.',
  },
  {
    code: 'IE',
    x: 505,
    y: 145,
    region: 'europe',
    noteEn: 'EU common-law gateway for European headquarters and treasury operations.',
    noteFr: 'Porte d’entrée européenne de droit anglo-saxon pour sièges et trésorerie.',
  },
  {
    code: 'DK',
    x: 598,
    y: 118,
    region: 'europe',
    noteEn: 'Nordic corporate digital registry and green-transition credit infrastructure.',
    noteFr: 'Registre d’entreprise nordique numérisé et financement de la transition.',
  },
  {
    code: 'NL',
    x: 562,
    y: 152,
    region: 'europe',
    noteEn: 'Verified Allianz Trade & Atradius Dutch State Business export credit entries.',
    noteFr: 'Fiches vérifiées Allianz Trade et Atradius Dutch State Business.',
  },
  {
    code: 'BE',
    x: 554,
    y: 170,
    region: 'europe',
    noteEn: 'Verified Credendo export finance & trade credit insurance coverage.',
    noteFr: 'Couverture vérifiée Credendo en financement et assurance-crédit export.',
  },
  {
    code: 'LU',
    x: 568,
    y: 184,
    region: 'europe',
    noteEn: 'Cross-border European holding, fund administration, and banking hub.',
    noteFr: 'Place financière européenne pour holdings, fonds et banques.',
  },
  {
    code: 'FR',
    x: 540,
    y: 205,
    region: 'europe',
    noteEn: 'Verified Bpifrance Assurance Export and regional guarantee programme coverage.',
    noteFr: 'Couverture vérifiée Bpifrance Assurance Export et garanties régionales.',
  },
  {
    code: 'CH',
    x: 582,
    y: 212,
    region: 'europe',
    noteEn: 'Priority market with verified SERV, Allianz Trade, Coface, and cantonal banking guides.',
    noteFr: 'Marché prioritaire avec fiches vérifiées SERV, Allianz Trade, Coface et banques cantonales.',
  },
  {
    code: 'PL',
    x: 642,
    y: 155,
    region: 'europe',
    noteEn: 'Central European manufacturing hub with national BGK guarantee context.',
    noteFr: 'Pôle industriel d’Europe centrale et dispositifs nationaux de garantie.',
  },
  {
    code: 'CZ',
    x: 625,
    y: 182,
    region: 'europe',
    noteEn: 'Verified EGAP state-owned export credit insurance agency entry.',
    noteFr: 'Fiche vérifiée EGAP pour l’assurance-crédit publique à l’export.',
  },
  {
    code: 'MT',
    x: 618,
    y: 274,
    region: 'europe',
    noteEn: 'Mediterranean EU English-speaking corporate and maritime services jurisdiction.',
    noteFr: 'Juridiction méditerranéenne de l’UE dédiée aux services internationaux.',
  },
];

const PRIORITY_FIRST_COUNTRIES = [
  ...SUPPORTED_12_COUNTRIES.filter((c) => c.code === 'CH'),
  ...SUPPORTED_12_COUNTRIES.filter((c) => c.code !== 'CH'),
];

const COUNTRY_BY_CODE = Object.fromEntries(
  PRIORITY_FIRST_COUNTRIES.map((c) => [c.code, c])
) as Record<DestinationCountry, (typeof PRIORITY_FIRST_COUNTRIES)[number]>;

const PIN_BY_CODE = Object.fromEntries(
  COUNTRY_PINS.map((p) => [p.code, p])
) as Record<DestinationCountry, CountryPin>;

export const InternationalNetworkMap: React.FC<{ lang: AppLanguage }> = ({ lang }) => {
  const [activeCode, setActiveCode] = useState<DestinationCountry>('CH');

  const activeCountry = COUNTRY_BY_CODE[activeCode];
  const activePin = PIN_BY_CODE[activeCode];
  const badge = getCountryVerificationBadge(activeCountry.code);
  const isVerified = badge === 'verified';

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
      {/* Left: Interactive Cartographic Overview */}
      <div className="lg:col-span-7 border border-white/15 bg-[#0B192E] rounded-[3px] p-5 sm:p-6 space-y-5">
        <div className="relative w-full aspect-[16/10] overflow-hidden">
          <svg
            viewBox="0 0 820 420"
            className="w-full h-full"
            role="img"
            aria-label={
              lang === 'fr'
                ? 'Carte interactive mettant en évidence les 12 pays couverts'
                : 'Interactive map highlighting the 12 covered countries'
            }
          >
            {/* Cartographic grid lines */}
            <g stroke="#FAF8F3" strokeOpacity="0.06" strokeWidth="1">
              <line x1="0" y1="84" x2="820" y2="84" />
              <line x1="0" y1="168" x2="820" y2="168" />
              <line x1="0" y1="252" x2="820" y2="252" />
              <line x1="0" y1="336" x2="820" y2="336" />
              <line x1="164" y1="0" x2="164" y2="420" />
              <line x1="328" y1="0" x2="328" y2="420" />
              <line x1="492" y1="0" x2="492" y2="420" />
              <line x1="656" y1="0" x2="656" y2="420" />
            </g>

            {/* Continental silhouettes (North America + Europe / Mediterranean) */}
            <g fill="#142C4B" stroke="#FAF8F3" strokeOpacity="0.16" strokeWidth="1">
              <path d="M90,95 L260,82 L305,120 L275,180 L238,240 L185,260 L148,225 L118,170 Z" />
              <path d="M492,132 L518,125 L524,158 L496,162 Z" />
              <path d="M526,158 L566,132 L615,105 L665,122 L695,168 L672,226 L632,248 L595,252 L552,258 L518,236 L520,185 Z" />
              <path d="M598,266 L634,264 L636,286 L598,284 Z" />
            </g>

            {/* 12 Interactive Country Pins */}
            {COUNTRY_PINS.map((pin) => {
              const selected = pin.code === activeCode;
              const pinVerified = getCountryVerificationBadge(pin.code) === 'verified';
              return (
                <g
                  key={pin.code}
                  transform={`translate(${pin.x}, ${pin.y})`}
                  className="cursor-pointer"
                  onMouseEnter={() => setActiveCode(pin.code)}
                  onClick={() => setActiveCode(pin.code)}
                  onFocus={() => setActiveCode(pin.code)}
                  tabIndex={0}
                  role="button"
                  aria-label={`${pin.code}`}
                >
                  {selected && (
                    <circle
                      r="14"
                      fill="none"
                      stroke={pinVerified ? '#2F5D50' : '#A07F4F'}
                      strokeOpacity="0.65"
                      strokeWidth="1.25"
                    />
                  )}
                  <circle
                    r={selected ? '6.5' : '4.5'}
                    fill={pinVerified ? '#2F5D50' : '#A07F4F'}
                    stroke="#FAF8F3"
                    strokeWidth={selected ? '1.8' : '1.1'}
                  />
                  <text
                    x="9"
                    y="3"
                    fill="#FAF8F3"
                    fillOpacity={selected ? 1 : 0.72}
                    fontSize={selected ? '11' : '9.5'}
                    fontFamily="Inter, sans-serif"
                    fontWeight={selected ? '600' : '500'}
                  >
                    {pin.code}
                  </text>
                </g>
              );
            })}
          </svg>
        </div>

        {/* Active Inspection Bar */}
        <div className="pt-4 border-t border-white/15 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-3">
              <span className="font-display text-2xl font-semibold text-[#FAF8F3]">
                {lang === 'fr' ? activeCountry.nameFr : activeCountry.name}
              </span>
              <span
                className={`text-xs font-medium ${
                  isVerified ? 'text-[#7BC4AE]' : 'text-[#D6B178]'
                }`}
              >
                {isVerified
                  ? lang === 'fr'
                    ? 'Contenu vérifié'
                    : 'Verified content'
                  : lang === 'fr'
                  ? 'À confirmer'
                  : 'Requires confirmation'}
              </span>
            </div>
            <p className="text-xs sm:text-sm text-slate-300 leading-relaxed max-w-xl">
              {lang === 'fr' ? activePin.noteFr : activePin.noteEn}
            </p>
          </div>
          <Link
            to={`/expansion/guides?country=${activeCountry.code}`}
            className="inline-flex items-center gap-2 text-xs font-semibold text-[#FAF8F3] hover:text-[#A07F4F] transition-colors whitespace-nowrap shrink-0"
          >
            <span>{lang === 'fr' ? 'Ouvrir le guide pays' : 'Open country guide'}</span>
            <ArrowRight className="w-3.5 h-3.5 text-[#A07F4F]" />
          </Link>
        </div>
      </div>

      {/* Right: Interactive 12-Country Editorial Index (Switzerland prioritized first) */}
      <div className="lg:col-span-5 divide-y divide-white/15 border-t border-b border-white/15">
        {PRIORITY_FIRST_COUNTRIES.map((country) => {
          const countryVerified = getCountryVerificationBadge(country.code) === 'verified';
          const isSelected = country.code === activeCode;
          return (
            <Link
              key={country.code}
              to={`/expansion/guides?country=${country.code}`}
              onMouseEnter={() => setActiveCode(country.code)}
              onFocus={() => setActiveCode(country.code)}
              className={`py-2.5 px-2.5 flex items-center justify-between gap-4 transition-colors ${
                isSelected ? 'bg-white/[0.07]' : 'hover:bg-white/[0.03]'
              }`}
            >
              <div className="flex items-baseline gap-3 min-w-0">
                <span className="text-xs font-medium text-[#A07F4F] w-6 shrink-0">{country.code}</span>
                <span className="font-display text-base font-medium text-[#FAF8F3] truncate">
                  {lang === 'fr' ? country.nameFr : country.name}
                </span>
              </div>
              <span
                className={`text-xs shrink-0 ${
                  countryVerified ? 'text-[#7BC4AE]' : 'text-slate-300'
                }`}
              >
                {countryVerified
                  ? lang === 'fr'
                    ? 'Contenu vérifié'
                    : 'Verified content'
                  : lang === 'fr'
                  ? 'À confirmer'
                  : 'Requires confirmation'}
              </span>
            </Link>
          );
        })}
      </div>
    </div>
  );
};
