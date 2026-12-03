import type { IncomingMessage, ServerResponse } from 'node:http';
import { readJsonBody, sendJson, setApiCorsHeaders } from '../_lib/httpUtils.ts';
import { revokeLicenseKey } from '../_lib/subscriptionStore.ts';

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
    const key = typeof body.key === 'string' ? body.key : '';
    const success = revokeLicenseKey(key);
    sendJson(res, 200, {
      success,
      message: success ? 'লাইসেন্স সফলভাবে বাতিল করা হয়েছে।' : 'লাইসেন্স পাওয়া যায়নি।',
    });
  } catch {
    sendJson(res, 400, { success: false, message: 'Invalid request body' });
  }
}
