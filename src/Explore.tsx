import { lazy, Suspense, useEffect, useRef, useState } from "react";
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
  ChevronLeft,
  ChevronRight,
  Clock,
  Globe,
  Phone,
  Map as MapIcon,
  List,
  CalendarCheck,
} from "lucide-react";
import { useTrip, useText, matchesPlace, places, type Place, dateAt } from "./store";
import { categories } from "./categories";
import photos from "./photos.json";
import details from "./details.json";
type Shot = { file: string; author: string; license: string; source: string };
type Facts = { hours?: string; website?: string; phone?: string };
const galleries = photos as Record<string, Shot[]>,
  facts = details as Record<string, Facts>;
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
  if (url && !failed)
    return (
      <img
        className="photo"
        loading="lazy"
        alt={p.name}
        src={url}
        onError={() => fail(true)}
      />
    );
  // Categories without an illustration tile fall back to their icon on a tint.
  if (tile < 0) {
    const [Icon, , , color] = categories[p.category];
    return (
      <div className="photo" style={{ background: color + "22", color }}>
        <Icon size={52} strokeWidth={1.8} />
      </div>
    );
  }
  return (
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
function Gallery({ p }: { p: Place }) {
  const shots = galleries[p.id] ?? [],
    [index, setIndex] = useState(0),
    start = useRef(0),
    t = useText();
  useEffect(() => {
    for (const s of shots) new Image().src = "/" + s.file;
  }, [p.id]);
  if (!shots.length)
    return (
      <>
        <Photo p={p} />
        {p.photo && (
          <a
            className="credit"
            target="_blank"
            rel="noreferrer"
            href={source(p)}
          >
            {t("Photo credits", "Kredit foto")} · Wikimedia Commons
          </a>
        )}
      </>
    );
  const shot = shots[index % shots.length],
    step = (d: number) =>
      setIndex((i) => (i + d + shots.length) % shots.length);
  return (
    <>
      <div
        className="gallery"
        onTouchStart={(e) => (start.current = e.touches[0].clientX)}
        onTouchEnd={(e) => {
          const dx = e.changedTouches[0].clientX - start.current;
          if (dx > 40) step(-1);
          else if (dx < -40) step(1);
        }}
      >
        <img className="photo" src={"/" + shot.file} alt={p.name} />
        {shots.length > 1 && (
          <>
            <button
              className="prev"
              aria-label={t("Previous photo", "Foto sebelumnya")}
              onClick={() => step(-1)}
            >
              <ChevronLeft size={20} />
            </button>
            <button
              className="next"
              aria-label={t("Next photo", "Foto berikutnya")}
              onClick={() => step(1)}
            >
              <ChevronRight size={20} />
            </button>
            <small className="count">
              {index + 1} / {shots.length}
            </small>
          </>
        )}
      </div>
      <a className="credit" target="_blank" rel="noreferrer" href={shot.source}>
        {t("Photo", "Foto")} · {shot.author} · {shot.license}
      </a>
    </>
  );
}
function Facts({ id }: { id: string }) {
  const f = facts[id],
    t = useText();
  if (!f || !(f.hours || f.website || f.phone)) return null;
  return (
    <>
      <dl className="facts">
        {f.hours && (
          <div>
            <dt>
              <Clock size={15} />
              {t("Hours", "Jam buka")}
            </dt>
            <dd>{f.hours}</dd>
          </div>
        )}
        {f.website && (
          <div>
            <dt>
              <Globe size={15} />
              {t("Website", "Situs web")}
            </dt>
            <dd>
              <a href={f.website} target="_blank" rel="noreferrer">
                {f.website.replace(/^https?:\/\/(www\.)?/, "").replace(/\/$/, "")}
              </a>
            </dd>
          </div>
        )}
        {f.phone && (
          <div>
            <dt>
              <Phone size={15} />
              {t("Phone", "Telepon")}
            </dt>
            <dd>
              <a href={"tel:" + f.phone.replace(/[^\d+]/g, "")}>{f.phone}</a>
            </dd>
          </div>
        )}
      </dl>
      <p className="note">
        {t(
          "Details can change. Confirm before visiting.",
          "Detail dapat berubah. Konfirmasi sebelum berkunjung.",
        )}
      </p>
    </>
  );
}
export default function Explore({
  add,
  dates,
}: {
  add: (p: Place) => void;
  dates: () => void;
}) {
  const { lang, start, name, days, saved, activities, patch } = useTrip(),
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
      }),
    lastDay = days.length ? days[days.length - 1] : 0;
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
          <h1>{name || "Penang"}</h1>
          <button onClick={dates}>
            <CalendarDays size={15} />
            {date(0)}
            {lastDay > 0 ? " – " + date(lastDay) : ""}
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
            <Gallery p={active} />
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
            <Facts id={active.id} />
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
