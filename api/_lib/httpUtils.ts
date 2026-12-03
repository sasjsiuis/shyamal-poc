import type { IncomingMessage, ServerResponse } from 'node:http';

const MAX_JSON_BODY_BYTES = 16 * 1024;

export function setApiCorsHeaders(res: ServerResponse, methods = 'GET, POST, OPTIONS') {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', methods);
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  res.setHeader('Cache-Control', 'no-store');
}

export function sendJson(res: ServerResponse, statusCode: number, payload: unknown) {
  res.statusCode = statusCode;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.end(JSON.stringify(payload));
}

export function parseRequestCookies(req: IncomingMessage): Record<string, string> {
  const header = req.headers.cookie;
  const out: Record<string, string> = {};
  if (!header || typeof header !== 'string') return out;
  const parts = header.split(';');
  for (const part of parts) {
    const idx = part.indexOf('=');
    if (idx <= 0) continue;
    const key = part.slice(0, idx).trim();
    const val = part.slice(idx + 1).trim();
    if (!key) continue;
    try {
      out[key] = decodeURIComponent(val);
    } catch {
      out[key] = val;
    }
  }
  return out;
}

function isHttpsRequest(req: IncomingMessage): boolean {
  const xfProto = req.headers['x-forwarded-proto'];
  if (typeof xfProto === 'string' && xfProto.toLowerCase().includes('https')) return true;
  const socket = req.socket as { encrypted?: boolean } | undefined;
  if (socket?.encrypted) return true;
  const origin = req.headers.origin;
  if (typeof origin === 'string' && origin.toLowerCase().startsWith('https://')) return true;
  const referer = req.headers.referer;
  if (typeof referer === 'string' && referer.toLowerCase().startsWith('https://')) return true;
  return false;
}

export function appendCookies(
  req: IncomingMessage,
  res: ServerResponse,
  entries: Array<{ name: string; value: string; maxAgeSeconds?: number }>
) {
  const secure = isHttpsRequest(req);
  const attrs = secure
    ? 'Path=/; HttpOnly; SameSite=None; Secure'
    : 'Path=/; HttpOnly; SameSite=Lax';

  const newHeaders = entries.map(({ name, value, maxAgeSeconds = 60 * 60 * 24 * 365 }) => {
    return `${name}=${encodeURIComponent(value)}; Max-Age=${maxAgeSeconds}; ${attrs}`;
  });

  const existing = res.getHeader('Set-Cookie');
  const existingList = Array.isArray(existing)
    ? existing.map(String)
    : existing
      ? [String(existing)]
      : [];

  res.setHeader('Set-Cookie', [...existingList, ...newHeaders]);
}

export async function readJsonBody(req: IncomingMessage): Promise<Record<string, unknown>> {
  const preParsed = (req as IncomingMessage & { body?: unknown }).body;
  if (preParsed && typeof preParsed === 'object' && !Buffer.isBuffer(preParsed)) {
    return preParsed as Record<string, unknown>;
  }
  if (typeof preParsed === 'string') {
    const parsed = JSON.parse(preParsed);
    if (parsed && typeof parsed === 'object') return parsed as Record<string, unknown>;
    return {};
  }

  return new Promise((resolve, reject) => {
    const chunks: Buffer[] = [];
    let total = 0;
    req.on('data', (chunk: Buffer | string) => {
      const buf = typeof chunk === 'string' ? Buffer.from(chunk, 'utf-8') : chunk;
      total += buf.byteLength;
      if (total > MAX_JSON_BODY_BYTES) {
        req.destroy();
        reject(new Error('Payload too large'));
        return;
      }
      chunks.push(buf);
    });
    req.on('end', () => {
      if (total === 0) {
        resolve({});
        return;
      }
      try {
        const raw = Buffer.concat(chunks).toString('utf-8').trim();
        if (!raw) {
          resolve({});
          return;
        }
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
          resolve(parsed as Record<string, unknown>);
        } else {
          reject(new Error('Invalid JSON object'));
        }
      } catch {
        reject(new Error('Malformed JSON'));
      }
    });
    req.on('error', (err) => reject(err));
  });
}
