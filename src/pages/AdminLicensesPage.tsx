import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, Ban, CheckCircle2, Clock, KeyRound, RefreshCw, ShieldCheck } from 'lucide-react';
import { Footer } from '../components/Footer';
import { Navbar } from '../components/Navbar';
import { useToast } from '../components/Toast';

interface LicenseRecord {
  key: string;
  plan: 'monthly' | 'quarterly' | 'lifetime';
  planName: string;
  durationDays: number | null;
  status: 'unused' | 'active' | 'expired' | 'revoked';
  activatedByDevice?: string;
  activatedAt?: string;
  expiresAt?: string | null;
}

export const AdminLicensesPage: React.FC = () => {
  const { showToast } = useToast();
  const [licenses, setLicenses] = useState<LicenseRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<'all' | 'monthly' | 'quarterly' | 'lifetime'>('all');
  const [statusFilter, setStatusFilter] = useState<'all' | 'unused' | 'active' | 'expired' | 'revoked'>('all');

  const fetchLicenses = async () => {
    try {
      const resp = await fetch('/api/admin/licenses', { cache: 'no-store' });
      const data = await resp.json();
      if (data && Array.isArray(data.licenses)) {
        setLicenses(data.licenses);
      }
    } catch {
      showToast('লাইসেন্স তালিকা লোড করা যায়নি।', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchLicenses();
  }, []);

  const handleRevoke = async (key: string) => {
    if (!window.confirm(`আপনি কি নিশ্চিত যে "${key}" লাইসেন্সটি বাতিল (Revoke) করতে চান?`)) {
      return;
    }
    try {
      const resp = await fetch('/api/admin/revoke', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ key }),
      });
      const data = await resp.json();
      if (data.success) {
        showToast('লাইসেন্স সফলভাবে বাতিল করা হয়েছে।', 'success');
        fetchLicenses();
      } else {
        showToast(data.message || 'বাতিল করা যায়নি।', 'error');
      }
    } catch {
      showToast('সার্ভার ত্রুটি।', 'error');
    }
  };

  const filteredLicenses = licenses.filter((l) => {
    if (filter !== 'all' && l.plan !== filter) return false;
    if (statusFilter !== 'all' && l.status !== statusFilter) return false;
    return true;
  });

  const counts = {
    total: licenses.length,
    unused: licenses.filter((l) => l.status === 'unused').length,
    active: licenses.filter((l) => l.status === 'active').length,
    expired: licenses.filter((l) => l.status === 'expired').length,
    revoked: licenses.filter((l) => l.status === 'revoked').length,
  };

  return (
    <div className="flex min-h-screen flex-col bg-[#F7F8FA] text-[#0F172A] dark:bg-[#0B0F19] dark:text-slate-100">
      <Navbar />

      <main className="mx-auto max-w-[1280px] flex-1 px-4 py-10 sm:px-6">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-2 text-xs font-semibold text-[#4F46E5] dark:text-indigo-400">
              <ShieldCheck className="h-4 w-4" />
              <span>Admin Control Center</span>
            </div>
            <h1 className="text-[28px] font-bold tracking-tight text-[#0F172A] dark:text-white">
              License Key Management Dashboard
            </h1>
            <p className="text-[14px] text-[#64748B] dark:text-slate-400">
              মোট ৩০টি প্রি-জেনারেটেড লাইসেন্স কি (Monthly, 3 Months, Lifetime) এবং তাদের বর্তমান স্ট্যাটাস।
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => fetchLicenses()}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-[#E5E7EB] bg-white px-3.5 py-2 text-[13.5px] font-semibold text-[#0F172A] transition-colors hover:bg-slate-50 dark:border-[#1F2937] dark:bg-[#111827] dark:text-slate-100"
            >
              <RefreshCw className="h-4 w-4" />
              <span>রিফ্রেশ</span>
            </button>
            <Link
              to="/"
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#E5E7EB] bg-white px-4 py-2 text-[13.5px] font-semibold text-[#0F172A] transition-colors hover:bg-slate-50 dark:border-[#1F2937] dark:bg-[#111827] dark:text-slate-100"
            >
              <ArrowLeft className="h-4 w-4" />
              <span>হোমে ফিরুন</span>
            </Link>
          </div>
        </div>

        {/* Stats Grid */}
        <div className="mb-8 grid grid-cols-2 gap-3 sm:grid-cols-5">
          {[
            { label: 'মোট কি (Keys)', count: counts.total, color: 'text-indigo-600 dark:text-indigo-400' },
            { label: 'ব্যবহৃত নয় (Unused)', count: counts.unused, color: 'text-emerald-600 dark:text-emerald-400' },
            { label: 'সক্রিয় (Active)', count: counts.active, color: 'text-sky-600 dark:text-sky-400' },
            { label: 'মেয়াদোত্তীর্ণ (Expired)', count: counts.expired, color: 'text-amber-600 dark:text-amber-400' },
            { label: 'বাতিল (Revoked)', count: counts.revoked, color: 'text-rose-600 dark:text-rose-400' },
          ].map((stat) => (
            <div
              key={stat.label}
              className="rounded-xl border border-[#E5E7EB] bg-white p-4 shadow-2xs dark:border-[#1F2937] dark:bg-[#111827]"
            >
              <p className="text-[12px] font-medium text-[#64748B] dark:text-slate-400">{stat.label}</p>
              <p className={`mt-1 text-[24px] font-extrabold tabular-nums ${stat.color}`}>{stat.count}</p>
            </div>
          ))}
        </div>

        {/* Filters */}
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#E5E7EB] bg-white p-4 dark:border-[#1F2937] dark:bg-[#111827]">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-semibold text-[#64748B] dark:text-slate-400">প্ল্যান ফিল্টার:</span>
            {(['all', 'monthly', 'quarterly', 'lifetime'] as const).map((f) => (
              <button
                key={f}
                type="button"
                onClick={() => setFilter(f)}
                className={`cursor-pointer rounded-lg px-3 py-1.5 text-xs font-semibold uppercase transition-colors ${
                  filter === f
                    ? 'bg-[#4F46E5] text-white'
                    : 'bg-[#F7F8FA] text-[#64748B] hover:text-[#0F172A] dark:bg-[#0B0F19] dark:text-slate-400 dark:hover:text-slate-200'
                }`}
              >
                {f === 'all' ? 'সব প্ল্যান' : f}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-semibold text-[#64748B] dark:text-slate-400">স্ট্যাটাস:</span>
            {(['all', 'unused', 'active', 'expired', 'revoked'] as const).map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => setStatusFilter(s)}
                className={`cursor-pointer rounded-lg px-3 py-1.5 text-xs font-semibold uppercase transition-colors ${
                  statusFilter === s
                    ? 'bg-[#0F172A] text-white dark:bg-slate-200 dark:text-slate-900'
                    : 'bg-[#F7F8FA] text-[#64748B] hover:text-[#0F172A] dark:bg-[#0B0F19] dark:text-slate-400 dark:hover:text-slate-200'
                }`}
              >
                {s === 'all' ? 'সব স্ট্যাটাস' : s}
              </button>
            ))}
          </div>
        </div>

        {/* Licenses Table */}
        <div className="overflow-hidden rounded-xl border border-[#E5E7EB] bg-white shadow-sm dark:border-[#1F2937] dark:bg-[#111827]">
          {loading ? (
            <div className="p-12 text-center text-[#64748B]">লোড হচ্ছে...</div>
          ) : filteredLicenses.length === 0 ? (
            <div className="p-12 text-center text-[#64748B]">কোনো লাইসেন্স কি পাওয়া যায়নি।</div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-[13.5px]">
                <thead>
                  <tr className="border-b border-[#E5E7EB] bg-[#F7F8FA] text-[#64748B] dark:border-[#1F2937] dark:bg-[#0B0F19] dark:text-slate-400">
                    <th className="px-4 py-3 font-semibold">License Key</th>
                    <th className="px-4 py-3 font-semibold">Plan</th>
                    <th className="px-4 py-3 font-semibold">Status</th>
                    <th className="px-4 py-3 font-semibold">Device / User</th>
                    <th className="px-4 py-3 font-semibold">Activated At</th>
                    <th className="px-4 py-3 font-semibold">Expires At</th>
                    <th className="px-4 py-3 font-semibold text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E5E7EB] dark:divide-[#1F2937]">
                  {filteredLicenses.map((lic) => {
                    const isUnused = lic.status === 'unused';
                    const isActive = lic.status === 'active';
                    const isExpired = lic.status === 'expired';
                    const isRevoked = lic.status === 'revoked';

                    return (
                      <tr key={lic.key} className="transition-colors hover:bg-slate-50/70 dark:hover:bg-gray-800/40">
                        <td className="px-4 py-3 font-mono font-bold text-[#0F172A] dark:text-slate-100">
                          <span className="inline-flex items-center gap-1.5">
                            <KeyRound className="h-3.5 w-3.5 text-[#4F46E5]" />
                            {lic.key}
                          </span>
                        </td>
                        <td className="px-4 py-3 font-medium">
                          <span
                            className={`inline-flex items-center rounded-md px-2 py-0.5 text-[11.5px] font-semibold ${
                              lic.plan === 'lifetime'
                                ? 'bg-amber-50 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300'
                                : lic.plan === 'quarterly'
                                  ? 'bg-indigo-50 text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300'
                                  : 'bg-slate-100 text-slate-700 dark:bg-gray-800 dark:text-slate-300'
                            }`}
                          >
                            {lic.planName}
                          </span>
                        </td>
                        <td className="px-4 py-3">
                          <span
                            className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[11.5px] font-semibold ${
                              isUnused
                                ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300'
                                : isActive
                                  ? 'bg-sky-50 text-sky-700 dark:bg-sky-950/60 dark:text-sky-300'
                                  : isExpired
                                    ? 'bg-amber-50 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300'
                                    : 'bg-rose-50 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300'
                            }`}
                          >
                            {isUnused && <CheckCircle2 className="h-3 w-3" />}
                            {isActive && <ShieldCheck className="h-3 w-3" />}
                            {isExpired && <Clock className="h-3 w-3" />}
                            {isRevoked && <Ban className="h-3 w-3" />}
                            <span className="capitalize">{lic.status}</span>
                          </span>
                        </td>
                        <td className="px-4 py-3 font-mono text-xs text-[#64748B] dark:text-slate-400">
                          {lic.activatedByDevice ? lic.activatedByDevice : '—'}
                        </td>
                        <td className="px-4 py-3 text-xs text-[#64748B] tabular-nums dark:text-slate-400">
                          {lic.activatedAt ? new Date(lic.activatedAt).toLocaleString('bn-BD') : '—'}
                        </td>
                        <td className="px-4 py-3 text-xs text-[#64748B] tabular-nums dark:text-slate-400">
                          {lic.expiresAt
                            ? new Date(lic.expiresAt).toLocaleString('bn-BD')
                            : lic.plan === 'lifetime'
                              ? 'Lifetime (আজীবন)'
                              : lic.durationDays
                                ? `${lic.durationDays} দিন (অ্যাক্টিভের পর)`
                                : '—'}
                        </td>
                        <td className="px-4 py-3 text-right">
                          {!isRevoked && (
                            <button
                              type="button"
                              onClick={() => handleRevoke(lic.key)}
                              className="inline-flex cursor-pointer items-center gap-1 rounded-md border border-rose-200 bg-rose-50 px-2.5 py-1 text-xs font-semibold text-rose-700 transition-colors hover:bg-rose-100 dark:border-rose-900/60 dark:bg-rose-950/50 dark:text-rose-300"
                            >
                              <Ban className="h-3 w-3" />
                              <span>Revoke</span>
                            </button>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </main>

      <Footer />
    </div>
  );
};
