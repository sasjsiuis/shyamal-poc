import type { IncomingMessage, ServerResponse } from 'node:http';
import { readJsonBody, sendJson, setApiCorsHeaders } from '../_lib/httpUtils.ts';
import { processLicenseActivation } from '../_lib/subscriptionHttp.ts';

export default async function handler(req: IncomingMessage, res: ServerResponse) {
  setApiCorsHeaders(res, 'POST, OPTIONS');

  if (req.method === 'OPTIONS') {
    res.statusCode = 204;
    res.end();
    return;
  }

  if (req.method !== 'POST') {
    sendJson(res, 405, { success: false, message: 'Method not allowed' });
    return;
  }

  try {
    const body = await readJsonBody(req);
    const result = processLicenseActivation(req, res, body);
    sendJson(res, 200, result);
  } catch {
    sendJson(res, 400, { success: false, message: 'সঠিক JSON তথ্য পাওয়া যায়নি।' });
  }
}
