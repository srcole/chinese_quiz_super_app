"use client";
import { useCallback, useEffect, useState } from "react";
import type { PromptHistory } from "./prompt-history";

function read(key: string): PromptHistory {
  try {
    const value = JSON.parse(localStorage.getItem(key) || "{}");
    return Object.fromEntries(
      Object.entries(value).filter(
        ([, time]) => typeof time === "number" && Number.isFinite(time),
      ),
    ) as PromptHistory;
  } catch {
    return {};
  }
}

export function usePromptHistory(userId?: string) {
  const key = `zili-prompts-v1:${userId || "guest"}`;
  const [prompts, setPrompts] = useState<PromptHistory>({});
  const [loadedKey, setLoadedKey] = useState("");
  const [now, setNow] = useState(0);
  useEffect(() => {
    const refresh = () => {
      setPrompts(read(key));
      setNow(Date.now());
      setLoadedKey(key);
    };
    refresh();
    window.addEventListener("storage", refresh);
    window.addEventListener("focus", refresh);
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => {
      window.removeEventListener("storage", refresh);
      window.removeEventListener("focus", refresh);
      clearInterval(timer);
    };
  }, [key]);
  const record = useCallback(
    (id: string) => {
      const time = Date.now();
      const next = { ...read(key), [id]: time };
      setPrompts(next);
      setNow(time);
      try {
        localStorage.setItem(key, JSON.stringify(next));
      } catch {}
    },
    [key],
  );
  return { prompts, now, record, ready: loadedKey === key };
}
