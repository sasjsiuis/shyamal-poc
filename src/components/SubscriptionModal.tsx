import React, { useEffect, useRef, useState } from 'react';
import { Crown, KeyRound, MessageCircle, ShieldAlert, Sparkles, X } from 'lucide-react';
import { PRICING_PLANS, buildWhatsAppUpgradeUrl } from '../data/pricingPlans';
import { hydrateDeviceStorage } from '../utils/deviceStorage';

interface SubscriptionModalProps {
  isOpen: boolean;
  onClose: () => void;
  onActivated: () => void;
  reasonMessage?: string | null;
}

function normalizeClientKeyInput(rawValue: string): string {
  const cleaned = rawValue
    .replace(/[\u200B-\u200D\uFEFF\u00A0]/g, '')
    .replace(/[‐‑‒–—―−]/g, '-')
    .trim()
    .toUpperCase();

  const matched = cleaned.match(/\bMXB-(?:MON|3M|LIFE)-[A-Z0-9]{4}-[A-Z0-9]{4}\b/);
  if (matched) return matched[0];
  return cleaned.replace(/\s+/g, '');
}

export const SubscriptionModal: React.FC<SubscriptionModalProps> = ({
  isOpen,
  onClose,
  onActivated,
  reasonMessage,
}) => {
  const [licenseKey, setLicenseKey] = useState('');
  const [isActivating, setIsActivating] = useState(false);
  const [hasActivated, setHasActivated] = useState(false);
  const [message, setMessage] = useState<{ text: string; type: 'success' | 'error' } | null>(null);
  const closeTimerRef = useRef<number | null>(null);

  useEffect(() => {
    if (!isOpen) {
      if (closeTimerRef.current !== null) {
        window.clearTimeout(closeTimerRef.current);
        closeTimerRef.current = null;
      }
      setLicenseKey('');
      setIsActivating(false);
      setHasActivated(false);
      setMessage(null);
    }
    return () => {
      if (closeTimerRef.current !== null) {
        window.clearTimeout(closeTimerRef.current);
        closeTimerRef.current = null;
      }
    };
  }, [isOpen]);

  if (!isOpen) return null;

  const handleActivate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isActivating || hasActivated) return;

    const cleanKey = normalizeClientKeyInput(licenseKey);
    if (!cleanKey) {
      setMessage({ text: 'দয়া করে আপনার লাইসেন্স কি (License Key) লিখুন।', type: 'error' });
      return;
    }
    setLicenseKey(cleanKey);

    setIsActivating(true);
    setMessage(null);

    try {
      const { deviceId } = await hydrateDeviceStorage();
      const resp = await fetch('/api/subscription/activate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ deviceId, key: cleanKey }),
      });

      const rawText = await resp.text();
      let data: { success?: boolean; message?: string } = {};
      try {
        data = rawText ? JSON.parse(rawText) : {};
      } catch {
        data = {};
      }

      if (resp.ok && data.success) {
        setHasActivated(true);
        setMessage({ text: data.message || 'সাবস্ক্রিপশন সফলভাবে অ্যাক্টিভ হয়েছে!', type: 'success' });
        closeTimerRef.current = window.setTimeout(() => {
          closeTimerRef.current = null;
          onActivated();
        }, 900);
      } else {
        setMessage({
          text:
            data.message ||
            (!resp.ok
              ? `সার্ভার রেসপন্স ত্রুটি (${resp.status})। কিছুক্ষণ পর আবার চেষ্টা করুন।`
              : 'অ্যাক্টিভেশন ব্যর্থ হয়েছে। সঠিক কি দিন।'),
          type: 'error',
        });
      }
    } catch {
      setMessage({ text: 'সার্ভারে সংযোগ স্থাপন করা যায়নি। আবার চেষ্টা করুন।', type: 'error' });
    } finally {
      setIsActivating(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="সাবস্ক্রিপশন ও লাইসেন্স অ্যাক্টিভেশন"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 p-4 backdrop-blur-xs overflow-y-auto"
      onClick={onClose}
    >
      <div
        className="relative my-8 w-full max-w-2xl rounded-2xl border border-[#E5E7EB] bg-white p-6 shadow-2xl dark:border-[#1F2937] dark:bg-[#111827]"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="বন্ধ করুন"
          className="absolute right-4 top-4 flex h-9 w-9 cursor-pointer items-center justify-center rounded-lg text-[#64748B] hover:bg-slate-100 dark:hover:bg-gray-800"
        >
          <X className="h-5 w-5" />
        </button>

        <div className="mb-6 text-center">
          <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-xl bg-indigo-50 text-[#4F46E5] dark:bg-indigo-950/70 dark:text-indigo-400">
            <ShieldAlert className="h-6 w-6" />
          </div>
          <h2 className="text-[22px] font-bold tracking-tight text-[#0F172A] dark:text-slate-100">
            সাবস্ক্রিপশন প্রয়োজন
          </h2>
          <p className="mt-1.5 text-[14px] text-[#64748B] dark:text-slate-400">
            {reasonMessage ||
              'আপনার ২ বার ট্রায়াল ফ্রি কার্ড ডাউনলোড শেষ হয়েছে। bangla-times.com ও shyamalsylhet.net ছাড়া অন্য পোর্টালের কার্ড ডাউনলোড করতে নিচের প্ল্যান থেকে সাবস্ক্রিপশন কিনুন অথবা লাইসেন্স কি অ্যাক্টিভ করুন।'}
          </p>
        </div>

        {/* Pricing Quick Cards */}
        <div className="mb-6 grid grid-cols-1 gap-3 sm:grid-cols-3">
          {PRICING_PLANS.map((plan) => {
            const waUrl = buildWhatsAppUpgradeUrl(plan.title, plan.price);
            return (
              <div
                key={plan.id}
                className={`flex flex-col justify-between rounded-xl p-4 text-left transition-all ${
                  plan.highlighted
                    ? 'border-2 border-[#4F46E5] bg-indigo-50/40 dark:bg-indigo-950/30'
                    : 'border border-[#E5E7EB] bg-[#F7F8FA] dark:border-[#1F2937] dark:bg-[#0B0F19]'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-semibold text-[#4F46E5] dark:text-indigo-400">
                      {plan.kicker}
                    </span>
                    {plan.isLifetime && <Crown className="h-3.5 w-3.5 text-amber-500" />}
                  </div>
                  <h4 className="mt-1 text-[16px] font-bold text-[#0F172A] dark:text-slate-100">
                    {plan.title}
                  </h4>
                  <p className="mt-0.5 text-[18px] font-extrabold text-[#0F172A] tabular-nums dark:text-white">
                    {plan.price}
                  </p>
                  <p className="mt-2 text-[12px] text-[#64748B] dark:text-slate-400">
                    {plan.features[0]}
                  </p>
                </div>

                <div className="mt-4">
                  <a
                    href={waUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex h-9 w-full items-center justify-center gap-1.5 rounded-lg bg-[#4F46E5] px-3 text-[12.5px] font-semibold text-white transition-colors hover:bg-[#4338CA]"
                  >
                    <MessageCircle className="h-3.5 w-3.5" />
                    <span>কিনুন (WhatsApp)</span>
                  </a>
                </div>
              </div>
            );
          })}
        </div>

        {/* License Key Activation Form */}
        <form
          onSubmit={handleActivate}
          className="rounded-xl border border-[#E5E7EB] bg-[#F7F8FA] p-4 dark:border-[#1F2937] dark:bg-[#0B0F19]"
        >
          <label className="block text-[13.5px] font-bold text-[#0F172A] dark:text-slate-200">
            Enter License Key (লাইসেন্স কি বসান)
          </label>
          <p className="mt-0.5 text-[12px] text-[#64748B] dark:text-slate-400">
            আপনার কেনা ইউনিক লাইসেন্স কি এখানে দিয়ে অ্যাক্টিভ করুন।
          </p>

          <div className="mt-3 flex flex-col gap-2.5 sm:flex-row">
            <div className="relative flex-1">
              <KeyRound className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#64748B]" />
              <input
                type="text"
                value={licenseKey}
                onChange={(e) => setLicenseKey(e.target.value.toUpperCase())}
                placeholder="যেমন: MXB-MON-7K29-X8P1"
                className="h-11 w-full rounded-lg border border-[#E5E7EB] bg-white pl-10 pr-3 font-mono text-[14px] uppercase text-[#0F172A] placeholder:normal-case placeholder:text-[#64748B] focus:border-[#4F46E5] focus:outline-none dark:border-[#1F2937] dark:bg-[#111827] dark:text-slate-100"
              />
            </div>
            <button
              type="submit"
              disabled={isActivating || hasActivated}
              className="inline-flex h-11 shrink-0 cursor-pointer items-center justify-center gap-2 rounded-lg bg-[#10B981] px-5 text-[14px] font-semibold text-white transition-colors hover:bg-emerald-600 disabled:opacity-60"
            >
              <Sparkles className="h-4 w-4" />
              <span>
                {isActivating
                  ? 'অ্যাক্টিভ হচ্ছে...'
                  : hasActivated
                    ? 'অ্যাক্টিভ হয়েছে ✓'
                    : 'Activate Subscription'}
              </span>
            </button>
          </div>

          {message && (
            <div
              className={`mt-3 rounded-lg p-3 text-[13.5px] font-medium ${
                message.type === 'success'
                  ? 'bg-emerald-50 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300'
                  : 'bg-rose-50 text-rose-800 dark:bg-rose-950/60 dark:text-rose-300'
              }`}
            >
              {message.text}
            </div>
          )}
        </form>
      </div>
    </div>
  );
};
