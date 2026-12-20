import { lazy, Suspense, useState, useRef, useEffect } from "react";
import { createRoot } from "react-dom/client";
import { Map, CalendarRange, Wallet, Languages, X, Trash2 } from "lucide-react";
import { MotionConfig, motion } from "motion/react";
import i18next from "i18next";
import { init, newId, type Activity, useTrip, useText, places } from "./store";
import Explore from "./Explore";
import Timeline from "./Timeline";
import { cloud } from "./cloud";
import Trips from "./Trips";
import "@fontsource-variable/nunito";
import "@fontsource-variable/fredoka";
import "./style.css";
import "./dates.css";
const Expenses = lazy(() => import("./Expenses"));
const DAY_MS = 86400000;
function dayCount(start: string, end: string) {
  const from = Date.parse(start + "T00:00:00Z"),
    to = Date.parse(end + "T00:00:00Z");
  if (!Number.isFinite(from) || !Number.isFinite(to)) return 0;
  return Math.round((to - from) / DAY_MS) + 1;
}
function App() {
  const connection = cloud((s) => s.status);
  const { id, lang, patch, start, end, name, days, activities, expenses } =
      useTrip(),
    t = useText();
  const [focusDay, focus] = useState<number>(),
    [tab, go] = useState(0),
    [draft, change] = useState<Activity>(),
    [dateMode, dates] = useState(false),
    [dateDraft, setDateDraft] = useState({ name: "", start: "", end: "" }),
    [dateError, setDateError] = useState(""),
    [confirm, ask] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    if (draft || dateMode) dialog.current?.showModal();
    else dialog.current?.close();
  }, [draft, dateMode]);
  const close = () => {
    change(undefined);
    dates(false);
    setDateError("");
    ask(false);
  };
  const edit = (day: number, a?: Activity) =>
    change(
      a || {
        id: newId(),
        name: "",
        placeId: "",
        day,
        time: "10:00",
        duration: 60,
        done: false,
        cost: 0,
        actual: null,
        notes: "",
      },
    );
  const open = () => {
    setDateDraft({ name: name || "", start, end: end || start });
    setDateError("");
    dates(true);
  };
  const span = dayCount(dateDraft.start, dateDraft.end);
  const saveDates = () => {
    const tripName = dateDraft.name.trim(),
      total = dayCount(dateDraft.start, dateDraft.end);
    if (!dateDraft.start || !dateDraft.end) {
      setDateError(
        t(
          "Choose both a start and an end date.",
          "Pilih tanggal mulai dan tanggal selesai.",
        ),
      );
      return;
    }
    if (total < 1) {
      setDateError(
        t(
          "End date must be on or after the start date.",
          "Tanggal selesai harus sama dengan atau setelah tanggal mulai.",
        ),
      );
      return;
    }
    const lostActivities = activities.filter((a) => a.day >= total).length,
      lostExpenses = expenses.filter((e) => e.day >= total).length;
    if (lostActivities || lostExpenses) {
      setDateError(
        t(
          `Cannot shorten the trip: ${lostActivities} activities and ${lostExpenses} expenses fall on removed days. Move or delete them first.`,
          `Tidak dapat mempersingkat perjalanan: ${lostActivities} kegiatan dan ${lostExpenses} biaya berada pada hari yang dihapus. Pindahkan atau hapus terlebih dahulu.`,
        ),
      );
      return;
    }
    patch({
      name: tripName || name || "Penang",
      start: dateDraft.start,
      end: dateDraft.end,
      days: Array.from({ length: total }, (_, i) => i),
    });
    close();
  };
  return (
    <MotionConfig reducedMotion="user">
      <nav>
        <button className="logo" onClick={() => go(0)}>
          <img src="/cat.svg" />
          Trippie
        </button>
        {[Map, CalendarRange, Wallet].map((Icon, i) => (
          <button
            key={i}
            className={tab === i ? "current" : ""}
            onClick={() => {
              focus(undefined);
              go(i);
            }}
          >
            <Icon size={24} />
            {i18next.t("nav." + i, { lng: lang })}
          </button>
        ))}
        <Trips />
        <button
          className="lang"
          aria-label="English / Bahasa Indonesia"
          onClick={() => patch({ lang: lang === "en" ? "id" : "en" })}
        >
          <Languages size={20} />
          {lang.toUpperCase()}
        </button>
      </nav>
      <motion.main
        key={id + tab}
        initial={{ opacity: 0.5 }}
        animate={{ opacity: 1 }}
      >
        {connection === "connecting" || connection === "error" || !id ? (
          <div className="sync-message">
            {connection === "connecting" ? (
              t("Opening your trip…", "Membuka perjalanan…")
            ) : connection === "error" ? (
              <button onClick={() => location.reload()}>
                {t("Retry connection", "Coba lagi")}
              </button>
            ) : (
              t(
                "Open Trips to create a trip or join with an invitation.",
                "Buka Trip untuk membuat perjalanan atau gunakan tautan undangan.",
              )
            )}
          </div>
        ) : tab === 0 ? (
          <Explore
            dates={open}
            add={(p) =>
              edit(0, {
                id: newId(),
                placeId: p.id,
                name: p.name,
                day: 0,
                time: "10:00",
                duration: 60,
                cost: p.cost,
                done: false,
                actual: null,
                notes: "",
              })
            }
          />
        ) : tab === 1 ? (
          <Timeline focusDay={focusDay} dates={open} edit={edit} />
        ) : (
          <Suspense>
            <Expenses />
          </Suspense>
        )}
      </motion.main>
      <dialog ref={dialog} onCancel={close}>
        <button
          className="close"
          aria-label={t("Close", "Tutup")}
          onClick={close}
        >
          <X />
        </button>
        {dateMode && (
          <form
            className="dates-form"
            noValidate
            onSubmit={(e) => {
              e.preventDefault();
              saveDates();
            }}
          >
            <h2>{t("Trip dates", "Tanggal perjalanan")}</h2>
            <label>
              {t("Trip name", "Nama perjalanan")}
              <input
                name="name"
                value={dateDraft.name}
                onChange={(e) =>
                  setDateDraft({ ...dateDraft, name: e.target.value })
                }
              />
            </label>
            <div className="dates-grid">
              <label>
                {t("Start date", "Tanggal mulai")}
                <input
                  type="date"
                  name="start"
                  value={dateDraft.start}
                  onChange={(e) => {
                    setDateDraft({ ...dateDraft, start: e.target.value });
                    setDateError("");
                  }}
                />
              </label>
              <label>
                {t("End date", "Tanggal selesai")}
                <input
                  type="date"
                  name="end"
                  value={dateDraft.end}
                  onChange={(e) => {
                    setDateDraft({ ...dateDraft, end: e.target.value });
                    setDateError("");
                  }}
                />
              </label>
            </div>
            {span > 0 && (
              <p className="dates-summary">
                {t(`${span} days`, `${span} hari`)}
              </p>
            )}
            {dateError && (
              <p className="dates-error" role="alert">
                {dateError}
              </p>
            )}
            <button className="primary">{t("Save", "Simpan")}</button>
          </form>
        )}
        {draft && (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!draft.name.trim()) return;
              patch({
                activities: [
                  ...activities.filter((a) => a.id !== draft.id),
                  draft,
                ],
              });
              focus(draft.day);
              close();
              go(1);
            }}
          >
            <h2>{t("Activity", "Kegiatan")}</h2>
            <label>
              {t("Place", "Tempat")}
              <select
                value={draft.placeId}
                onChange={(e) => {
                  const p = places.find((p) => p.id === e.target.value);
                  change({
                    ...draft,
                    placeId: p?.id || "",
                    name: p?.name || "",
                    cost: p?.cost || 0,
                  });
                }}
              >
                <option value="">{t("Custom", "Lainnya")}</option>
                {places.map((p) => (
                  <option value={p.id} key={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>
            </label>
            <label>
              {t("Name", "Nama")}
              <input
                required
                value={draft.name}
                onChange={(e) => change({ ...draft, name: e.target.value })}
              />
            </label>
            <label>
              {t("Day", "Hari")}
              <select
                value={draft.day}
                onChange={(e) => change({ ...draft, day: +e.target.value })}
              >
                {days.map((d) => (
                  <option value={d} key={d}>
                    {d + 1}
                  </option>
                ))}
              </select>
            </label>
            <label>
              {t("Time", "Waktu")}
              <input
                required
                type="time"
                value={draft.time}
                onChange={(e) => change({ ...draft, time: e.target.value })}
              />
            </label>
            <label>
              {t("Duration (min)", "Durasi (menit)")}
              <input
                required
                type="number"
                min="1"
                value={draft.duration || ""}
                onChange={(e) =>
                  change({ ...draft, duration: +e.target.value })
                }
              />
            </label>
            <label>
              {t("Estimate (RM)", "Estimasi (RM)")}
              <input
                type="number"
                min="0"
                step=".01"
                value={draft.cost || ""}
                placeholder="0"
                onChange={(e) => change({ ...draft, cost: +e.target.value })}
              />
            </label>
            <label>
              {t("Notes", "Catatan")}
              <textarea
                rows={3}
                placeholder={t(
                  "Optional travel notes",
                  "Catatan perjalanan (opsional)",
                )}
                value={draft.notes || ""}
                onChange={(e) => change({ ...draft, notes: e.target.value })}
              />
            </label>
            <button className="primary">{t("Save", "Simpan")}</button>
            {activities.some((a) => a.id === draft.id) && (
              <button
                type="button"
                onClick={() => {
                  if (!confirm) return ask(true);
                  patch({
                    activities: activities.filter((a) => a.id !== draft.id),
                  });
                  close();
                }}
              >
                <Trash2 size={16} />
                {confirm
                  ? t(
                      "Confirm deletion including spending",
                      "Hapus termasuk biaya?",
                    )
                  : t("Delete", "Hapus")}
              </button>
            )}
          </form>
        )}
      </dialog>
    </MotionConfig>
  );
}
init()
  .then(() => createRoot(document.getElementById("root")!).render(<App />))
  .catch(() => {
    document.body.textContent =
      "Please enable local storage and reload Trippie.";
  });
