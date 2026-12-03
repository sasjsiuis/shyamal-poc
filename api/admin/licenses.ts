import type { IncomingMessage, ServerResponse } from 'node:http';
import { sendJson, setApiCorsHeaders } from '../_lib/httpUtils.ts';
import { getDatabase } from '../_lib/subscriptionStore.ts';

export default function handler(req: IncomingMessage, res: ServerResponse) {
  setApiCorsHeaders(res, 'GET, OPTIONS');

  if (req.method === 'OPTIONS') {
    res.statusCode = 204;
    res.end();
    return;
  }

  if (req.method !== 'GET') {
    sendJson(res, 405, { error: 'Method not allowed' });
    return;
  }

  const db = getDatabase();
  sendJson(res, 200, { licenses: db.licenses, devices: db.devices });
}
