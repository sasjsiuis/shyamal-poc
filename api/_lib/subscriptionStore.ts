import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

export interface LicenseKeyRecord {
  key: string;
  plan: 'monthly' | 'quarterly' | 'lifetime';
  planName: string;
  durationDays: number | null; // null for lifetime
  status: 'unused' | 'active' | 'expired' | 'revoked';
  activatedByDevice?: string;
  activatedAt?: string; // ISO string
  expiresAt?: string | null; // ISO string
}

export interface DeviceSubscription {
  deviceId: string;
  key: string;
  plan: 'monthly' | 'quarterly' | 'lifetime';
  planName: string;
  activatedAt: string;
  expiresAt: string | null;
  status: 'active' | 'expired' | 'revoked';
  trialCount?: number;
}

export const MAX_FREE_TRIALS = 2;

interface DatabaseSchema {
  licenses: LicenseKeyRecord[];
  devices: Record<string, DeviceSubscription>;
}

const PRIMARY_DATA_DIR = path.join(process.cwd(), 'data');
const PRIMARY_DB_FILE = path.join(PRIMARY_DATA_DIR, 'licenses.json');
const TMP_DATA_DIR = path.join(os.tmpdir(), 'mxb-photocard-data');
const TMP_DB_FILE = path.join(TMP_DATA_DIR, 'licenses.json');

let memoryFallbackDb: DatabaseSchema | null = null;

const INITIAL_KEYS: Array<{ key: string; plan: 'monthly' | 'quarterly' | 'lifetime'; planName: string; durationDays: number | null }> = [
  // 10 Monthly Keys
  { key: 'MXB-MON-7K29-X8P1', plan: 'monthly', planName: 'Monthly Subscription', durationDays: 30 },
  { key: 'MXB-MON-3W82-M9Q4', plan: 'monthly', planName: 'Monthly Subscription', durationDays: 30 },
  { key: 'MXB-MON-5F16-H2J8', plan: 'monthly', planName: 'Monthly Subscription', durationDays: 30 },
  { key: 'MXB-MON-89L3-V4N2', plan: 'monthly', planName: 'Monthly Subscription', durationDays: 30 },
  { key: 'MXB-MON-4X71-P6K5', plan: 'monthly', planName: 'Monthly Subscription', durationDays: 30 },
  { key: 'MXB-MON-6R92-T1Q9', plan: 'monthly', planName: 'Monthly Subscription', durationDays: 30 },
  { key: 'MXB-MON-2H45-N8L3', plan: 'monthly', planName: 'Monthly Subscription', durationDays: 30 },
  { key: 'MXB-MON-9C18-K7W4', plan: 'monthly', planName: 'Monthly Subscription', durationDays: 30 },
  { key: 'MXB-MON-1Y63-J5B7', plan: 'monthly', planName: 'Monthly Subscription', durationDays: 30 },
  { key: 'MXB-MON-8D24-F3X6', plan: 'monthly', planName: 'Monthly Subscription', durationDays: 30 },

  // 10 Quarterly (3 Months) Keys
  { key: 'MXB-3M-9V41-K2L6', plan: 'quarterly', planName: '3 Months Subscription', durationDays: 90 },
  { key: 'MXB-3M-5R83-N1H7', plan: 'quarterly', planName: '3 Months Subscription', durationDays: 90 },
  { key: 'MXB-3M-2X64-P8J9', plan: 'quarterly', planName: '3 Months Subscription', durationDays: 90 },
  { key: 'MXB-3M-7T12-W4Q3', plan: 'quarterly', planName: '3 Months Subscription', durationDays: 90 },
  { key: 'MXB-3M-4K95-L6M1', plan: 'quarterly', planName: '3 Months Subscription', durationDays: 90 },
  { key: 'MXB-3M-8H37-C2V5', plan: 'quarterly', planName: '3 Months Subscription', durationDays: 90 },
  { key: 'MXB-3M-1F59-B9X4', plan: 'quarterly', planName: '3 Months Subscription', durationDays: 90 },
  { key: 'MXB-3M-6D28-J7R2', plan: 'quarterly', planName: '3 Months Subscription', durationDays: 90 },
  { key: 'MXB-3M-3Y81-G5K8', plan: 'quarterly', planName: '3 Months Subscription', durationDays: 90 },
  { key: 'MXB-3M-0W74-T9N6', plan: 'quarterly', planName: '3 Months Subscription', durationDays: 90 },

  // 10 Lifetime Keys
  { key: 'MXB-LIFE-2X65-J8D3', plan: 'lifetime', planName: 'Lifetime Subscription', durationDays: null },
  { key: 'MXB-LIFE-9C14-T4F2', plan: 'lifetime', planName: 'Lifetime Subscription', durationDays: null },
  { key: 'MXB-LIFE-5H87-K1L9', plan: 'lifetime', planName: 'Lifetime Subscription', durationDays: null },
  { key: 'MXB-LIFE-3V26-N7P1', plan: 'lifetime', planName: 'Lifetime Subscription', durationDays: null },
  { key: 'MXB-LIFE-7M49-W2Q8', plan: 'lifetime', planName: 'Lifetime Subscription', durationDays: null },
  { key: 'MXB-LIFE-1R35-X6J4', plan: 'lifetime', planName: 'Lifetime Subscription', durationDays: null },
  { key: 'MXB-LIFE-8K92-C3H7', plan: 'lifetime', planName: 'Lifetime Subscription', durationDays: null },
  { key: 'MXB-LIFE-4B18-F9V6', plan: 'lifetime', planName: 'Lifetime Subscription', durationDays: null },
  { key: 'MXB-LIFE-6P73-L5G2', plan: 'lifetime', planName: 'Lifetime Subscription', durationDays: null },
  { key: 'MXB-LIFE-0Q51-D8N4', plan: 'lifetime', planName: 'Lifetime Subscription', durationDays: null },
];

