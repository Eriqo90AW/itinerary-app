import { test, expect } from "vitest";
import { categories } from "./categories";
import { matchesPlace, places, useTrip, local, dateAt } from "./store";
import photos from "./photos.json";
import details from "./details.json";

const photoFiles = import.meta.glob("../public/photos/**/*.webp", {
  query: "?url",
  import: "default",
  eager: true,
}) as Record<string, string>;

// Places with fewer than three free photos, each with its reason (see SOURCES.md).
const photoExceptions: Record<string, string> = {
  "sun-yat-sen-memorial-centre": "Only two free photos found.",
  "line-clear-nasi-kandar":
    "No free photo found that names this place. Openverse was unavailable during collection.",
  "restoran-kapitan":
    "No free photo found that names this place. Openverse was unavailable during collection.",
  "sri-ananda-bahwan":
    "No free photo found that names this place. The only match could not be verified as the Penang restaurant. Openverse was unavailable during collection.",
  "nasi-kandar-beratur":
    "No free photo found that names this place. Openverse was unavailable during collection.",
  "joo-hooi-cafe":
    "No free photo found that names this place. Openverse was unavailable during collection.",
  "penang-road-famous-teochew-chendul":
    "Only two free photos found. One photo was removed in review (a portrait, not the stall).",
  "siam-road-char-koay-teow":
    "Only two free photos found. One photo was removed in review (a dish photographed in Hong Kong).",
  "red-garden-food-paradise":
    "No free photo found that names this place. The only matching photo is 640 px wide. Openverse was unavailable during collection.",
  "esplanade-food-court":
    "Only two free photos found. One photo was removed in review (a cannon at Fort Cornwallis); the two kept show the field the food court sits on, not the stalls.",
  "sup-hameed":
    "No free photo found that names this place. Openverse was unavailable during collection.",
  "transfer-road-roti-canai":
    "No free photo found that names this place. Openverse was unavailable during collection.",
  "moh-teng-pheow-nyonya-koay":
    "No free photo found that names this place. Openverse was unavailable during collection.",
  chinahouse:
    "No free photo found that names this place. Openverse was unavailable during collection.",
  "wheelers-coffee":
    "No free photo found that names this place. Openverse was unavailable during collection.",
  "the-mugshot-cafe":
    "No free photo found that names this place. Openverse was unavailable during collection.",
  "macallum-connoisseurs":
    "No free photo found that names this place. Openverse was unavailable during collection.",
  "norm-micro-roastery":
    "No free photo found that names this place. Openverse was unavailable during collection.",
  "constant-gardener-coffee":
    "No free photo found that names this place. Openverse was unavailable during collection.",
  "coffee-atelier":
    "No free photo found that names this place. Openverse was unavailable during collection.",
  "pantai-kerachut": "Only two free photos found.",
  "monkey-beach": "Only two free photos found.",
  "miami-beach":
    "No free photo found that names this place. The only matches are Miami Beach, Florida. Openverse was unavailable during collection.",
  "the-habitat-penang-hill": "Only one free photo found.",
  "escape-penang": "Only two free photos found.",
  "teluk-bahang-dam": "Only two free photos found.",
  "penang-bird-park":
    "Only two free photos found. One photo was removed in review (a restaurant, not the bird park).",
  "children-on-a-bicycle-mural": "Only one free photo found.",
  "hin-bus-depot":
    "Only one free photo found. A second photo is only 768 px wide.",
  "penang-3d-trick-art-museum":
    "No free photo found that names this place. Openverse was unavailable during collection.",
  "upside-down-museum-penang":
    "No free photo found that names this place. Openverse was unavailable during collection.",
  "design-village-outlet-mall": "Only one free photo found.",
  "batu-ferringhi-night-market":
    "No free photo found that names this place. Openverse was unavailable during collection.",
  "seven-terraces":
    "No free photo found that names this place. The only matching photo is 768 px wide. Openverse was unavailable during collection.",
  "cheong-fatt-tze-the-blue-mansion":
    "Only two free photos found. One photo was removed in review (a view across the street, not the mansion).",
  "hotel-penaga":
    "No free photo found that names this place. Openverse was unavailable during collection.",
  "23-love-lane":
    "No free photo found that names this place. The only matching photo is 640 px wide. Openverse was unavailable during collection.",
  "macalister-mansion":
    "No free photo found that names this place. Openverse was unavailable during collection.",
  "the-edison-george-town":
    "No free photo found that names this place. Openverse was unavailable during collection.",
  "lone-pine-hotel":
    "No free photo found that names this place. The only matches are a hotel of the same name in Arizona. Openverse was unavailable during collection.",
  "shangri-la-rasa-sayang-resort-and-spa": "Only two free photos found.",
  "hard-rock-hotel-penang": "Only two free photos found.",
  "doubletree-resort-by-hilton-penang":
    "No free photo found that names this place. Openverse was unavailable during collection.",
  "love-lane-budget-hotels":
    "No free photo found that names this place. Openverse was unavailable during collection.",
  "boy-on-a-bike": "Only one free photo found.",
  "ali-nasi-lemak":
    "No free photo found that names this place. Openverse was unavailable during collection.",
  "masjid-umar-ibnu-al-khattab-bayan-baru":
    "No free photo found that names this place. Openverse was unavailable during collection.",
  "masjid-daerah-barat-daya":
    "No free photo found that names this place. Openverse was unavailable during collection.",
  "masjid-habib":
    "No free photo found that names this place. The only matches are mosques of the same name elsewhere. Openverse was unavailable during collection.",
  "masjid-al-mustaghfirin":
    "No free photo found that names this place. Openverse was unavailable during collection.",
};

