import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { getDefaultCurrencyForCountry } from '../data/countryConfig.ts';
import { useWorkspace } from './WorkspaceContext.tsx';

interface WorkflowCurrencyContextValue {
  /**
   * Active workflow currency ISO 4217 code.
   * Automatically initialized from the authenticated company's country (or EUR for unauthenticated visitors),
   * and freely switchable by the user at any time via CurrencySelector.
   */
  workflowCurrency: string;
  setWorkflowCurrency: (nextCurrency: string) => void;
  clearWorkflowCurrency: () => void;
}

const WorkflowCurrencyContext = createContext<WorkflowCurrencyContextValue | undefined>(undefined);

export const WorkflowCurrencyProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { session, workspace } = useWorkspace();
  const [workflowCurrency, setWorkflowCurrencyState] = useState<string>('EUR');
  const [userOverriddenKey, setUserOverriddenKey] = useState<string | null>(null);

  const sessionKey = session ? `${session.userId}:${session.orgId}` : 'anonymous';
  const activeCompany = workspace?.companies?.find(
    (c) => c.organizationId === session?.orgId
  ) ?? workspace?.companies?.[0];

  useEffect(() => {
    // Reset manual override when user switches session/account
    setUserOverriddenKey(null);
    const inferred = activeCompany
      ? activeCompany.preferredCurrency ||
        getDefaultCurrencyForCountry(activeCompany.jurisdictionCode || activeCompany.country)
      : 'EUR';
    setWorkflowCurrencyState(inferred || 'EUR');
  }, [sessionKey]);

  useEffect(() => {
    if (!activeCompany || userOverriddenKey === sessionKey) return;
    const inferred =
      activeCompany.preferredCurrency ||
      getDefaultCurrencyForCountry(activeCompany.jurisdictionCode || activeCompany.country);
    if (inferred) {
      setWorkflowCurrencyState(inferred);
    }
  }, [activeCompany?.id, activeCompany?.jurisdictionCode, activeCompany?.preferredCurrency, sessionKey, userOverriddenKey]);

  const setWorkflowCurrency = useCallback(
    (nextCurrency: string) => {
      setUserOverriddenKey(sessionKey);
      setWorkflowCurrencyState(nextCurrency.trim().toUpperCase());
    },
    [sessionKey]
  );

  const clearWorkflowCurrency = useCallback(() => {
    setUserOverriddenKey(sessionKey);
    setWorkflowCurrencyState('');
  }, [sessionKey]);

  return (
    <WorkflowCurrencyContext.Provider
      value={{
        workflowCurrency,
        setWorkflowCurrency,
        clearWorkflowCurrency,
      }}
    >
      {children}
    </WorkflowCurrencyContext.Provider>
  );
};

export function useWorkflowCurrency() {
  const ctx = useContext(WorkflowCurrencyContext);
  if (!ctx) {
    throw new Error('useWorkflowCurrency must be used inside WorkflowCurrencyProvider');
  }
  return ctx;
}
