import type { IncomingMessage, ServerResponse } from 'node:http';
import { readJsonBody, sendJson, setApiCorsHeaders } from '../_lib/httpUtils.ts';
import { processSubscriptionStatus } from '../_lib/subscriptionHttp.ts';

export default async function handler(req: IncomingMessage, res: ServerResponse) {
  setApiCorsHeaders(res, 'POST, OPTIONS');

  if (req.method === 'OPTIONS') {
    res.statusCode = 204;
    res.end();
    return;
  }

  if (req.method !== 'POST') {
    sendJson(res, 405, { error: 'Method not allowed' });
    return;
  }

  try {
    const body = await readJsonBody(req);
    const status = processSubscriptionStatus(req, res, body);
    sendJson(res, 200, status);
  } catch {
    sendJson(res, 400, { error: 'Invalid request body' });
  }
}
