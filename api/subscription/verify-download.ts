import type { IncomingMessage, ServerResponse } from 'node:http';
import { readJsonBody, sendJson, setApiCorsHeaders } from '../_lib/httpUtils.ts';
import { verifyDownloadPermission } from '../_lib/subscriptionStore.ts';

export default async function handler(req: IncomingMessage, res: ServerResponse) {
  setApiCorsHeaders(res, 'POST, OPTIONS');

  if (req.method === 'OPTIONS') {
    res.statusCode = 204;
    res.end();
    return;
  }

  if (req.method !== 'POST') {
    sendJson(res, 405, { allowed: false, message: 'Method not allowed' });
    return;
  }

  try {
    const body = await readJsonBody(req);
    const deviceId = typeof body.deviceId === 'string' ? body.deviceId : '';
    const newsUrl = typeof body.newsUrl === 'string' ? body.newsUrl : '';
    const result = verifyDownloadPermission(deviceId, newsUrl);
    sendJson(res, 200, result);
  } catch {
    sendJson(res, 400, { allowed: false, message: 'Invalid request body' });
  }
}
