import { spawn } from 'node:child_process';
import fs from 'node:fs';
import net from 'node:net';
import os from 'node:os';
import path from 'node:path';

const REPO_ROOT = path.resolve(import.meta.dirname, '..', '..');

async function getFreePort(): Promise<number> {
  return new Promise((resolve, reject) => {
    const srv = net.createServer();
    srv.unref();
    srv.on('error', reject);
    srv.listen(0, '127.0.0.1', () => {
      const addr = srv.address();
      if (!addr || typeof addr === 'string') {
        srv.close(() => reject(new Error('Failed to obtain free TCP port.')));
        return;
      }
      const { port } = addr;
      srv.close(() => resolve(port));
    });
  });
}

async function waitForHealth(baseUrl: string, timeoutMs = 15_000): Promise<void> {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    try {
      const res = await fetch(`${baseUrl}/api/health`);
      if (res.ok) return;
    } catch {
      // retry until server listens
    }
    await new Promise((r) => setTimeout(r, 150));
  }
  throw new Error(`Isolated E2E server did not become healthy within ${timeoutMs}ms at ${baseUrl}`);
}

export interface IsolatedServerHandle {
  baseUrl: string;
  port: number;
  tmpDir: string;
  apiJson: <T = Record<string, unknown>>(
    urlPath: string,
    options?: { method?: string; token?: string; headers?: Record<string, string>; body?: unknown }
  ) => Promise<{ status: number; data: T }>;
  apiMultipart: <T = Record<string, unknown>>(
    urlPath: string,
    form: FormData,
    options?: { token?: string; headers?: Record<string, string> }
  ) => Promise<{ status: number; data: T }>;
  issueDemoToken: (userId: string, orgId: string, role: string) => Promise<string>;
  stop: () => Promise<void>;
}

export async function startIsolatedServer(
  envOverrides: Record<string, string> = {}
): Promise<IsolatedServerHandle> {
  const port = await getFreePort();
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), `gbfp-e2e-${process.pid}-`));
  const baseUrl = `http://127.0.0.1:${port}`;
  const serverEntry = path.join(REPO_ROOT, 'server.ts');

  const child = spawn(process.execPath, [serverEntry], {
    cwd: tmpDir,
    shell: false,
    stdio: 'pipe',
    env: {
      ...process.env,
      NODE_ENV: 'production',
      PORT: String(port),
      GEMINI_API_KEY: '',
      SESSION_SECRET: 'e2e-isolated-test-session-secret-0123456789',
      ...envOverrides,
    },
  });

  let stderrBuf = '';
  child.stderr?.on('data', (chunk) => {
    stderrBuf += String(chunk);
  });

  try {
    await waitForHealth(baseUrl);
  } catch (err) {
    child.kill();
    await new Promise((resolve) => child.once('exit', () => resolve(null)));
    fs.rmSync(tmpDir, { recursive: true, force: true });
    throw new Error(`${err instanceof Error ? err.message : String(err)}\nServer stderr:\n${stderrBuf}`);
  }

  async function apiJson<T = Record<string, unknown>>(
    urlPath: string,
    options: { method?: string; token?: string; headers?: Record<string, string>; body?: unknown } = {}
  ): Promise<{ status: number; data: T }> {
    const headers: Record<string, string> = { ...(options.headers || {}) };
    if (options.token) headers.authorization = `Bearer ${options.token}`;
    if (options.body !== undefined) headers['content-type'] = 'application/json';
    const res = await fetch(`${baseUrl}${urlPath}`, {
      method: options.method || 'GET',
      headers,
      body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
    });
    const text = await res.text();
    let data: unknown = {};
    try {
      data = text ? JSON.parse(text) : {};
    } catch {
      data = { raw: text };
    }
    return { status: res.status, data: data as T };
  }

  async function apiMultipart<T = Record<string, unknown>>(
    urlPath: string,
    form: FormData,
    options: { token?: string; headers?: Record<string, string> } = {}
  ): Promise<{ status: number; data: T }> {
    const headers: Record<string, string> = { ...(options.headers || {}) };
    if (options.token) headers.authorization = `Bearer ${options.token}`;
    const res = await fetch(`${baseUrl}${urlPath}`, {
      method: 'POST',
      headers,
      body: form,
    });
    const text = await res.text();
    let data: unknown = {};
    try {
      data = text ? JSON.parse(text) : {};
    } catch {
      data = { raw: text };
    }
    return { status: res.status, data: data as T };
  }

  async function issueDemoToken(userId: string, orgId: string, role: string): Promise<string> {
    const res = await apiJson<{ token: string; error?: string }>('/api/auth/demo-session', {
      method: 'POST',
      body: { userId, orgId, role },
    });
    if (res.status !== 200 || !res.data.token) {
      throw new Error(`Failed to issue demo token for ${userId}/${orgId}/${role}: ${res.status} ${JSON.stringify(res.data)}`);
    }
    return res.data.token;
  }

  async function stop(): Promise<void> {
    if (child.exitCode === null && !child.killed) {
      const exited = new Promise((resolve) => child.once('exit', () => resolve(null)));
      child.kill();
      await exited;
    }
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }

  return { baseUrl, port, tmpDir, apiJson, apiMultipart, issueDemoToken, stop };
}
