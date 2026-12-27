import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import type { AddressInfo } from 'node:net';
import { createApp } from '../../../server.ts';
import { demoStore } from '../../../server/store.ts';

export interface InProcessServer {
  baseUrl: string;
  server: http.Server;
  requestRaw: (
    urlPath: string,
    options?: { method?: string; headers?: Record<string, string>; body?: Buffer | string }
  ) => Promise<{ status: number; headers: http.IncomingHttpHeaders; body: Buffer }>;
  apiJson: <T = Record<string, unknown>>(
    urlPath: string,
    options?: { method?: string; token?: string; headers?: Record<string, string>; body?: unknown }
  ) => Promise<{ status: number; data: T }>;
  apiMultipart: <T = Record<string, unknown>>(
    urlPath: string,
    fields: Record<string, string>,
    file?: { fieldName: string; filename: string; contentType: string; content: Buffer | string },
    options?: { token?: string; headers?: Record<string, string> }
  ) => Promise<{ status: number; data: T }>;
  issueDemoToken: (userId: string, orgId: string, role: string) => Promise<string>;
  resetDb: () => void;
  close: () => Promise<void>;
}

export function nodeHttpRequest(
  fullUrl: string,
  options: { method?: string; headers?: Record<string, string>; body?: Buffer | string } = {}
): Promise<{ status: number; headers: http.IncomingHttpHeaders; body: Buffer }> {
  return new Promise((resolve, reject) => {
    const parsed = new URL(fullUrl);
    const bodyBuf =
      options.body === undefined
        ? undefined
        : Buffer.isBuffer(options.body)
        ? options.body
        : Buffer.from(options.body, 'utf-8');
    const headers: Record<string, string> = { ...(options.headers || {}) };
    if (bodyBuf !== undefined && !headers['content-length'] && !headers['Content-Length']) {
      headers['content-length'] = String(bodyBuf.byteLength);
    }

    const req = http.request(
      {
        hostname: parsed.hostname,
        port: parsed.port,
        path: `${parsed.pathname}${parsed.search}`,
        method: options.method || 'GET',
        headers,
      },
      (res) => {
        const chunks: Buffer[] = [];
        res.on('data', (chunk) => chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk)));
        res.on('end', () => {
          resolve({
            status: res.statusCode || 500,
            headers: res.headers,
            body: Buffer.concat(chunks),
          });
        });
      }
    );
    req.on('error', reject);
    if (bodyBuf !== undefined) req.write(bodyBuf);
    req.end();
  });
}

export async function startInProcessServer(): Promise<InProcessServer> {
  const internalStore = demoStore as unknown as { dbFilePath: string; cache: unknown };
  const originalDbFilePath = internalStore.dbFilePath;
  const tempDbFilePath = path.join(
    os.tmpdir(),
    `gbfp-vitest-db-${process.pid}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}.json`
  );
  internalStore.dbFilePath = tempDbFilePath;
  internalStore.cache = null;
  demoStore.resetToSeed();
  const app = await createApp({ attachFrontend: false });
  const server = http.createServer(app);
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', () => resolve()));
  const { port } = server.address() as AddressInfo;
  const baseUrl = `http://127.0.0.1:${port}`;

  async function requestRaw(
    urlPath: string,
    options: { method?: string; headers?: Record<string, string>; body?: Buffer | string } = {}
  ) {
    return nodeHttpRequest(`${baseUrl}${urlPath}`, options);
  }

  async function apiJson<T = Record<string, unknown>>(
    urlPath: string,
    options: { method?: string; token?: string; headers?: Record<string, string>; body?: unknown } = {}
  ): Promise<{ status: number; data: T }> {
    const headers: Record<string, string> = { ...(options.headers || {}) };
    if (options.token) headers.authorization = `Bearer ${options.token}`;
    if (options.body !== undefined) headers['content-type'] = 'application/json';
    const res = await requestRaw(urlPath, {
      method: options.method || 'GET',
      headers,
      body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
    });
    const text = res.body.toString('utf-8');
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
    fields: Record<string, string>,
    file?: { fieldName: string; filename: string; contentType: string; content: Buffer | string },
    options: { token?: string; headers?: Record<string, string> } = {}
  ): Promise<{ status: number; data: T }> {
    const boundary = `----gbfpVitestBoundary${Date.now().toString(16)}`;
    const parts: Buffer[] = [];
    for (const [k, v] of Object.entries(fields)) {
      parts.push(
        Buffer.from(
          `--${boundary}\r\nContent-Disposition: form-data; name="${k}"\r\n\r\n${v}\r\n`,
          'utf-8'
        )
      );
    }
    if (file) {
      parts.push(
        Buffer.from(
          `--${boundary}\r\nContent-Disposition: form-data; name="${file.fieldName}"; filename="${file.filename}"\r\nContent-Type: ${file.contentType}\r\n\r\n`,
          'utf-8'
        )
      );
      parts.push(Buffer.isBuffer(file.content) ? file.content : Buffer.from(file.content, 'utf-8'));
      parts.push(Buffer.from('\r\n', 'utf-8'));
    }
    parts.push(Buffer.from(`--${boundary}--\r\n`, 'utf-8'));

    const headers: Record<string, string> = {
      ...(options.headers || {}),
      'content-type': `multipart/form-data; boundary=${boundary}`,
    };
    if (options.token) headers.authorization = `Bearer ${options.token}`;

    const res = await requestRaw(urlPath, {
      method: 'POST',
      headers,
      body: Buffer.concat(parts),
    });
    const text = res.body.toString('utf-8');
    let data: unknown = {};
    try {
      data = text ? JSON.parse(text) : {};
    } catch {
      data = { raw: text };
    }
    return { status: res.status, data: data as T };
  }

  async function issueDemoToken(userId: string, orgId: string, role: string): Promise<string> {
    const res = await apiJson<{ token: string }>('/api/auth/demo-session', {
      method: 'POST',
      body: { userId, orgId, role },
    });
    if (res.status !== 200 || !res.data.token) {
      throw new Error(`Demo token failed (${res.status}): ${JSON.stringify(res.data)}`);
    }
    return res.data.token;
  }

  function resetDb() {
    demoStore.resetToSeed();
  }

  async function close(): Promise<void> {
    await new Promise<void>((resolve) => server.close(() => resolve()));
    internalStore.dbFilePath = originalDbFilePath;
    internalStore.cache = null;
    try {
      if (fs.existsSync(tempDbFilePath)) fs.unlinkSync(tempDbFilePath);
    } catch {
      // ignore temp cleanup failure
    }
  }

  return { baseUrl, server, requestRaw, apiJson, apiMultipart, issueDemoToken, resetDb, close };
}
