"use client";

import { useEffect, useRef, useState } from "react";

type Counts = Record<string, number>;
type Snapshot = { owner: string; counts: Counts };
const key = (owner: string) => `zili-grammar-review-listens-v1:${owner}`;

function read(owner: string): Counts {
  try {
    const saved: unknown = JSON.parse(localStorage.getItem(key(owner)) || "{}");
    if (!saved || typeof saved !== "object" || Array.isArray(saved)) return {};
    return Object.fromEntries(
      Object.entries(saved).filter(
        ([, value]) => Number.isSafeInteger(value) && Number(value) >= 0,
      ),
    );
  } catch {
    return {};
  }
}

export function useGrammarReviewListens(userId?: string) {
  const owner = userId || "guest";
  const [snapshot, setSnapshot] = useState<Snapshot>({ owner: "", counts: {} });
  const current = useRef(snapshot);

  useEffect(() => {
    const loaded = { owner, counts: read(owner) };
    current.current = loaded;
    setSnapshot(loaded);
    const update = (event: StorageEvent) => {
      if (event.key !== key(owner)) return;
      const next = { owner, counts: read(owner) };
      current.current = next;
      setSnapshot(next);
    };
    window.addEventListener("storage", update);
    return () => window.removeEventListener("storage", update);
  }, [owner]);

  function increment(ruleId: string) {
    const counts =
      current.current.owner === owner ? current.current.counts : read(owner);
    const next = { ...counts, [ruleId]: (counts[ruleId] || 0) + 1 };
    const updated = { owner, counts: next };
    current.current = updated;
    setSnapshot(updated);
    try {
      localStorage.setItem(key(owner), JSON.stringify(next));
    } catch {
      // Keep the count for this page even when device storage is unavailable.
    }
  }

  return {
    counts: snapshot.owner === owner ? snapshot.counts : {},
    increment,
  };
}
