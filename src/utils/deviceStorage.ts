const DEVICE_ID_KEY = 'mxb_device_id_v1';
let cachedMemoryDeviceId: string | null = null;

function generateDeviceId(): string {
  return 'dev_' + Math.random().toString(36).substring(2, 11) + '_' + Date.now().toString(36);
}

export function getOrCreateDeviceId(): string {
  if (typeof window === 'undefined') return 'server-device';
  if (cachedMemoryDeviceId) return cachedMemoryDeviceId;

  try {
    const fromLocal = localStorage.getItem(DEVICE_ID_KEY);
    if (fromLocal && fromLocal.trim()) {
      cachedMemoryDeviceId = fromLocal.trim();
      return cachedMemoryDeviceId;
    }
  } catch {
    // ignore localStorage read errors in restricted iframes
  }

  try {
    const fromSession = sessionStorage.getItem(DEVICE_ID_KEY);
    if (fromSession && fromSession.trim()) {
      cachedMemoryDeviceId = fromSession.trim();
      return cachedMemoryDeviceId;
    }
  } catch {
    // ignore sessionStorage read errors
  }

  const freshId = generateDeviceId();
  cachedMemoryDeviceId = freshId;

  try {
    localStorage.setItem(DEVICE_ID_KEY, freshId);
  } catch {
    // fallback to sessionStorage if localStorage write fails
  }
  try {
    sessionStorage.setItem(DEVICE_ID_KEY, freshId);
  } catch {
    // keep in-memory ID for the active session
  }

  return freshId;
}
