import assert from "node:assert/strict";
import { test } from "node:test";
import type { SupabaseClient } from "@supabase/supabase-js";
import { HistorySync, watchHistorySync } from "../lib/history-sync";

type Row = { id: string; answer: string };
const asClient = (client: unknown) => client as SupabaseClient;

test("incremental pulls preserve unchanged rows and accept late uploads", async () => {
  const cursors: string[] = [];
  const responses = [
    {
      cursor: "12",
      rows: [
        { id: "a", answer: "old" },
        { id: "b", answer: "keep" },
      ],
    },
    {
      cursor: "15",
      rows: [
        { id: "a", answer: "corrected" },
        { id: "offline", answer: "late" },
      ],
    },
    { cursor: "15", rows: [] },
  ];
  const client = asClient({
    rpc: async (_: string, args: { after_revision: string }) => {
      cursors.push(args.after_revision);
      return { data: responses.shift(), error: null };
    },
  });
  const history = new HistorySync<Row>();
  await history.pull(client, "attempts", "user");
  const rows = await history.pull(client, "attempts", "user");
  assert.deepEqual(rows, [
    { id: "a", answer: "corrected" },
    { id: "b", answer: "keep" },
    { id: "offline", answer: "late" },
  ]);
  assert.deepEqual(await history.pull(client, "attempts", "user"), rows);
  assert.deepEqual(cursors, ["-1", "12", "15"]);
});

test("failed downloads do not advance the cursor or discard the baseline", async () => {
  let calls = 0;
  const cursors: string[] = [];
  const client = asClient({
    rpc: async (_: string, args: { after_revision: string }) => {
      cursors.push(args.after_revision);
      calls++;
      return calls === 2
        ? { error: { code: "network" } }
        : {
            data: {
              cursor: "9007199254740993",
              rows: calls === 1 ? [{ id: "a", answer: "saved" }] : [],
            },
            error: null,
          };
    },
  });
  const history = new HistorySync<Row>();
  await history.pull(client, "attempts", "user");
  await assert.rejects(history.pull(client, "attempts", "user"));
  assert.equal((await history.pull(client, "attempts", "user")).length, 1);
  assert.deepEqual(cursors, ["-1", "9007199254740993", "9007199254740993"]);
});

test("a new account session starts with an independent baseline", async () => {
  const client = asClient({
    rpc: async (_: string, args: { after_revision: string }) => {
      assert.equal(args.after_revision, "-1");
      return {
        data: { cursor: "1", rows: [{ id: "a", answer: "private" }] },
        error: null,
      };
    },
  });
  await new HistorySync<Row>().pull(client, "attempts", "first");
  const emptyClient = asClient({
    rpc: async (_: string, args: { after_revision: string }) => {
      assert.equal(args.after_revision, "-1");
      return { data: { cursor: "0", rows: [] }, error: null };
    },
  });
  assert.deepEqual(
    await new HistorySync<Row>().pull(emptyClient, "attempts", "second"),
    [],
  );
});

test("missing migration falls back to paginated owner-filtered history", async () => {
  let rpcCalls = 0;
  const pages: number[] = [];
  const query = {
    select: () => query,
    eq: (column: string, uid: string) => {
      assert.equal(column, "user_id");
      assert.equal(uid, "owner");
      return query;
    },
    order: () => query,
    range: async (offset: number) => {
      pages.push(offset);
      return {
        data:
          offset === 0
            ? Array.from({ length: 1000 }, (_, i) => ({
                id: String(i),
                answer: "a",
              }))
            : [{ id: "last", answer: "b" }],
        error: null,
      };
    },
  };
  const client = asClient({
    rpc: async () => {
      rpcCalls++;
      return { error: { code: "PGRST202" } };
    },
    from: () => query,
  });
  const history = new HistorySync<Row>();
  assert.equal((await history.pull(client, "attempts", "owner")).length, 1001);
  await history.pull(client, "attempts", "owner");
  assert.equal(rpcCalls, 1);
  assert.deepEqual(pages, [0, 1000, 0, 1000]);
});

test("background sync pauses when hidden, resumes on visibility, and cleans up", (t) => {
  t.mock.timers.enable({ apis: ["setInterval"] });
  const win = new EventTarget();
  const doc = Object.assign(new EventTarget(), { visibilityState: "visible" });
  const oldWindow = Object.getOwnPropertyDescriptor(globalThis, "window");
  const oldDocument = Object.getOwnPropertyDescriptor(globalThis, "document");
  Object.defineProperty(globalThis, "window", {
    configurable: true,
    value: win,
  });
  Object.defineProperty(globalThis, "document", {
    configurable: true,
    value: doc,
  });
  let count = 0;
  const stop = watchHistorySync(async () => {
    count++;
  });
  try {
    t.mock.timers.tick(30_000);
    assert.equal(count, 0);
    t.mock.timers.tick(270_000);
    assert.equal(count, 1);
    doc.visibilityState = "hidden";
    t.mock.timers.tick(600_000);
    win.dispatchEvent(new Event("focus"));
    win.dispatchEvent(new Event("online"));
    assert.equal(count, 1);
    doc.visibilityState = "visible";
    doc.dispatchEvent(new Event("visibilitychange"));
    assert.equal(count, 2);
    stop();
    t.mock.timers.tick(300_000);
    win.dispatchEvent(new Event("focus"));
    doc.dispatchEvent(new Event("visibilitychange"));
    assert.equal(count, 2);
  } finally {
    stop();
    if (oldWindow) Object.defineProperty(globalThis, "window", oldWindow);
    else Reflect.deleteProperty(globalThis, "window");
    if (oldDocument) Object.defineProperty(globalThis, "document", oldDocument);
    else Reflect.deleteProperty(globalThis, "document");
  }
});
