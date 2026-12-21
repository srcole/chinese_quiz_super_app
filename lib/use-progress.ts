"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import type { User } from "@supabase/supabase-js";
import { HistorySync, watchHistorySync } from "./history-sync";
import { supabase } from "./supabase";
import { Attempt, mergeAttempts } from "./study";
import {
  clearPlayerGameAttempts,
  renamePlayerGameAttempts,
  isClearedGameAttempt,
  type CharacterGameMode,
} from "./character-games";
const key = (id?: string) => `zili-attempts-v1:${id || "guest"}`;
export function useProgress() {
  const [user, setUser] = useState<User | null>(null),
    [attempts, setAttempts] = useState<Attempt[]>([]),
    [ready, setReady] = useState(false),
    [status, setStatus] = useState("Saved on this device");
  const current = useRef<Attempt[]>([]),
    identity = useRef<string | undefined>(undefined),
    busy = useRef<number | null>(null),
    generation = useRef(0),
    dirty = useRef(false);
  const persist = useCallback((rows: Attempt[]) => {
    try {
      localStorage.setItem(key(identity.current), JSON.stringify(rows));
      current.current = rows;
      setAttempts(rows);
      return true;
    } catch {
      setStatus("Device storage is full or unavailable. Export your progress.");
      return false;
    }
  }, []);
  const retry = useRef<number | null>(null);
  const history = useRef(new HistorySync<Attempt>());
  const sync = useCallback(async () => {
    const token = generation.current;
    if (!supabase || !identity.current) return;
    if (busy.current === token) {
      retry.current = token;
      return;
    }
    busy.current = token;
    const uid = identity.current;
    setStatus("Syncing…");
    try {
      const remote = await history.current.pull(supabase, "attempts", uid);

      if (generation.current !== token) return;
      const merged = mergeAttempts(current.current, remote);
      const remoteMap = new Map(remote.map((a) => [a.id, a]));
      const pending = merged.filter(
        (a) =>
          !remoteMap.has(a.id) ||
          Date.parse(a.updated_at) >
            Date.parse(remoteMap.get(a.id)!.updated_at),
      );
      for (let i = 0; i < pending.length; i += 200) {
        if (generation.current !== token) return;
        const { error } = await supabase.from("attempts").upsert(
          pending.slice(i, i + 200).map((a) => ({
            ...a,
            multiple_choice: a.multiple_choice ?? false,
            user_id: uid,
          })),
          { onConflict: "id" },
        );
        if (error) throw error;
      }
      if (generation.current === token) {
        const saved = persist(mergeAttempts(current.current, merged));
        if (saved) setStatus("Synced across devices");
      }
    } catch (e) {
      if (generation.current === token)
        setStatus(
          `Saved locally · Sync failed: ${e instanceof Error ? e.message : (e as { message?: string }).message || "Check your connection"}`,
        );
    } finally {
      if (busy.current === token) busy.current = null;
      if (retry.current === token && generation.current === token) {
        retry.current = null;
        void sync();
      }
    }
  }, [persist]);
  useEffect(() => {
    let alive = true;
    function activate(u: User | null) {
      if (!alive) return;
      generation.current++;
      history.current = new HistorySync<Attempt>();
      identity.current = u?.id;
      setUser(u);
      try {
        const data = JSON.parse(localStorage.getItem(key(u?.id)) || "[]");
        current.current = data;
        setAttempts(data);
        setStatus(u ? "Ready to sync" : "Saved on this device");
      } catch {
        current.current = [];
        setAttempts([]);
        setStatus("Could not read saved progress");
      }
      setReady(true);
      if (u) void sync();
    }
    if (supabase) {
      void supabase.auth
        .getSession()
        .then(({ data }) => activate(data.session?.user || null));
      const { data } = supabase.auth.onAuthStateChange((_event, session) => {
        if (identity.current !== session?.user?.id || !current.current.length)
          setTimeout(() => activate(session?.user || null), 0);
      });
      return () => {
        alive = false;
        generation.current++;
        data.subscription.unsubscribe();
      };
    }
    activate(null);
    return () => {
      alive = false;
      generation.current++;
    };
  }, [sync]);
  useEffect(() => {
    return watchHistorySync(sync);
  }, [sync]);
  useEffect(() => {
    if (!ready || !dirty.current) return;
    const t = setTimeout(() => {
      dirty.current = false;
      void sync();
    }, 600);
    return () => clearTimeout(t);
  }, [attempts, ready, sync]);
  function record(a: Attempt) {
    dirty.current = true;
    return persist(mergeAttempts(current.current, [a]));
  }
  function clearPlayer(player: string, mode: CharacterGameMode | "both") {
    const rows = clearPlayerGameAttempts(
      current.current,
      player,
      mode,
      new Date().toISOString(),
    );
    dirty.current = true;
    return persist(rows);
  }
  function renamePlayer(player: string, nextName: string) {
    const rows = renamePlayerGameAttempts(
      current.current,
      player,
      nextName,
      new Date().toISOString(),
    );
    dirty.current = true;
    return persist(rows);
  }
  function override(id: string) {
    const a = current.current.find((x) => x.id === id);
    if (a)
      record({
        ...a,
        correct: true,
        overridden: true,
        updated_at: new Date().toISOString(),
      });
  }
  function importGuest() {
    try {
      const guest: Attempt[] = JSON.parse(localStorage.getItem(key()) || "[]");
      dirty.current = true;
      persist(mergeAttempts(current.current, guest));
    } catch {
      setStatus("Could not import device progress");
    }
  }
  return {
    user,
    attempts: attempts.filter((a) => !isClearedGameAttempt(a)),
    ready,
    status,
    record,
    override,
    sync,
    importGuest,
    clearPlayer,
    renamePlayer,
  };
}