test("place photos and details", () => {
  const shots = photos as Record<
      string,
      { file: string; author: string; license: string; source: string }[]
    >,
    info = details as Record<
      string,
      {
        hours?: string;
        website?: string;
        phone?: string;
        osm: string;
        osmName: string;
      }
    >;
  for (const id of Object.keys(photoExceptions))
    expect(
      places.some((p) => p.id === id),
      id,
    ).toBe(true);
  for (const p of places) {
    const list = shots[p.id] ?? [];
    if (!photoExceptions[p.id])
      expect(list.length, p.id).toBeGreaterThanOrEqual(3);
    for (const s of list) {
      expect(s.file, p.id).toMatch(/^photos\/[a-z0-9-]+\/\d+\.webp$/);
      const path = "../public/" + s.file;
      expect(photoFiles[path], path).toBeDefined();
      expect(s.author.trim().length, path).toBeGreaterThan(0);
      expect(s.license.trim().length, path).toBeGreaterThan(0);
      expect(s.source, path).toMatch(/^https:\/\//);
    }
  }
  for (const id of Object.keys(shots))
    expect(
      places.some((p) => p.id === id),
      id,
    ).toBe(true);
  for (const [id, d] of Object.entries(info)) {
    expect(
      places.some((p) => p.id === id),
      id,
    ).toBe(true);
    expect(d.osm, id).toMatch(/^(node|way|relation)\/\d+$/);
    expect(d.osmName.trim().length, id).toBeGreaterThan(0);
    expect(Boolean(d.hours || d.website || d.phone), id).toBe(true);
    if (d.website) expect(d.website, id).toMatch(/^https?:\/\//);
  }
});

test("curated Penang catalog", () => {
  expect(places.length).toBeGreaterThanOrEqual(75);
  expect(places.length).toBeLessThanOrEqual(500);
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
test("three budget days", () => {
  const trip = useTrip.getState();
  for (let day = 0; day < 3; day++) {
    const activities = trip.activities.filter((a) => a.day === day);
    expect(activities.length).toBe([6, 13, 11][day]);
    for (const a of activities)
      if (a.placeId) expect(places.some((p) => p.id === a.placeId)).toBe(true);
  }
});
test("dates roll over at Penang midnight", () => {
  expect(local(new Date("2026-12-31T16:00:00Z")).slice(0, 16)).toBe(
    "2027-01-01T00:00",
  );
  expect(dateAt("2026-12-31", 1).toISOString().slice(0, 10)).toBe("2027-01-01");
});

test("Penang dishes and walks lead to mapped destinations", () => {
  const results = (query: string) =>
    places.filter((p) => matchesPlace(p, query));
  for (const [name, terms] of [
    ["Siam Road", ["char kway teow", "char koay teow"]],
    ["Air Itam Market", ["assam laksa", "asam laksa"]],
    ["Line Clear", ["nasi kandar"]],
    [
      "Gurney Drive",
      ["hokkien mee", "prawn mee", "oh chien", "pasembur", "rojak"],
    ],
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
      expect(
        results(term).some((p) => p.name.includes(name)),
        term,
      ).toBe(true);
  }
  expect(results("Street of Harmony")).toHaveLength(4);
  expect(new Set(places.map((p) => p.name)).size).toBe(places.length);
  expect(new Set(places.map((p) => [p.lat, p.lng].join())).size).toBe(
    places.length,
  );
});
import { buildCostLines, computeTotals } from "./totals";
test("Budget route and Budget costs reconcile to the December snapshot", () => {
  const t = useTrip.getState();
  const amounts = computeTotals(
    buildCostLines(t.activities, t.expenses, new Map(), t.days),
    t.budget,
    t.rate,
    t.reserve,
    t.days,
  );
  expect(amounts).toMatchObject({
    projected: 4732300,
    spent: 3374000,
    upcoming: 1358300,
    myrProjected: 294 * t.rate,
    withBuffer: 4863130,
  });
});
