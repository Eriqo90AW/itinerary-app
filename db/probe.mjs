import { createClient } from "@supabase/supabase-js";
import assert from "node:assert/strict";
const newClient = async () => {
  const client = createClient(
    process.env.VITE_SUPABASE_URL,
    process.env.VITE_SUPABASE_ANON_KEY,
    {
      db: { schema: "trippie" },
      auth: { persistSession: false, autoRefreshToken: false },
    },
  );
  const { error, data } = await client.auth.signInAnonymously();
  if (error) throw Error(error.code || String(error.status));
  return [client, data.user.id];
};
const [a] = await newClient(),
  [b, id] = await newClient();
const k = crypto.randomUUID();
async function run(c, op, args = {}) {
  const { data, error } = await c.rpc("manage", { op, k, ...args });
  if (error) throw Error(error.code + " " + error.message.slice(0, 90));
  return data;
}
const doc = {
  name: "test",
  start: "2026-12-24",
  end: "2026-12-26",
  activities: [],
  expenses: [],
  saved: [],
};
const read = async (c) => {
  let { data, error } = await c
    .from("trips")
    .select(
      "*,activities(data),expenses(data),favourites(id),trip_members(member),trip_invites(token)",
    )
    .eq("id", k);
  if (error) throw Error(error.code + " " + error.message.slice(0, 90));
  return data;
};
await run(a, "create", { doc });
try {
  assert.equal((await read(b)).length, 0);
  const arg = await run(a, "invite");
  await run(b, "join", { arg });
  assert.equal((await read(b)).length, 1);
  await assert.rejects(run(b, "delete"));
  await run(b, "save", { doc: { ...doc, name: "Edited" }, rev: 2 });
  assert.equal((await read(a))[0].info.name, "Edited");
  await run(a, "revoke", { arg: id });
  assert.equal((await read(b)).length, 0);
  await assert.rejects(run(b, "join", { arg }));
  console.log("access checks passed");
} finally {
  await run(a, "delete");
}
