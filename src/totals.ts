export type Currency = 'MYR' | 'IDR';

/** Default exchange rate: Indonesian Rupiah per Malaysian Ringgit. */
export const DEFAULT_RATE = 4450;

/** Default reserve applied to MYR-denominated costs (0 = none). */
export const DEFAULT_RESERVE = 0;

export interface CostActivityInput {
  id: string;
  name: string;
  day: number;
  cost: number;
  actual: number | null;
  placeId: string;
}

export interface CostExpenseInput {
  id: string;
  name: string;
  day: number;
  cost: number;
  actual: number | null;
  category: string;
  currency?: Currency;
}

export type CostSource = 'activity' | 'expense';

export interface CostLine {
  /** Unique React key: `activity:<id>` or `expense:<id>`. */
  key: string;
  id: string;
  source: CostSource;
  name: string;
  day: number;
  category: string;
  /** Original currency of `planned` and `actual`. Activities are always MYR. */
  currency: Currency;
  /** Planned amount in the line's original currency. */
  planned: number;
  /** Actual amount in the line's original currency. `null` means unpaid. */
  actual: number | null;
}

export interface DayTotal {
  day: number;
  planned: number;
  spent: number;
  upcoming: number;
  projected: number;
  count: number;
}

export interface CategoryTotal {
  category: string;
  planned: number;
  spent: number;
  upcoming: number;
  projected: number;
  count: number;
}

export interface TripTotals {
  /** Budget converted to IDR (unrounded). */
  budget: number;
  /** Sum of every planned cost in IDR (unrounded). */
  planned: number;
  /** Sum of actual amounts on paid lines only, in IDR (unrounded). */
  spent: number;
  /** Planned cost of every line that is still unpaid, in IDR (unrounded). */
  upcoming: number;
  /** Spent + upcoming: what the trip will have cost once everything is paid, in IDR. */
  projected: number;
  /** Budget - spent, in IDR. */
  remaining: number;
  /** Budget - projected, in IDR. Negative means the plan is over budget. */
  projectedBalance: number;
  /** IDR value of MYR-denominated projected costs (the reserve base). */
  myrProjected: number;
  /** Reserve rate actually applied (e.g. 0.1 for 10%). */
  reserveRate: number;
  /** Reserve amount in IDR, applied to MYR-denominated costs only. */
  reserveAmount: number;
  /** Projected total including the MYR-only reserve, in IDR. */
  withBuffer: number;
  byDay: DayTotal[];
  byCategory: CategoryTotal[];
}

export interface TotalsOptions {
  /** IDR per MYR. Defaults to 4450. */
  rate?: number;
  /** Reserve fraction applied to MYR-denominated projected costs (e.g. 0.1). */
  reserve?: number;
  /** Zero-based trip days, in any order. */
  days?: readonly number[];
  /** Currency of the supplied budget amount. Defaults to MYR. */
  budgetCurrency?: Currency;
}

/** Normalize a raw currency label; unknown values fall back to MYR. */
export function normalizeCurrency(raw: string | null | undefined): Currency {
  return typeof raw === 'string' && raw.trim().toUpperCase() === 'IDR' ? 'IDR' : 'MYR';
}

/** Normalize a raw category label into a stable key ("Food & Drink" -> "food-&-drink"). */
export function normalizeCategory(raw: string | null | undefined, fallback = 'other'): string {
  const key =
    typeof raw === 'string'
      ? raw
          .trim()
          .toLowerCase()
          .replace(/[\s_]+/g, '-')
      : '';
  return key || fallback;
}

function sanitizeDays(days: readonly number[] | undefined): number[] {
  if (!Array.isArray(days)) return [];
  const unique = new Set<number>();
  for (const day of days) {
    if (typeof day === 'number' && Number.isFinite(day)) unique.add(Math.trunc(day));
  }
  return Array.from(unique).sort((a, b) => a - b);
}

