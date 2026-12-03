const FREE_PARTNER_PORTAL_HOSTS = [
  { host: 'bangla-times.com', label: 'Bangla Times (bangla-times.com)' },
  { host: 'shyamalsylhet.net', label: 'শ্যামল সিলেট (shyamalsylhet.net)' },
] as const;

export function parsePartnerPortalHost(rawUrl: unknown): { host: string; label: string } | null {
  const input = String(rawUrl || '').trim();
  if (!input || input.length > 2048) return null;
  const candidate = /^https?:\/\//i.test(input) ? input : `https://${input}`;
  try {
    const parsed = new URL(candidate);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') return null;
    const hostname = parsed.hostname.toLowerCase().replace(/\.+$/, '');
    const matched = FREE_PARTNER_PORTAL_HOSTS.find(
      (item) => hostname === item.host || hostname.endsWith(`.${item.host}`)
    );
    return matched ? { host: hostname, label: matched.label } : null;
  } catch {
    return null;
  }
}

export function isFreePartnerPortalUrl(rawUrl: unknown): boolean {
  return parsePartnerPortalHost(rawUrl) !== null;
}

export function getFreePartnerPortalLabel(rawUrl: unknown): string | null {
  return parsePartnerPortalHost(rawUrl)?.label ?? null;
}
