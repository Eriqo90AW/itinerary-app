import { describe, expect, it } from 'vitest';
import {
  TRIP_DAY_COUNT,
  buildCostLines,
  computeTotals,
  formatIDR,
  formatMYR,
  normalizeCategory,
  roundMoney,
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

function line(overrides: Partial<CostLine>): CostLine {
  return {
    key: 'expense:test',
    id: 'test',
    source: 'expense',
    name: 'Test line',
    day: 0,
    category: 'other',
    planned: 0,
    actual: null,
    ...overrides,
  };
}

describe('buildCostLines', () => {
  const lines = buildCostLines(activities, expenses, places);

  it('combines activities and extra expenses into unique keyed lines', () => {
    expect(lines).toHaveLength(activities.length + expenses.length);
    expect(new Set(lines.map((item) => item.key)).size).toBe(lines.length);
    expect(lines.find((item) => item.id === 'a1')).toMatchObject({
      key: 'activity:a1',
      source: 'activity',
      category: 'attraction',
      planned: 50,
      actual: 55,
    });
    expect(lines.find((item) => item.id === 'e1')).toMatchObject({
      key: 'expense:e1',
      source: 'expense',
      category: 'transport',
      planned: 30,
      actual: 30,
    });
  });

  it('uses the place category for activities and falls back to "activities"', () => {
    const a3 = lines.find((item) => item.id === 'a3');
    expect(a3?.category).toBe('activities');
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

  it('sanitizes bad amounts, clamps days to 0..4 and normalizes categories', () => {
    const dirtyActivities: CostActivityInput[] = [
      { id: 'x1', name: 'Bad day low', day: -3.9, cost: Number.NaN, actual: Number.POSITIVE_INFINITY, placeId: 'none' },
      { id: 'x2', name: 'Bad day high', day: 99, cost: -10, actual: -4, placeId: 'p' },
    ];
    const dirtyExpenses: CostExpenseInput[] = [
      { id: 'x3', name: 'Blank cat', day: 2.8, cost: 12.5, actual: 0, category: '   ' },
      { id: 'x4', name: 'Food cat', day: Number.NaN, cost: 7, actual: null, category: '  Food_AND  Drink ' },
    ];
    const map = new Map<string, string>([['p', 'Night Life']]);
    const result = buildCostLines(dirtyActivities, dirtyExpenses, map);

    expect(result.find((item) => item.id === 'x1')).toMatchObject({
      day: 0,
      category: 'activities',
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

  it('normalizes category keys', () => {
    expect(normalizeCategory('  Food_and  DRINK ')).toBe('food-and-drink');
    expect(normalizeCategory('')).toBe('other');
    expect(normalizeCategory(null, 'activities')).toBe('activities');
  });
});

describe('computeTotals', () => {
  const lines = buildCostLines(activities, expenses, places);
  const totals = computeTotals(lines, 300);

  it('computes planned, spent, upcoming and projected', () => {
    expect(totals.planned).toBe(278.5);
    expect(totals.spent).toBe(125);
    expect(totals.upcoming).toBe(118.5);
    expect(totals.projected).toBe(243.5);
  });

  it('computes remaining and projected balance from the budget', () => {
    expect(totals.remaining).toBe(175);
    expect(totals.projectedBalance).toBe(56.5);

    const tighter = computeTotals(lines, 200);
    expect(tighter.remaining).toBe(75);
    expect(tighter.projectedBalance).toBe(-43.5);
  });

  it('keeps remaining positive while projected balance can be negative', () => {
    const budget = 150;
    const result = computeTotals(lines, budget);
    expect(result.remaining).toBe(25);
    expect(result.projectedBalance).toBe(-93.5);
    expect(result.projected - result.spent).toBe(result.upcoming);
  });

  it('builds a five-day breakdown that reconciles with the headline totals', () => {
    expect(totals.byDay).toHaveLength(TRIP_DAY_COUNT);
    expect(totals.byDay.map((day) => day.day)).toEqual([0, 1, 2, 3, 4]);
    expect(totals.byDay[0]).toMatchObject({ planned: 30, spent: 30, upcoming: 0, projected: 30, count: 1 });
    expect(totals.byDay[1]).toMatchObject({ planned: 50, spent: 55, upcoming: 0, projected: 55, count: 1 });
    expect(totals.byDay[2]).toMatchObject({ planned: 20, spent: 0, upcoming: 20, projected: 20, count: 1 });
    expect(totals.byDay[3]).toMatchObject({
      planned: 178.5,
      spent: 40,
      upcoming: 98.5,
      projected: 138.5,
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

  it('groups by category, sorts by projected value and reconciles with totals', () => {
    expect(totals.byCategory.map((category) => category.category)).toEqual([
      'attraction',
      'shopping',
      'transport',
      'activities',
      'food',
    ]);
    expect(totals.byCategory.find((category) => category.category === 'attraction')).toMatchObject({
      planned: 148.5,
      spent: 55,
      upcoming: 98.5,
      projected: 153.5,
      count: 2,
    });
    expect(totals.byCategory.find((category) => category.category === 'shopping')).toMatchObject({
      planned: 80,
      spent: 40,
      upcoming: 0,
      projected: 40,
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
    const result = computeTotals([freePaid, unpaid], 100);

    expect(result.planned).toBe(80);
    expect(result.spent).toBe(0);
    expect(result.upcoming).toBe(40);
    expect(result.projected).toBe(40);
    expect(result.remaining).toBe(100);
    expect(result.projectedBalance).toBe(60);
  });

  it('handles an empty trip and sanitizes the budget', () => {
    const empty = computeTotals([], 250);
    expect(empty).toEqual({
      budget: 250,
      planned: 0,
      spent: 0,
      upcoming: 0,
      projected: 0,
      remaining: 250,
      projectedBalance: 250,
      byDay: Array.from({ length: TRIP_DAY_COUNT }, (_, day) => ({
        day,
        planned: 0,
        spent: 0,
        upcoming: 0,
        projected: 0,
        count: 0,
      })),
      byCategory: [],
    });

    const badBudget = computeTotals([], -50);
    expect(badBudget.budget).toBe(0);
    expect(badBudget.remaining).toBe(0);
    expect(badBudget.projectedBalance).toBe(0);
    expect(computeTotals([], Number.NaN).projectedBalance).toBe(0);
  });

  it('avoids floating point drift in totals and breakdowns', () => {
    const cents = [
      line({ key: 'expense:a', id: 'a', day: 0, planned: 0.1, actual: null, category: 'food' }),
      line({ key: 'expense:b', id: 'b', day: 0, planned: 0.2, actual: 0.1, category: 'food' }),
    ];
    const result = computeTotals(cents, 1);
    expect(result.planned).toBe(0.3);
    expect(result.spent).toBe(0.1);
    expect(result.upcoming).toBe(0.1);
    expect(result.projected).toBe(0.2);
    expect(result.remaining).toBe(0.9);
    expect(result.projectedBalance).toBe(0.8);
    expect(result.byDay[0]?.planned).toBe(0.3);
    expect(result.byCategory[0]?.planned).toBe(0.3);
  });

  it('breaks category ties deterministically by planned value then name', () => {
    const tied = [
      line({ key: 'expense:b', id: 'b', category: 'zebra', planned: 10, actual: null }),
      line({ key: 'expense:a', id: 'a', category: 'alpha', planned: 10, actual: null }),
      line({ key: 'expense:c', id: 'c', category: 'middle', planned: 25, actual: null }),
    ];
    const result = computeTotals(tied, 100);
    expect(result.byCategory.map((category) => category.category)).toEqual(['middle', 'alpha', 'zebra']);
  });
});

describe('formatting helpers', () => {
  it('formats MYR with two decimals and grouped thousands', () => {
    expect(formatMYR(0)).toBe('RM 0.00');
    expect(formatMYR(1234.5)).toBe('RM 1,234.50');
    expect(formatMYR(1234567.891)).toBe('RM 1,234,567.89');
    expect(formatMYR(-43.5)).toBe('-RM 43.50');
    expect(formatMYR(Number.NaN)).toBe('RM 0.00');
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
