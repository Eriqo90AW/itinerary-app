import { describe, expect, it } from 'vitest';
import {
  DEFAULT_RATE,
  buildCostLines,
  computeTotals,
  formatIDR,
  formatMYR,
  formatRupiah,
  normalizeCategory,
  normalizeCurrency,
  roundMoney,
  toIDR,
  toMYR,
} from './totals';
import type { CostActivityInput, CostExpenseInput, CostLine } from './totals';

const activities: CostActivityInput[] = [
  { id: 'a1', name: 'Batu Caves', day: 1, cost: 50, actual: 55, placeId: 'p1' },
  { id: 'a2', name: 'Petronas Towers', day: 3, cost: 98.5, actual: null, placeId: 'p2' },
  { id: 'a3', name: 'Mystery walk', day: 2, cost: 20, actual: null, placeId: 'missing-place' },
];

const expenses: CostExpenseInput[] = [
  { id: 'e1', name: 'Airport parking', day: 0, cost: 30, actual: 30, category: 'transport' },
  { id: 'e2', name: 'Souvenirs', day: 3, cost: 80, actual: 40, category: 'shopping' },
  { id: 'e3', name: 'Late snack', day: 4, cost: 0, actual: 0, category: 'food' },
];

const places = new Map<string, string>([
  ['p1', 'attraction'],
  ['p2', 'attraction'],
]);

const fiveDays = [0, 1, 2, 3, 4];

function line(overrides: Partial<CostLine>): CostLine {
  return {
    key: 'expense:test',
    id: 'test',
    source: 'expense',
    name: 'Test line',
    day: 0,
    category: 'other',
    currency: 'MYR',
    planned: 0,
    actual: null,
    ...overrides,
  };
}

describe('buildCostLines', () => {
  const lines = buildCostLines(activities, expenses, places, fiveDays);

  it('combines activities and extra expenses into unique keyed lines', () => {
    expect(lines).toHaveLength(activities.length + expenses.length);
    expect(new Set(lines.map((item) => item.key)).size).toBe(lines.length);
    expect(lines.find((item) => item.id === 'a1')).toMatchObject({
      key: 'activity:a1',
      source: 'activity',
      category: 'attraction',
      currency: 'MYR',
      planned: 50,
      actual: 55,
    });
    expect(lines.find((item) => item.id === 'e1')).toMatchObject({
      key: 'expense:e1',
      source: 'expense',
      category: 'transport',
      currency: 'MYR',
      planned: 30,
      actual: 30,
    });
  });

  it('uses the place category for activities and falls back to "activities"', () => {
    const a3 = lines.find((item) => item.id === 'a3');
    expect(a3?.category).toBe('activities');
  });

  it('keeps activities in MYR and preserves explicit IDR expenses', () => {
    const mixed = buildCostLines(
      [{ id: 'a', name: 'Activity', day: 0, cost: 12, actual: null, placeId: 'p1' }],
      [
        { id: 'idr', name: 'AirAsia', day: 0, cost: 3374000, actual: 3374000, category: 'flight', currency: 'IDR' },
        { id: 'myr', name: 'Hotel', day: 0, cost: 294, actual: null, category: 'hotel', currency: 'MYR' },
      ],
      places,
      fiveDays,
    );
    expect(mixed.find((item) => item.id === 'a')?.currency).toBe('MYR');
    expect(mixed.find((item) => item.id === 'idr')).toMatchObject({
      currency: 'IDR',
      planned: 3374000,
      actual: 3374000,
    });
    expect(mixed.find((item) => item.id === 'myr')?.currency).toBe('MYR');
  });

  it('orders lines by day with activities before extras on the same day', () => {
    expect(lines.map((item) => item.key)).toEqual([
      'expense:e1',
      'activity:a1',
      'activity:a3',
      'activity:a2',
      'expense:e2',
      'expense:e3',
    ]);
  });

  it('sanitizes bad amounts, clamps days to the supplied days and normalizes categories', () => {
    const dirtyActivities: CostActivityInput[] = [
      { id: 'x1', name: 'Bad day low', day: -3.9, cost: Number.NaN, actual: Number.POSITIVE_INFINITY, placeId: 'none' },
      { id: 'x2', name: 'Bad day high', day: 99, cost: -10, actual: -4, placeId: 'p' },
    ];
    const dirtyExpenses: CostExpenseInput[] = [
      { id: 'x3', name: 'Blank cat', day: 2.8, cost: 12.5, actual: 0, category: '   ' },
      { id: 'x4', name: 'Food cat', day: Number.NaN, cost: 7, actual: null, category: '  Food_AND  Drink ' },
    ];
    const map = new Map<string, string>([['p', 'Night Life']]);
    const result = buildCostLines(dirtyActivities, dirtyExpenses, map, fiveDays);

    expect(result.find((item) => item.id === 'x1')).toMatchObject({
      day: 0,
      category: 'activities',
      currency: 'MYR',
      planned: 0,
      actual: null,
    });
    expect(result.find((item) => item.id === 'x2')).toMatchObject({
      day: 4,
      category: 'night-life',
      planned: 0,
      actual: 0,
    });
    expect(result.find((item) => item.id === 'x3')).toMatchObject({
      day: 2,
      category: 'other',
      planned: 12.5,
      actual: 0,
    });
    expect(result.find((item) => item.id === 'x4')).toMatchObject({
      day: 0,
      category: 'food-and-drink',
      planned: 7,
      actual: null,
    });
  });

  it('supports dynamic day counts without a hardcoded five-day limit', () => {
    const sevenDays = [0, 1, 2, 3, 4, 5, 6];
    const dynamic = buildCostLines(
      [{ id: 'late', name: 'Day seven', day: 6, cost: 10, actual: null, placeId: 'p1' }],
      [{ id: 'over', name: 'Clamped', day: 99, cost: 5, actual: null, category: 'food' }],
      places,
      sevenDays,
    );
    expect(dynamic.find((item) => item.id === 'late')?.day).toBe(6);
    expect(dynamic.find((item) => item.id === 'over')?.day).toBe(6);

    const unlimited = buildCostLines(
      [{ id: 'far', name: 'No day list', day: 12, cost: 1, actual: null, placeId: 'p1' }],
      [],
      places,
    );
    expect(unlimited[0]?.day).toBe(12);
  });

  it('normalizes category and currency keys', () => {
    expect(normalizeCategory('  Food_and  DRINK ')).toBe('food-and-drink');
    expect(normalizeCategory('')).toBe('other');
    expect(normalizeCategory(null, 'activities')).toBe('activities');
    expect(normalizeCurrency('idr')).toBe('IDR');
    expect(normalizeCurrency(' MYR ')).toBe('MYR');
    expect(normalizeCurrency(undefined)).toBe('MYR');
  });
});

