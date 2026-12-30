import type {
  CurrencyCode,
  Expense,
  ExpenseCategory,
  NeedOrWant,
  PaymentMethod,
  ProductCategory,
  ShoppingPriority,
} from '../types';

export const PRODUCT_CATEGORIES: ProductCategory[] = [
  'Groceries',
  'Mobiles',
  'Laptops',
  'Electronics',
  'Headphones',
  'Fashion',
  'Footwear',
  'Beauty',
  'Medicines',
  'Furniture',
  'Home Appliances',
  'Kitchen',
  'Books',
  'Stationery',
  'Toys',
  'Baby Products',
  'Sports',
  'Auto Accessories',
  'Travel Accessories',
  'Household',
];

export const EXPENSE_CATEGORIES: ExpenseCategory[] = [
  'Food',
  'Groceries',
  'Electronics',
  'Education',
  'Health',
  'Travel',
  'Fashion',
  'Utilities',
  'Entertainment',
  'Subscriptions',
  'Household',
  'Transportation',
  'Others',
  'Savings',
];

export const PAYMENT_METHODS: PaymentMethod[] = [
  'UPI',
  'Card',
  'Bank Transfer',
  'Auto-Debit',
  'Cash',
];

export const SHOPPING_PRIORITIES: ShoppingPriority[] = [
  'Essential',
  'Planned',
  'Optional',
];

export const NEED_OR_WANT_OPTIONS: NeedOrWant[] = ['Need', 'Want'];

export const SUPPORTED_RETAILERS = [
  'Amazon India',
  'Flipkart',
  'Myntra',
  'Croma',
  'Reliance Digital',
  'BigBasket',
  'Tata 1mg',
  'FirstCry',
  'IKEA India',
];

const DEFAULT_META = {
  color: '#0F766E',
  bg: 'bg-orange-50',
  text: 'text-orange-700',
  shortLabel: 'Item',
};

export const CATEGORY_META: Record<
  ExpenseCategory,
  { color: string; bg: string; text: string; shortLabel: string }
> = {
  Food: { color: '#F59E0B', bg: 'bg-amber-50', text: 'text-amber-700', shortLabel: 'Food' },
  Groceries: { color: '#E85D04', bg: 'bg-orange-50', text: 'text-[#C2410C]', shortLabel: 'Groceries' },
  Electronics: { color: '#1F1A17', bg: 'bg-orange-100/60', text: 'text-slate-800', shortLabel: 'Electronics' },
  Mobiles: { color: '#1E3A8A', bg: 'bg-orange-50', text: 'text-orange-800', shortLabel: 'Mobiles' },
  Laptops: { color: '#1E293B', bg: 'bg-orange-100/60', text: 'text-slate-900', shortLabel: 'Laptops' },
  Headphones: { color: '#334155', bg: 'bg-orange-100/60', text: 'text-slate-700', shortLabel: 'Audio' },
  Education: { color: '#FF7A00', bg: 'bg-orange-50', text: 'text-orange-700', shortLabel: 'Education' },
  Books: { color: '#1D4ED8', bg: 'bg-orange-50', text: 'text-orange-700', shortLabel: 'Books' },
  Stationery: { color: '#FB923C', bg: 'bg-amber-50', text: 'text-amber-700', shortLabel: 'Stationery' },
  Health: { color: '#E11D48', bg: 'bg-rose-50', text: 'text-rose-700', shortLabel: 'Health' },
  Healthcare: { color: '#E11D48', bg: 'bg-rose-50', text: 'text-rose-700', shortLabel: 'Health' },
  Medicines: { color: '#BE123C', bg: 'bg-rose-50', text: 'text-rose-800', shortLabel: 'Medicines' },
  Travel: { color: '#EA580C', bg: 'bg-amber-50', text: 'text-amber-700', shortLabel: 'Travel' },
  'Travel Accessories': { color: '#0369A1', bg: 'bg-amber-50', text: 'text-amber-800', shortLabel: 'Travel Gear' },
  Fashion: { color: '#DB2777', bg: 'bg-pink-50', text: 'text-pink-700', shortLabel: 'Fashion' },
  Footwear: { color: '#9D174D', bg: 'bg-pink-50', text: 'text-pink-800', shortLabel: 'Footwear' },
  Beauty: { color: '#EC4899', bg: 'bg-pink-50', text: 'text-pink-700', shortLabel: 'Beauty' },
  Utilities: { color: '#0891B2', bg: 'bg-amber-50', text: 'text-amber-700', shortLabel: 'Utilities' },
  Entertainment: { color: '#C2410C', bg: 'bg-orange-50', text: 'text-orange-700', shortLabel: 'Fun' },
  Subscriptions: { color: '#D97706', bg: 'bg-amber-50', text: 'text-amber-700', shortLabel: 'Subs' },
  Household: { color: '#C2410C', bg: 'bg-orange-50', text: 'text-orange-700', shortLabel: 'Home' },
  Furniture: { color: '#78350F', bg: 'bg-amber-50', text: 'text-amber-800', shortLabel: 'Furniture' },
  'Home Appliances': { color: '#0F766E', bg: 'bg-orange-50', text: 'text-orange-800', shortLabel: 'Appliances' },
  Kitchen: { color: '#115E59', bg: 'bg-orange-50', text: 'text-orange-800', shortLabel: 'Kitchen' },
  Toys: { color: '#EA580C', bg: 'bg-orange-50', text: 'text-orange-700', shortLabel: 'Toys' },
  'Baby Products': { color: '#F97316', bg: 'bg-orange-50', text: 'text-orange-700', shortLabel: 'Baby' },
  Sports: { color: '#16A34A', bg: 'bg-green-50', text: 'text-green-700', shortLabel: 'Sports' },
  'Auto Accessories': { color: '#475569', bg: 'bg-orange-100/60', text: 'text-slate-700', shortLabel: 'Auto' },
  Transportation: { color: '#EA580C', bg: 'bg-amber-50', text: 'text-amber-700', shortLabel: 'Transport' },
  Transport: { color: '#EA580C', bg: 'bg-amber-50', text: 'text-amber-700', shortLabel: 'Transport' },
  Shopping: { color: '#DB2777', bg: 'bg-pink-50', text: 'text-pink-700', shortLabel: 'Shopping' },
  Dining: { color: '#F59E0B', bg: 'bg-amber-50', text: 'text-amber-700', shortLabel: 'Dining' },
  Others: { color: '#64748B', bg: 'bg-orange-100/60', text: 'text-slate-700', shortLabel: 'Others' },
  Savings: { color: '#047857', bg: 'bg-orange-50', text: 'text-orange-900', shortLabel: 'Savings' },
};

