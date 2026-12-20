import { test, expect } from "vitest";
import { categories } from "./categories";
import { matchesPlace, places, useTrip, local, dateAt } from "./store";

test("curated Penang catalog", () => {
  expect(places.length).toBeGreaterThanOrEqual(75);
  expect(places.length).toBeLessThanOrEqual(100);
  expect(new Set(places.map((p) => p.id)).size).toBe(places.length);
  for (const p of places) {
    expect(p.lat).toBeGreaterThan(5.1);
    expect(p.lat).toBeLessThan(5.65);
    expect(p.lng).toBeGreaterThan(100.15);
    expect(p.lng).toBeLessThan(100.6);
    expect(categories[p.category]).toBeDefined();
    expect(p.cost).toBeGreaterThanOrEqual(0);
    for (const text of [p.name, p.address, p.en, p.idn])
      expect(text.trim().length).toBeGreaterThan(0);
  }
});
test("five days with four linked places each", () => {
  const trip = useTrip.getState();
  for (let day = 0; day < 5; day++) {
    const activities = trip.activities.filter((a) => a.day === day);
    expect(activities.length).toBe(4);
    for (const a of activities)
      expect(places.some((p) => p.id === a.placeId)).toBe(true);
  }
});
test("dates roll over at Penang midnight", () => {
  expect(local(new Date("2026-12-31T16:00:00Z")).slice(0, 16)).toBe(
    "2027-01-01T00:00",
  );
  expect(dateAt("2026-12-31", 1).toISOString().slice(0, 10)).toBe("2027-01-01");
});

test("Penang dishes and walks lead to mapped destinations", () => {
  const results = (query: string) => places.filter(p => matchesPlace(p, query));
  for (const [name, terms] of [
    ["Siam Road", ["char kway teow", "char koay teow"]],
    ["Air Itam Market", ["assam laksa", "asam laksa"]],
    ["Line Clear", ["nasi kandar"]],
    ["Gurney Drive", ["hokkien mee", "prawn mee", "oh chien", "pasembur", "rojak"]],
    ["Teochew Chendul", ["cendol"]],
    ["New Lane", ["curry mee", "lobak", "lor bak", "char koay kak"]],
    ["Ali Nasi Lemak", ["nasi lemak"]],
    ["Transfer Road", ["roti canai"]],
    ["Chowrasta", ["apam balik"]],
    ["Armenian Street", ["George Town UNESCO World Heritage Site"]],
    ["Children on a Bicycle", ["kids on a bike"]],
    ["Chew Jetty", ["clan jetties"]],
    ["Penang Hill", ["Bukit Bendera"]],
    ["The TOP", ["KOMTAR", "Rainbow Skywalk"]],
    ["The Habitat", ["canopy walk"]],
    ["Pantai Kerachut", ["Turtle Beach"]],
  ] as const) {
    for (const term of terms)
      expect(results(term).some(p => p.name.includes(name)), term).toBe(true);
  }
  expect(results("Street of Harmony")).toHaveLength(4);
  expect(new Set(places.map(p => p.name)).size).toBe(places.length);
  expect(new Set(places.map(p => [p.lat, p.lng].join())).size).toBe(places.length);
});
