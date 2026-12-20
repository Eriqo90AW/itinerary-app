import { create } from "zustand";
import Dexie from "dexie";
import i18next from "i18next";
import data from "./places.json";
export const places = data;
export const newId = () => crypto.getRandomValues(new Uint32Array(4)).join("-");
export type Place = (typeof places)[number];
export function matchesPlace(p: Place, query: string) {
  const normalize = (s: string) =>
    s
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, " ")
      .trim();
  const index = normalize([p.name, p.address, p.keywords].join(" "));
  return normalize(query)
    .split(" ")
    .every((word) => index.includes(word));
}
export type Activity = {
  notes?: string;
  zone?: string;
  id: string;
  name: string;
  day: number;
  time: string;
  duration: number;
  placeId: string;
  done: boolean;
  cost: number;
  actual: number | null;
};
export type Expense = {
  currency?: "MYR" | "IDR";
  id: string;
  name: string;
  day: number;
  cost: number;
  actual: number | null;
  category: string;
};
export type Trip = {
  zone?: string;
  id: string;
  name: string;
  end: string;
  days: number[];
  reserve: number;
  lang: "en" | "id";
  budget: number;
  rate: number;
  activities: Activity[];
  expenses: Expense[];
  saved: string[];
  start: string;
};
const db = new Dexie("trippie-v11");
db.version(1).stores({ trips: "id" });
export const local = (date = new Date()) =>
  new Date(date.getTime() + 8 * 3600000).toISOString();
export function dateAt(start: string, day: number) {
  return new Date(Date.parse(start) + day * 86400000);
}
import stops from "./budget.json";
export function initial(name = "Penang", seed = true): Trip {
  return {
    id: Array.from(
      crypto.getRandomValues(new Uint8Array(16)),
      (b, i) =>
        ([4, 6, 8, 10].includes(i) ? "-" : "") +
        (i === 6 ? (b & 15) | 64 : i === 8 ? (b & 63) | 128 : b)
          .toString(16)
          .padStart(2, "0"),
    ).join(""),
    name,
    lang: "en",
    start: "2026-12-24",
    end: "2026-12-26",
    days: [0, 1, 2],
    budget: 4863130 / 4450,
    rate: 4450,
    reserve: seed ? 0.1 : 0,
    saved: [],
    activities: seed ? stops : [],
    expenses: seed
      ? [
          {
            id: "flight",
            name: "AirAsia",
            currency: "IDR",
            category: "transport",
            day: 0,
            cost: 3374000,
            actual: 3374000,
          },
          {
            id: "stay",
            name: "House of Journey · 2 nights",
            category: "hotel",
            day: 0,
            cost: 110,
            actual: null,
          },
          {
            id: "tax",
            name: "Lodging tax allowance",
            category: "hotel",
            day: 0,
            cost: 24,
            actual: null,
          },
          {
            id: "water",
            name: "Water / incidentals",
            category: "other",
            day: 0,
            cost: 15,
            actual: null,
          },
          {
            id: "dinner",
            name: "Jakarta dinner",
            category: "food",
            day: 2,
            cost: 50000,
            currency: "IDR",
            actual: null,
          },
        ]
      : [],
  };
}
export const useTrip = create<
  Trip & { patch: (changes: Partial<Trip>) => void }
>((set) => ({ ...initial(), patch: (changes) => set(changes) }));
export const useText = () => {
  const lang = useTrip((s) => s.lang);
  return (en: string, id: string) => (lang === "en" ? en : id);
};
export async function init() {
  const table = db.table("trips");
  const saved = await table.get(1);
  if (saved) useTrip.setState(saved.value);
  await i18next.init({
    lng: useTrip.getState().lang,
    resources: {
      en: { translation: { nav: ["Explore", "Timeline", "Expenses"] } },
      id: { translation: { nav: ["Jelajahi", "Jadwal", "Biaya"] } },
    },
  });
  document.documentElement.lang = useTrip.getState().lang;
  useTrip.subscribe(({ patch, ...value }) => {
    document.documentElement.lang = value.lang;
    void i18next.changeLanguage(value.lang);
    void table.put({ id: 1, value });
  });
  if (!saved) useTrip.setState({});
}
