/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect } from 'react';
import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { LanguageProvider } from './context/LanguageContext.tsx';
import { WorkspaceProvider, useWorkspace } from './context/WorkspaceContext.tsx';
import { WorkflowCurrencyProvider } from './context/WorkflowCurrencyContext.tsx';
import { GuideProvider } from './components/guide/GuideContext.tsx';
import { GuidedQuestionnaire } from './components/guide/GuidedQuestionnaire.tsx';
import { HomePage } from './pages/public/HomePage.tsx';
import { InstitutionsPage } from './pages/public/InstitutionsPage.tsx';
import {
  AboutPage,
  DemoLegalOrContactPage,
  FaqPage,
  HowItWorksPage,
  SecurityPage,
} from './pages/public/PublicInfoPages.tsx';
import { FinancingSolutionsPage } from './pages/public/PublicEcosystemPages.tsx';
import { FinancingAdvisoryPage } from './pages/public/FinancingAdvisoryPage.tsx';
import { ForgotPasswordPage, SignInPage, SignUpPage } from './pages/public/AuthPages.tsx';
import { initGoogleAnalytics, trackEvent } from './services/analytics.ts';
import { BusinessDashboard } from './pages/business/BusinessDashboard.tsx';
import { BusinessProfile } from './pages/business/BusinessProfile.tsx';
import { BusinessRequests } from './pages/business/BusinessRequests.tsx';
import { BusinessRequestDetail } from './pages/business/BusinessRequestDetail.tsx';
import { BusinessMarketplace } from './pages/business/BusinessMarketplace.tsx';
import { FinancialDiagnosticPage } from './pages/business/FinancialDiagnosticPage.tsx';
import { BusinessPlanPage } from './pages/business/BusinessPlanPage.tsx';
import { CollateralPage } from './pages/business/CollateralPage.tsx';
import { FinancingBrowsePage } from './pages/business/FinancingBrowsePage.tsx';
import { FinancingComparePage } from './pages/business/FinancingComparePage.tsx';
import { FinancingSolutionPage } from './pages/business/FinancingSolutionPage.tsx';
import { LenderDashboard } from './pages/lender/LenderDashboard.tsx';
import { LenderOpportunities } from './pages/lender/LenderOpportunities.tsx';
import { LenderApplicationsInbox } from './pages/lender/LenderApplicationsInbox.tsx';
import { LenderCaseDetail } from './pages/lender/LenderCaseDetail.tsx';
import { LenderFinancialAnalysis } from './pages/lender/LenderFinancialAnalysis.tsx';
import { LenderRisk } from './pages/lender/LenderRisk.tsx';
import { LenderPortfolio } from './pages/lender/LenderPortfolio.tsx';
import { InvestorDashboard } from './pages/investor/InvestorDashboard.tsx';
import { InvestorOpportunities } from './pages/investor/InvestorOpportunities.tsx';
import { InvestorOpportunityDetail } from './pages/investor/InvestorOpportunityDetail.tsx';
import { InvestorPortfolio } from './pages/investor/InvestorPortfolio.tsx';
import { AdminDashboard } from './pages/admin/AdminDashboard.tsx';
import { MethodologyAdminPage } from './pages/admin/MethodologyAdminPage.tsx';
import { DocumentCentrePage } from './pages/shared/DocumentCentrePage.tsx';
import { MessagesPage } from './pages/shared/MessagesPage.tsx';
import { NotificationsPage } from './pages/shared/NotificationsPage.tsx';
import { AuditLogPage } from './pages/shared/AuditLogPage.tsx';
import { SettingsPage } from './pages/shared/SettingsPage.tsx';
import { FindCountryPage } from './pages/expansion/FindCountryPage.tsx';
import { CompareCountriesPage } from './pages/expansion/CompareCountriesPage.tsx';
import { CountryGuidePage } from './pages/expansion/CountryGuidePage.tsx';
import { BankDirectoryPage } from './pages/expansion/BankDirectoryPage.tsx';
import { InvestmentContactsPage } from './pages/expansion/InvestmentContactsPage.tsx';
import { MyInvestmentProjectsPage } from './pages/expansion/MyInvestmentProjectsPage.tsx';
import { GuaranteesHomePage } from './pages/guarantees/GuaranteesHomePage.tsx';
import { GuaranteesCountriesPage } from './pages/guarantees/GuaranteesCountriesPage.tsx';
import { GuaranteeFinderPage } from './pages/guarantees/GuaranteeFinderPage.tsx';
import { GuaranteeProgrammeDetailPage } from './pages/guarantees/GuaranteeProgrammeDetailPage.tsx';
import { GuaranteeCalculatorPage } from './pages/guarantees/GuaranteeCalculatorPage.tsx';
import { GuaranteeComparePage } from './pages/guarantees/GuaranteeComparePage.tsx';
import { TradeProtectionPage } from './pages/guarantees/TradeProtectionPage.tsx';
import { BusinessInsuranceDirectoryPage } from './pages/guarantees/BusinessInsuranceDirectoryPage.tsx';
import { GuaranteeApplicationsPage } from './pages/guarantees/GuaranteeApplicationsPage.tsx';
import { LenderGuaranteesPipelinePage } from './pages/guarantees/LenderGuaranteesPipelinePage.tsx';
import { GuaranteeCuratorAdminPage } from './pages/guarantees/GuaranteeCuratorAdminPage.tsx';
import { FindSolutionPage } from './pages/solutions/FindSolutionPage.tsx';
import { NeedResultPage } from './pages/solutions/NeedResultPage.tsx';
import { SolutionExplainerPage } from './pages/solutions/SolutionExplainerPage.tsx';
import { ProviderDirectoryPage } from './pages/solutions/ProviderDirectoryPage.tsx';
import { ProviderDetailPage } from './pages/solutions/ProviderDetailPage.tsx';
import { CollaborationPage } from './pages/collaboration/CollaborationPage.tsx';
import { ResourcesHubPage } from './pages/resources/ResourcesHubPage.tsx';
import { GrowthTransactionsPage } from './pages/growth/GrowthTransactionsPage.tsx';
import { PartnerWorkspacePage } from './pages/partner/PartnerWorkspacePage.tsx';
import type { AccountType } from './types/domain.ts';

