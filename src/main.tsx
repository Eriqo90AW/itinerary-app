import { lazy, Suspense, useState, useRef, useEffect } from "react";
import { createRoot } from "react-dom/client";
import { Map, CalendarRange, Wallet, Languages, X, Trash2 } from "lucide-react";
import { MotionConfig, motion } from "motion/react";
import i18next from "i18next";
import {
  init,
  newId,
  type Activity,
  days,
  useTrip,
  useText,
  places,
} from "./store";
import Explore from "./Explore";
import Timeline from "./Timeline";
import "@fontsource-variable/nunito";
import "@fontsource-variable/fredoka";
import "./style.css";
const Expenses = lazy(() => import("./Expenses"));
function App() {
  const { lang, patch, start, activities } = useTrip(),
    t = useText();
  const [focusDay, focus] = useState<number>(),
    [tab, go] = useState(0),
    [draft, change] = useState<Activity>(),
    [dateMode, dates] = useState(false),
    [confirm, ask] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    if (draft || dateMode) dialog.current?.showModal();
    else dialog.current?.close();
  }, [draft, dateMode]);
  const close = () => {
    change(undefined);
    dates(false);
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
      },
    );
  const open = () => dates(true);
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
        key={tab}
        initial={{ opacity: 0.5 }}
        animate={{ opacity: 1 }}
      >
        {tab === 0 ? (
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
            onSubmit={(e) => {
              e.preventDefault();
              patch({
                start: new FormData(e.currentTarget).get("start") as string,
              });
              close();
            }}
          >
            <h2>{t("Trip dates", "Tanggal perjalanan")}</h2>
            <label>
              {t("First day · 5 days", "Hari pertama · 5 hari")}
              <input type="date" name="start" required defaultValue={start} />
            </label>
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
