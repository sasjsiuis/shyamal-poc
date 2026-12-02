const DEVICE_ID_KEY = 'mxb_device_id_v1';

export function getOrCreateDeviceId(): string {
  if (typeof window === 'undefined') return 'server-device';
  try {
    let id = localStorage.getItem(DEVICE_ID_KEY);
    if (!id) {
      id = 'dev_' + Math.random().toString(36).substring(2, 11) + '_' + Date.now().toString(36);
      localStorage.setItem(DEVICE_ID_KEY, id);
    }
    return id;
  } catch {
    return 'fallback_device_id';
  }
}
