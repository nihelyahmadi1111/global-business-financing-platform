import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { act, waitFor } from '@testing-library/react';
import { startInProcessServer, type InProcessServer } from './helpers/inProcessServer.ts';
import { installLiveFetchBridge, PRESET_SESSIONS, renderPageWithProviders } from './helpers/renderWithProviders.tsx';
import { HomePage } from '../../src/pages/public/HomePage.tsx';

describe('Vitest + V8 + In-Process Server + React 19 Smoke Harness', () => {
  let srv: InProcessServer;
  let restoreFetch: () => void;

  beforeAll(async () => {
    srv = await startInProcessServer();
    restoreFetch = installLiveFetchBridge(srv.baseUrl);
  });

  afterAll(async () => {
    restoreFetch?.();
    await srv?.close();
  });

  it('serves /api/health in-process and renders HomePage cleanly', async () => {
    const res = await srv.apiJson<{ ok: boolean }>('/api/health');
    expect(res.status).toBe(200);
    expect(res.data.ok).toBe(true);

    const { container } = await renderPageWithProviders(<HomePage />, {
      route: '/',
      session: null,
      waitForWorkspace: false,
    });
    await act(async () => {
      await new Promise((r) => setTimeout(r, 80));
    });
    await waitFor(() => {
      expect(container.textContent).toMatch(/Business Financing Platform/i);
    });

    const token = await srv.issueDemoToken(
      PRESET_SESSIONS.businessAlpine.userId,
      PRESET_SESSIONS.businessAlpine.orgId,
      PRESET_SESSIONS.businessAlpine.role
    );
    expect(token.length).toBeGreaterThan(20);
  });
});