export function sanitizeDeviceId(rawDeviceId: unknown): string {
  const cleaned = String(rawDeviceId || '')
    .trim()
    .slice(0, 128);
  if (!cleaned || !/^[A-Za-z0-9_.:-]+$/.test(cleaned)) {
    return '';
  }
  return cleaned;
}

export function normalizeLicenseKey(rawKey: unknown): string {
  const cleaned = String(rawKey || '')
    .replace(/[\u200B-\u200D\uFEFF\u00A0]/g, '')
    .replace(/[‐‑‒–—―−]/g, '-')
    .trim()
    .toUpperCase();

  const matchedPattern = cleaned.match(/\bMXB-(?:MON|3M|LIFE)-[A-Z0-9]{4}-[A-Z0-9]{4}\b/);
  if (matchedPattern) {
    return matchedPattern[0];
  }

  return cleaned.replace(/\s+/g, '').slice(0, 64);
}

function createInitialDb(): DatabaseSchema {
  return {
    licenses: INITIAL_KEYS.map((k) => ({
      ...k,
      status: 'unused',
    })),
    devices: {},
  };
}

function readJsonFile(filePath: string): DatabaseSchema | null {
  try {
    if (!fs.existsSync(filePath)) return null;
    const raw = fs.readFileSync(filePath, 'utf-8');
    const parsed = JSON.parse(raw);
    if (parsed && Array.isArray(parsed.licenses) && parsed.devices && typeof parsed.devices === 'object') {
      return parsed as DatabaseSchema;
    }
  } catch (err) {
    console.error(`Error reading licenses DB (${filePath}):`, err);
  }
  return null;
}

function writeAtomic(dir: string, filePath: string, db: DatabaseSchema): boolean {
  try {
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
    const serialized = JSON.stringify(db, null, 2);
    const tmpWritePath = `${filePath}.${process.pid}.tmp`;
    fs.writeFileSync(tmpWritePath, serialized, 'utf-8');
    fs.renameSync(tmpWritePath, filePath);
    return true;
  } catch {
    return false;
  }
}

function ensureDb(): DatabaseSchema {
  const primary = readJsonFile(PRIMARY_DB_FILE);
  if (primary) {
    memoryFallbackDb = primary;
    return primary;
  }

  const tmp = readJsonFile(TMP_DB_FILE);
  if (tmp) {
    memoryFallbackDb = tmp;
    return tmp;
  }

  if (memoryFallbackDb) {
    return memoryFallbackDb;
  }

  const initialDb = createInitialDb();
  memoryFallbackDb = initialDb;
  saveDb(initialDb);
  return initialDb;
}

function saveDb(db: DatabaseSchema) {
  memoryFallbackDb = db;
  if (writeAtomic(PRIMARY_DATA_DIR, PRIMARY_DB_FILE, db)) {
    return;
  }
  if (!writeAtomic(TMP_DATA_DIR, TMP_DB_FILE, db)) {
    console.error('Error writing licenses DB to both primary and tmp paths');
  }
}

export function getDatabase(): DatabaseSchema {
  return ensureDb();
}

export function checkAndUpdateDeviceSubscription(deviceId: string): DeviceSubscription | null {
  const safeDeviceId = sanitizeDeviceId(deviceId);
  if (!safeDeviceId) return null;
  const db = ensureDb();
  const sub = db.devices[safeDeviceId];
  if (!sub) return null;

  if (sub.status === 'active' && sub.expiresAt) {
    const now = new Date();
    const expiry = new Date(sub.expiresAt);
    if (now > expiry) {
      sub.status = 'expired';
      const lic = db.licenses.find((l) => l.key === sub.key);
      if (lic) {
        lic.status = 'expired';
      }
      saveDb(db);
    }
  }

  return sub.status === 'active' ? sub : null;
}