function normalizeDay(day: number, days: readonly number[] = []): number {
  if (typeof day !== 'number' || !Number.isFinite(day)) {
    return days.length > 0 ? days[0]! : 0;
  }
  const truncated = Math.trunc(day);
  if (days.length > 0) {
    const first = days[0]!;
    const last = days[days.length - 1]!;
    if (truncated <= first) return first;
    if (truncated >= last) return last;
    if (days.includes(truncated)) return truncated;
    let nearest = first;
    for (const candidate of days) {
      if (Math.abs(candidate - truncated) < Math.abs(nearest - truncated)) {
        nearest = candidate;
      }
    }
    return nearest;
  }
  return Math.max(0, truncated);
}

function plannedAmount(value: number): number {
  return typeof value === 'number' && Number.isFinite(value) && value > 0 ? value : 0;
}

function actualAmount(value: number | null): number | null {
  if (value === null || typeof value !== 'number' || !Number.isFinite(value)) return null;
  return value > 0 ? value : 0;
}

/** Round a MYR amount to 2 decimals, avoiding binary noise and negative zero. */
export function roundMoney(value: number): number {
  if (!Number.isFinite(value)) return 0;
  const sign = value < 0 ? -1 : 1;
  const rounded = (sign * Math.round((Math.abs(value) + Number.EPSILON) * 100)) / 100;
  return Object.is(rounded, -0) ? 0 : rounded;
}

/**
 * Trim tiny binary-float artefacts at the very end of a calculation without
 * rounding line-level conversions or intermediate sums.
 */
function cleanTotal(value: number): number {
  if (!Number.isFinite(value)) return 0;
  const sign = value < 0 ? -1 : 1;
  const cleaned = sign * Number(Math.abs(value).toPrecision(12));
  return Object.is(cleaned, -0) ? 0 : cleaned;
}

/** Convert an amount in its original currency into IDR at the supplied rate. */
export function toIDR(amount: number, currency: Currency, rate: number): number {
  const safeAmount = Number.isFinite(amount) ? amount : 0;
  if (normalizeCurrency(currency) === 'IDR') return safeAmount;
  const safeRate = typeof rate === 'number' && Number.isFinite(rate) && rate > 0 ? rate : 0;
  return safeAmount * safeRate;
}

/** Convert an amount in its original currency into MYR at the supplied rate. */
export function toMYR(amount: number, currency: Currency, rate: number): number {
  const safeAmount = Number.isFinite(amount) ? amount : 0;
  if (normalizeCurrency(currency) === 'MYR') return safeAmount;
  const safeRate = typeof rate === 'number' && Number.isFinite(rate) && rate > 0 ? rate : 0;
  return safeRate > 0 ? safeAmount / safeRate : 0;
}

/**
 * Combine itinerary activities and extra expenses into one flat list.
 * Activities inherit their category from the matching place (falling back to
 * "activities") and are always in MYR. Expenses default to MYR unless marked
 * IDR. Days are clamped to the supplied zero-based days (or left unlimited when
 * no day list is given), and lines are ordered by day with activities before
 * extras on the same day.
 */
export function buildCostLines(
  activities: readonly CostActivityInput[],
  expenses: readonly CostExpenseInput[],
  placeCategories: ReadonlyMap<string, string>,
  days?: readonly number[],
): CostLine[] {
  const lines: CostLine[] = [];
  const cleanDays = sanitizeDays(days);

  for (const activity of activities) {
    const rawCategory = placeCategories.get(activity.placeId) ?? 'activities';
    lines.push({
      key: `activity:${activity.id}`,
      id: activity.id,
      source: 'activity',
      name: activity.name,
      day: normalizeDay(activity.day, cleanDays),
      category: normalizeCategory(rawCategory, 'activities'),
      currency: 'MYR',
      planned: plannedAmount(activity.cost),
      actual: actualAmount(activity.actual),
    });
  }

  for (const expense of expenses) {
    lines.push({
      key: `expense:${expense.id}`,
      id: expense.id,
      source: 'expense',
      name: expense.name,
      day: normalizeDay(expense.day, cleanDays),
      category: normalizeCategory(expense.category, 'other'),
      currency: normalizeCurrency(expense.currency),
      planned: plannedAmount(expense.cost),
      actual: actualAmount(expense.actual),
    });
  }

  return lines.sort((a, b) => {
    if (a.day !== b.day) return a.day - b.day;
    if (a.source !== b.source) return a.source === 'activity' ? -1 : 1;
    return 0;
  });
}

