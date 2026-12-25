import type { TransactionType } from '../types/loyalty';

export function formatPoints(points: number): string {
  return new Intl.NumberFormat('en-IN').format(Number.isFinite(points) ? points : 0);
}

export function formatPhoneDisplay(phone: string): string {
  const digits = phone.replace(/\D/g, '');
  const ten = digits.length > 10 && digits.startsWith('91') ? digits.slice(2) : digits;
  if (ten.length === 10) {
    return `+91 ${ten.slice(0, 5)} ${ten.slice(5)}`;
  }
  return phone;
}

export function formatDateTime(iso: string): string {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return new Intl.DateTimeFormat('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(d);
}

export function formatDateShort(iso: string): string {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return new Intl.DateTimeFormat('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(d);
}

export function isCreditTransaction(type: TransactionType): boolean {
  return type === 'EARN' || type === 'ADJUST_ADD';
}

export function getTransactionMeta(type: TransactionType): {
  label: string;
  sign: '+' | '-';
  badgeClass: string;
} {
  switch (type) {
    case 'EARN':
      return {
        label: 'Earned',
        sign: '+',
        badgeClass: 'bg-emerald-50 text-emerald-700 border-emerald-200',
      };
    case 'ADJUST_ADD':
      return {
        label: 'Admin Bonus',
        sign: '+',
        badgeClass: 'bg-royal-50 text-royal-700 border-royal-200',
      };
    case 'REDEEM':
      return {
        label: 'Redeemed',
        sign: '-',
        badgeClass: 'bg-amber-50 text-amber-800 border-amber-200',
      };
    case 'ADJUST_DEDUCT':
      return {
        label: 'Adjusted (-)',
        sign: '-',
        badgeClass: 'bg-rose-50 text-rose-700 border-rose-200',
      };
    default:
      return {
        label: type,
        sign: '+',
        badgeClass: 'bg-slate-50 text-slate-700 border-slate-200',
      };
  }
}

export function getCategoryStyle(category: string): {
  pill: string;
  cardAccent: string;
  ring: string;
} {
  const key = category.trim().toLowerCase();
  if (key === 'vip') {
    return {
      pill: 'bg-navy-900 text-gold-300 border-gold-500/40',
      cardAccent: 'from-gold-300 via-gold-500 to-gold-700',
      ring: 'ring-gold-400/70',
    };
  }
  if (key === 'platinum') {
    return {
      pill: 'bg-royal-900 text-purple-100 border-purple-400/40',
      cardAccent: 'from-purple-200 via-royal-500 to-indigo-400',
      ring: 'ring-royal-400/70',
    };
  }
  if (key === 'gold') {
    return {
      pill: 'bg-gold-100 text-gold-700 border-gold-400/60',
      cardAccent: 'from-gold-200 via-gold-400 to-amber-500',
      ring: 'ring-gold-400/70',
    };
  }
  return {
    pill: 'bg-slate-100 text-slate-700 border-slate-300',
    cardAccent: 'from-slate-200 via-slate-300 to-slate-400',
    ring: 'ring-slate-300',
  };
}
