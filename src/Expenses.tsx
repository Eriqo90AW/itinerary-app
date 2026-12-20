import { useEffect, useMemo, useState } from 'react';
import type { CSSProperties, FormEvent } from 'react';
import {
  BadgeCheck,
  BedDouble,
  CalendarDays,
  Camera,
  Car,
  Check,
  ChevronDown,
  CircleAlert,
  CircleCheck,
  Clock,
  Coffee,
  Coins,
  Fuel,
  Info,
  Landmark,
  ListChecks,
  Music,
  Package,
  Palette,
  PartyPopper,
  PiggyBank,
  Plane,
  Plus,
  ReceiptText,
  Search,
  ShoppingBag,
  Sparkles,
  Stethoscope,
  Tag,
  Ticket,
  Trash2,
  Trees,
  TrendingDown,
  TrendingUp,
  Undo2,
  Utensils,
  Wallet,
  X,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { places, useTrip } from './store';
import type { Activity, Expense } from './store';
import {
  buildCostLines,
  computeTotals,
  formatMYR,
  formatRupiah,
  normalizeCategory,
  toIDR,
  toMYR,
} from './totals';
import type { CostLine, Currency } from './totals';
import './expenses.css';

/* ------------------------------------------------------------------ */
/* Copy                                                                */
/* ------------------------------------------------------------------ */

type Lang = 'en' | 'id';

const en = {
  eyebrow: 'Trippie trip cash',
  title: 'Expenses',
  subtitle:
    'Plan every ringgit, track what you really paid, and keep your trip budget happily on track.',
  addExpense: 'Add expense',
  closeAdd: 'Close add expense form',
  budget: 'Trip budget',
  budgetHint: 'Edit the amount any time — every number updates instantly.',
  budgetAria: 'Trip budget in Malaysian Ringgit',
  rateLabel: 'Exchange rate',
  rateAria: 'Exchange rate: Indonesian Rupiah per Malaysian Ringgit',
  projectedBalance: 'Projected balance',
  statusOk: 'On track',
  statusOver: 'Over budget',
  spentOfBudgetNone: 'No budget set yet — add one to see how much is left.',
  spentShare: (pct: number) => `${pct}% of your budget spent so far`,
  legendSpent: 'Spent',
  legendUpcoming: 'Upcoming',
  projectedNote: 'Budget minus all planned costs.',
  overBy: (amount: string) => `Over budget by ${amount} once everything is paid.`,
  budgetProgress: 'Share of budget spent and upcoming',
  planned: 'Planned',
  plannedSub: 'Everything on the plan',
  spent: 'Spent',
  spentSub: 'Already paid',
  upcoming: 'Upcoming',
  upcomingSub: 'Planned, not paid yet',
  projected: 'Projected',
  projectedSub: 'Spent + upcoming',
  remaining: 'Remaining',
  remainingSub: 'Budget − spent so far',
  byDay: 'Spending by day',
  byDaySub: 'A quick peek at how each day adds up.',
  byCategory: 'Spending by category',
  byCategorySub: 'See where the money is going.',
  breakdownEmpty: 'No costs to break down yet.',
  barLegend: 'Bars show projected cost',
  plannedShort: 'Planned',
  spentShort: 'Spent',
  shareOfProjected: (pct: number) => `${pct}%`,
  costsTitle: 'All costs',
  costsSub: 'Trip activities and extra expenses, together in one place.',
  searchPlaceholder: 'Search costs…',
  searchAria: 'Search costs by name or category',
  clearSearch: 'Clear search',
  filterByDay: 'Filter by day',
  allDays: 'All days',
  clearFilters: 'Clear filters',
  plannedLabel: 'Planned',
  actualLabel: 'Actual',
  paidCheck: 'Paid',
  unpaid: 'Unpaid',
  paidAria: (name: string) => `Mark ${name} as paid`,
  plannedAria: (name: string, currency: Currency) =>
    `Planned cost for ${name} in ${currency}`,
  actualAria: (name: string, currency: Currency) =>
    `Actual paid amount for ${name} in ${currency}, leave blank if unpaid`,
  activityKind: 'Activity',
  extraKind: 'Extra',
  deleteExtra: 'Delete extra expense',
  undo: 'Undo',
  removed: (name: string) => `${name} removed.`,
  dayLabel: (day: number) => `Day ${day + 1}`,
  items: (count: number) => `${count} ${count === 1 ? 'item' : 'items'}`,
  emptyTitle: 'No costs yet',
  emptyBody: 'Add your first extra expense, or pick up activities from your itinerary.',
  emptyFilterTitle: 'Nothing matches those filters',
  emptyFilterBody: 'Try another day or clear the search to see all costs.',
  addTitle: 'New extra expense',
  addSub: 'Parking, snacks, souvenirs — anything outside the itinerary.',
  formName: 'What is it for?',
  namePlaceholder: 'e.g. Airport parking, souvenirs, coffee',
  formCategory: 'Category',
  formDay: 'Day',
  formCurrency: 'Currency',
  formPlanned: (currency: Currency) => `Planned cost (${currency})`,
  formActual: (currency: Currency) => `Paid so far (${currency}, optional)`,
  formActualPlaceholder: 'Leave blank if unpaid',
  formCostPlaceholder: '0.00',
  saveAdd: 'Save expense',
  cancel: 'Cancel',
  errName: 'Give this expense a short name.',
  errCost: 'Enter a planned cost of 0 or more.',
  errActual: 'Paid amount must be 0 or more, or left blank.',
  withBuffer: 'With buffer',
  withBufferSub: (pct: number) =>
    pct > 0 ? `Projected + ${pct}% MYR reserve` : 'Projected + no reserve',
  footerHint:
    'MYR costs convert at the rate above; IDR costs stay in rupiah. Reserve applies to MYR costs only.',
};

type Copy = typeof en;

const id: Copy = {
  eyebrow: 'Kas jalan-jalan Trippie',
  title: 'Pengeluaran',
  subtitle:
    'Rencanakan tiap ringgit, catat yang benar-benar dibayar, dan jaga anggaran liburanmu tetap aman.',
  addExpense: 'Tambah pengeluaran',
  closeAdd: 'Tutup formulir pengeluaran',
  budget: 'Anggaran perjalanan',
  budgetHint: 'Ubah nominalnya kapan saja — semua angka langsung menyesuaikan.',
  budgetAria: 'Anggaran perjalanan dalam Ringgit Malaysia',
  rateLabel: 'Kurs',
  rateAria: 'Kurs: Rupiah Indonesia per Ringgit Malaysia',
  projectedBalance: 'Proyeksi sisa saldo',
  statusOk: 'Sesuai rencana',
  statusOver: 'Melebihi anggaran',
  spentOfBudgetNone: 'Anggaran belum diatur — tambahkan dulu untuk melihat sisanya.',
  spentShare: (pct: number) => `${pct}% anggaran sudah terpakai`,
  legendSpent: 'Terpakai',
  legendUpcoming: 'Belum dibayar',
  projectedNote: 'Anggaran dikurangi semua rencana biaya.',
  overBy: (amount: string) => `Kelebihan ${amount} dari anggaran setelah semua rencana dibayar.`,
  budgetProgress: 'Porsi anggaran yang terpakai dan belum dibayar',
  planned: 'Rencana',
  plannedSub: 'Semua rencana biaya',
  spent: 'Terpakai',
  spentSub: 'Sudah dibayar',
  upcoming: 'Belum bayar',
  upcomingSub: 'Rencana yang belum dibayar',
  projected: 'Proyeksi',
  projectedSub: 'Terpakai + belum bayar',
  remaining: 'Sisa saat ini',
  remainingSub: 'Anggaran − terpakai',
  byDay: 'Pengeluaran per hari',
  byDaySub: 'Lihat ringkasan tiap hari dalam sekejap.',
  byCategory: 'Pengeluaran per kategori',
  byCategorySub: 'Lihat ke mana uangmu pergi.',
  breakdownEmpty: 'Belum ada biaya untuk dipecah.',
  barLegend: 'Batang = proyeksi biaya',
  plannedShort: 'Rencana',
  spentShort: 'Terpakai',
  shareOfProjected: (pct: number) => `${pct}%`,
  costsTitle: 'Semua biaya',
  costsSub: 'Aktivitas perjalanan dan pengeluaran tambahan, lengkap di satu tempat.',
  searchPlaceholder: 'Cari biaya…',
  searchAria: 'Cari biaya berdasarkan nama atau kategori',
  clearSearch: 'Hapus pencarian',
  filterByDay: 'Saring per hari',
  allDays: 'Semua hari',
  clearFilters: 'Hapus saringan',
  plannedLabel: 'Rencana',
  actualLabel: 'Aktual',
  paidCheck: 'Lunas',
  unpaid: 'Belum bayar',
  paidAria: (name: string) => `Tandai ${name} sudah dibayar`,
  plannedAria: (name: string, currency: Currency) =>
    `Rencana biaya ${name} dalam ${currency}`,
  actualAria: (name: string, currency: Currency) =>
    `Jumlah aktual yang dibayar untuk ${name} dalam ${currency}, kosongkan jika belum bayar`,
  activityKind: 'Aktivitas',
  extraKind: 'Tambahan',
  deleteExtra: 'Hapus pengeluaran tambahan',
  undo: 'Urungkan',
  removed: (name: string) => `${name} dihapus.`,
  dayLabel: (day: number) => `Hari ${day + 1}`,
  items: (count: number) => `${count} item`,
  emptyTitle: 'Belum ada biaya',
  emptyBody: 'Tambahkan pengeluaran tambahan pertamamu, atau ambil aktivitas dari itinerary.',
  emptyFilterTitle: 'Tidak ada yang cocok',
  emptyFilterBody: 'Coba hari lain atau hapus pencarian untuk melihat semua biaya.',
  addTitle: 'Pengeluaran tambahan baru',
  addSub: 'Parkir, camilan, oleh-oleh — apa saja di luar itinerary.',
  formName: 'Untuk apa?',
  namePlaceholder: 'Contoh: Parkir bandara, oleh-oleh, kopi',
  formCategory: 'Kategori',
  formDay: 'Hari',
  formCurrency: 'Mata uang',
  formPlanned: (currency: Currency) => `Rencana biaya (${currency})`,
  formActual: (currency: Currency) => `Sudah dibayar (${currency}, opsional)`,
  formActualPlaceholder: 'Kosongkan jika belum bayar',
  formCostPlaceholder: '0.00',
  saveAdd: 'Simpan pengeluaran',
  cancel: 'Batal',
  errName: 'Beri nama singkat untuk pengeluaran ini.',
  errCost: 'Masukkan rencana biaya 0 atau lebih.',
  errActual: 'Jumlah dibayar harus 0 atau lebih, atau dikosongkan.',
  withBuffer: 'Dengan buffer',
  withBufferSub: (pct: number) =>
    pct > 0 ? `Proyeksi + cadangan MYR ${pct}%` : 'Proyeksi tanpa cadangan',
  footerHint:
    'Biaya MYR dikonversi dengan kurs di atas; biaya IDR tetap dalam rupiah. Cadangan hanya untuk biaya MYR.',
};

const copy: Record<Lang, Copy> = { en, id };

/* ------------------------------------------------------------------ */
/* Categories                                                          */
/* ------------------------------------------------------------------ */

const DEFAULT_CATEGORIES = ['food', 'transport', 'stay', 'activities', 'shopping', 'other'];

const CATEGORY_LABELS: Record<string, { en: string; id: string }> = {
  heritage: { en: 'Heritage', id: 'Sejarah' },
  food: { en: 'Food', id: 'Kuliner' },
  nature: { en: 'Nature', id: 'Alam' },
  cafe: { en: 'Cafés', id: 'Kafe' },
  coffee: { en: 'Coffee', id: 'Kopi' },
  art: { en: 'Art', id: 'Seni' },
  shopping: { en: 'Shopping', id: 'Belanja' },
  hotel: { en: 'Hotels', id: 'Hotel' },
  stay: { en: 'Stay', id: 'Penginapan' },
  accommodation: { en: 'Stay', id: 'Penginapan' },
  transport: { en: 'Transport', id: 'Transportasi' },
  parking: { en: 'Parking', id: 'Parkir' },
  fuel: { en: 'Fuel', id: 'BBM' },
  flight: { en: 'Flights', id: 'Penerbangan' },
  flights: { en: 'Flights', id: 'Penerbangan' },
  activities: { en: 'Activities', id: 'Aktivitas' },
  activity: { en: 'Activities', id: 'Aktivitas' },
  attraction: { en: 'Attractions', id: 'Wisata' },
  attractions: { en: 'Attractions', id: 'Wisata' },
  sightseeing: { en: 'Sightseeing', id: 'Wisata' },
  ticket: { en: 'Tickets', id: 'Tiket' },
  tickets: { en: 'Tickets', id: 'Tiket' },
  other: { en: 'Other', id: 'Lainnya' },
  fees: { en: 'Fees', id: 'Biaya lain' },
  health: { en: 'Health', id: 'Kesehatan' },
  nightlife: { en: 'Nightlife', id: 'Hiburan malam' },
  culture: { en: 'Culture', id: 'Budaya' },
  entertainment: { en: 'Entertainment', id: 'Hiburan' },
};

interface CategoryMeta {
  color: string;
  icon: LucideIcon;
}

const CATEGORY_META: Record<string, CategoryMeta> = {
  heritage: { color: '#9360d9', icon: Landmark },
  food: { color: '#fa6435', icon: Utensils },
  nature: { color: '#29a96a', icon: Trees },
  cafe: { color: '#af7144', icon: Coffee },
  coffee: { color: '#af7144', icon: Coffee },
  art: { color: '#ef5892', icon: Palette },
  shopping: { color: '#3a91e7', icon: ShoppingBag },
  hotel: { color: '#178f99', icon: BedDouble },
  stay: { color: '#178f99', icon: BedDouble },
  accommodation: { color: '#178f99', icon: BedDouble },
  transport: { color: '#3d8fa0', icon: Car },
  parking: { color: '#3d8fa0', icon: Car },
  fuel: { color: '#cf8a2c', icon: Fuel },
  flight: { color: '#5d7bc4', icon: Plane },
  flights: { color: '#5d7bc4', icon: Plane },
  activities: { color: '#e6683c', icon: Ticket },
  activity: { color: '#e6683c', icon: Ticket },
  attraction: { color: '#e6683c', icon: Camera },
  attractions: { color: '#e6683c', icon: Camera },
  sightseeing: { color: '#e6683c', icon: Camera },
  ticket: { color: '#e6683c', icon: Ticket },
  tickets: { color: '#e6683c', icon: Ticket },
  other: { color: '#a17a5c', icon: Package },
  fees: { color: '#a17a5c', icon: ReceiptText },
  health: { color: '#2f9b68', icon: Stethoscope },
  nightlife: { color: '#8d5fc0', icon: Music },
  culture: { color: '#b07a4f', icon: Landmark },
  entertainment: { color: '#d95d84', icon: PartyPopper },
};

const FALLBACK_COLORS = ['#ff702e', '#3f9b6b', '#d9a13a', '#3d8fa0', '#d95d84', '#9a6bb5', '#a17a5c'];

function getCategoryLabel(category: string, lang: Lang): string {
  const key = normalizeCategory(category, 'other');
  const known = CATEGORY_LABELS[key];
  if (known) return known[lang];
  return key
    .split('-')
    .filter(Boolean)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ');
}

function getCategoryMeta(category: string): CategoryMeta {
  const key = normalizeCategory(category, 'other');
  const known = CATEGORY_META[key];
  if (known) return known;
  let hash = 0;
  for (let index = 0; index < key.length; index += 1) {
    hash = (hash * 31 + key.charCodeAt(index)) >>> 0;
  }
  return {
    color: FALLBACK_COLORS[hash % FALLBACK_COLORS.length] ?? '#ff702e',
    icon: Tag,
  };
}

function catStyle(color: string): CSSProperties {
  return { '--cat-color': color } as CSSProperties;
}

/* ------------------------------------------------------------------ */
/* Input helpers                                                       */
/* ------------------------------------------------------------------ */

/** Parse a plain decimal input; accepts a comma as decimal separator. */
function parseAmount(raw: string): number | null {
  const cleaned = raw.trim().replace(/\s+/g, '').replace(',', '.');
  if (cleaned === '' || !/^\d*\.?\d*$/.test(cleaned)) return null;
  const parsed = Number(cleaned);
  if (!Number.isFinite(parsed) || parsed < 0) return null;
  return parsed;
}

function roundTo(value: number, decimals = 2): number {
  const factor = 10 ** decimals;
  const rounded = Math.round((value + Number.EPSILON) * factor) / factor;
  return Object.is(rounded, -0) ? 0 : rounded;
}

function currencyPrefix(currency: Currency): string {
  return currency === 'IDR' ? 'Rp' : 'RM';
}

/** Show the equivalent in the other currency for an amount in its original currency. */
function convertedAmountText(amount: number, currency: Currency, rate: number): string {
  return currency === 'IDR'
    ? formatMYR(toMYR(amount, 'IDR', rate))
    : formatRupiah(toIDR(amount, 'MYR', rate));
}

function myrEquivalent(amountInIdr: number, rate: number): string {
  return formatMYR(toMYR(amountInIdr, 'IDR', rate));
}

function deriveDays(activities: readonly Activity[], expenses: readonly Expense[]): number[] {
  let maxDay = 0;
  for (const activity of activities) {
    if (typeof activity.day === 'number' && Number.isFinite(activity.day)) {
      maxDay = Math.max(maxDay, Math.trunc(activity.day));
    }
  }
  for (const expense of expenses) {
    if (typeof expense.day === 'number' && Number.isFinite(expense.day)) {
      maxDay = Math.max(maxDay, Math.trunc(expense.day));
    }
  }
  return Array.from({ length: maxDay + 1 }, (_, day) => day);
}

function makeExtraId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `extra-${crypto.randomUUID()}`;
  }
  return `extra-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

interface AmountFieldProps {
  value: number | null;
  onChange: (value: number | null) => void;
  ariaLabel: string;
  placeholder?: string;
  allowEmpty?: boolean;
  positiveOnly?: boolean;
  decimals?: number;
}

function draftFromValue(value: number | null): string {
  if (value === null || !Number.isFinite(value)) return '';
  return String(value);
}

/** Text input that behaves like a friendly money field (locale-tolerant, no spinners). */
function AmountField({
  value,
  onChange,
  ariaLabel,
  placeholder = '0',
  allowEmpty = false,
  positiveOnly = false,
  decimals = 2,
}: AmountFieldProps) {
  const [draft, setDraft] = useState(() => draftFromValue(value));
  const [focused, setFocused] = useState(false);

  useEffect(() => {
    if (!focused) setDraft(draftFromValue(value));
  }, [value, focused]);

  const handleChange = (raw: string) => {
    setDraft(raw);
    if (raw.trim() === '') {
      if (allowEmpty) onChange(null);
      return;
    }
    const parsed = parseAmount(raw);
    if (parsed === null) return;
    if (positiveOnly && parsed <= 0) return;
    onChange(roundTo(parsed, decimals));
  };

  const handleBlur = () => {
    setFocused(false);
    const raw = draft.trim();
    if (raw === '') {
      if (allowEmpty) onChange(null);
      else if (!positiveOnly) onChange(0);
      return;
    }
    const parsed = parseAmount(raw);
    if (parsed === null || (positiveOnly && parsed <= 0)) return;
    onChange(roundTo(parsed, decimals));
  };

  return (
    <input
      type="text"
      inputMode="decimal"
      autoComplete="off"
      spellCheck={false}
      className="exp-amount-input"
      value={draft}
      placeholder={placeholder}
      aria-label={ariaLabel}
      onFocus={() => setFocused(true)}
      onChange={(event) => handleChange(event.target.value)}
      onBlur={handleBlur}
      onKeyDown={(event) => {
        if (event.key === 'Enter') {
          event.preventDefault();
          event.currentTarget.blur();
        }
      }}
    />
  );
}

/* ------------------------------------------------------------------ */
/* Small presentational pieces                                         */
/* ------------------------------------------------------------------ */

interface SectionHeaderProps {
  icon: LucideIcon;
  title: string;
  subtitle?: string;
  tone?: string;
}

function SectionHeader({ icon: Icon, title, subtitle, tone = '' }: SectionHeaderProps) {
  return (
    <div className="exp-section-head">
      <span className={`exp-icon-chip${tone ? ` ${tone}` : ''}`}>
        <Icon size={18} aria-hidden="true" />
      </span>
      <div>
        <h2 className="exp-section-title">{title}</h2>
        {subtitle ? <p className="exp-section-sub">{subtitle}</p> : null}
      </div>
    </div>
  );
}

interface StatCardProps {
  icon: LucideIcon;
  tone?: string;
  label: string;
  value: string;
  idr: string;
  sub: string;
  negative?: boolean;
}

function StatCard({
  icon: Icon,
  tone = '',
  label,
  value,
  idr,
  sub,
  negative = false,
}: StatCardProps) {
  return (
    <article className={`exp-stat${negative ? ' is-negative' : ''}`}>
      <div className="exp-stat-top">
        <span className={`exp-icon-chip${tone ? ` ${tone}` : ''}`}>
          <Icon size={16} aria-hidden="true" />
        </span>
        <span className="exp-stat-label">{label}</span>
      </div>
      <div className="exp-stat-value">{value}</div>
      <div className="exp-stat-idr">{idr}</div>
      <div className="exp-stat-sub">{sub}</div>
    </article>
  );
}

/* ------------------------------------------------------------------ */
/* Page                                                                */
/* ------------------------------------------------------------------ */

type DayFilter = 'all' | number;
type FormError = 'name' | 'cost' | 'actual' | null;

interface AddFormState {
  name: string;
  category: string;
  day: number;
  currency: Currency;
  cost: string;
  actual: string;
}

interface UndoState {
  expense: Expense;
  index: number;
}

export default function Expenses() {
  const trip = useTrip();
  const { lang, budget, rate, activities, expenses, patch } = trip;
  const rawDays = (trip as typeof trip & { days?: number[] }).days;
  const rawReserve = (trip as typeof trip & { reserve?: number }).reserve;
  const reserve =
    typeof rawReserve === 'number' && Number.isFinite(rawReserve)
      ? Math.max(0, rawReserve)
      : 0.1;
  const t: Copy = lang === 'id' ? copy.id : copy.en;

  const days = useMemo(() => {
    const source =
      Array.isArray(rawDays) && rawDays.length > 0
        ? rawDays
        : deriveDays(activities, expenses);
    const clean = Array.from(
      new Set(
        source
          .filter((day) => typeof day === 'number' && Number.isFinite(day))
          .map((day) => Math.trunc(day)),
      ),
    ).sort((a, b) => a - b);
    return clean.length > 0 ? clean : [0];
  }, [rawDays, activities, expenses]);

  const [adding, setAdding] = useState(false);
  const [form, setForm] = useState<AddFormState>({
    name: '',
    category: 'food',
    day: 0,
    currency: 'MYR',
    cost: '',
    actual: '',
  });
  const [formError, setFormError] = useState<FormError>(null);
  const [search, setSearch] = useState('');
  const [dayFilter, setDayFilter] = useState<DayFilter>('all');
  const [undo, setUndo] = useState<UndoState | null>(null);

  const placeCategories = useMemo(
    () => new Map(places.map((place) => [place.id, place.category])),
    [],
  );

  const lines = useMemo(
    () => buildCostLines(activities, expenses, placeCategories, days),
    [activities, expenses, placeCategories, days],
  );

  const totals = useMemo(
    () => computeTotals(lines, budget, { rate, reserve, days }),
    [lines, budget, rate, reserve, days],
  );

  const categoryOptions = useMemo(() => {
    const seen = new Set<string>(DEFAULT_CATEGORIES);
    for (const category of placeCategories.values()) {
      seen.add(normalizeCategory(category, 'other'));
    }
    for (const line of lines) seen.add(line.category);
    const defaults = DEFAULT_CATEGORIES.filter((category) => seen.has(category));
    const extras = Array.from(seen)
      .filter((category) => !DEFAULT_CATEGORIES.includes(category))
      .sort((a, b) => a.localeCompare(b));
    return [...defaults, ...extras].map((value) => ({
      value,
      label: getCategoryLabel(value, lang),
    }));
  }, [placeCategories, lines, lang]);

  const query = search.trim().toLowerCase();
  const filteredLines = useMemo(() => {
    return lines.filter((line) => {
      if (dayFilter !== 'all' && line.day !== dayFilter) return false;
      if (query === '') return true;
      const kind = line.source === 'activity' ? t.activityKind : t.extraKind;
      const haystack = [
        line.name,
        line.category,
        getCategoryLabel(line.category, lang),
        kind,
      ]
        .join(' ')
        .toLowerCase();
      return haystack.includes(query);
    });
  }, [lines, dayFilter, query, lang, t]);

  const groupedDays = useMemo(() => {
    const groups: { day: number; items: CostLine[] }[] = [];
    for (const line of filteredLines) {
      const last = groups[groups.length - 1];
      if (last && last.day === line.day) last.items.push(line);
      else groups.push({ day: line.day, items: [line] });
    }
    return groups;
  }, [filteredLines]);

  useEffect(() => {
    if (!undo) return undefined;
    const timer = window.setTimeout(() => setUndo(null), 6000);
    return () => window.clearTimeout(timer);
  }, [undo]);

  /* ---------------- derived display values ---------------- */

  const hasBudget = totals.budget > 0;
  const overBudget = totals.projectedBalance < 0;
  const spentPct = hasBudget ? Math.round((totals.spent / totals.budget) * 100) : 0;
  const spentWidth = hasBudget
    ? Math.min(100, Math.max(0, (totals.spent / totals.budget) * 100))
    : totals.spent > 0
      ? 100
      : 0;
  const upcomingWidth = hasBudget
    ? Math.min(100 - spentWidth, Math.max(0, (totals.upcoming / totals.budget) * 100))
    : 0;
  const maxDayProjected = Math.max(0, ...totals.byDay.map((day) => day.projected));
  const reservePct = Math.round(totals.reserveRate * 10000) / 100;

  /* ---------------- store mutations ---------------- */

  const updateActivity = (activityId: string, changes: Partial<Activity>) => {
    patch({
      activities: activities.map((activity) =>
        activity.id === activityId ? { ...activity, ...changes } : activity,
      ),
    });
  };

  const updateExtra = (expenseId: string, changes: Partial<Expense>) => {
    patch({
      expenses: expenses.map((expense) =>
        expense.id === expenseId ? { ...expense, ...changes } : expense,
      ),
    });
  };

  const handleAmountChange = (
    line: CostLine,
    field: 'planned' | 'actual',
    next: number | null,
  ) => {
    if (line.source === 'activity') {
      updateActivity(
        line.id,
        field === 'planned' ? { cost: next ?? 0 } : { actual: next },
      );
    } else {
      updateExtra(
        line.id,
        field === 'planned' ? { cost: next ?? 0 } : { actual: next },
      );
    }
  };

  const togglePaid = (line: CostLine, checked: boolean) => {
    const nextActual = checked ? (line.actual ?? line.planned) : null;
    if (line.source === 'activity') updateActivity(line.id, { actual: nextActual });
    else updateExtra(line.id, { actual: nextActual });
  };

  const deleteExtra = (line: CostLine) => {
    const index = expenses.findIndex((expense) => expense.id === line.id);
    if (index < 0) return;
    const target = expenses[index];
    if (!target) return;
    patch({ expenses: expenses.filter((expense) => expense.id !== line.id) });
    setUndo({ expense: target, index });
  };

  const undoDelete = () => {
    if (!undo) return;
    if (!expenses.some((expense) => expense.id === undo.expense.id)) {
      const next = [...expenses];
      next.splice(Math.min(undo.index, next.length), 0, undo.expense);
      patch({ expenses: next });
    }
    setUndo(null);
  };

  /* ---------------- add form ---------------- */

  const openAddForm = () => {
    const preferred = categoryOptions.some((option) => option.value === 'food')
      ? 'food'
      : (categoryOptions[0]?.value ?? 'other');
    const preferredDay =
      typeof dayFilter === 'number' && days.includes(dayFilter) ? dayFilter : (days[0] ?? 0);
    setForm({
      name: '',
      category: preferred,
      day: preferredDay,
      currency: 'MYR',
      cost: '',
      actual: '',
    });
    setFormError(null);
    setAdding(true);
  };

  const closeAddForm = () => {
    setAdding(false);
    setFormError(null);
  };

  const updateForm = (changes: Partial<AddFormState>) => {
    setForm((previous) => ({ ...previous, ...changes }));
    if (formError) setFormError(null);
  };

  const handleAddExpense = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const name = form.name.trim();
    const cost = parseAmount(form.cost);
    const actualRaw = form.actual.trim();
    const actual = actualRaw === '' ? null : parseAmount(actualRaw);

    if (name === '') {
      setFormError('name');
      return;
    }
    if (cost === null) {
      setFormError('cost');
      return;
    }
    if (actualRaw !== '' && actual === null) {
      setFormError('actual');
      return;
    }

    const newExpense: Expense & { currency: Currency } = {
      id: makeExtraId(),
      name,
      day: form.day,
      currency: form.currency,
      cost: roundTo(cost, 2),
      actual: actual === null ? null : roundTo(actual, 2),
      category: form.category,
    };

    patch({ expenses: [...expenses, newExpense] });
    setAdding(false);
    setFormError(null);
    setSearch('');
    setDayFilter('all');
  };

  const resetFilters = () => {
    setSearch('');
    setDayFilter('all');
  };

  /* ---------------- render ---------------- */

  return (
    <div className="expenses">
      <header className="exp-header">
        <div className="exp-header-copy">
          <span className="exp-eyebrow">
            <Sparkles size={14} aria-hidden="true" />
            {t.eyebrow}
          </span>
          <h1 className="exp-title">{t.title}</h1>
          <p className="exp-subtitle">{t.subtitle}</p>
        </div>
        <button
          type="button"
          className="exp-btn is-primary exp-add-trigger"
          onClick={() => {
            if (adding) closeAddForm();
            else openAddForm();
          }}
          aria-expanded={adding}
          aria-controls="exp-add-form"
        >
          {adding ? (
            <X size={17} aria-hidden="true" />
          ) : (
            <Plus size={17} aria-hidden="true" />
          )}
          {t.addExpense}
        </button>
      </header>

      {/* Budget + projected balance */}
      <section className="exp-hero" aria-label={t.budget}>
        <div className="exp-card exp-budget-card">
          <SectionHeader icon={Wallet} title={t.budget} subtitle={t.budgetHint} />
          <div className="exp-budget-box">
            <span className="exp-currency" aria-hidden="true">
              RM
            </span>
            <AmountField
              value={budget}
              onChange={(next) => patch({ budget: next ?? 0 })}
              ariaLabel={t.budgetAria}
              placeholder="0"
              decimals={2}
            />
          </div>
          <div className="exp-budget-idr">{formatRupiah(totals.budget)}</div>
          <div className="exp-rate-row">
            <span className="exp-rate-label">
              <Coins size={15} aria-hidden="true" />
              {t.rateLabel}
            </span>
            <div className="exp-rate-control">
              <span>1 MYR =</span>
              <AmountField
                value={rate}
                onChange={(next) => {
                  if (next !== null && next > 0) patch({ rate: next });
                }}
                ariaLabel={t.rateAria}
                placeholder="0"
                positiveOnly
                decimals={4}
              />
              <span>IDR</span>
            </div>
          </div>
        </div>

        <div className={`exp-projected-card${overBudget ? ' is-over' : ''}`}>
          <div className="exp-projected-top">
            <span className="exp-projected-label">
              <PiggyBank size={18} aria-hidden="true" />
              {t.projectedBalance}
            </span>
            <span className={`exp-status ${overBudget ? 'is-over' : 'is-ok'}`}>
              {overBudget ? (
                <TrendingDown size={14} aria-hidden="true" />
              ) : (
                <CircleCheck size={14} aria-hidden="true" />
              )}
              {overBudget ? t.statusOver : t.statusOk}
            </span>
          </div>
          <div className="exp-projected-value">{formatRupiah(totals.projectedBalance)}</div>
          <div className="exp-projected-idr">
            {myrEquivalent(totals.projectedBalance, rate)}
          </div>
          <div
            className="exp-progress"
            role="progressbar"
            aria-label={t.budgetProgress}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={Math.min(100, Math.max(0, spentPct))}
          >
            <span className="exp-progress-spent" style={{ width: `${spentWidth}%` }} />
            <span className="exp-progress-upcoming" style={{ width: `${upcomingWidth}%` }} />
          </div>
          <div className="exp-projected-legend">
            <span>
              <i className="exp-dot spent" aria-hidden="true" />
              {t.legendSpent}
            </span>
            <span>
              <i className="exp-dot upcoming" aria-hidden="true" />
              {t.legendUpcoming}
            </span>
          </div>
          <p className="exp-projected-caption">
            {hasBudget ? t.spentShare(spentPct) : t.spentOfBudgetNone}
          </p>
          <p className="exp-projected-note">
            {overBudget
              ? t.overBy(formatRupiah(Math.abs(totals.projectedBalance)))
              : t.projectedNote}
          </p>
        </div>
      </section>

      {/* Headline stats */}
      <section className="exp-stats" aria-label={t.title}>
        <StatCard
          icon={ListChecks}
          label={t.planned}
          value={formatRupiah(totals.planned)}
          idr={myrEquivalent(totals.planned, rate)}
          sub={t.plannedSub}
        />
        <StatCard
          icon={BadgeCheck}
          tone="green"
          label={t.spent}
          value={formatRupiah(totals.spent)}
          idr={myrEquivalent(totals.spent, rate)}
          sub={t.spentSub}
        />
        <StatCard
          icon={Clock}
          tone="amber"
          label={t.upcoming}
          value={formatRupiah(totals.upcoming)}
          idr={myrEquivalent(totals.upcoming, rate)}
          sub={t.upcomingSub}
        />
        <StatCard
          icon={TrendingUp}
          tone="brown"
          label={t.projected}
          value={formatRupiah(totals.projected)}
          idr={myrEquivalent(totals.projected, rate)}
          sub={t.projectedSub}
        />
        <StatCard
          icon={PiggyBank}
          tone="green"
          label={t.withBuffer}
          value={formatRupiah(totals.withBuffer)}
          idr={myrEquivalent(totals.withBuffer, rate)}
          sub={t.withBufferSub(reservePct)}
        />
        <StatCard
          icon={Wallet}
          tone="teal"
          label={t.remaining}
          value={formatRupiah(totals.remaining)}
          idr={myrEquivalent(totals.remaining, rate)}
          sub={t.remainingSub}
          negative={totals.remaining < 0}
        />
      </section>

      {/* Breakdowns */}
      <section className="exp-breakdowns" aria-label={`${t.byDay} · ${t.byCategory}`}>
        <div className="exp-card exp-breakdown-card">
          <SectionHeader
            icon={CalendarDays}
            title={t.byDay}
            subtitle={t.byDaySub}
            tone="amber"
          />
          <div className="exp-breakdown-list">
            {totals.byDay.map((day) => {
              const barTotal =
                maxDayProjected > 0
                  ? Math.min(100, (day.projected / maxDayProjected) * 100)
                  : 0;
              const spentWeight = day.projected > 0 ? day.spent / day.projected : 0;
              const spentBar = barTotal * spentWeight;
              const upcomingBar = Math.max(0, barTotal - spentBar);
              return (
                <div className="exp-breakdown-row" key={day.day}>
                  <div className="exp-breakdown-top">
                    <div className="exp-breakdown-name">
                      <span>{t.dayLabel(day.day)}</span>
                      <span className="exp-breakdown-meta">{t.items(day.count)}</span>
                    </div>
                    <div className="exp-breakdown-value">
                      <strong>{formatRupiah(day.projected)}</strong>
                      <span>{myrEquivalent(day.projected, rate)}</span>
                    </div>
                  </div>
                  <div className="exp-bar" aria-hidden="true">
                    <span className="exp-bar-spent" style={{ width: `${spentBar}%` }} />
                    <span
                      className="exp-bar-upcoming"
                      style={{ width: `${upcomingBar}%` }}
                    />
                  </div>
                  <div className="exp-breakdown-sub">
                    <span>
                      {t.plannedShort}: <b>{formatRupiah(day.planned)}</b>
                    </span>
                    <span>
                      {t.spentShort}: <b>{formatRupiah(day.spent)}</b>
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
          <div className="exp-breakdown-legend">
            <span className="exp-legend-title">{t.barLegend}</span>
            <span>
              <i className="exp-dot spent" aria-hidden="true" />
              {t.spentShort}
            </span>
            <span>
              <i className="exp-dot upcoming" aria-hidden="true" />
              {t.legendUpcoming}
            </span>
          </div>
        </div>

        <div className="exp-card exp-breakdown-card exp-category-card">
          <SectionHeader
            icon={Tag}
            title={t.byCategory}
            subtitle={t.byCategorySub}
            tone="green"
          />
          {totals.byCategory.length === 0 ? (
            <p className="exp-breakdown-empty">{t.breakdownEmpty}</p>
          ) : (
            <>
              <div className="exp-breakdown-list">
                {totals.byCategory.map((category) => {
                  const meta = getCategoryMeta(category.category);
                  const Icon = meta.icon;
                  const share =
                    totals.projected > 0
                      ? Math.round((category.projected / totals.projected) * 100)
                      : 0;
                  const totalBar =
                    totals.projected > 0
                      ? (category.projected / totals.projected) * 100
                      : 0;
                  const spentWeight =
                    category.projected > 0 ? category.spent / category.projected : 0;
                  const spentBar = totalBar * spentWeight;
                  const upcomingBar = Math.max(0, totalBar - spentBar);
                  return (
                    <div className="exp-breakdown-row" key={category.category}>
                      <div className="exp-breakdown-top">
                        <div className="exp-breakdown-name">
                          <span
                            className="exp-cat-avatar"
                            style={catStyle(meta.color)}
                            aria-hidden="true"
                          >
                            <Icon size={15} />
                          </span>
                          <span>{getCategoryLabel(category.category, lang)}</span>
                          <span className="exp-share-pill">
                            {t.shareOfProjected(share)}
                          </span>
                        </div>
                        <div className="exp-breakdown-value">
                          <strong>{formatRupiah(category.projected)}</strong>
                          <span>{myrEquivalent(category.projected, rate)}</span>
                        </div>
                      </div>
                      <div className="exp-bar" aria-hidden="true">
                        <span
                          className="exp-bar-spent"
                          style={{ width: `${spentBar}%` }}
                        />
                        <span
                          className="exp-bar-upcoming"
                          style={{ width: `${upcomingBar}%` }}
                        />
                      </div>
                      <div className="exp-breakdown-sub">
                        <span>
                          {t.plannedShort}: <b>{formatRupiah(category.planned)}</b>
                        </span>
                        <span>
                          {t.spentShort}: <b>{formatRupiah(category.spent)}</b>
                        </span>
                        <span>{t.items(category.count)}</span>
                      </div>
                    </div>
                  );
                })}
              </div>
              <div className="exp-breakdown-legend">
                <span className="exp-legend-title">{t.barLegend}</span>
                <span>
                  <i className="exp-dot spent" aria-hidden="true" />
                  {t.spentShort}
                </span>
                <span>
                  <i className="exp-dot upcoming" aria-hidden="true" />
                  {t.legendUpcoming}
                </span>
              </div>
            </>
          )}
        </div>
      </section>

      {/* Costs list */}
      <section className="exp-card exp-costs-card" aria-labelledby="exp-costs-title">
        <div className="exp-costs-head">
          <div className="exp-section-head">
            <span className="exp-icon-chip brown">
              <ReceiptText size={18} aria-hidden="true" />
            </span>
            <div>
              <div className="exp-costs-title-row">
                <h2 className="exp-section-title" id="exp-costs-title">
                  {t.costsTitle}
                </h2>
                <span className="exp-count-pill">{t.items(filteredLines.length)}</span>
              </div>
              <p className="exp-section-sub">{t.costsSub}</p>
            </div>
          </div>
          <div className="exp-search">
            <Search size={16} aria-hidden="true" />
            <input
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder={t.searchPlaceholder}
              aria-label={t.searchAria}
              autoComplete="off"
            />
            {search !== '' ? (
              <button
                type="button"
                className="exp-search-clear"
                onClick={() => setSearch('')}
                aria-label={t.clearSearch}
                title={t.clearSearch}
              >
                <X size={14} aria-hidden="true" />
              </button>
            ) : null}
          </div>
        </div>

        <div className="exp-filters" role="group" aria-label={t.filterByDay}>
          <button
            type="button"
            className="exp-chip"
            aria-pressed={dayFilter === 'all'}
            onClick={() => setDayFilter('all')}
          >
            {t.allDays}
            <span className="exp-chip-count">{lines.length}</span>
          </button>
          {totals.byDay.map((day) => (
            <button
              key={day.day}
              type="button"
              className="exp-chip"
              aria-pressed={dayFilter === day.day}
              onClick={() => setDayFilter(day.day)}
            >
              {t.dayLabel(day.day)}
              <span className="exp-chip-count">{day.count}</span>
            </button>
          ))}
        </div>

        {adding ? (
          <form
            id="exp-add-form"
            className="exp-add-form"
            onSubmit={handleAddExpense}
            noValidate
          >
            <div className="exp-add-head">
              <span className="exp-icon-chip">
                <Plus size={18} aria-hidden="true" />
              </span>
              <div>
                <h3 className="exp-section-title">{t.addTitle}</h3>
                <p className="exp-section-sub">{t.addSub}</p>
              </div>
              <button
                type="button"
                className="exp-icon-btn exp-add-close"
                onClick={closeAddForm}
                aria-label={t.closeAdd}
                title={t.cancel}
              >
                <X size={18} aria-hidden="true" />
              </button>
            </div>

            <div className="exp-add-grid">
              <label className="exp-form-field exp-span-2">
                <span>{t.formName}</span>
                <input
                  className="exp-text-input"
                  type="text"
                  value={form.name}
                  onChange={(event) => updateForm({ name: event.target.value })}
                  placeholder={t.namePlaceholder}
                  maxLength={80}
                  autoComplete="off"
                  autoFocus
                />
              </label>

              <label className="exp-form-field">
                <span>{t.formCategory}</span>
                <span className="exp-select-wrap">
                  <select
                    className="exp-select"
                    value={form.category}
                    onChange={(event) => updateForm({ category: event.target.value })}
                  >
                    {categoryOptions.map((option) => (
                      <option key={option.value} value={option.value}>
                        {option.label}
                      </option>
                    ))}
                  </select>
                  <ChevronDown size={16} aria-hidden="true" />
                </span>
              </label>

              <label className="exp-form-field">
                <span>{t.formDay}</span>
                <span className="exp-select-wrap">
                  <select
                    className="exp-select"
                    value={form.day}
                    onChange={(event) => updateForm({ day: Number(event.target.value) })}
                  >
                    {days.map((day) => (
                      <option key={day} value={day}>
                        {t.dayLabel(day)}
                      </option>
                    ))}
                  </select>
                  <ChevronDown size={16} aria-hidden="true" />
                </span>
              </label>

              <label className="exp-form-field">
                <span>{t.formCurrency}</span>
                <span className="exp-select-wrap">
                  <select
                    className="exp-select"
                    value={form.currency}
                    onChange={(event) =>
                      updateForm({ currency: event.target.value as Currency })
                    }
                  >
                    <option value="MYR">MYR</option>
                    <option value="IDR">IDR</option>
                  </select>
                  <ChevronDown size={16} aria-hidden="true" />
                </span>
              </label>

              <label className="exp-form-field">
                <span>{t.formPlanned(form.currency)}</span>
                <span className="exp-form-money">
                  <span aria-hidden="true">{currencyPrefix(form.currency)}</span>
                  <input
                    type="text"
                    inputMode="decimal"
                    autoComplete="off"
                    value={form.cost}
                    onChange={(event) => updateForm({ cost: event.target.value })}
                    placeholder={t.formCostPlaceholder}
                  />
                </span>
              </label>

              <label className="exp-form-field">
                <span>{t.formActual(form.currency)}</span>
                <span className="exp-form-money">
                  <span aria-hidden="true">{currencyPrefix(form.currency)}</span>
                  <input
                    type="text"
                    inputMode="decimal"
                    autoComplete="off"
                    value={form.actual}
                    onChange={(event) => updateForm({ actual: event.target.value })}
                    placeholder={t.formActualPlaceholder}
                  />
                </span>
              </label>
            </div>

            {formError ? (
              <p className="exp-form-error" role="alert">
                <CircleAlert size={15} aria-hidden="true" />
                {formError === 'name'
                  ? t.errName
                  : formError === 'cost'
                    ? t.errCost
                    : t.errActual}
              </p>
            ) : null}

            <div className="exp-add-actions">
              <button type="button" className="exp-btn is-ghost" onClick={closeAddForm}>
                {t.cancel}
              </button>
              <button type="submit" className="exp-btn is-primary">
                <Plus size={16} aria-hidden="true" />
                {t.saveAdd}
              </button>
            </div>
          </form>
        ) : null}

        {lines.length === 0 ? (
          <div className="exp-empty">
            <span className="exp-empty-icon">
              <ReceiptText size={22} aria-hidden="true" />
            </span>
            <h3>{t.emptyTitle}</h3>
            <p>{t.emptyBody}</p>
            {!adding ? (
              <button type="button" className="exp-btn is-primary" onClick={openAddForm}>
                <Plus size={16} aria-hidden="true" />
                {t.addExpense}
              </button>
            ) : null}
          </div>
        ) : filteredLines.length === 0 ? (
          <div className="exp-empty">
            <span className="exp-empty-icon">
              <Search size={22} aria-hidden="true" />
            </span>
            <h3>{t.emptyFilterTitle}</h3>
            <p>{t.emptyFilterBody}</p>
            <button type="button" className="exp-btn is-ghost" onClick={resetFilters}>
              {t.clearFilters}
            </button>
          </div>
        ) : (
          <div className="exp-day-groups">
            {groupedDays.map((group) => (
              <section
                className="exp-day-group"
                key={group.day}
                aria-label={t.dayLabel(group.day)}
              >
                <div className="exp-day-head">
                  <h3 className="exp-day-title">{t.dayLabel(group.day)}</h3>
                  <span className="exp-day-count">{t.items(group.items.length)}</span>
                  <span className="exp-day-line" aria-hidden="true" />
                </div>
                <div className="exp-items">
                  {group.items.map((item) => {
                    const meta = getCategoryMeta(item.category);
                    const CatIcon = meta.icon;
                    const paid = item.actual !== null;
                    const currency = item.currency;
                    const symbol = currencyPrefix(currency);
                    return (
                      <article className="exp-item" key={item.key}>
                        <div className="exp-item-main">
                          <span
                            className="exp-item-icon"
                            style={catStyle(meta.color)}
                            aria-hidden="true"
                          >
                            <CatIcon size={19} />
                          </span>
                          <div className="exp-item-info">
                            <div className="exp-item-name-row">
                              <h4 className="exp-item-name">{item.name}</h4>
                              <span className={`exp-kind ${item.source === 'activity' ? 'is-activity' : 'is-extra'}`}>
                                {item.source === 'activity' ? t.activityKind : t.extraKind}
                              </span>
                            </div>
                            <div className="exp-item-meta">
                              <span
                                className="exp-cat-dot"
                                style={{ backgroundColor: meta.color }}
                                aria-hidden="true"
                              />
                              <span>{getCategoryLabel(item.category, lang)}</span>
                              <span className="exp-item-currency">{currency}</span>
                            </div>
                          </div>
                        </div>

                        <div className="exp-item-fields">
                          <label className="exp-field">
                            <span className="exp-field-label">
                              {t.plannedLabel} <em>{currency}</em>
                            </span>
                            <span className="exp-money-input">
                              <span aria-hidden="true">{symbol}</span>
                              <AmountField
                                value={item.planned}
                                ariaLabel={t.plannedAria(item.name, currency)}
                                onChange={(next) =>
                                  handleAmountChange(item, 'planned', next)
                                }
                                placeholder="0"
                              />
                            </span>
                            <span className="exp-field-conv">
                              {convertedAmountText(item.planned, currency, rate)}
                            </span>
                          </label>

                          <label className="exp-field">
                            <span className="exp-field-label">
                              {t.actualLabel} <em>{currency}</em>
                            </span>
                            <span
                              className={`exp-money-input${paid ? '' : ' is-unpaid'}`}
                            >
                              <span aria-hidden="true">{symbol}</span>
                              <AmountField
                                value={item.actual}
                                ariaLabel={t.actualAria(item.name, currency)}
                                onChange={(next) =>
                                  handleAmountChange(item, 'actual', next)
                                }
                                allowEmpty
                                placeholder={t.unpaid}
                              />
                            </span>
                            <span className="exp-field-conv">
                              {item.actual !== null
                                ? convertedAmountText(item.actual, currency, rate)
                                : t.unpaid}
                            </span>
                          </label>

                          <div className="exp-item-actions">
                            <label
                              className={`exp-paid-toggle${paid ? ' is-paid' : ''}`}
                            >
                              <input
                                type="checkbox"
                                className="exp-check-input"
                                checked={paid}
                                onChange={(event) =>
                                  togglePaid(item, event.target.checked)
                                }
                                aria-label={t.paidAria(item.name)}
                              />
                              <span className="exp-check-ui" aria-hidden="true">
                                <Check size={12} strokeWidth={3} />
                              </span>
                              <span>{t.paidCheck}</span>
                            </label>
                            {item.source === 'expense' ? (
                              <button
                                type="button"
                                className="exp-icon-btn danger"
                                onClick={() => deleteExtra(item)}
                                aria-label={`${t.deleteExtra}: ${item.name}`}
                                title={t.deleteExtra}
                              >
                                <Trash2 size={17} aria-hidden="true" />
                              </button>
                            ) : null}
                          </div>
                        </div>
                      </article>
                    );
                  })}
                </div>
              </section>
            ))}
          </div>
        )}

        <p className="exp-footer-hint">
          <Info size={14} aria-hidden="true" />
          {t.footerHint}
        </p>
      </section>

      {undo ? (
        <div className="exp-toast" role="status" aria-live="polite">
          <span>{t.removed(undo.expense.name || t.extraKind)}</span>
          <button type="button" onClick={undoDelete}>
            <Undo2 size={14} aria-hidden="true" />
            {t.undo}
          </button>
        </div>
      ) : null}
    </div>
  );
}
