import { useEffect, useState } from "react";
import {
  Check,
  Plus,
  Clock,
  CalendarDays,
  Footprints,
  Pencil,
  StickyNote,
} from "lucide-react";
import { type Activity, useText, useTrip, dateAt, places } from "./store";
import { Photo } from "./Explore";
import { categories } from "./categories";
import { lazy, Suspense } from "react";
import { motion, useReducedMotion } from "motion/react";
const Sparkles = lazy(() => import("./Sparkles"));
const minutes = (s: string) => Number(s.slice(0, 2)) * 60 + Number(s.slice(3));
function zonedNow(zone: string, at = new Date()) {
  try {
    const parts = new Intl.DateTimeFormat("en-CA", {
      timeZone: zone,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      hourCycle: "h23",
    }).formatToParts(at);
    const part = (type: string) =>
      parts.find((p) => p.type === type)?.value || "";
    const hour = part("hour") === "24" ? "00" : part("hour");
    return `${part("year")}-${part("month")}-${part("day")}T${hour}:${part("minute")}`;
  } catch {
    return new Date(at.getTime() + 8 * 3600000).toISOString().slice(0, 16);
  }
}
export default function Timeline({
  edit,
  dates,
  focusDay,
}: {
  focusDay?: number;
  edit: (d: number, a?: Activity) => void;
  dates: () => void;
}) {
  const reduce = useReducedMotion(),
    t = useText(),
    { lang, start, name, days, zone, activities, patch } = useTrip();
  const timeZone = zone || "Asia/Kuala_Lumpur",
    lastDay = days.length ? days[days.length - 1] : 0,
    [now, tick] = useState(zonedNow(timeZone)),
    [day, set] = useState(
      focusDay ??
        Math.max(
          0,
          days.findIndex(
            (d) =>
              dateAt(start, d).toISOString().slice(0, 10) ===
              zonedNow(timeZone).slice(0, 10),
          ),
        ),
    ),
    [reward, show] = useState(0);
  useEffect(() => {
    tick(zonedNow(timeZone));
    const timer = setInterval(() => tick(zonedNow(timeZone)), 15000);
    return () => clearInterval(timer);
  }, [timeZone]);
  useEffect(() => {
    if (focusDay !== undefined) set(focusDay);
  }, [focusDay]);
  useEffect(() => {
    if (days.length && !days.includes(day)) set(lastDay);
  }, [days, day, lastDay]);
  const currentDay = days.includes(day) ? day : lastDay,
    list = activities
      .filter((a) => a.day === currentDay)
      .sort((a, b) => a.time.localeCompare(b.time)),
    done = list.filter((a) => a.done).length;
  const time = now.slice(11, 16),
    today = now.startsWith(
      dateAt(start, currentDay).toISOString().slice(0, 10),
    );
  const clock = (a: Activity) =>
    minutes(a.time) + (a.zone === "Asia/Jakarta" ? 60 : 0);
  const pos = list.findIndex((a) => clock(a) > minutes(time));
  const current = (pos < 0 ? list.length : pos) - 1;
  const underway =
    current >= 0 &&
    minutes(time) < clock(list[current]) + list[current].duration;
  const line = (
    <div className="now">
      {time} · {t("Now", "Sekarang")}
    </div>
  );
  return (
    <div className="timeline">
      <div className="row">
        <h1>{t("Timeline", "Jadwal")}</h1>
        <button className="primary" onClick={() => edit(currentDay)}>
          <Plus size={18} />
          {t("Add activity", "Tambah")}
        </button>
      </div>
      <button className="date" onClick={dates}>
        <CalendarDays size={17} />
        {name || "Penang"} ·{" "}
        {dateAt(start, 0).toLocaleDateString(lang, {
          month: "long",
          year: "numeric",
          timeZone: "UTC",
        })}
      </button>
      <div className="days">
        {days.map((d) => (
          <button
            className={d === currentDay ? "on" : ""}
            key={d}
            onClick={() => set(d)}
          >
            {t("Day ", "Hari ")}
            {d + 1}
            <br />
            {dateAt(start, d).toLocaleDateString(lang, {
              day: "numeric",
              month: "short",
              timeZone: "UTC",
            })}
          </button>
        ))}
      </div>
      <div className="progress">
        <motion.img
          key={reward}
          animate={{ rotate: [0, -12, 10, 0], y: [0, -9, 0] }}
          width="45"
          src="/cat.svg"
        />
        <div>
          <b>
            {done === list.length && done
              ? t("Day complete!", "Hari selesai!")
              : t("Daily progress", "Progres hari ini")}{" "}
            · {done}/{list.length}
          </b>
          <progress value={done} max={list.length || 1} />
        </div>
      </div>
      {list.map((a, i) => {
        const p = places.find((p) => p.id === a.placeId),
          [Icon, en, id, color] = categories[p?.category || "art"];
        const gap = i
          ? clock(a) - clock(list[i - 1]) - list[i - 1].duration
          : 0;
        return (
          <div key={a.id}>
            {gap > 0 && (
              <span className="gap">
                <Footprints size={15} />
                {gap} {t("min between stops", "menit antar lokasi")}
              </span>
            )}
            {today && !underway && i === pos && line}
            <div className="slot">
              {today && underway && current === i && (
                <div
                  className="cursor"
                  style={{
                    top: ((minutes(time) - clock(a)) / a.duration) * 100 + "%",
                  }}
                >
                  {line}
                </div>
              )}
              <time>
                {a.time}
                {a.zone === "Asia/Jakarta" ? " WIB" : ""}
              </time>
              <button
                className={"check " + (a.done ? "complete" : "")}
                aria-label={t("Check in", "Tandai selesai")}
                aria-pressed={a.done}
                onClick={() => {
                  patch({
                    activities: activities.map((b) =>
                      a === b ? { ...b, done: !a.done } : b,
                    ),
                  });
                  if (!a.done) show(Date.now());
                }}
              >
                {a.done && <Check size={17} />}
              </button>
              <button className="activity" onClick={() => edit(currentDay, a)}>
                {p && <Photo p={p} />}
                <span style={{ color }}>
                  <Icon size={16} />
                  {p ? t(en, id) : t("Activity", "Kegiatan")}
                </span>
                <h3>{a.name}</h3>
                <span>
                  <Clock size={15} />
                  {a.duration} {t("min", "menit")} · RM {a.cost}
                </span>
                {a.notes?.trim() && (
                  <span className="activity-notes">
                    <StickyNote size={15} />
                    {a.notes}
                  </span>
                )}
                <Pencil size={16} />
              </button>
            </div>
          </div>
        );
      })}
      {today && !underway && pos === -1 && line}
      {!list.length && <p>{t("No activities yet", "Belum ada kegiatan")}</p>}
      {reward > 0 && (
        <motion.div
          key={reward}
          className="reward"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: [0, 1, 1, 0], y: -45 }}
          transition={{ duration: 1.7 }}
          onAnimationComplete={() => show(0)}
        >
          {!reduce && (
            <Suspense>
              <Sparkles />
            </Suspense>
          )}
          ⭐ {t("Checked in!", "Berhasil!")}
        </motion.div>
      )}
    </div>
  );
}
