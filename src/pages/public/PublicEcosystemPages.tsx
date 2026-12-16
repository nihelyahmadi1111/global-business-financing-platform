import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { PublicLayout } from '../../components/LayoutShell.tsx';
import { useLanguage } from '../../context/LanguageContext.tsx';
import { FinancingCategoriesShowcase } from '../../components/public/FinancingCategoriesShowcase.tsx';

export const FinancingSolutionsPage: React.FC = () => {
  const { tr } = useLanguage();
  return (
    <PublicLayout>
      <section className="bg-[#102440] text-white py-12 border-b border-[#142C4B]">
        <div className="max-w-[1280px] mx-auto px-6 flex flex-col lg:flex-row lg:items-end justify-between gap-6">
          <div>
            <div className="text-xs font-medium text-[#C6A66A]">
              {tr('Financing Opportunities & Marketplace', 'Solutions de financement et place de marché')}
            </div>
            <h1 className="mt-2 font-display text-3xl sm:text-4xl font-bold tracking-tight">
              {tr('Find the Right Financing for Your Business.', 'Trouvez le financement adapté à votre entreprise.')}
            </h1>
            <p className="mt-3 text-sm sm:text-base text-slate-300 max-w-2xl leading-relaxed">
              {tr(
                'Explore corporate financing structures, understand what documentation lenders look for, and submit to targeted banks or the marketplace on your own consent terms.',
                'Découvrez les structures de financement d’entreprise, identifiez les justificatifs attendus et sollicitez des banques ciblées selon vos règles de consentement.'
              )}
            </p>
          </div>
          <div className="flex flex-wrap gap-3 shrink-0">
            <Link to="/business/marketplace" className="px-4 py-2.5 text-xs font-semibold text-[#102440] bg-white rounded-lg hover:bg-slate-100 whitespace-nowrap">
              {tr('Open Marketplace Workspace', 'Accéder à la place de marché')}
            </Link>
            <Link to="/auth/sign-up?type=business" className="inline-flex items-center gap-1.5 px-4 py-2.5 text-xs font-semibold bg-[#C6A66A] text-[#102440] rounded-lg hover:opacity-95 whitespace-nowrap">
              <span>{tr('Create Free Account', 'Créer un compte')}</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>
      </section>
      <section className="max-w-[1280px] mx-auto px-6 py-12">
        <FinancingCategoriesShowcase />
      </section>
    </PublicLayout>
  );
};
