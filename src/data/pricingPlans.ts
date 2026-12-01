export interface PricingPlan {
  id: string;
  kicker: string;
  title: string;
  price: string;
  features: string[];
  highlighted?: boolean;
  isLifetime?: boolean;
}

export const WHATSAPP_UPGRADE_PHONE = '8801787317251';
export const WHATSAPP_DISPLAY_PHONE = '+880 1787-317251';

export function buildWhatsAppUpgradeUrl(planTitle?: string, priceLabel?: string): string {
  const message =
    planTitle && priceLabel
      ? `আসসালামু আলাইকুম, আমি "${planTitle} — ${priceLabel}" প্যাকেজটি আপগ্রেড করতে চাই।`
      : 'আসসালামু আলাইকুম, আমি MXB ফটোকার্ডের প্রিমিয়াম প্যাকেজ সম্পর্কে জানতে ও আপগ্রেড করতে চাই।';

  return `https://wa.me/${WHATSAPP_UPGRADE_PHONE}?text=${encodeURIComponent(message)}`;
}

export const PRICING_PLANS: PricingPlan[] = [
  {
    id: 'monthly',
    kicker: 'মাসিক প্যাকেজ',
    title: '১ মাস',
    price: '৮০০ টাকা',
    features: ['২৫০টি ফটোকার্ড তৈরি করতে পারবেন।'],
  },
  {
    id: 'quarterly',
    kicker: 'জনপ্রিয় পছন্দ',
    title: '৩ মাস',
    price: '১,০০০ টাকা',
    features: ['আনলিমিটেড ফটোকার্ড তৈরি করতে পারবেন।'],
    highlighted: true,
  },
  {
    id: 'lifetime',
    kicker: 'এককালীন পেমেন্ট',
    title: 'লাইফটাইম (Lifetime)',
    price: '৩,০০০ টাকা',
    features: [
      'আনলিমিটেড ফটোকার্ড তৈরি করতে পারবেন।',
      'চাইলে আপনার নিজস্ব ফটোকার্ডও অ্যাড (যুক্ত) করে দেওয়া হবে।',
    ],
    isLifetime: true,
  },
];
