import { createClient } from "@supabase/supabase-js";
import { create } from "zustand";
import { initial, useTrip, type Trip } from "./store";
const client = createClient(
  import.meta.env.VITE_SUPABASE_URL,
  import.meta.env.VITE_SUPABASE_ANON_KEY,
  { db: { schema: "trippie" } },
);
type Row = {
  id: string;
  owner_id: string;
  info: Trip;
  revision: number;
  activities: { data: Trip["activities"][number] }[];
  expenses: { data: Trip["expenses"][number] }[];
  favourites: { id: string }[];
  trip_members: { member: string }[];
  trip_invites: { token: string } | null;
};
export const cloud = create<{ rows: Row[]; uid: string; status: string }>(
  () => ({ rows: [], uid: "", status: "connecting" }),
);
let revision = 0,
  applying = false,
  dirty = false,
  busy = false,
  started = false;
const status = (status: string) => cloud.setState({ status });
async function rpc(op: string, k: string | null, arg?: string, doc?: Trip) {
  const { data, error } = await client.rpc("manage", {
    op,
    k,
    arg,
    doc,
    rev: revision,
  });
  if (error) throw error;
  return data as string;
}
async function list() {
  const { data, error } = await client
    .from("trips")
    .select(
      "*,activities(data),expenses(data),favourites(id),trip_members(member),trip_invites(token)",
    )
    .order("id");
  if (error) throw error;
  return data as Row[];
}
function apply(rows: Row[], id: string) {
  const row = rows.find((r) => r.id === id) || rows[0];
  cloud.setState({ rows });
  applying = true;
  if (row) {
    revision = row.revision;
    useTrip.setState({
      ...row.info,
      id: row.id,
      days: Array.from(
        {
          length:
            1 +
            (Date.parse(row.info.end) - Date.parse(row.info.start)) / 86400000,
        },
        (_, i) => i,
      ),
      activities: row.activities.map((a) => a.data),
      expenses: row.expenses.map((a) => a.data),
      saved: row.favourites.map((a) => a.id),
    });
  } else {
    revision = 0;
    useTrip.setState({ ...initial("Penang", false), id: "" });
  }
  applying = false;
  status("synced");
}
async function refresh() {
  if (busy || dirty || !started) return;
  const { id } = useTrip.getState();
  try {
    const rows = await list();
    if (busy || dirty || id !== useTrip.getState().id) return;
    const row = rows.find((r) => r.id === id);
    if (!row || row.revision !== revision) apply(rows, id);
    else cloud.setState({ rows, status: "synced" });
  } catch {
    status("offline");
  }
}
async function flush() {
  if (!started || busy || !dirty) return;
  busy = true;
  try {
    while (dirty) {
      const { patch, ...doc } = useTrip.getState();
      if (!doc.id) break;
      dirty = false;
      status("saving");
      await rpc("save", doc.id, undefined, doc);
      revision++;
    }
    status("synced");
  } catch (e) {
    if (
      (e as Error).message.includes("version conflict") ||
      (e as Error).message.includes("access denied")
    ) {
      dirty = false;
      apply(await list(), useTrip.getState().id);
      status("conflict");
    } else {
      dirty = true;
      status("offline");
    }
  } finally {
    busy = false;
  }
}
export async function action(op: string, arg?: string) {
  if (busy || dirty || !started) return status("wait");
  busy = true;
  try {
    let id = useTrip.getState().id;
    if (op === "switch") id = arg!;
    else if (op === "create") {
      const doc = initial(arg, false);
      id = await rpc("create", doc.id, undefined, doc);
    } else await rpc(op, id, arg);
    apply(await list(), id);
  } catch {
    status("error");
  } finally {
    busy = false;
  }
}
export async function connect() {
  if (started || busy) return;
  busy = true;
  try {
    const session =
      (await client.auth.getSession()).data.session ??
      (await client.auth.signInAnonymously()).data.session;
    if (!session) throw Error();
    cloud.setState({ uid: session.user.id });
    let id = useTrip.getState().id;
    const token = new URLSearchParams(location.hash.slice(1)).get("join");
    let invalid = false;
    if (token) {
      try {
        id = await rpc("join", null, token);
      } catch {
        invalid = true;
      }
      history.replaceState(null, "", location.pathname + location.search);
    }
    let rows = await list();
    if (!rows.length && !token && !localStorage.getItem("trippie-created")) {
      const doc = initial();
      id = await rpc("create", doc.id, undefined, doc);
      rows = await list();
    }
    localStorage.setItem("trippie-created", "yes");
    apply(rows, id);
    if (invalid) status("invalid");
    started = true;
    useTrip.subscribe((s, old) => {
      if (applying || s.lang !== old.lang || !s.id) return;
      dirty = true;
      void flush();
    });
    client
      .channel("trippie-updates")
      .on(
        "postgres_changes",
        { event: "*", schema: "trippie", table: "trips" },
        refresh,
      )
      .subscribe();
    setInterval(() => (dirty ? flush() : refresh()), 8000);
    window.addEventListener("online", () => (dirty ? flush() : refresh()));
  } catch {
    status("error");
  } finally {
    busy = false;
  }
}