describe('computeTotals', () => {
  const lines = buildCostLines(activities, expenses, places, fiveDays);
  const rate = 1000;
  const totals = computeTotals(lines, 300, { rate, days: fiveDays });

  it('computes planned, spent, upcoming and projected in IDR', () => {
    expect(totals.planned).toBe(278500);
    expect(totals.spent).toBe(125000);
    expect(totals.upcoming).toBe(118500);
    expect(totals.projected).toBe(243500);
  });

  it('computes remaining and projected balance from the MYR budget converted to IDR', () => {
    expect(totals.budget).toBe(300000);
    expect(totals.remaining).toBe(175000);
    expect(totals.projectedBalance).toBe(56500);

    const tighter = computeTotals(lines, 200, { rate, days: fiveDays });
    expect(tighter.budget).toBe(200000);
    expect(tighter.remaining).toBe(75000);
    expect(tighter.projectedBalance).toBe(-43500);
  });

  it('keeps remaining positive while projected balance can be negative', () => {
    const result = computeTotals(lines, 150, { rate, days: fiveDays });
    expect(result.remaining).toBe(25000);
    expect(result.projectedBalance).toBe(-93500);
    expect(result.projected - result.spent).toBe(result.upcoming);
  });

  it('computes the Penang seed in native IDR with a 10% MYR-only reserve', () => {
    const seedExpenses: CostExpenseInput[] = [
      { id: 'hotel', name: 'Hotel · George Town', day: 0, cost: 294, actual: null, category: 'hotel' },
      {
        id: 'airasia',
        name: 'AirAsia',
        day: 0,
        cost: 3374000,
        actual: 3374000,
        category: 'flight',
        currency: 'IDR',
      },
      {
        id: 'jakarta',
        name: 'Jakarta',
        day: 1,
        cost: 50000,
        actual: null,
        category: 'transport',
        currency: 'IDR',
      },
    ];
    const seedLines = buildCostLines([], seedExpenses, new Map(), fiveDays);
    const seed = computeTotals(seedLines, 0, { rate: 4450, reserve: 0.1, days: fiveDays });

    expect(seed.planned).toBe(4732300);
    expect(seed.spent).toBe(3374000);
    expect(seed.upcoming).toBe(1358300);
    expect(seed.projected).toBe(4732300);
    expect(seed.myrProjected).toBe(1308300);
    expect(seed.reserveRate).toBe(0.1);
    expect(seed.reserveAmount).toBe(130830);
    expect(seed.withBuffer).toBe(4863130);

    expect(formatRupiah(seed.projected)).toBe('Rp 4.732.300');
    expect(formatRupiah(seed.upcoming)).toBe('Rp 1.358.300');
    expect(formatRupiah(seed.withBuffer)).toBe('Rp 4.863.130');
  });

  it('applies the reserve only to MYR-denominated projected costs', () => {
    const mixed = buildCostLines(
      [],
      [
        { id: 'myr', name: 'MYR cost', day: 0, cost: 100, actual: 90, category: 'hotel', currency: 'MYR' },
        { id: 'idr', name: 'IDR cost', day: 0, cost: 500000, actual: null, category: 'flight', currency: 'IDR' },
      ],
      new Map(),
      fiveDays,
    );
    const withReserve = computeTotals(mixed, 0, { rate: 4450, reserve: 0.1, days: fiveDays });
    // Paid MYR line uses actual 90 MYR = 400,500 IDR as its projected MYR exposure.
    expect(withReserve.projected).toBe(900500);
    expect(withReserve.myrProjected).toBe(400500);
    expect(withReserve.reserveAmount).toBe(40050);
    expect(withReserve.withBuffer).toBe(940550);

    const noReserve = computeTotals(mixed, 0, { rate: 4450, reserve: 0, days: fiveDays });
    expect(noReserve.reserveAmount).toBe(0);
    expect(noReserve.withBuffer).toBe(900500);

    const idrOnly = computeTotals(
      [line({ id: 'only-idr', currency: 'IDR', planned: 50000, actual: null })],
      0,
      { rate: 4450, reserve: 0.1, days: [0] },
    );
    expect(idrOnly.projected).toBe(50000);
    expect(idrOnly.reserveAmount).toBe(0);
    expect(idrOnly.withBuffer).toBe(50000);
  });

  it('does not round MYR conversions per line before summing', () => {
    const cents = [
      line({ key: 'expense:a', id: 'a', day: 0, planned: 0.01, actual: null }),
      line({ key: 'expense:b', id: 'b', day: 0, planned: 0.01, actual: null }),
    ];
    const result = computeTotals(cents, 0, { rate: 4450, reserve: 0.1, days: [0] });
    // Each line is 44.5 IDR. Rounding per line would give 90 instead of 89.
    expect(result.planned).toBe(89);
    expect(result.projected).toBe(89);
    expect(result.reserveAmount).toBe(8.9);
    expect(result.withBuffer).toBe(97.9);
  });

  it('builds a dynamic day breakdown that reconciles with the headline totals', () => {
    expect(totals.byDay).toHaveLength(fiveDays.length);
    expect(totals.byDay.map((day) => day.day)).toEqual(fiveDays);
    expect(totals.byDay[0]).toMatchObject({ planned: 30000, spent: 30000, upcoming: 0, projected: 30000, count: 1 });
    expect(totals.byDay[1]).toMatchObject({ planned: 50000, spent: 55000, upcoming: 0, projected: 55000, count: 1 });
    expect(totals.byDay[2]).toMatchObject({ planned: 20000, spent: 0, upcoming: 20000, projected: 20000, count: 1 });
    expect(totals.byDay[3]).toMatchObject({
      planned: 178500,
      spent: 40000,
      upcoming: 98500,
      projected: 138500,
      count: 2,
    });
    expect(totals.byDay[4]).toMatchObject({ planned: 0, spent: 0, upcoming: 0, projected: 0, count: 1 });

    const sum = (pick: (day: (typeof totals.byDay)[number]) => number) =>
      roundMoney(totals.byDay.reduce((acc, day) => acc + pick(day), 0));
    expect(sum((day) => day.planned)).toBe(totals.planned);
    expect(sum((day) => day.spent)).toBe(totals.spent);
    expect(sum((day) => day.upcoming)).toBe(totals.upcoming);
    expect(sum((day) => day.projected)).toBe(totals.projected);
    expect(sum((day) => day.count)).toBe(lines.length);
  });

  it('supports a different number of days without hardcoding five', () => {
    const sevenDays = [0, 1, 2, 3, 4, 5, 6];
    const dynamicLines = buildCostLines(
      [{ id: 'a', name: 'Day seven', day: 6, cost: 10, actual: null, placeId: 'p1' }],
      [{ id: 'e', name: 'Day one', day: 1, cost: 5, actual: null, category: 'food' }],
      places,
      sevenDays,
    );
    const dynamicTotals = computeTotals(dynamicLines, 0, {
      rate: 4450,
      reserve: 0.1,
      days: sevenDays,
    });
    expect(dynamicTotals.byDay).toHaveLength(7);
    expect(dynamicTotals.byDay.map((day) => day.day)).toEqual(sevenDays);
    expect(dynamicTotals.byDay[6]).toMatchObject({
      planned: 44500,
      projected: 44500,
      count: 1,
    });
    expect(dynamicTotals.byDay[1]).toMatchObject({
      planned: 22250,
      projected: 22250,
      count: 1,
    });
    expect(dynamicTotals.projected).toBe(66750);
    expect(dynamicTotals.withBuffer).toBe(73425);

    const derived = computeTotals(
      buildCostLines(
        [{ id: 'far', name: 'Day nine', day: 8, cost: 1, actual: null, placeId: 'p1' }],
        [],
        places,
      ),
      0,
      { rate: 4450 },
    );
    expect(derived.byDay).toHaveLength(9);
    expect(derived.byDay[8]?.projected).toBe(4450);
  });

  it('groups by category, sorts by projected value and reconciles with totals', () => {
    expect(totals.byCategory.map((category) => category.category)).toEqual([
      'attraction',
      'shopping',
      'transport',
      'activities',
      'food',
    ]);
    expect(totals.byCategory.find((category) => category.category === 'attraction')).toMatchObject({
      planned: 148500,
      spent: 55000,
      upcoming: 98500,
      projected: 153500,
      count: 2,
    });
    expect(totals.byCategory.find((category) => category.category === 'shopping')).toMatchObject({
      planned: 80000,
      spent: 40000,
      upcoming: 0,
      projected: 40000,
      count: 1,
    });

    const sum = (pick: (category: (typeof totals.byCategory)[number]) => number) =>
      roundMoney(totals.byCategory.reduce((acc, category) => acc + pick(category), 0));
    expect(sum((category) => category.planned)).toBe(totals.planned);
    expect(sum((category) => category.spent)).toBe(totals.spent);
    expect(sum((category) => category.upcoming)).toBe(totals.upcoming);
    expect(sum((category) => category.projected)).toBe(totals.projected);
    expect(sum((category) => category.count)).toBe(lines.length);
  });

  it('treats actual === 0 as paid (not upcoming) and actual === null as unpaid', () => {
    const freePaid = line({ key: 'expense:free', id: 'free', planned: 40, actual: 0 });
    const unpaid = line({ key: 'expense:unpaid', id: 'unpaid', planned: 40, actual: null });
    const result = computeTotals([freePaid, unpaid], 100, { rate: 1000, days: [0] });

    expect(result.planned).toBe(80000);
    expect(result.spent).toBe(0);
    expect(result.upcoming).toBe(40000);
    expect(result.projected).toBe(40000);
    expect(result.remaining).toBe(100000);
    expect(result.projectedBalance).toBe(60000);
  });

  it('handles an empty trip and sanitizes the budget', () => {
    const empty = computeTotals([], 250, { rate: 4450, days: [0, 1, 2] });
    expect(empty).toEqual({
      budget: 1112500,
      planned: 0,
      spent: 0,
      upcoming: 0,
      projected: 0,
      remaining: 1112500,
      projectedBalance: 1112500,
      myrProjected: 0,
      reserveRate: 0,
      reserveAmount: 0,
      withBuffer: 0,
      byDay: [0, 1, 2].map((day) => ({
        day,
        planned: 0,
        spent: 0,
        upcoming: 0,
        projected: 0,
        count: 0,
      })),
      byCategory: [],
    });

    const badBudget = computeTotals([], -50, { rate: 4450, days: [0] });
    expect(badBudget.budget).toBe(0);
    expect(badBudget.remaining).toBe(0);
    expect(badBudget.projectedBalance).toBe(0);
    expect(computeTotals([], Number.NaN, { rate: 4450, days: [0] }).projectedBalance).toBe(0);

    const idrBudget = computeTotals([], 100000, { rate: 4450, budgetCurrency: 'IDR', days: [0] });
    expect(idrBudget.budget).toBe(100000);
  });

  it('defaults to the 4450 IDR per MYR rate when no options are supplied', () => {
    expect(DEFAULT_RATE).toBe(4450);
    const result = computeTotals([line({ id: 'one', planned: 1, actual: null, day: 0 })], 0);
    expect(result.projected).toBe(4450);
    expect(result.byDay).toHaveLength(1);
    expect(result.byDay[0]?.day).toBe(0);
  });

  it('avoids floating point drift in totals and breakdowns', () => {
    const cents = [
      line({ key: 'expense:a', id: 'a', day: 0, planned: 0.1, actual: null, category: 'food' }),
      line({ key: 'expense:b', id: 'b', day: 0, planned: 0.2, actual: 0.1, category: 'food' }),
    ];
    const result = computeTotals(cents, 1, { rate: 4450, days: [0] });
    expect(result.planned).toBe(1335);
    expect(result.spent).toBe(445);
    expect(result.upcoming).toBe(445);
    expect(result.projected).toBe(890);
    expect(result.remaining).toBe(4005);
    expect(result.projectedBalance).toBe(3560);
    expect(result.byDay[0]?.planned).toBe(1335);
    expect(result.byCategory[0]?.planned).toBe(1335);
  });

  it('breaks category ties deterministically by planned value then name', () => {
    const tied = [
      line({ key: 'expense:b', id: 'b', category: 'zebra', planned: 10, actual: null }),
      line({ key: 'expense:a', id: 'a', category: 'alpha', planned: 10, actual: null }),
      line({ key: 'expense:c', id: 'c', category: 'middle', planned: 25, actual: null }),
    ];
    const result = computeTotals(tied, 100, { rate: 1000, days: [0] });
    expect(result.byCategory.map((category) => category.category)).toEqual(['middle', 'alpha', 'zebra']);
  });
});

