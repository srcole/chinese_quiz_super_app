import type { SupabaseClient } from "@supabase/supabase-js";

export type HistoryTable =
  "attempts" | "written_sentences" | "priority_changes";

// Session-scoped: a reload reconciles the complete history once. Never derive a
// download cursor from client timestamps (offline uploads can have old dates).
export class HistorySync<T extends { id: string }> {
  private rows = new Map<string, T>();
  private cursor = "-1";
  private legacy = false;

  async pull(
    client: SupabaseClient,
    table: HistoryTable,
    uid: string,
  ): Promise<T[]> {
    if (!this.legacy) {
      const { data, error } = await client.rpc("pull_history_changes", {
        history_table: table,
        after_revision: this.cursor,
      });
      if (!error) {
        const result = data as { cursor: string; rows: T[] };
        for (const row of result.rows) this.rows.set(row.id, row);
        this.cursor = result.cursor;
        return [...this.rows.values()];
      }
      // Deploying the frontend before the SQL must not interrupt saving.
      if (error.code !== "PGRST202") throw error;
      this.legacy = true;
    }
    const rows: T[] = [];
    for (let offset = 0; ; offset += 1000) {
      const { data, error } = await client
        .from(table)
        .select("*")
        .eq("user_id", uid)
        .order("id")
        .range(offset, offset + 999);
      if (error) throw error;
      rows.push(...(data as T[]));
      if (data.length < 1000) break;
    }
    return rows;
  }
}

// Background triggers never download while hidden. Explicit saves still sync.
export function watchHistorySync(sync: () => Promise<void>): () => void {
  const onSync = () => {
    if (document.visibilityState === "visible") void sync();
  };
  window.addEventListener("online", onSync);
  window.addEventListener("focus", onSync);
  document.addEventListener("visibilitychange", onSync);
  const timer = setInterval(onSync, 5 * 60 * 1000);
  return () => {
    clearInterval(timer);
    window.removeEventListener("online", onSync);
    window.removeEventListener("focus", onSync);
    document.removeEventListener("visibilitychange", onSync);
  };
}