export function getCategoryMeta(category: ExpenseCategory) {
  return CATEGORY_META[category] ?? DEFAULT_META;
}

const CURRENCY_CONFIG: Record<CurrencyCode, { locale: string; symbol: string }> = {
  INR: { locale: 'en-IN', symbol: '₹' },
  USD: { locale: 'en-US', symbol: '$' },
  EUR: { locale: 'de-DE', symbol: '€' },
  GBP: { locale: 'en-GB', symbol: '£' },
};

export function getCurrencySymbol(currency: CurrencyCode): string {
  return CURRENCY_CONFIG[currency]?.symbol ?? '₹';
}

export function formatMoney(
  amountInBase: number,
  currency: CurrencyCode = 'INR',
  opts?: { compact?: boolean; decimals?: number }
): string {
  const cfg = CURRENCY_CONFIG[currency] ?? CURRENCY_CONFIG.INR;
  const maxFrac = opts?.decimals ?? (opts?.compact ? 1 : currency === 'INR' ? 0 : 2);
  const minFrac = opts?.compact ? 0 : amountInBase % 1 === 0 ? 0 : Math.min(2, maxFrac);

  try {
    return new Intl.NumberFormat(cfg.locale, {
      style: 'currency',
      currency,
      notation: opts?.compact ? 'compact' : 'standard',
      minimumFractionDigits: minFrac,
      maximumFractionDigits: maxFrac,
    }).format(amountInBase);
  } catch {
    return `${cfg.symbol}${amountInBase.toFixed(maxFrac)}`;
  }
}

export function currentMonthKey(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  return `${y}-${m}`;
}

export function shiftMonthKey(monthKey: string, deltaMonths: number): string {
  const [y, m] = monthKey.split('-').map(Number);
  const d = new Date(y, m - 1 + deltaMonths, 1);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
}

export function formatMonthLabel(monthKey: string, short = false): string {
  const [y, m] = monthKey.split('-').map(Number);
  const d = new Date(y, m - 1, 1);
  return d.toLocaleDateString('en-IN', {
    month: short ? 'short' : 'long',
    year: short ? '2-digit' : 'numeric',
  });
}

export function formatDateShort(dateStr: string): string {
  if (!dateStr) return '';
  const d = new Date(dateStr.includes('T') ? dateStr : `${dateStr}T00:00:00`);
  if (Number.isNaN(d.getTime())) return dateStr;
  return d.toLocaleDateString('en-IN', { month: 'short', day: 'numeric', year: 'numeric' });
}

export function todayIsoDate(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function buildStoreSearchUrl(store: string, query: string): string {
  const q = encodeURIComponent(query);
  const s = store.toLowerCase();
  if (s.includes('amazon')) return `https://www.amazon.in/s?k=${q}`;
  if (s.includes('flipkart')) return `https://www.flipkart.com/search?q=${q}`;
  if (s.includes('myntra')) return `https://www.myntra.com/${encodeURIComponent(query.toLowerCase().replace(/\s+/g, '-'))}`;
  if (s.includes('croma')) return `https://www.croma.com/searchB?q=${q}%3Arelevance`;
  if (s.includes('reliance')) return `https://www.reliancedigital.in/search?q=${q}:relevance`;
  if (s.includes('bigbasket')) return `https://www.bigbasket.com/ps/?q=${q}`;
  if (s.includes('1mg')) return `https://www.1mg.com/search/all?name=${q}`;
  if (s.includes('firstcry')) return `https://www.firstcry.com/search?q=${q}`;
  if (s.includes('ikea')) return `https://www.ikea.com/in/en/search/?q=${q}`;
  return `https://www.google.com/search?q=${encodeURIComponent(`${store} ${query}`)}`;
}

export function exportExpensesToCsv(expenses: Expense[], currency: CurrencyCode): void {
  const headers = [
    'Date',
    'Title',
    'Category',
    `Amount (${currency})`,
    'Merchant',
    'Payment Method',
    'Family Member',
    'Recurring',
    `Saved (${currency})`,
    'Savings Confirmed',
    'Notes',
  ];

  const escapeCsv = (val: string | number | boolean | undefined) => {
    const str = String(val ?? '');
    if (str.includes(',') || str.includes('"') || str.includes('\n')) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };

  const rows = expenses.map((e) =>
    [
      e.spentAt,
      e.title,
      e.category,
      e.amount.toFixed(2),
      e.merchant,
      e.paymentMethod,
      e.familyMember,
      e.isRecurring ? 'Yes' : 'No',
      (e.savedAmount ?? 0).toFixed(2),
      e.savingsConfirmed ? 'Yes' : 'No',
      e.notes ?? '',
    ]
      .map(escapeCsv)
      .join(',')
  );

  const csv = [headers.join(','), ...rows].join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `smartspend-expenses-${currentMonthKey()}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
