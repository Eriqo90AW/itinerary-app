import { useEffect, useRef, useState } from "react";
import { Luggage, X } from "lucide-react";
import { cloud, connect, action } from "./cloud";
import { useText, useTrip } from "./store";
import "./trips.css";
export default function Trips() {
  const dialog = useRef<HTMLDialogElement>(null),
    t = useText(),
    { id } = useTrip(),
    { uid, rows, status } = cloud();
  const [name, set] = useState("");
  const row = rows.find((r) => r.id === id),
    token = row?.trip_invites?.token;
  const labels: Record<string, string> = {
    synced: t("Synced", "Tersinkron"),
    connecting: t("Connecting", "Menghubungkan"),
    saving: t("Saving", "Menyimpan"),
    error: t("Connection failed. Reload to retry.", "Gagal. Muat ulang."),
    offline: t("Offline · retrying", "Luring · mencoba lagi"),
    invalid: t("Invalid invite", "Undangan tidak valid"),
    wait: t("Wait for sync", "Tunggu sinkronisasi"),
    conflict: t(
      "Trip changed. Latest version loaded.",
      "Perjalanan berubah. Versi terbaru dimuat.",
    ),
  };
  useEffect(() => {
    void connect();
  }, []);
  return (
    <>
      <button onClick={() => dialog.current?.showModal()}>
        <Luggage size={22} />
        {t("Trips", "Trip")}
        <small>{status === "synced" ? "●" : labels[status]}</small>
      </button>
      <dialog className="trips" ref={dialog}>
        <button className="close" onClick={() => dialog.current?.close()}>
          <X />
        </button>
        <h2>{t("My trips", "Perjalanan saya")}</h2>
        <p role="status">{labels[status]}</p>
        {rows.map((r) => (
          <button
            key={r.id}
            className={r.id === id ? "primary" : ""}
            onClick={() => action("switch", r.id)}
          >
            {r.info.name} · {r.info.start}
          </button>
        ))}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (name.trim()) {
              void action("create", name.trim());
              set("");
            }
          }}
        >
          <input
            placeholder={t("Trip name", "Nama perjalanan")}
            value={name}
            onChange={(e) => set(e.target.value)}
            required
          />
          <button>{t("+ Create trip", "+ Buat perjalanan")}</button>
        </form>
        {row && row.owner_id === uid && (
          <>
            <h3>{t("Share", "Bagikan")}</h3>
            <p>
              {t(
                "Anyone with the link can edit. Ownership stays in this browser. Clearing site data loses access.",
                "Pemilik tautan bisa mengedit. Hak pemilik hanya ada di browser ini dan hilang jika data dihapus.",
              )}
            </p>
            {token ? (
              <>
                <input
                  readOnly
                  onFocus={(e) => e.target.select()}
                  value={location.origin + location.pathname + "#join=" + token}
                />
                <button onClick={() => action("revoke")}>
                  {t("Disable link", "Nonaktifkan tautan")}
                </button>
              </>
            ) : (
              <button onClick={() => action("invite")}>
                {t("Create invite link", "Buat tautan undangan")}
              </button>
            )}
            {row.trip_members.map(({ member }) => (
              <button key={member} onClick={() => action("revoke", member)}>
                {t("Remove editor & disable link", "Hapus editor dan tautan")} ·{" "}
                {member.slice(0, 8)}
              </button>
            ))}
            <button
              onClick={() =>
                confirm(
                  t(
                    "Delete this trip for everyone?",
                    "Hapus perjalanan untuk semua?",
                  ),
                ) && action("delete")
              }
            >
              {t("Delete trip", "Hapus perjalanan")}
            </button>
          </>
        )}
      </dialog>
    </>
  );
}