export function activateLicenseKey(deviceId: string, rawKey: string): { success: boolean; message: string; subscription?: DeviceSubscription } {
  const safeDeviceId = sanitizeDeviceId(deviceId);
  const cleanKey = normalizeLicenseKey(rawKey);
  if (!safeDeviceId || !cleanKey) {
    return { success: false, message: 'সঠিক ডিভাইস আইডি বা লাইসেন্স কি প্রদান করা হয়নি।' };
  }

  const db = ensureDb();
  const lic = db.licenses.find((l) => l.key.toUpperCase() === cleanKey);

  if (!lic) {
    return { success: false, message: 'অবৈধ লাইসেন্স কি! দয়া করে সঠিক কি দিন।' };
  }

  if (lic.status === 'revoked') {
    return { success: false, message: 'এই লাইসেন্স কি বাতিল (Revoke) করা হয়েছে।' };
  }

  if (lic.status === 'active') {
    if (lic.expiresAt && new Date() > new Date(lic.expiresAt)) {
      lic.status = 'expired';
      if (lic.activatedByDevice && db.devices[lic.activatedByDevice]?.key === lic.key) {
        db.devices[lic.activatedByDevice].status = 'expired';
      }
      saveDb(db);
      return { success: false, message: 'এই লাইসেন্স কিটির মেয়াদ শেষ হয়ে গেছে।' };
    }

    if (lic.activatedByDevice === safeDeviceId) {
      const existingSub = db.devices[safeDeviceId];
      if (existingSub && existingSub.status === 'active' && existingSub.key === lic.key) {
        return { success: true, message: 'আপনার সাবস্ক্রিপশন ইতিমধ্যে অ্যাক্টিভ রয়েছে।', subscription: existingSub };
      }
      const restoredSub: DeviceSubscription = {
        deviceId: safeDeviceId,
        key: lic.key,
        plan: lic.plan,
        planName: lic.planName,
        activatedAt: lic.activatedAt || new Date().toISOString(),
        expiresAt: lic.expiresAt ?? null,
        status: 'active',
        trialCount: existingSub?.trialCount ?? 0,
      };
      db.devices[safeDeviceId] = restoredSub;
      saveDb(db);
      return { success: true, message: 'আপনার সাবস্ক্রিপশন ইতিমধ্যে অ্যাক্টিভ রয়েছে।', subscription: restoredSub };
    }
    return { success: false, message: 'এই লাইসেন্স কি ইতোমধ্যে অন্য কোনো ডিভাইসে ব্যবহার করা হয়েছে।' };
  }

  if (lic.status === 'expired') {
    return { success: false, message: 'এই লাইসেন্স কিটির মেয়াদ শেষ হয়ে গেছে।' };
  }

  // Activate license
  const now = new Date();
  let expiresAt: string | null = null;

  if (lic.durationDays !== null) {
    const expDate = new Date(now.getTime());
    expDate.setDate(expDate.getDate() + lic.durationDays);
    expiresAt = expDate.toISOString();
  }

  lic.status = 'active';
  lic.activatedByDevice = safeDeviceId;
  lic.activatedAt = now.toISOString();
  lic.expiresAt = expiresAt;

  const existingTrialCount = db.devices[safeDeviceId]?.trialCount ?? 0;
  const subscription: DeviceSubscription = {
    deviceId: safeDeviceId,
    key: lic.key,
    plan: lic.plan,
    planName: lic.planName,
    activatedAt: now.toISOString(),
    expiresAt,
    status: 'active',
    trialCount: existingTrialCount,
  };

  db.devices[safeDeviceId] = subscription;
  saveDb(db);

  return { success: true, message: 'অভিনন্দন! সাবস্ক্রিপশন সফলভাবে অ্যাক্টিভ হয়েছে।', subscription };
}

export function revokeLicenseKey(key: string): boolean {
  const cleanKey = normalizeLicenseKey(key);
  if (!cleanKey) return false;
  const db = ensureDb();
  const lic = db.licenses.find((l) => l.key.toUpperCase() === cleanKey);
  if (!lic) return false;

  lic.status = 'revoked';
  if (lic.activatedByDevice && db.devices[lic.activatedByDevice]) {
    if (db.devices[lic.activatedByDevice].key === lic.key) {
      db.devices[lic.activatedByDevice].status = 'revoked';
    }
  }
  saveDb(db);
  return true;
}

