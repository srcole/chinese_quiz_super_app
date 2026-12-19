"use client";
import { Localized } from "@/lib/i18n";

import { useMemo, useState } from "react";
import { Attempt, Content, Mode, modeNames } from "@/lib/study";
import { itemsForMode, summarize } from "@/lib/statistics";
import TraditionalText from "./traditional-text";
import AccuracySeries from "./accuracy-series";
import PracticeSeries from "./practice-series";
import type { AudioItem } from "@/lib/use-audio";
export default function ProgressPanel({
  content,
  attempts,
  play,
  stop,
  exportHistory,
}: {
  content: Content;
  attempts: Attempt[];
  play: (items: AudioItem[]) => void;
  stop: () => void;
  exportHistory: () => void;
}) {
  const [mode, setMode] = useState<Mode>("vocabulary"),
    [direction, setDirection] = useState("en-zh"),
    [priority, setPriority] = useState("5"),
    [x, setX] = useState(2),
    [incorrectX, setIncorrectX] = useState(1),
    [view, setView] = useState<"summary" | "series">("summary"),
    [result, setResult] = useState("all"),
    [details, setDetails] = useState(false),
    [includeMultipleChoice, setIncludeMultipleChoice] = useState(false),
    [limit, setLimit] = useState(50);
  const fixed = [
    "tones",
    "characters",
    "grammar",
    "examples",
    "top-example",
  ].includes(mode);
  const dir = fixed ? "fixed" : direction;
  const items = useMemo(
    () =>
      itemsForMode(content, mode).filter(
        (i) =>
          mode === "grammar" ||
          !priority ||
          (i.priority !== null && i.priority <= Number(priority)),
      ),
    [content, mode, priority],
  );
  const stats = useMemo(
    () =>
      summarize(
        items,
        attempts,
        mode,
        dir,
        x,
        incorrectX,
        includeMultipleChoice,
      ),
    [items, attempts, mode, dir, x, incorrectX, includeMultipleChoice],
  );
  const lookup = new Map(items.map((i) => [i.id, i]));
  const rows = [...stats.rows]
    .reverse()
    .filter((a) => result === "all" || a.correct === (result === "correct"));
  const detailed = useMemo(
    () =>
      (Object.keys(modeNames) as Mode[]).flatMap((m) => {
        const all = itemsForMode(content, m);
        const directions = [
          "tones",
          "characters",
          "grammar",
          "examples",
          "top-example",
        ].includes(m)
          ? ["fixed"]
          : ["en-zh", "zh-en"];
        const priorities =
          m === "grammar"
            ? ["All"]
            : [
                ...new Set(
                  all.map((i) =>
                    i.priority === null ? "Unknown" : String(i.priority),
                  ),
                ),
              ].sort((a, b) => Number(a) - Number(b));
        return directions.flatMap((d) =>
          [...(m === "grammar" ? [] : ["All"]), ...priorities].map((p) => ({
            mode: m,
            direction: d,
            priority: p,
            ...summarize(
              all.filter(
                (i) =>
                  p === "All" ||
                  (p === "Unknown"
                    ? i.priority === null
                    : i.priority === Number(p)),
              ),
              attempts,
              m,
              d,
              x,
              incorrectX,
              includeMultipleChoice,
            ),
          })),
        );
      }),
    [content, attempts, x, incorrectX, includeMultipleChoice],
  );
  function changed() {
    stop();
    setLimit(50);
  }
  return (
    <Localized><>
      <div className="page-heading">
        <div>
          <div className="eyebrow">YOUR LEARNING, OVER TIME</div>
          <h1>
            Every answer <em>adds up.</em>
          </h1>
          <p>
            Counts use the current collection. Removed items remain in your
            exported history.
          </p>
        </div>
      </div>
      <div className="review-tabs" aria-label="Progress views">
        {(["summary", "series"] as const).map((tab) => (
          <button
            key={tab}
            aria-pressed={view === tab}
            className={view === tab ? "selected" : ""}
            onClick={() => {
              stop();
              setView(tab);
              setDetails(false);
            }}
          >
            {tab === "summary" ? "Overview" : "Time series"}
          </button>
        ))}
      </div>
      <section className="panel">
        <div className="section-line">
          <h2>
            {details
              ? "Detailed statistics"
              : view === "series"
                ? "Time series filters"
                : "Your progress"}
          </h2>
          <button
            hidden={view === "series"}
            onClick={() => {
              stop();
              setDetails(!details);
            }}
          >
            {details ? "← Filtered progress" : "All quiz statistics →"}
          </button>
        </div>
        <label className="check-field">
          <input
            type="checkbox"
            checked={includeMultipleChoice}
            onChange={(e) => {
              changed();
              setIncludeMultipleChoice(e.target.checked);
            }}
          />
          Include multiple-choice quizzes
        </label>
        <div className="field-grid">
          {!details && (
            <>
              <label className="field">
                <span>Quiz type</span>
                <select
                  aria-label="Progress quiz type"
                  value={mode}
                  onChange={(e) => {
                    changed();
                    setMode(e.target.value as Mode);
                  }}
                >
                  {Object.entries(modeNames).map(([m, n]) => (
                    <option value={m} key={m}>
                      {n}
                    </option>
                  ))}
                </select>
              </label>
              {!fixed && (
                <label className="field">
                  <span>Prompt direction</span>
                  <select
                    aria-label="Progress direction"
                    value={direction}
                    onChange={(e) => {
                      changed();
                      setDirection(e.target.value);
                    }}
                  >
                    <option value="en-zh">English → Chinese</option>
                    <option value="zh-en">Chinese → English</option>
                  </select>
                </label>
              )}
              {mode !== "grammar" && (
                <label className="field">
                  <span>Maximum priority</span>
                  <input
                    aria-label="Progress maximum priority"
                    type="number"
                    value={priority}
                    placeholder="All"
                    onChange={(e) => {
                      changed();
                      setPriority(e.target.value);
                    }}
                  />
                </label>
              )}
            </>
          )}
          <label className="field">
            <span>Correct streak target (X)</span>
            <input
              aria-label="Correct streak target"
              type="number"
              min="1"
              value={x}
              onChange={(e) => {
                changed();
                setX(Math.max(1, Math.floor(Number(e.target.value))));
              }}
            />
          </label>
          <label className="field">
            <span>Incorrect streak target (X)</span>
            <input
              aria-label="Incorrect streak target"
              type="number"
              min="1"
              value={incorrectX}
              onChange={(e) =>
                setIncorrectX(
                  Math.max(1, Math.floor(Number(e.target.value)) || 1),
                )
              }
            />
          </label>
        </div>
        <p className="helper">
          Reached target = the latest {x} answers were all correct in the same
          quiz and direction. A miss resets the streak. Incorrect streaks count
          items whose latest X answers were all incorrect, out of distinct items
          attempted. Tone totals include all valid word lengths.
        </p>
      </section>
      {view === "series" ? (
        <>
          <p className="helper">
            Each history series measures the next answer after the specified
            prior history. First attempts are excluded; consecutive-miss groups
            overlap. History is evaluated before bucketing and continues across
            bucket boundaries.
          </p>
          <PracticeSeries
            rows={stats.rows}
            wordMode={mode !== "grammar" && mode !== "characters"}
          />
          <AccuracySeries
            title="Accuracy over time"
            rows={stats.rows}
            defaultSize={500}
          />
          <AccuracySeries
            title="First-prompt accuracy over time"
            rows={stats.firstPromptRows}
            defaultSize={100}
          />
          {stats.afterHistory.map((bucket, index) => (
            <AccuracySeries
              key={bucket.minimumMisses}
              title={`Accuracy over time · ${bucket.label}`}
              rows={bucket.rows}
              defaultSize={[100, 50, 5, 5][index]}
            />
          ))}
        </>
      ) : details ? (
        <section className="panel">
          <p>
            Every quiz and direction, broken down by exact priority. “All”
            includes every priority. Grammar has no priority levels.
          </p>
          <div className="stats-table">
            <table>
              <thead>
                <tr>
                  {[
                    "Quiz",
                    "Direction",
                    "Priority",
                    "Practiced / total",
                    "Reached target / total",
                    "Unseen",
                    "Attempts",
                    "Correct",
                    "Incorrect",
                    "Accuracy",
                    "Last 100 accuracy",
                    "Incorrect streak / practiced",
                  ].map((h) => (
                    <th key={h}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {detailed.map((s) => (
                  <tr key={`${s.mode}:${s.direction}:${s.priority}`}>
                    <td>{modeNames[s.mode]}</td>
                    <td>{s.direction === "fixed" ? "—" : s.direction}</td>
                    <td>{s.priority}</td>
                    <td>
                      {s.practiced} / {s.total}
                    </td>
                    <td>
                      {s.mastered} / {s.total}
                    </td>
                    <td>{s.unseen}</td>
                    <td>{s.rows.length}</td>
                    <td>{s.correct}</td>
                    <td>{s.incorrect}</td>
                    <td>{s.rows.length ? `${s.accuracy}%` : "—"}</td>
                    <td>
                      {s.recentAccuracy === null
                        ? "—"
                        : `${s.recentAccuracy}% (${s.recentCount} attempts)`}
                    </td>
                    <td>
                      {s.missedTarget} / {s.practiced}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      ) : (
        <>
          <div className="stat-grid">
            <div className="panel">
              <span>Answers submitted</span>
              <strong>{stats.rows.length}</strong>
            </div>
            <div className="panel">
              <span>Correct answers</span>
              <strong>{stats.accuracy}%</strong>
            </div>
            <div className="panel">
              <span>Items practiced</span>
              <strong>
                {stats.practiced} <small>/ {stats.total}</small>
              </strong>
            </div>
            <div className="panel">
              <span>Reached {x}-correct streak</span>
              <strong>
                {stats.mastered} <small>/ {stats.total}</small>
              </strong>
            </div>
            <div className="panel">
              <span>Accuracy · last 100 attempts</span>
              <strong>
                {stats.recentAccuracy === null
                  ? "—"
                  : `${stats.recentAccuracy}%`}
              </strong>
              <small>Based on {stats.recentCount} attempts</small>
            </div>
            <div className="panel">
              <span>First-prompt accuracy</span>
              <strong>
                {stats.firstPromptAccuracy === null
                  ? "—"
                  : `${stats.firstPromptAccuracy}%`}
              </strong>
              <small>
                {stats.firstPromptCount
                  ? `First attempts for ${stats.firstPromptCount} items`
                  : "No first prompts yet"}
              </small>
            </div>
            <div className="panel">
              <span>Latest {incorrectX} answers incorrect</span>
              <strong>
                {stats.missedTarget} <small>/ {stats.practiced}</small>
              </strong>
              <small>Distinct items attempted</small>
            </div>
          </div>
          <section className="panel">
            <h2>Accuracy after previous answers</h2>
            <p className="helper">
              Accuracy on the next attempt, based on this item's preceding
              answers in the selected quiz and direction. First attempts are
              excluded. Incorrect groups overlap: three consecutive misses also
              qualify for the one- and two-miss groups. Uses the selected
              priority and multiple-choice filters.
            </p>
            <div className="stat-grid history-accuracy">
              {stats.afterHistory.map((bucket) => (
                <div key={bucket.label}>
                  <span>{bucket.label}</span>
                  <strong>
                    {bucket.accuracy === null ? "—" : `${bucket.accuracy}%`}
                  </strong>
                  <small>
                    {bucket.correct} correct / {bucket.total} subsequent
                    attempts
                  </small>
                </div>
              ))}
            </div>
          </section>
          <section className="panel">
            <div className="section-line">
              <h2>Practice history</h2>
              <button onClick={exportHistory}>Export all history</button>
            </div>
            <div className="inline">
              <label className="field">
                <span>Answer result</span>
                <select
                  aria-label="Answer result"
                  value={result}
                  onChange={(e) => {
                    changed();
                    setResult(e.target.value);
                  }}
                >
                  <option value="all">All answers</option>
                  <option value="correct">Correct</option>
                  <option value="incorrect">Incorrect</option>
                </select>
              </label>
              <button
                disabled={!rows.length}
                onClick={() => {
                  const seen = new Set<string>();
                  play(
                    rows
                      .filter((a) => {
                        if (seen.has(a.item_id)) return false;
                        seen.add(a.item_id);
                        return true;
                      })
                      .map((a, row) => ({
                        text: lookup.get(a.item_id)!.chinese,
                        row,
                      })),
                  );
                }}
              >
                ◖)) Listen to filtered items
              </button>
            </div>
            <p className="helper">
              {rows.length} matching answers. Playback reads each matching
              Chinese item once, most recent first.
            </p>
            <div className="history-list">
              {rows.slice(0, limit).map((a) => (
                <div key={a.id}>
                  <span className={a.correct ? "correct" : "unmatched"}>
                    {a.correct ? "✓" : "○"}
                  </span>
                  <div>
                    <strong lang="zh">
                      {mode === "characters" &&
                        lookup.get(a.item_id)?.traditional && (
                          <>
                            <TraditionalText
                              traditional={lookup.get(a.item_id)!.traditional!}
                              simplified={lookup.get(a.item_id)!.chinese}
                            />{" "}
                            →{" "}
                          </>
                        )}
                      {lookup.get(a.item_id)?.chinese}
                    </strong>
                    <small>
                      {lookup.get(a.item_id)?.english} · Priority{" "}
                      {lookup.get(a.item_id)?.priority ?? "—"}
                    </small>
                    <small>
                      Your answer: {a.answer || "(blank)"}
                      {a.overridden ? " · accepted by you" : ""}
                      {a.multiple_choice ? " · multiple choice" : ""}
                    </small>
                  </div>
                  <button
                    aria-label={`Listen to ${lookup.get(a.item_id)?.chinese}`}
                    onClick={() =>
                      play([{ text: lookup.get(a.item_id)!.chinese, row: 0 }])
                    }
                  >
                    ◖))
                  </button>
                  <time>{new Date(a.created_at).toLocaleDateString()}</time>
                </div>
              ))}
            </div>
            {!rows.length && (
              <p className="empty">No answers match these filters.</p>
            )}
            {rows.length > limit && (
              <button onClick={() => setLimit(limit + 50)}>
                Show next 50 answers
              </button>
            )}
          </section>
        </>
      )}
    </></Localized>
  );
}
