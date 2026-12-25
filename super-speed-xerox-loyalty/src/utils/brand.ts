import type { MembershipCategoryConfig, PublicConfig } from '../types/loyalty';

export const DEFAULT_CATEGORIES: MembershipCategoryConfig[] = [
  {
    name: 'Silver',
    color: '#64748B',
    badgeLabel: 'Silver Member',
    minPointsHint: 'Entry Tier',
    benefits: [
      'Earn loyalty points on Xerox, Print Out & Binding',
      'Digital membership card with unique QR code',
      'Access to seasonal member offers',
    ],
  },
  {
    name: 'Gold',
    color: '#D4AF37',
    badgeLabel: 'Gold Member',
    minPointsHint: '500+ Points (Admin Assigned)',
    benefits: [
      'Priority queue for urgent exam & bulk printing',
      'Bonus festive offers and binding discounts',
      'Dedicated WhatsApp order support',
    ],
  },
  {
    name: 'Platinum',
    color: '#7C3AED',
    badgeLabel: 'Platinum Member',
    minPointsHint: '1,500+ Points (Admin Assigned)',
    benefits: [
      'Higher reward redemptions on lamination & spiral binding',
      'Exclusive college/office bulk order pricing',
      'Early access to special loyalty campaigns',
    ],
  },
  {
    name: 'VIP',
    color: '#0B132B',
    badgeLabel: 'VIP Member',
    minPointsHint: 'Invite / Owner Assigned',
    benefits: [
      'Top-tier personalized printing & courier assistance',
      'Highest priority 24/7 Tamil Nadu delivery coordination',
      'Special VIP rewards and annual appreciation perks',
    ],
  },
];

export const DEFAULT_BRAND_CONFIG: PublicConfig = {
  brandName: 'SUPER SPEED XEROX',
  brandTagline: 'Thiruvarur – Fast Printing, Binding & 24/7 Door Delivery',
  phone: import.meta.env.VITE_BRAND_PHONE || '7094533248',
  whatsapp: import.meta.env.VITE_BRAND_WHATSAPP || '917094533248',
  email: import.meta.env.VITE_BRAND_EMAIL || 'superspeedxeroxtvr@gmail.com',
  address:
    import.meta.env.VITE_BRAND_ADDRESS ||
    'Kaveri Super Market - 1st Floor, Medical College Near, Thiruvarur, Tamil Nadu',
  businessHours: 'Open Daily • WhatsApp Orders & Tamil Nadu Door Delivery 24/7',
  pointsEarnRule:
    'Points are credited by our staff for every eligible bill at SUPER SPEED XEROX.',
  leaderboardEnabled: true,
  leaderboardTitle: 'Top Loyalty Champions',
  leaderboardLimit: 25,
  autoUpgradeEnabled: false,
  categories: DEFAULT_CATEGORIES,
};

export const STORE_SERVICES = [
  'Xerox',
  'Print Out',
  'Online Services',
  'Exam Materials',
  'Spiral Binding',
  'Lamination',
  'WhatsApp Orders',
  'Courier & Door Delivery',
];

export function buildWhatsAppLink(whatsappNumber: string, message?: string): string {
  const digits = whatsappNumber.replace(/\D/g, '');
  const intl = digits.length === 10 ? `91${digits}` : digits;
  const text = message ? `?text=${encodeURIComponent(message)}` : '';
  return `https://wa.me/${intl}${text}`;
}

export function buildMemberCardUrl(memberId: string): string {
  const base =
    (import.meta.env.VITE_PUBLIC_SITE_URL || '').trim().replace(/\/+$/, '') ||
    (typeof window !== 'undefined' ? window.location.origin : '');
  return `${base}/my-card?id=${encodeURIComponent(memberId.trim())}`;
}