const ProtectedRoute: React.FC<{
  allowedAccountTypes?: AccountType[];
  adminOnly?: boolean;
  children: React.ReactElement;
}> = ({ allowedAccountTypes, adminOnly, children }) => {
  const { session, workspace, loading } = useWorkspace();

  if (!session) {
    return <Navigate to="/auth/sign-in" replace />;
  }

  if (loading || !workspace) {
    return children;
  }

  const isAdmin = workspace.actor.role === 'operations_admin';
  if (adminOnly && !isAdmin) {
    return <Navigate to="/" replace />;
  }

  if (allowedAccountTypes && !isAdmin && !allowedAccountTypes.includes(workspace.actor.accountType)) {
    const fallbackPath =
      workspace.actor.accountType === 'business'
        ? '/business/dashboard'
        : workspace.actor.accountType === 'partner'
        ? '/partner/dashboard'
        : workspace.actor.accountType === 'investor'
        ? '/investor/dashboard'
        : '/lender/dashboard';
    return <Navigate to={fallbackPath} replace />;
  }

  return children;
};

const RouteAnalyticsObserver: React.FC = () => {
  const location = useLocation();
  useEffect(() => {
    initGoogleAnalytics();
    trackEvent('page_view', { page_path: location.pathname });
  }, [location.pathname]);
  return null;
};