export function getDeviceTrialStatus(deviceId: string): {
  active: boolean;
  subscription: DeviceSubscription | null;
  trialCount: number;
  trialLimit: number;
  remainingTrials: number;
} {
  const safeDeviceId = sanitizeDeviceId(deviceId);
  const activeSub = checkAndUpdateDeviceSubscription(safeDeviceId);
  if (activeSub) {
    return {
      active: true,
      subscription: activeSub,
      trialCount: activeSub.trialCount ?? MAX_FREE_TRIALS,
      trialLimit: MAX_FREE_TRIALS,
      remainingTrials: 0,
    };
  }

  const db = ensureDb();
  const devRecord = safeDeviceId ? db.devices[safeDeviceId] : undefined;
  const used = Math.min(MAX_FREE_TRIALS, devRecord?.trialCount ?? 0);
  return {
    active: false,
    subscription: null,
    trialCount: used,
    trialLimit: MAX_FREE_TRIALS,
    remainingTrials: Math.max(0, MAX_FREE_TRIALS - used),
  };
}

const FREE_PARTNER_HOSTS = ['bangla-times.com', 'shyamalsylhet.net'] as const;

export function isFreePartnerPortalUrl(rawUrl: unknown): boolean {
  const input = String(rawUrl || '').trim();
  if (!input || input.length > 2048) return false;
  const candidate = /^https?:\/\//i.test(input) ? input : `https://${input}`;
  try {
    const parsed = new URL(candidate);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') return false;
    const hostname = parsed.hostname.toLowerCase().replace(/\.+$/, '');
    return FREE_PARTNER_HOSTS.some(
      (allowed) => hostname === allowed || hostname.endsWith(`.${allowed}`)
    );
  } catch {
    return false;
  }
}

export function verifyDownloadPermission(
  deviceId: string,
  rawNewsUrl?: string
): {
  allowed: boolean;
  isTrial: boolean;
  isPartnerFree: boolean;
  trialCount: number;
  trialLimit: number;
  remainingTrials: number;
  subscription: DeviceSubscription | null;
  message: string;
} {
  const safeDeviceId = sanitizeDeviceId(deviceId);
  if (!safeDeviceId) {
    return {
      allowed: false,
      isTrial: false,
      isPartnerFree: false,
      trialCount: MAX_FREE_TRIALS,
      trialLimit: MAX_FREE_TRIALS,
      remainingTrials: 0,
      subscription: null,
      message: 'Device ID missing',
    };
  }

  const sub = checkAndUpdateDeviceSubscription(safeDeviceId);
  const db = ensureDb();

  if (sub && sub.status === 'active') {
    return {
      allowed: true,
      isTrial: false,
      isPartnerFree: false,
      trialCount: sub.trialCount ?? MAX_FREE_TRIALS,
      trialLimit: MAX_FREE_TRIALS,
      remainingTrials: 0,
      subscription: sub,
      message: 'Active subscription',
    };
  }

  const devRecordExisting = db.devices[safeDeviceId];
  const existingTrials = Math.min(MAX_FREE_TRIALS, devRecordExisting?.trialCount ?? 0);

  if (isFreePartnerPortalUrl(rawNewsUrl)) {
    return {
      allowed: true,
      isTrial: false,
      isPartnerFree: true,
      trialCount: existingTrials,
      trialLimit: MAX_FREE_TRIALS,
      remainingTrials: Math.max(0, MAX_FREE_TRIALS - existingTrials),
      subscription: null,
      message: 'ফ্রি পার্টনার পোর্টাল — আনলিমিটেড ফ্রি ডাউনলোড',
    };
  }

  let devRecord = devRecordExisting;
  if (!devRecord) {
    devRecord = {
      deviceId: safeDeviceId,
      key: '',
      plan: 'monthly',
      planName: 'Trial',
      activatedAt: new Date().toISOString(),
      expiresAt: null,
      status: 'expired',
      trialCount: 0,
    };
    db.devices[safeDeviceId] = devRecord;
  }

  const currentTrials = devRecord.trialCount ?? 0;
  if (currentTrials < MAX_FREE_TRIALS) {
    devRecord.trialCount = currentTrials + 1;
    saveDb(db);
    const remaining = MAX_FREE_TRIALS - devRecord.trialCount;
    return {
      allowed: true,
      isTrial: true,
      isPartnerFree: false,
      trialCount: devRecord.trialCount,
      trialLimit: MAX_FREE_TRIALS,
      remainingTrials: remaining,
      subscription: null,
      message: `ট্রায়াল ফ্রি (${devRecord.trialCount}/${MAX_FREE_TRIALS}) ডাউনলোড সফল হয়েছে`,
    };
  }

  return {
    allowed: false,
    isTrial: false,
    isPartnerFree: false,
    trialCount: currentTrials,
    trialLimit: MAX_FREE_TRIALS,
    remainingTrials: 0,
    subscription: null,
    message:
      'আপনার ২ বার ট্রায়াল ফ্রি শেষ হয়েছে। bangla-times.com ও shyamalsylhet.net ছাড়া অন্য পোর্টালের কার্ড ডাউনলোড করতে সাবস্ক্রিপশন আপগ্রেড করুন।',
  };
}

