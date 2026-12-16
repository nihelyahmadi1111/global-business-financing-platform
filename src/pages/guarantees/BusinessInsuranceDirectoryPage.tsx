import React from 'react';
import { Link } from 'react-router-dom';
import { Briefcase } from 'lucide-react';
import { GuaranteeDemoBadge, GuaranteesShell } from '../../components/guarantees/GuaranteesShell.tsx';
import { useLanguage } from '../../context/LanguageContext.tsx';
import { useGuaranteesCatalogue } from '../../hooks/useGuaranteesCatalogue.ts';

export const BusinessInsuranceDirectoryPage: React.FC = () => {
  const { tr } = useLanguage();
  const { catalogue, includeDemo, setIncludeDemo, compareIds } = useGuaranteesCatalogue();

  const categories = catalogue?.businessInsuranceCategories ?? [];
  const verifiedBusinessInsurers = (catalogue?.insuranceProviders ?? []).filter(
    (p) => p.providerKind === 'business_insurer' && (p.verificationStatus === 'verified' || (includeDemo && p.isDemo))
  );

  return (
    <GuaranteesShell
      title={tr('Commercial Business Insurance Directory', 'Répertoire des assurances professionnelles')}
      subtitle={tr(
        'Operational business insurance protects assets, liabilities, cargo, and revenue continuity—distinct from bank loan guarantees and B2B trade credit insurance.',
        'L’assurance professionnelle opérationnelle protège les actifs, la responsabilité civile, le fret et la continuité d’activité—distincte des garanties bancaires et de l’assurance-crédit B2B.'
      )}
      includeDemo={includeDemo}
      onToggleDemo={setIncludeDemo}
      compareCount={compareIds.length}
      actions={
        <Link
          to="/guarantees/trade-protection"
          className="px-3.5 py-2 text-xs font-medium text-[#102440] bg-white border border-slate-200 rounded-lg hover:bg-slate-50"
        >
          {tr('View Trade Credit Insurance instead', 'Voir plutôt l’assurance-crédit commerciale')}
        </Link>
      }
    >
      {/* 7 Always-Visible Educational Categories */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {categories.map((cat) => (
          <div key={cat.id} className="bg-white border border-slate-200 rounded-xl p-5 space-y-3">
            <div className="flex items-center gap-2 text-sm font-semibold text-[#102440]">
              <Briefcase className="w-4 h-4 text-[#A48449]" />
              <span>{cat.name}</span>
            </div>
            <p className="text-xs text-slate-600 leading-relaxed">{cat.summary}</p>
            <div className="pt-2 border-t border-slate-100 text-xs space-y-1.5">
              <div>
                <span className="font-semibold text-[#102440]">
                  {tr('Typical Financing Context:', 'Contexte de financement typique :')}
                </span>{' '}
                <span className="text-slate-600">{cat.typicalUseCase}</span>
              </div>
              <div className="text-[11px] text-slate-500">{cat.distinctFromGuaranteesNote}</div>
            </div>
          </div>
        ))}
      </div>

      {/* Verified Provider Directory */}
      <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-3">
        <h2 className="font-display text-base font-semibold text-[#102440]">
          {tr('Verified Commercial Business Insurers', 'Assureurs professionnels vérifiés')}
        </h2>
        {verifiedBusinessInsurers.length === 0 ? (
          <p className="text-xs text-slate-600">
            {tr(
              'No verified commercial business insurance providers have been published by the Catalogue Curator yet. We do not display unverified commercial partnerships or fabricated premium quotes.',
              'Aucun assureur professionnel vérifié n’a encore été publié par le curateur du catalogue. Nous n’affichons ni partenariats commerciaux non vérifiés ni devis de primes fictifs.'
            )}
          </p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {verifiedBusinessInsurers.map((prov) => (
              <div key={prov.id} className="border border-slate-200 rounded-lg p-4 text-xs space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-[#102440]">{prov.name}</span>
                  <GuaranteeDemoBadge isDemo={prov.isDemo} />
                </div>
                <p className="text-slate-600">{prov.notes}</p>
              </div>
            ))}
          </div>
        )}
      </div>
    </GuaranteesShell>
  );
};