export default function App() {
  return (
    <LanguageProvider>
      <WorkspaceProvider>
        <WorkflowCurrencyProvider>
          <BrowserRouter>
            <GuideProvider>
              <RouteAnalyticsObserver />
              <GuidedQuestionnaire />
              <Routes>
              {/* Public & Consolidated Hubs */}
              <Route path="/" element={<HomePage />} />
              <Route path="/institutions" element={<InstitutionsPage />} />
              <Route path="/resources" element={<ResourcesHubPage />} />
              <Route path="/growth" element={<GrowthTransactionsPage />} />
              <Route path="/financing-solutions" element={<FinancingSolutionsPage />} />
              <Route path="/financing-advisory" element={<FinancingAdvisoryPage />} />
              <Route path="/how-it-works" element={<HowItWorksPage />} />
              <Route path="/about" element={<AboutPage />} />
              <Route path="/security" element={<SecurityPage />} />
              <Route path="/faq" element={<FaqPage />} />
              <Route path="/privacy" element={<DemoLegalOrContactPage page="privacy" />} />
              <Route path="/terms" element={<DemoLegalOrContactPage page="terms" />} />
              <Route path="/cookies" element={<DemoLegalOrContactPage page="cookies" />} />
              <Route path="/risk-disclaimer" element={<DemoLegalOrContactPage page="risk-disclaimer" />} />
              <Route path="/contact" element={<DemoLegalOrContactPage page="contact" />} />
              <Route path="/auth/sign-up" element={<SignUpPage />} />
              <Route path="/auth/sign-in" element={<SignInPage />} />
              <Route path="/auth/forgot-password" element={<ForgotPasswordPage />} />

              {/* Legacy Public & Workspace Redirects (Consolidated Modules) */}
              <Route path="/free-tools" element={<Navigate to="/resources?tab=tools" replace />} />
              <Route path="/business-support" element={<Navigate to="/resources?tab=support" replace />} />
              <Route path="/expert-directory" element={<Navigate to="/resources?tab=experts" replace />} />
              <Route path="/financial-education" element={<Navigate to="/resources?tab=education" replace />} />
              <Route path="/business-plan-guide" element={<Navigate to="/resources?tab=blueprint" replace />} />
              <Route path="/insurance-financing" element={<Navigate to="/find-solution" replace />} />
              <Route path="/businesses" element={<Navigate to="/how-it-works" replace />} />
              <Route path="/financial-institutions" element={<Navigate to="/institutions" replace />} />
              <Route path="/investors" element={<Navigate to="/institutions" replace />} />
              <Route path="/business/documents" element={<Navigate to="/documents" replace />} />
              <Route path="/business/strategic" element={<Navigate to="/business/business-plan?tab=swot" replace />} />

            {/* Business & Authorized External Partner Portal */}
            <Route
              path="/business/dashboard"
              element={<ProtectedRoute allowedAccountTypes={['business']}><BusinessDashboard /></ProtectedRoute>}
            />
            <Route
              path="/business/profile"
              element={<ProtectedRoute allowedAccountTypes={['business']}><BusinessProfile /></ProtectedRoute>}
            />
            <Route
              path="/business/diagnostic"
              element={<ProtectedRoute allowedAccountTypes={['business', 'partner']}><FinancialDiagnosticPage /></ProtectedRoute>}
            />
            <Route
              path="/business/business-plan"
              element={<ProtectedRoute allowedAccountTypes={['business', 'partner']}><BusinessPlanPage /></ProtectedRoute>}
            />
            <Route
              path="/business/collateral"
              element={<ProtectedRoute allowedAccountTypes={['business', 'partner']}><CollateralPage /></ProtectedRoute>}
            />
            <Route
              path="/business/financing"
              element={<ProtectedRoute allowedAccountTypes={['business', 'partner', 'lender']}><Navigate to="/business/financing/browse" replace /></ProtectedRoute>}
            />
            <Route
              path="/business/financing/browse"
              element={<ProtectedRoute allowedAccountTypes={['business', 'partner', 'lender']}><FinancingBrowsePage /></ProtectedRoute>}
            />
            <Route
              path="/business/financing/compare"
              element={<ProtectedRoute allowedAccountTypes={['business', 'partner', 'lender']}><FinancingComparePage /></ProtectedRoute>}
            />
            <Route
              path="/business/financing/solutions/:solutionId"
              element={<ProtectedRoute allowedAccountTypes={['business', 'partner', 'lender']}><FinancingSolutionPage /></ProtectedRoute>}
            />
            <Route
              path="/business/financing-requests"
              element={<ProtectedRoute allowedAccountTypes={['business']}><BusinessRequests /></ProtectedRoute>}
            />
            <Route
              path="/business/financing-requests/:id"
              element={<ProtectedRoute allowedAccountTypes={['business']}><BusinessRequestDetail /></ProtectedRoute>}
            />
            <Route
              path="/business/marketplace"
              element={<ProtectedRoute allowedAccountTypes={['business']}><BusinessMarketplace /></ProtectedRoute>}
            />

            {/* Advisor & Expert Partner Portal */}
            <Route
              path="/partner/dashboard"
              element={<ProtectedRoute allowedAccountTypes={['partner']}><PartnerWorkspacePage /></ProtectedRoute>}
            />

            {/* Bank / Lender Portal */}
            <Route
              path="/lender/dashboard"
              element={<ProtectedRoute allowedAccountTypes={['lender']}><LenderDashboard /></ProtectedRoute>}
            />
            <Route
              path="/lender/opportunities"
              element={<ProtectedRoute allowedAccountTypes={['lender']}><LenderOpportunities /></ProtectedRoute>}
            />
            <Route
              path="/lender/applications"
              element={<ProtectedRoute allowedAccountTypes={['lender']}><LenderApplicationsInbox /></ProtectedRoute>}
            />
            <Route
              path="/lender/applications/:id"
              element={<ProtectedRoute allowedAccountTypes={['lender']}><LenderCaseDetail /></ProtectedRoute>}
            />
            <Route
              path="/lender/financial-analysis"
              element={<ProtectedRoute allowedAccountTypes={['lender']}><LenderFinancialAnalysis /></ProtectedRoute>}
            />
            <Route
              path="/lender/risk"
              element={<ProtectedRoute allowedAccountTypes={['lender']}><LenderRisk /></ProtectedRoute>}
            />
            <Route
              path="/lender/portfolio"
              element={<ProtectedRoute allowedAccountTypes={['lender']}><LenderPortfolio /></ProtectedRoute>}
            />

            {/* Investor Portal */}
            <Route
              path="/investor/dashboard"
              element={<ProtectedRoute allowedAccountTypes={['investor']}><InvestorDashboard /></ProtectedRoute>}
            />
            <Route
              path="/investor/opportunities"
              element={<ProtectedRoute allowedAccountTypes={['investor']}><InvestorOpportunities /></ProtectedRoute>}
            />
            <Route
              path="/investor/opportunities/:id"
              element={<ProtectedRoute allowedAccountTypes={['investor']}><InvestorOpportunityDetail /></ProtectedRoute>}
            />
            <Route
              path="/investor/portfolio"
              element={<ProtectedRoute allowedAccountTypes={['investor']}><InvestorPortfolio /></ProtectedRoute>}
            />

            {/* Dedicated Operations & Institution Methodology Admin Portal */}
            <Route
              path="/admin/dashboard"
              element={<ProtectedRoute adminOnly><AdminDashboard /></ProtectedRoute>}
            />
            <Route
              path="/admin/methodology"
              element={<ProtectedRoute allowedAccountTypes={['lender']}><MethodologyAdminPage /></ProtectedRoute>}
            />

            {/* Shared / Authenticated Governance & Document Centre */}
            <Route path="/documents" element={<ProtectedRoute><DocumentCentrePage /></ProtectedRoute>} />
            <Route path="/messages" element={<ProtectedRoute><MessagesPage /></ProtectedRoute>} />
            <Route path="/notifications" element={<ProtectedRoute><NotificationsPage /></ProtectedRoute>} />
            <Route path="/audit-log" element={<ProtectedRoute><AuditLogPage /></ProtectedRoute>} />
            <Route path="/settings" element={<ProtectedRoute><SettingsPage /></ProtectedRoute>} />

            {/* Global Investment & Expansion Module */}
            <Route path="/expansion" element={<Navigate to="/growth" replace />} />
            <Route path="/expansion/find-country" element={<FindCountryPage />} />
            <Route path="/expansion/compare" element={<CompareCountriesPage />} />
            <Route path="/expansion/guides" element={<CountryGuidePage defaultSection="overview" />} />
            <Route path="/expansion/industries" element={<CountryGuidePage defaultSection="industry" />} />
            <Route path="/expansion/laws" element={<CountryGuidePage defaultSection="laws" />} />
            <Route path="/expansion/formation" element={<CountryGuidePage defaultSection="formation" />} />
            <Route path="/expansion/tax-incentives" element={<CountryGuidePage defaultSection="taxation" />} />
            <Route path="/expansion/banks" element={<BankDirectoryPage />} />
            <Route path="/expansion/contacts" element={<InvestmentContactsPage />} />
            <Route
              path="/expansion/projects"
              element={
                <ProtectedRoute allowedAccountTypes={['business', 'partner']}>
                  <MyInvestmentProjectsPage />
                </ProtectedRoute>
              }
            />

            {/* Guarantees & Business Protection Module */}
            <Route path="/guarantees" element={<GuaranteesHomePage />} />
            <Route path="/guarantees/countries" element={<GuaranteesCountriesPage />} />
            <Route path="/guarantees/countries/:code" element={<GuaranteesCountriesPage />} />
            <Route path="/guarantees/finder" element={<GuaranteeFinderPage />} />
            <Route path="/guarantees/programmes/:id" element={<GuaranteeProgrammeDetailPage />} />
            <Route path="/guarantees/calculator" element={<GuaranteeCalculatorPage />} />
            <Route path="/guarantees/compare" element={<GuaranteeComparePage />} />
            <Route path="/guarantees/trade-protection" element={<TradeProtectionPage />} />
            <Route path="/guarantees/insurance-directory" element={<BusinessInsuranceDirectoryPage />} />
            <Route
              path="/guarantees/applications"
              element={
                <ProtectedRoute allowedAccountTypes={['business', 'partner']}>
                  <GuaranteeApplicationsPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/guarantees/applications/:id"
              element={
                <ProtectedRoute allowedAccountTypes={['business', 'partner']}>
                  <GuaranteeApplicationsPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/lender/guarantees"
              element={
                <ProtectedRoute allowedAccountTypes={['lender']}>
                  <LenderGuaranteesPipelinePage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/guarantees"
              element={
                <ProtectedRoute>
                  <GuaranteeCuratorAdminPage />
                </ProtectedRoute>
              }
            />

            {/* Solutions Wizard & Providers Directory */}
            <Route path="/find-solution" element={<FindSolutionPage />} />
            <Route path="/find-solution/:needId" element={<NeedResultPage />} />
            <Route path="/solutions/:solutionId" element={<SolutionExplainerPage />} />
            <Route path="/providers" element={<ProviderDirectoryPage />} />
            <Route path="/providers/:id" element={<ProviderDetailPage />} />

            {/* Subcontracting & Business Collaboration Module */}
            <Route path="/collaboration" element={<CollaborationPage initialSection="overview" />} />
            <Route path="/collaboration/:section" element={<CollaborationPage />} />

            {/* Legacy Co-contracting Redirects */}
            <Route path="/co-contracting" element={<Navigate to="/collaboration/join-project" replace />} />
            <Route path="/co-contracting/*" element={<Navigate to="/collaboration/join-project" replace />} />
            <Route path="/business/co-contracting" element={<Navigate to="/collaboration/join-project" replace />} />
            <Route path="/lender/co-contracting" element={<Navigate to="/collaboration/join-project" replace />} />

            {/* Fallback */}
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
            </GuideProvider>
          </BrowserRouter>
        </WorkflowCurrencyProvider>
      </WorkspaceProvider>
    </LanguageProvider>
  );
}