function deriveDaysFromLines(lines: readonly CostLine[]): number[] {
  if (lines.length === 0) return [];
  let maxDay = 0;
  for (const line of lines) {
    maxDay = Math.max(maxDay, normalizeDay(line.day));
  }
  return Array.from({ length: maxDay + 1 }, (_, day) => day);
}

/**
 * Compute every headline total plus day and category breakdowns. All returned
 * amounts are in IDR; MYR-denominated lines are converted at `rate` without
 * rounding each line first. The reserve applies only to MYR-denominated
 * projected costs.
 */
export function computeTotals(
  lines: readonly CostLine[],
  budget: number,
  optionsOrRate: number | TotalsOptions = {},
  reserveArg?: number,
  daysArg?: readonly number[],
): TripTotals {
  let rateInput: number | undefined;
  let reserveInput: number | undefined;
  let daysInput: readonly number[] | undefined;
  let budgetCurrency: Currency = 'MYR';

  if (typeof optionsOrRate === 'number') {
    rateInput = optionsOrRate;
    reserveInput = reserveArg;
    daysInput = daysArg;
  } else {
    rateInput = optionsOrRate.rate;
    reserveInput = optionsOrRate.reserve;
    daysInput = optionsOrRate.days;
    budgetCurrency = normalizeCurrency(optionsOrRate.budgetCurrency);
  }

  const safeRate =
    rateInput === undefined
      ? DEFAULT_RATE
      : typeof rateInput === 'number' && Number.isFinite(rateInput) && rateInput > 0
        ? rateInput
        : 0;
  const safeReserve =
    typeof reserveInput === 'number' && Number.isFinite(reserveInput) && reserveInput > 0
      ? reserveInput
      : 0;

  const safeBudget = plannedAmount(budget);
  const budgetIdr = budgetCurrency === 'IDR' ? safeBudget : safeBudget * safeRate;

  const cleanDays = sanitizeDays(daysInput);
  const dayList = cleanDays.length > 0 ? cleanDays : deriveDaysFromLines(lines);

  const dayBuckets = new Map<
    number,
    { day: number; planned: number; spent: number; upcoming: number; count: number }
  >();
  for (const day of dayList) {
    dayBuckets.set(day, { day, planned: 0, spent: 0, upcoming: 0, count: 0 });
  }

  const categoryBuckets = new Map<
    string,
    { category: string; planned: number; spent: number; upcoming: number; count: number }
  >();

  let planned = 0;
  let spent = 0;
  let upcoming = 0;
  let myrProjected = 0;

  for (const line of lines) {
    const currency = normalizeCurrency(line.currency);
    const factor = currency === 'MYR' ? safeRate : 1;
    const plannedValue = plannedAmount(line.planned) * factor;
    const rawActual = actualAmount(line.actual);
    const actual = rawActual === null ? null : rawActual * factor;
    const spentValue = actual ?? 0;
    const upcomingValue = actual === null ? plannedValue : 0;
    const projectedValue = spentValue + upcomingValue;

    planned += plannedValue;
    spent += spentValue;
    upcoming += upcomingValue;
    if (currency === 'MYR') myrProjected += projectedValue;

    const day = normalizeDay(line.day, dayList);
    let dayBucket = dayBuckets.get(day);
    if (!dayBucket) {
      dayBucket = { day, planned: 0, spent: 0, upcoming: 0, count: 0 };
      dayBuckets.set(day, dayBucket);
    }
    dayBucket.planned += plannedValue;
    dayBucket.spent += spentValue;
    dayBucket.upcoming += upcomingValue;
    dayBucket.count += 1;

    const category = normalizeCategory(line.category, 'other');
    let categoryBucket = categoryBuckets.get(category);
    if (!categoryBucket) {
      categoryBucket = { category, planned: 0, spent: 0, upcoming: 0, count: 0 };
      categoryBuckets.set(category, categoryBucket);
    }
    categoryBucket.planned += plannedValue;
    categoryBucket.spent += spentValue;
    categoryBucket.upcoming += upcomingValue;
    categoryBucket.count += 1;
  }

  const rawProjected = spent + upcoming;
  const totalsSpent = cleanTotal(spent);
  const totalsUpcoming = cleanTotal(upcoming);
  const totalsProjected = cleanTotal(rawProjected);
  const reserveAmount = cleanTotal(myrProjected * safeReserve);
  const withBuffer = cleanTotal(rawProjected + myrProjected * safeReserve);

  const byDay: DayTotal[] = Array.from(dayBuckets.values())
    .sort((a, b) => a.day - b.day)
    .map((bucket) => {
      const daySpent = bucket.spent;
      const dayUpcoming = bucket.upcoming;
      return {
        day: bucket.day,
        planned: cleanTotal(bucket.planned),
        spent: cleanTotal(daySpent),
        upcoming: cleanTotal(dayUpcoming),
        projected: cleanTotal(daySpent + dayUpcoming),
        count: bucket.count,
      };
    });

  const byCategory: CategoryTotal[] = Array.from(categoryBuckets.values())
    .map((bucket) => {
      const categorySpent = bucket.spent;
      const categoryUpcoming = bucket.upcoming;
      return {
        category: bucket.category,
        planned: cleanTotal(bucket.planned),
        spent: cleanTotal(categorySpent),
        upcoming: cleanTotal(categoryUpcoming),
        projected: cleanTotal(categorySpent + categoryUpcoming),
        count: bucket.count,
      };
    })
    .sort(
      (a, b) =>
        b.projected - a.projected ||
        b.planned - a.planned ||
        (a.category < b.category ? -1 : a.category > b.category ? 1 : 0),
    );

  return {
    budget: cleanTotal(budgetIdr),
    planned: cleanTotal(planned),
    spent: totalsSpent,
    upcoming: totalsUpcoming,
    projected: totalsProjected,
    remaining: cleanTotal(budgetIdr - spent),
    projectedBalance: cleanTotal(budgetIdr - rawProjected),
    myrProjected: cleanTotal(myrProjected),
    reserveRate: safeReserve,
    reserveAmount,
    withBuffer,
    byDay,
    byCategory,
  };
}

