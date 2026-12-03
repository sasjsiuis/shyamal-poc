import type { IncomingMessage, ServerResponse } from 'node:http';
import { appendCookies, parseRequestCookies } from './httpUtils.ts';
import {
  activateLicenseKey,
  getDatabase,
  getDeviceTrialStatus,
  sanitizeDeviceId,
  verifyDownloadPermission,
} from './subscriptionStore.ts';

function readCookieDeviceTrials(cookieDeviceId: string): number {
  if (!cookieDeviceId) return 0;
  const db = getDatabase();
  return db.devices[cookieDeviceId]?.trialCount ?? 0;
}

export function processSubscriptionStatus(
  req: IncomingMessage,
  res: ServerResponse,
  body: Record<string, unknown>
) {
  const cookies = parseRequestCookies(req);
  const bodyDeviceId = sanitizeDeviceId(body.deviceId);
  const cookieDeviceId = sanitizeDeviceId(cookies.mxb_dev);
  const effectiveDeviceId = bodyDeviceId || cookieDeviceId;

  const cookieTrials = Math.max(
    Number(cookies.mxb_trials || 0) || 0,
    readCookieDeviceTrials(cookieDeviceId)
  );
  const clientTrials = Number(body.clientTrials || 0) || 0;

  const status = getDeviceTrialStatus(effectiveDeviceId, {
    cookieTrials,
    clientTrials,
    cookieLicenseKey: cookies.mxb_lic,
  });

  const cookieEntries: Array<{ name: string; value: string; maxAgeSeconds?: number }> = [];
  if (effectiveDeviceId) {
    cookieEntries.push({ name: 'mxb_dev', value: effectiveDeviceId });
  }
  cookieEntries.push({ name: 'mxb_trials', value: String(status.trialCount) });

  if (status.subscription && status.subscription.status === 'active') {
    cookieEntries.push({ name: 'mxb_lic', value: status.subscription.key });
  } else if (cookies.mxb_lic) {
    cookieEntries.push({ name: 'mxb_lic', value: '', maxAgeSeconds: 0 });
  }

  if (cookieEntries.length > 0) {
    appendCookies(req, res, cookieEntries);
  }

  return status;
}

export function processLicenseActivation(
  req: IncomingMessage,
  res: ServerResponse,
  body: Record<string, unknown>
) {
  const cookies = parseRequestCookies(req);
  const bodyDeviceId = sanitizeDeviceId(body.deviceId);
  const cookieDeviceId = sanitizeDeviceId(cookies.mxb_dev);
  const effectiveDeviceId = bodyDeviceId || cookieDeviceId;
  const key = typeof body.key === 'string' ? body.key : '';

  const result = activateLicenseKey(effectiveDeviceId, key);

  if (result.success && result.subscription) {
    appendCookies(req, res, [
      { name: 'mxb_dev', value: result.subscription.deviceId },
      { name: 'mxb_lic', value: result.subscription.key },
    ]);
  }

  return result;
}

export function processVerifyDownload(
  req: IncomingMessage,
  res: ServerResponse,
  body: Record<string, unknown>
) {
  const cookies = parseRequestCookies(req);
  const bodyDeviceId = sanitizeDeviceId(body.deviceId);
  const cookieDeviceId = sanitizeDeviceId(cookies.mxb_dev);
  const effectiveDeviceId = bodyDeviceId || cookieDeviceId;

  const cookieTrials = Math.max(
    Number(cookies.mxb_trials || 0) || 0,
    readCookieDeviceTrials(cookieDeviceId)
  );
  const clientTrials = Number(body.clientTrials || 0) || 0;
  const newsUrl = typeof body.newsUrl === 'string' ? body.newsUrl : '';

  const result = verifyDownloadPermission(effectiveDeviceId, newsUrl, {
    cookieTrials,
    clientTrials,
    cookieLicenseKey: cookies.mxb_lic,
  });

  const cookieEntries: Array<{ name: string; value: string; maxAgeSeconds?: number }> = [];
  if (effectiveDeviceId) {
    cookieEntries.push({ name: 'mxb_dev', value: effectiveDeviceId });
  }
  cookieEntries.push({ name: 'mxb_trials', value: String(result.trialCount) });

  if (result.subscription && result.subscription.status === 'active') {
    cookieEntries.push({ name: 'mxb_lic', value: result.subscription.key });
  } else if (cookies.mxb_lic) {
    cookieEntries.push({ name: 'mxb_lic', value: '', maxAgeSeconds: 0 });
  }

  if (cookieEntries.length > 0) {
    appendCookies(req, res, cookieEntries);
  }

  return result;
}
