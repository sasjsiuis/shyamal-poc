import { get, set } from 'idb-keyval';

const DEVICE_ID_KEY = 'mxb_device_id_v1';
const TRIAL_COUNT_KEY = 'mxb_trial_count_v1';
const MAX_LOCAL_TRIALS = 2;

let cachedMemoryDeviceId: string | null = null;
let cachedMemoryTrialCount = 0;

function generateDeviceId(): string {
  return 'dev_' + Math.random().toString(36).substring(2, 11) + '_' + Date.now().toString(36);
}

function clampTrials(val: unknown): number {
  const num = Number(val);
  if (!Number.isFinite(num) || num <= 0) return 0;
  return Math.min(MAX_LOCAL_TRIALS, Math.floor(num));
}

function readExistingSyncDeviceId(): string {
  if (cachedMemoryDeviceId) return cachedMemoryDeviceId;

  try {
    const fromLocal = localStorage.getItem(DEVICE_ID_KEY);
    if (fromLocal && fromLocal.trim()) {
      return fromLocal.trim();
    }
  } catch {
    // ignore localStorage read errors in restricted iframes
  }

  try {
    const fromSession = sessionStorage.getItem(DEVICE_ID_KEY);
    if (fromSession && fromSession.trim()) {
      return fromSession.trim();
    }
  } catch {
    // ignore sessionStorage read errors
  }

  return '';
}

function writeDeviceIdAllStores(deviceId: string): void {
  cachedMemoryDeviceId = deviceId;
  try {
    localStorage.setItem(DEVICE_ID_KEY, deviceId);
  } catch {
    // ignore
  }
  try {
    sessionStorage.setItem(DEVICE_ID_KEY, deviceId);
  } catch {
    // ignore
  }
  if (typeof window !== 'undefined') {
    void set(DEVICE_ID_KEY, deviceId).catch(() => {});
  }
}

export function getOrCreateDeviceId(): string {
  if (typeof window === 'undefined') return 'server-device';
  const existing = readExistingSyncDeviceId();
  if (existing) {
    writeDeviceIdAllStores(existing);
    return existing;
  }

  const freshId = generateDeviceId();
  writeDeviceIdAllStores(freshId);
  return freshId;
}

export function getStoredTrialCount(): number {
  if (typeof window === 'undefined') return 0;
  let localVal = 0;
  let sessionVal = 0;

  try {
    localVal = clampTrials(localStorage.getItem(TRIAL_COUNT_KEY));
  } catch {
    // ignore
  }
  try {
    sessionVal = clampTrials(sessionStorage.getItem(TRIAL_COUNT_KEY));
  } catch {
    // ignore
  }

  cachedMemoryTrialCount = Math.max(cachedMemoryTrialCount, localVal, sessionVal);
  return cachedMemoryTrialCount;
}

export function persistTrialCount(count: number): number {
  const next = Math.max(getStoredTrialCount(), clampTrials(count));
  cachedMemoryTrialCount = next;

  if (typeof window !== 'undefined') {
    try {
      localStorage.setItem(TRIAL_COUNT_KEY, String(next));
    } catch {
      // ignore
    }
    try {
      sessionStorage.setItem(TRIAL_COUNT_KEY, String(next));
    } catch {
      // ignore
    }
    void set(TRIAL_COUNT_KEY, next).catch(() => {});
  }

  return next;
}

export async function hydrateDeviceStorage(): Promise<{ deviceId: string; trialCount: number }> {
  if (typeof window === 'undefined') {
    return { deviceId: 'server-device', trialCount: 0 };
  }

  let idbDeviceId = '';
  let idbTrials = 0;

  try {
    const [storedId, storedTrials] = await Promise.all([
      get<string>(DEVICE_ID_KEY),
      get<number>(TRIAL_COUNT_KEY),
    ]);
    if (typeof storedId === 'string' && storedId.trim()) {
      idbDeviceId = storedId.trim();
    }
    idbTrials = clampTrials(storedTrials);
  } catch {
    // IndexedDB may be disabled in private browsing / strict iframes
  }

  const syncId = readExistingSyncDeviceId();
  const deviceId = syncId || idbDeviceId || generateDeviceId();
  writeDeviceIdAllStores(deviceId);

  const trialCount = persistTrialCount(idbTrials);
  return { deviceId, trialCount };
}

