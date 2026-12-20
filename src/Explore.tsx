import { lazy, Suspense, useState } from "react";
import {
  Search,
  Heart,
  CalendarDays,
  MapPin,
  X,
  Navigation,
  Plus,
  LayoutGrid,
  ChevronDown,
  Map as MapIcon,
  List,
  CalendarCheck,
} from "lucide-react";
import { useTrip, useText, matchesPlace, places, type Place, dateAt } from "./store";
import { categories } from "./categories";
const MapView = lazy(() => import("./MapView"));
function source(p: Place) {
  const original = p.photo;
  return (
    "https://commons.wikimedia.org/wiki/File:" +
    original.split("/").at(p.photo.includes("/thumb/") ? -2 : -1)
  );
}
export function Photo({ p }: { p: Place }) {
  const [failed, fail] = useState(false);
  const tile = /nasi|kandar|hameediyah/i.test(p.name)
    ? 7
    : /chendul/i.test(p.name)
      ? 8
      : [
          "food",
          "cafe",
          "heritage",
          "nature",
          "art",
          "shopping",
          "hotel",
        ].indexOf(p.category);
  const url = p.photo ? "/pics/" + p.id + ".webp" : "";
  return url && !failed ? (
    <img
      className="photo"
      loading="lazy"
      alt={p.name}
      src={url}
      onError={() => fail(true)}
    />
  ) : (
    <div
      className="photo"
      style={{
        background: [
          "#ffbda1",
          "#ffe0c3",
          "#d6c3fa",
          "#c2fbe9",
          "#ffbfdb",
          "#9bd8ff",
          "#88ece5",
          "#fff7c8",
          "#fff1dc",
        ][tile],
      }}
    >
      <span
        className="illustration"
        style={{
          backgroundPosition:
            (tile % 3) * 50 + "% " + Math.floor(tile / 3) * 50 + "%",
        }}
      />
    </div>
  );
}
export default function Explore({
  add,
  dates,
}: {
  add: (p: Place) => void;
  dates: () => void;
}) {
  const { lang, start, saved, activities, patch } = useTrip(),
    t = useText();
  const [query, search] = useState(""),
    [filter, set] = useState("all"),
    [active, select] = useState<Place>(),
    [list, expand] = useState(false),
    [sort, alpha] = useState(false);
  const items = places.filter(
    (p) =>
      (filter === "all" ||
        filter === p.category ||
        filter === p.also ||
        (filter === "saved" && saved.includes(p.id)) ||
        (filter === "scheduled" &&
          activities.some((a) => a.placeId === p.id))) &&
      matchesPlace(p, query),
  );
  const order = [0, 1, 4, 3, 2, 5].map((i) => places[i]);
  items.sort((a, b) =>
    sort
      ? a.name.localeCompare(b.name)
      : (order.indexOf(a) + 1 || 99) - (order.indexOf(b) + 1 || 99),
  );
  const date = (i: number) =>
    dateAt(start, i).toLocaleDateString(lang, {
      day: "numeric",
      month: "short",
      timeZone: "UTC",
    });
  function heart(p: Place) {
    const yes = saved.includes(p.id);
    return (
      <button
        className={"heart " + (yes ? "liked" : "")}
        aria-label={yes ? t("Unsave", "Hapus favorit") : t("Save", "Simpan")}
        onClick={() =>
          patch({
            saved: yes ? saved.filter((id) => id !== p.id) : [...saved, p.id],
          })
        }
      >
        <Heart size={19} fill={yes ? "currentColor" : "none"} />
      </button>
    );
  }
  function badge(p: Place) {
    const [Icon, en, id, color] = categories[p.category];
    return (
      <span className="badge" style={{ color, background: color + "15" }}>
        <Icon size={13} />
        {t(en, id)}
      </span>
    );
  }
  function pick(p: Place) {
    select(p);
    expand(false);
  }
  return (
    <section
      className={
        "explore " + (list ? "expanded" : "") + (active ? " selected" : "")
      }
    >
      <div className="stage">
        <Suspense>
          <MapView items={items} active={active} select={pick} />
        </Suspense>
        <div
          className="filters"
          onWheel={(e) => {
            e.currentTarget.scrollLeft += e.deltaY;
          }}
        >
          {Object.entries({
            all: [LayoutGrid, "All places", "Semua", "#ff702e"],
            saved: [Heart, "Saved", "Favorit", "#ff702e"],
            ...categories,
            scheduled: [CalendarCheck, "Scheduled", "Terjadwal", "#ff702e"],
          } as typeof categories).map(([key, [Icon, en, id, color]]) => (
            <button
              key={key}
              className={filter === key ? "on" : ""}
              onClick={() => {
                set(key);
                select(undefined);
              }}
            >
              <Icon
                size={17}
                color={filter === key ? "white" : color || "#f16a32"}
              />
              {t(en, id)}
            </button>
          ))}
        </div>
      </div>
      <aside className="places">
        <div className="brand">
          <img src="/cat.svg" width="35" />
          Trippie
        </div>
        <button className="handle" onClick={() => expand(!list)}>
          {list ? <MapIcon size={17} /> : <List size={17} />}
          {list
            ? t("Show map", "Lihat peta")
            : items.length + t(" places", " tempat")}
          <ChevronDown size={18} />
        </button>
        <div className="banner">
          <h1>Penang</h1>
          <button onClick={dates}>
            <CalendarDays size={15} />
            {date(0)} – {date(4)}
            <ChevronDown size={14} />
          </button>
        </div>
        <label className="search">
          <Search size={21} />
          <input
            type="search"
            placeholder={t("Search places in Penang", "Cari tempat di Penang")}
            value={query}
            onFocus={() => expand(true)}
            onChange={(e) => search(e.target.value)}
          />
        </label>
        <div className="row summary">
          <h2>
            {t("Discover", "Jelajahi")} <small>{items.length}</small>
          </h2>
          <button onClick={() => alpha(!sort)}>
            {sort ? "A–Z" : t("Popular", "Populer")} <ChevronDown size={16} />
          </button>
        </div>
        <div className="results">
          {items.map((p) => (
            <article key={p.id}>
              <button className="entry" onClick={() => pick(p)}>
                <Photo p={p} />
                <div>
                  <h3>{p.name}</h3>
                  <span className="address">
                    <MapPin size={14} />
                    {p.address}
                  </span>
                  {badge(p)}
                </div>
              </button>
              {heart(p)}
            </article>
          ))}
          {!items.length && <p>{t("No places found", "Tidak ada tempat")}</p>}
        </div>
        {active && (
          <div className="detail" key={active.id}>
            <Photo p={active} />
            {active.photo && (
              <a
                className="credit"
                target="_blank"
                rel="noreferrer"
                href={source(active)}
              >
                {t("Photo credits", "Kredit foto")} · Wikimedia Commons
              </a>
            )}
            <button
              className="close"
              aria-label={t("Close", "Tutup")}
              onClick={() => select(undefined)}
            >
              <X />
            </button>
            <div className="row">
              {badge(active)}
              {heart(active)}
            </div>
            <h2>{active.name}</h2>
            <span className="address">
              <MapPin size={16} />
              {active.address}
            </span>
            <p>{lang === "en" ? active.en : active.idn}</p>
            <strong>
              {t("Estimated cost", "Estimasi biaya")} · RM {active.cost}
            </strong>
            <div className="actions">
              <a
                href={
                  "https://www.google.com/maps/dir/?api=1&destination=" +
                  active.lat +
                  "," +
                  active.lng
                }
                target="_blank"
                rel="noreferrer"
              >
                <Navigation size={17} />
                {t("Directions", "Rute")}
              </a>
              <button className="primary" onClick={() => add(active)}>
                <Plus size={18} />
                {t("Add to itinerary", "Tambah ke jadwal")}
              </button>
            </div>
          </div>
        )}
      </aside>
    </section>
  );
}
