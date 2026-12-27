import React from 'react';
import { expect } from 'vitest';
import { render, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { LanguageProvider } from '../../../src/context/LanguageContext.tsx';
import { WorkspaceProvider, type DemoSession } from '../../../src/context/WorkspaceContext.tsx';
import { WorkflowCurrencyProvider } from '../../../src/context/WorkflowCurrencyContext.tsx';
import { GuideProvider } from '../../../src/components/guide/GuideContext.tsx';
import { GuidedQuestionnaire } from '../../../src/components/guide/GuidedQuestionnaire.tsx';
import { nodeHttpRequest } from './inProcessServer.ts';

export const PRESET_SESSIONS = {
  businessAlpine: {
    userId: 'usr-biz-alpine',
    orgId: 'org-biz-alpine',
    role: 'business_owner',
  } as DemoSession,
  businessNorthstar: {
    userId: 'usr-biz-1',
    orgId: 'org-biz-northstar',
    role: 'business_owner',
  } as DemoSession,
  lenderHelvetia: {
    userId: 'usr-lender-helvetia',
    orgId: 'org-lender-helvetia',
    role: 'credit_analyst',
  } as DemoSession,
  lenderAtlanticAnalyst: {
    userId: 'usr-lender-1',
    orgId: 'org-lender-atlantic',
    role: 'credit_analyst',
  } as DemoSession,
  lenderAtlanticCommittee: {
    userId: 'usr-lender-2',
    orgId: 'org-lender-atlantic',
    role: 'credit_committee',
  } as DemoSession,
  investorHorizon: {
    userId: 'usr-inv-1',
    orgId: 'org-inv-horizon',
    role: 'investor_analyst',
  } as DemoSession,
  partnerAccountant: {
    userId: 'usr-partner-accountant',
    orgId: 'org-partner-accountant',
    role: 'accountant',
  } as DemoSession,
  adminOps: {
    userId: 'usr-admin-1',
    orgId: 'org-platform-admin',
    role: 'operations_admin',
  } as DemoSession,
} as const;

const origFetch = globalThis.fetch.bind(globalThis);

export function installLiveFetchBridge(baseUrl: string): () => void {
  const bridged = (async (input: RequestInfo | URL, init?: RequestInit) => {
    const rawUrl = typeof input === 'string' ? input : input instanceof URL ? input.href : input.url;
    const targetUrl = rawUrl.startsWith('/')
      ? `${baseUrl}${rawUrl}`
      : rawUrl.startsWith('http://localhost:3000/')
      ? rawUrl.replace('http://localhost:3000', baseUrl)
      : rawUrl;

    if (targetUrl.startsWith(baseUrl)) {
      const headers: Record<string, string> = {};
      if (init?.headers) {
        if (init.headers instanceof Headers) {
          init.headers.forEach((v, k) => {
            headers[k] = v;
          });
        } else if (Array.isArray(init.headers)) {
          for (const [k, v] of init.headers) headers[k] = v;
        } else {
          Object.assign(headers, init.headers);
        }
      }
      let body: Buffer | string | undefined;
      if (typeof init?.body === 'string') {
        body = init.body;
      } else if (init?.body instanceof Uint8Array) {
        body = Buffer.from(init.body);
      } else if (init?.body instanceof FormData) {
        const boundary = `----gbfpForm${Date.now().toString(16)}`;
        const parts: Buffer[] = [];
        for (const [key, value] of init.body.entries()) {
          if (typeof value === 'string') {
            parts.push(
              Buffer.from(`--${boundary}\r\nContent-Disposition: form-data; name="${key}"\r\n\r\n${value}\r\n`, 'utf-8')
            );
          } else {
            const ab = await value.arrayBuffer();
            parts.push(
              Buffer.from(
                `--${boundary}\r\nContent-Disposition: form-data; name="${key}"; filename="${value.name}"\r\nContent-Type: ${value.type || 'application/octet-stream'}\r\n\r\n`,
                'utf-8'
              )
            );
            parts.push(Buffer.from(ab));
            parts.push(Buffer.from('\r\n', 'utf-8'));
          }
        }
        parts.push(Buffer.from(`--${boundary}--\r\n`, 'utf-8'));
        headers['content-type'] = `multipart/form-data; boundary=${boundary}`;
        body = Buffer.concat(parts);
      }
      const res = await nodeHttpRequest(targetUrl, {
        method: init?.method || 'GET',
        headers,
        body,
      });
      const resHeaders = new Headers();
      for (const [k, v] of Object.entries(res.headers)) {
        if (typeof v === 'string') resHeaders.set(k, v);
        else if (Array.isArray(v)) resHeaders.set(k, v.join(', '));
      }
      return new Response(new Uint8Array(res.body), {
        status: res.status,
        headers: resHeaders,
      });
    }
    return origFetch(input, init);
  }) as typeof fetch;

  globalThis.fetch = bridged;
  if (typeof window !== 'undefined') {
    window.fetch = bridged;
  }

  return () => {
    globalThis.fetch = origFetch;
    if (typeof window !== 'undefined') {
      window.fetch = origFetch;
    }
  };
}

export function setTestSession(session: DemoSession | null, lang: 'en' | 'fr' = 'en', dismissWelcome = true) {
  window.localStorage.clear();
  window.sessionStorage.clear();
  window.localStorage.setItem('bfp_lang', lang);
  if (session) {
    window.localStorage.setItem('gbfp_demo_session_v1', JSON.stringify(session));
    if (dismissWelcome) {
      const roles = ['business', 'lender', 'partner', 'investor'];
      const choices: Record<string, string> = {};
      for (const r of roles) {
        choices[`${session.userId}:${r}`] = 'menu';
      }
      window.localStorage.setItem('gbfp_welcome_choice_v1', JSON.stringify(choices));
    }
  } else {
    window.localStorage.setItem('gbfp_demo_session_v1', 'null');
  }
}

export async function renderPageWithProviders(
  ui: React.ReactElement,
  options: {
    route?: string;
    pathPattern?: string;
    session?: DemoSession | null;
    lang?: 'en' | 'fr';
    dismissWelcome?: boolean;
    waitForWorkspace?: boolean;
  } = {}
) {
  const {
    route = '/',
    pathPattern = '*',
    session = PRESET_SESSIONS.businessAlpine,
    lang = 'en',
    dismissWelcome = true,
    waitForWorkspace = Boolean(session),
  } = options;

  setTestSession(session, lang, dismissWelcome);

  const utils = render(
    <LanguageProvider>
      <WorkspaceProvider>
        <WorkflowCurrencyProvider>
          <MemoryRouter initialEntries={[route]}>
            <GuideProvider>
              <GuidedQuestionnaire />
              <Routes>
                <Route path={pathPattern} element={ui} />
                <Route path="*" element={ui} />
              </Routes>
            </GuideProvider>
          </MemoryRouter>
        </WorkflowCurrencyProvider>
      </WorkspaceProvider>
    </LanguageProvider>
  );

  if (waitForWorkspace) {
    await waitFor(
      () => {
        expect(utils.container.textContent?.length ?? 0).toBeGreaterThan(20);
      },
      { timeout: 8000 }
    );
    await new Promise((r) => setTimeout(r, 80));
  }

  return utils;
}