function groupThousands(value: string, separator: string): string {
  return value.replace(/\B(?=(\d{3})+(?!\d))/g, separator);
}

/** Format a MYR amount, e.g. `RM 1,234.50` (negative: `-RM 43.50`). */
export function formatMYR(amount: number): string {
  const safe = Number.isFinite(amount) ? amount : 0;
  const rounded = roundMoney(safe);
  const negative = rounded < 0;
  const [whole = '0', fraction = '00'] = Math.abs(rounded).toFixed(2).split('.');
  return `${negative ? '-' : ''}RM ${groupThousands(whole, ',')}.${fraction}`;
}

/** Format an IDR-native amount, e.g. `Rp 4.732.300` (negative: `-Rp 10.000`). */
export function formatRupiah(amountInIdr: number): string {
  const safe = Number.isFinite(amountInIdr) ? amountInIdr : 0;
  const idr = Math.round(safe);
  const negative = idr < 0;
  const whole = groupThousands(String(Math.abs(idr)), '.');
  return `${negative ? '-' : ''}Rp ${whole}`;
}

/** Convert a MYR amount with an IDR-per-MYR rate and format it, e.g. `Rp 33.255`. */
export function formatIDR(amountInMyr: number, rate: number): string {
  return formatRupiah(toIDR(amountInMyr, 'MYR', rate));
}