describe('formatting and conversion helpers', () => {
  it('formats MYR with two decimals and grouped thousands', () => {
    expect(formatMYR(0)).toBe('RM 0.00');
    expect(formatMYR(1234.5)).toBe('RM 1,234.50');
    expect(formatMYR(1234567.891)).toBe('RM 1,234,567.89');
    expect(formatMYR(-43.5)).toBe('-RM 43.50');
    expect(formatMYR(Number.NaN)).toBe('RM 0.00');
  });

  it('formats native IDR with grouped dots and rounded rupiah', () => {
    expect(formatRupiah(0)).toBe('Rp 0');
    expect(formatRupiah(4732300)).toBe('Rp 4.732.300');
    expect(formatRupiah(4863130)).toBe('Rp 4.863.130');
    expect(formatRupiah(89.4)).toBe('Rp 89');
    expect(formatRupiah(89.5)).toBe('Rp 90');
    expect(formatRupiah(-10000)).toBe('-Rp 10.000');
    expect(formatRupiah(Number.NaN)).toBe('Rp 0');
  });

  it('converts between original currencies and IDR without rounding', () => {
    expect(toIDR(294, 'MYR', 4450)).toBe(1308300);
    expect(toIDR(3374000, 'IDR', 4450)).toBe(3374000);
    expect(toIDR(0.01, 'MYR', 4450)).toBe(44.5);
    expect(toIDR(10, 'MYR', 0)).toBe(0);
    expect(toIDR(10, 'MYR', Number.NaN)).toBe(0);
    expect(toMYR(4450, 'IDR', 4450)).toBe(1);
    expect(toMYR(10, 'MYR', 4450)).toBe(10);
    expect(toMYR(4450, 'IDR', 0)).toBe(0);
  });

  it('converts MYR to IDR at the supplied rate and groups with dots', () => {
    expect(formatIDR(10, 3325.5)).toBe('Rp 33.255');
    expect(formatIDR(243.5, 3325)).toBe('Rp 809.638');
    expect(formatIDR(1.5, 1000)).toBe('Rp 1.500');
    expect(formatIDR(-10, 1000)).toBe('-Rp 10.000');
    expect(formatIDR(10, 0)).toBe('Rp 0');
    expect(formatIDR(10, Number.NaN)).toBe('Rp 0');
    expect(formatIDR(Number.NaN, 3000)).toBe('Rp 0');
  });

  it('rounds money to two decimals without negative zero', () => {
    expect(roundMoney(0.1 + 0.2)).toBe(0.3);
    expect(roundMoney(-0.004)).toBe(0);
    expect(Object.is(roundMoney(-0.004), -0)).toBe(false);
    expect(roundMoney(-1.005)).toBe(-1.01);
    expect(roundMoney(Number.POSITIVE_INFINITY)).toBe(0);
  });
});
