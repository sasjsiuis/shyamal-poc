import type { IncomingMessage, ServerResponse } from 'node:http';
import { readJsonBody, sendJson, setApiCorsHeaders } from '../_lib/httpUtils.ts';
import { getDeviceTrialStatus } from '../_lib/subscriptionStore.ts';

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
    const deviceId = typeof body.deviceId === 'string' ? body.deviceId : '';
    const status = getDeviceTrialStatus(deviceId);
    sendJson(res, 200, status);
  } catch {
    sendJson(res, 400, { error: 'Invalid request body' });
  }
}
