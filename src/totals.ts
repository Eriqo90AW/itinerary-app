export const TRIP_DAY_COUNT = 5;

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
  planned: number;
  /** `null` means the line is unpaid. */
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
  /** Sanitized budget used for the balance calculations. */
  budget: number;
  /** Sum of every planned cost (activities + extra expenses). */
  planned: number;
  /** Sum of actual amounts on paid lines only. */
  spent: number;
  /** Planned cost of every line that is still unpaid. */
  upcoming: number;
  /** Spent + upcoming: what the trip will have cost once everything is paid. */
  projected: number;
  /** Budget - spent. */
  remaining: number;
  /** Budget - projected. Negative means the plan is over budget. */
  projectedBalance: number;
  byDay: DayTotal[];
  byCategory: CategoryTotal[];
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

function normalizeDay(day: number): number {
  if (typeof day !== 'number' || !Number.isFinite(day)) return 0;
  return Math.min(TRIP_DAY_COUNT - 1, Math.max(0, Math.trunc(day)));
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
 * Combine itinerary activities and extra expenses into one flat list.
 * Activities inherit their category from the matching place (falling back to
 * "activities"); days are clamped to 0..4 and lines are ordered by day, with
 * activities before extras on the same day.
 */
export function buildCostLines(
  activities: readonly CostActivityInput[],
  expenses: readonly CostExpenseInput[],
  placeCategories: ReadonlyMap<string, string>,
): CostLine[] {
  const lines: CostLine[] = [];

  for (const activity of activities) {
    const rawCategory = placeCategories.get(activity.placeId) ?? 'activities';
    lines.push({
      key: `activity:${activity.id}`,
      id: activity.id,
      source: 'activity',
      name: activity.name,
      day: normalizeDay(activity.day),
      category: normalizeCategory(rawCategory, 'activities'),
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
      day: normalizeDay(expense.day),
      category: normalizeCategory(expense.category, 'other'),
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

/** Compute every headline total plus day (0..4) and category breakdowns. */
export function computeTotals(lines: readonly CostLine[], budget: number): TripTotals {
  const safeBudget = plannedAmount(budget);

  const dayBuckets = Array.from({ length: TRIP_DAY_COUNT }, (_, day) => ({
    day,
    planned: 0,
    spent: 0,
    upcoming: 0,
    count: 0,
  }));

  const categoryBuckets = new Map<
    string,
    { category: string; planned: number; spent: number; upcoming: number; count: number }
  >();

  let planned = 0;
  let spent = 0;
  let upcoming = 0;

  for (const line of lines) {
    const plannedValue = plannedAmount(line.planned);
    const actual = actualAmount(line.actual);
    const spentValue = actual ?? 0;
    const upcomingValue = actual === null ? plannedValue : 0;

    planned += plannedValue;
    spent += spentValue;
    upcoming += upcomingValue;

    const dayBucket = dayBuckets[normalizeDay(line.day)];
    if (dayBucket) {
      dayBucket.planned += plannedValue;
      dayBucket.spent += spentValue;
      dayBucket.upcoming += upcomingValue;
      dayBucket.count += 1;
    }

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

  const totalsSpent = roundMoney(spent);
  const totalsUpcoming = roundMoney(upcoming);
  const totalsProjected = roundMoney(totalsSpent + totalsUpcoming);

  const byDay: DayTotal[] = dayBuckets.map((bucket) => {
    const daySpent = roundMoney(bucket.spent);
    const dayUpcoming = roundMoney(bucket.upcoming);
    return {
      day: bucket.day,
      planned: roundMoney(bucket.planned),
      spent: daySpent,
      upcoming: dayUpcoming,
      projected: roundMoney(daySpent + dayUpcoming),
      count: bucket.count,
    };
  });

  const byCategory: CategoryTotal[] = Array.from(categoryBuckets.values())
    .map((bucket) => {
      const categorySpent = roundMoney(bucket.spent);
      const categoryUpcoming = roundMoney(bucket.upcoming);
      return {
        category: bucket.category,
        planned: roundMoney(bucket.planned),
        spent: categorySpent,
        upcoming: categoryUpcoming,
        projected: roundMoney(categorySpent + categoryUpcoming),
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
    budget: safeBudget,
    planned: roundMoney(planned),
    spent: totalsSpent,
    upcoming: totalsUpcoming,
    projected: totalsProjected,
    remaining: roundMoney(safeBudget - totalsSpent),
    projectedBalance: roundMoney(safeBudget - totalsProjected),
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

/** Convert a MYR amount with an IDR-per-MYR rate and format it, e.g. `Rp 33.255`. */
export function formatIDR(amountInMyr: number, rate: number): string {
  const safeAmount = Number.isFinite(amountInMyr) ? amountInMyr : 0;
  const safeRate = typeof rate === 'number' && Number.isFinite(rate) && rate > 0 ? rate : 0;
  const idr = Math.round(safeAmount * safeRate);
  const negative = idr < 0;
  const whole = groupThousands(String(Math.abs(idr)), '.');
  return `${negative ? '-' : ''}Rp ${whole}`;
}
