import { useEffect, useRef, useState } from "react";
import {
  Map,
  Marker,
  LngLatBounds,
  Popup,
  type GeoJSONSource,
} from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";
import { LocateFixed, Plus, Minus, Layers, Route, Expand } from "lucide-react";
import { type Place, places, useTrip, useText } from "./store";
import { categories } from "./categories";
import stopData from "./bus-stops.json";
const home: [number, number] = [100.278, 5.403];
const coords = (p: Place): [number, number] => [p.lng, p.lat];
const stops = (
  stopData as { lat: number; lng: number; name?: string; ref?: string }[]
).map((s) => ({
  type: "Feature" as const,
  properties: { label: s.name || s.ref || "Bus stop" },
  geometry: { type: "Point" as const, coordinates: [s.lng, s.lat] },
}));
export default function MapView({
  items,
  active,
  select,
}: {
  items: Place[];
  active?: Place;
  select: (p: Place) => void;
}) {
  const el = useRef<HTMLDivElement>(null),
    ref = useRef<Map | null>(null),
    gps = useRef<Marker | null>(null);
  const [revision, refresh] = useState(0),
    [panel, setPanel] = useState(""),
    [error, warn] = useState(""),
    [day, setDay] = useState(-1),
    [hidden, hide] = useState<string[]>([]);
  const t = useText(),
    { activities, days } = useTrip();
  useEffect(() => {
    if (day >= days.length) setDay(-1);
  }, [day, days.length]);
  const zoom = () =>
    Math.max(
      10,
      Math.min(
        12.2,
        Math.log2((((el.current?.clientWidth || 700) / 0.23) * 360) / 512),
      ),
    );
  useEffect(() => {
    let map: Map;
    try {
      map = new Map({
        container: el.current!,
        style: "/style.json",
        center: home,
        zoom: zoom(),
        attributionControl: { compact: true },
        dragRotate: false,
        touchPitch: false,
      });
    } catch {
      warn("WebGL unavailable");
      return;
    }
    ref.current = map;
    let popup: Popup | null = null;
    const offline = () =>
      warn(
        t(
          "Map offline. Reconnect to load tiles.",
          "Peta luring. Sambungkan kembali.",
        ),
      );
    const online = () => {
      warn("");
      if (!map.getSource("openmaptiles")) map.setStyle("/style.json");
      else map.triggerRepaint();
    };
    window.addEventListener("offline", offline);
    window.addEventListener("online", online);
    if (!navigator.onLine) offline();
    const draw = () => refresh((v) => v + 1);
    map.on("move", draw);
    map.on("load", () => {
      map.addSource("route", {
        type: "geojson",
        data: { type: "FeatureCollection", features: [] },
      });
      map.addLayer({
        id: "route",
        type: "line",
        source: "route",
        paint: {
          "line-color": "#ff6428",
          "line-width": 4,
          "line-dasharray": [2, 1],
        },
      });
      map.addSource("bus-stops", {
        type: "geojson",
        data: { type: "FeatureCollection", features: stops },
      });
      map.addLayer({
        id: "bus-stops",
        type: "circle",
        source: "bus-stops",
        minzoom: 14,
        paint: {
          "circle-radius": 3.5,
          "circle-color": "#64748b",
          "circle-stroke-color": "#ffffff",
          "circle-stroke-width": 1.5,
        },
      });
      map.on("click", "bus-stops", (e) => {
        const label = e.features?.[0]?.properties?.label;
        popup?.remove();
        popup = new Popup({ offset: 6 })
          .setLngLat(e.lngLat)
          .setText(
            String(
              label ||
                (useTrip.getState().lang === "id" ? "Halte bus" : "Bus stop"),
            ),
          )
          .addTo(map);
      });
      map.on("mouseenter", "bus-stops", () => {
        map.getCanvas().style.cursor = "pointer";
      });
      map.on("mouseleave", "bus-stops", () => {
        map.getCanvas().style.cursor = "";
      });
      draw();
    });
    map.on("error", () => {
      if (!navigator.onLine) return offline();
      if (!map.isStyleLoaded() && !map.getSource("openmaptiles"))
        warn(
          t(
            "Map unavailable. Check your connection.",
            "Peta tidak tersedia. Periksa koneksi.",
          ),
        );
    });
    const resize = new ResizeObserver(() => map.resize());
    resize.observe(el.current!);
    return () => {
      window.removeEventListener("offline", offline);
      window.removeEventListener("online", online);
      resize.disconnect();
      popup?.remove();
      map.remove();
      ref.current = null;
    };
  }, []);
  const map = ref.current;
  const ready = !!map?.getSource("route");
  useEffect(() => {
    if (!map || !ready) return;
    const points = activities
      .filter((a) => a.day === day)
      .sort((a, b) => a.time.localeCompare(b.time))
      .map((a) => places.find((p) => p.id === a.placeId))
      .filter((p): p is Place => !!p)
      .map(coords);
    map.getSource<GeoJSONSource>("route")?.setData({
      type: "FeatureCollection",
      features:
        points.length < 2
          ? []
          : [
              {
                type: "Feature",
                properties: {},
                geometry: { type: "LineString", coordinates: points },
              },
            ],
    });
    if (day >= 0 && points.length < 2)
      warn(
        t(
          "Add two places to draw a route.",
          "Tambahkan dua tempat untuk rute.",
        ),
      );
    if (points.length)
      map.fitBounds(
        points.reduce((b, p) => b.extend(p), new LngLatBounds()),
        { padding: 85, maxZoom: 15 },
      );
  }, [ready, day, activities, map]);
  useEffect(() => {
    if (active && map)
      map.easeTo({
        center: coords(active),
        zoom: Math.max(map.getZoom(), 14),
        duration: 500,
      });
  }, [active, map]);
  function locate() {
    if (!navigator.geolocation)
      return warn(t("GPS unavailable", "GPS tidak tersedia"));
    navigator.geolocation.getCurrentPosition(
      ({ coords: c }) => {
        if (!map) return;
        gps.current?.remove();
        gps.current = new Marker({ color: "#207cff" })
          .setLngLat([c.longitude, c.latitude])
          .addTo(map);
        map.flyTo({ center: [c.longitude, c.latitude], zoom: 15 });
      },
      () =>
        warn(
          t(
            "Location unavailable. Check GPS permissions.",
            "Lokasi tidak tersedia. Periksa izin GPS.",
          ),
        ),
      { timeout: 9000 },
    );
  }
  const signature = items
    .map((p) => p.id)
    .sort()
    .join(",");
  useEffect(() => {
    if (!map || !items.length || active) return;
    if (items.length === places.length) {
      map.easeTo({ center: home, zoom: zoom(), duration: 350 });
      return;
    }
    map.fitBounds(
      items.reduce((bounds, p) => bounds.extend(coords(p)), new LngLatBounds()),
      {
        padding: { top: 110, right: 64, left: 42, bottom: 65 },
        maxZoom: 14,
        duration: 400,
      },
    );
  }, [signature, map]);
  // Interleave categories so dense areas do not always inherit the first catalog category.
  const ranks = new globalThis.Map<string, number>();
  const pins = items
    .filter((p) => !hidden.includes(p.category))
    .map((p) => {
      const index = ranks.get(p.category) ?? 0;
      ranks.set(p.category, index + 1);
      return { p, index };
    })
    .sort((a, b) => a.index - b.index)
    .map(({ p }) => p);
  const groups: { x: number; y: number; p: Place; n: number }[] = [];
  if (map && revision)
    for (const p of active
      ? [active, ...pins.filter((i) => i !== active)]
      : pins) {
      const { x, y } = map.project(coords(p));
      if (
        x < 0 ||
        y < 0 ||
        x > map.getContainer().clientWidth ||
        y > map.getContainer().clientHeight
      )
        continue;
      const near = groups.find(
        (g) => Math.hypot(g.x - x, g.y - y) < (map.getZoom() > 15 ? 35 : 43),
      );
      if (near) near.n++;
      else groups.push({ x, y, p, n: 1 });
    }
  return (
    <div className="map">
      <div className="canvas" ref={el} />
      {groups.map(({ x, y, p, n }) => {
        const [Icon, , , color] = categories[p.category];
        return (
          <button
            key={p.id}
            title={p.name}
            aria-label={p.name}
            data-category={p.category}
            className={"pin " + (active === p ? "chosen" : "")}
            style={{ left: x, top: y, background: color }}
            onClick={() =>
              n > 1 && map && map.getZoom() < 17 && active !== p
                ? map.easeTo({ center: coords(p), zoom: map.getZoom() + 2 })
                : select(p)
            }
          >
            <Icon size={20} strokeWidth={2.6} />
            {n > 1 && <small>{n}</small>}
          </button>
        );
      })}
      <div className="tools">
        {[
          [
            Layers,
            t("Legend", "Legenda"),
            () => setPanel(panel === "key" ? "" : "key"),
          ],
          [
            Route,
            t("Daily route", "Rute harian"),
            () => setPanel(panel === "route" ? "" : "route"),
          ],
          [
            Expand,
            t("Reset map", "Atur ulang"),
            () => {
              setDay(-1);
              map?.easeTo({ center: home, zoom: zoom() });
            },
          ],
          [LocateFixed, t("My location", "Lokasi saya"), locate],
          [Plus, t("Zoom in", "Perbesar"), () => map?.zoomIn()],
          [Minus, t("Zoom out", "Perkecil"), () => map?.zoomOut()],
        ].map(([Icon, title, action]: any) => (
          <button title={title} aria-label={title} key={title} onClick={action}>
            <Icon size={20} />
          </button>
        ))}
      </div>
      {panel && (
        <div className="key">
          {panel === "key"
            ? [
                ...Object.entries(categories).map(
                  ([key, [Icon, en, id, color]]) => (
                    <button
                      key={key}
                      className={"row" + (hidden.includes(key) ? " off" : "")}
                      aria-pressed={!hidden.includes(key)}
                      onClick={() =>
                        hide((h) =>
                          h.includes(key)
                            ? h.filter((k) => k !== key)
                            : [...h, key],
                        )
                      }
                    >
                      <Icon color={color} size={18} />
                      {t(en, id)}
                    </button>
                  ),
                ),
                ...(hidden.length
                  ? [
                      <button
                        key="all"
                        className="row all"
                        onClick={() => hide([])}
                      >
                        {t("Show all", "Tampilkan semua")}
                      </button>,
                    ]
                  : []),
              ]
            : [-1, ...days].map((d) => (
                <button
                  className={day === d ? "on" : ""}
                  key={d}
                  onClick={() => {
                    setDay(d);
                    setPanel("");
                  }}
                >
                  {d < 0
                    ? t("Hide route", "Sembunyikan")
                    : t("Day ", "Hari ") + (d + 1)}
                </button>
              ))}
        </div>
      )}
      {error && (
        <button className="warning" onClick={() => warn("")}>
          {error} ×
        </button>
      )}
    </div>
  );
}
