import { create } from "zustand";
import Dexie from "dexie";
import i18next from "i18next";
import data from "./places.json";
export const places = data;
export const newId = () => crypto.getRandomValues(new Uint32Array(4)).join("-");
export type Place = (typeof places)[number];
export function matchesPlace(p: Place, query: string) {
  const normalize = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
  const index = normalize([p.name, p.address, p.keywords].join(" "));
  return normalize(query).split(" ").every(word => index.includes(word));
}
export type Activity = {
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
  id: string;
  name: string;
  day: number;
  cost: number;
  actual: number | null;
  category: string;
};
export type Trip = {
  lang: "en" | "id";
  budget: number;
  rate: number;
  activities: Activity[];
  expenses: Expense[];
  saved: string[];
  start: string;
};
const db = new Dexie("trippie");
db.version(1).stores({ trips: "id" });
export const local = (date = new Date()) =>
  new Date(date.getTime() + 8 * 3600000).toISOString();
export function dateAt(start: string, day: number) {
  return new Date(Date.parse(start) + day * 86400000);
}
export const days = [0, 1, 2, 3, 4];
function initial(): Trip {
  const activities = [
    [
      "armenian-street",
      "khoo-kongsi",
      "penang-road-famous-teochew-chendul",
      "chew-jetty",
    ],
    [
      "penang-hill",
      "the-habitat-penang-hill",
      "air-itam-market-assam-laksa",
      "kek-lok-si-temple",
    ],
    [
      "pinang-peranakan-mansion",
      "little-india-penang",
      "fort-cornwallis",
      "gurney-drive-hawker-centre",
    ],
    [
      "penang-botanic-gardens",
      "dhammikarama-burmese-temple",
      "wat-chayamangkalaram",
      "gurney-plaza",
    ],
    [
      "penang-national-park",
      "tropical-spice-garden",
      "batu-ferringhi-beach",
      "batu-ferringhi-night-market",
    ],
  ].flatMap((ids, day) =>
    ids.map((id, i) => {
      const p = places.find((place) => place.id === id)!;
      return {
        id: newId(),
        placeId: p.id,
        name: p.name,
        cost: p.cost,
        actual: null,
        day,
        done: false,
        time: ["09:00", "12:00", "14:30", "17:00"][i],
        duration: [135, 90, 90, 100][i],
      };
    }),
  );
  return {
    lang: "en",
    activities,
    start: local().slice(0, 10),
    saved: [],
    budget: 2000,
    rate: 3800,
    expenses: [
      {
        id: "hotel",
        day: 0,
        name: "Hotel · George Town",
        category: "hotel",
        cost: 640,
        actual: 620,
      },
    ],
  };
}
export const useTrip = create<
  Trip & { patch: (changes: Partial<Trip>) => void }
>((set) => ({ ...initial(), patch: (changes) => set(changes) }));
export async function init() {
  const table = db.table("trips");
  const saved = await table.get(1);
  if (saved) useTrip.setState(saved.value);
  const save = ({ patch, ...value }: ReturnType<typeof useTrip.getState>) =>
    table.put({ id: 1, value });
  if (!saved) await save(useTrip.getState());
  useTrip.subscribe((state) => {
    void save(state);
    document.documentElement.lang = state.lang;
    void i18next.changeLanguage(state.lang);
  });
  document.documentElement.lang = useTrip.getState().lang;
  await i18next.init({
    lng: useTrip.getState().lang,
    resources: {
      en: { translation: { nav: ["Explore", "Timeline", "Expenses"] } },
      id: { translation: { nav: ["Jelajahi", "Jadwal", "Biaya"] } },
    },
  });
}
export function useText() {
  const lang = useTrip((s) => s.lang);
  return (en: string, id: string) => (lang === "en" ? en : id);
}
