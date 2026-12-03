import type { Attempt } from "./study";

export type PromptHistory = Record<string, number>;

export function recentPromptIds(
  prompts: PromptHistory,
  attempts: Attempt[],
  days: number,
  now = Date.now(),
) {
  const ids = new Set<string>();
  if (days <= 0) return ids;
  const cutoff = now - days * 24 * 60 * 60 * 1000;
  for (const [id, time] of Object.entries(prompts))
    if (time > cutoff) ids.add(id);
  for (const attempt of attempts)
    if (Date.parse(attempt.created_at) > cutoff) ids.add(attempt.item_id);
  return ids;
}
