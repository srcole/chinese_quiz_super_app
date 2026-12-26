"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import type { Attempt, Word } from "@/lib/study";
import { modeNames } from "@/lib/study";
import {
  characterCatalog,
  characterReading,
  characterComplete,
  cleanExample,
  gameResponses,
  matchedTargets,
  playerKey,
  playerResponses,
  associationPromptWord,
  type CharacterGameMode,
  type GameAnswer,
} from "@/lib/character-games";
import { Localized, useLanguage } from "@/lib/i18n";
import { useAudio } from "@/lib/use-audio";
import { usePreference } from "@/lib/use-preference";
import { ExampleWord } from "./example-responses";

type Props = {
  mode: CharacterGameMode;
  attempts: Attempt[];
  legacyCharacters: Word[];
  words: Word[];
  ready: boolean;
  save: (attempt: Attempt) => boolean;
  clearPlayer: (player: string, mode: CharacterGameMode | "both") => boolean;
};
type AssociationFeedback = {
  character: string;
  word: string;
  otherExamples: { id: string; player: string; word: string }[];
};
export default function CharacterGames({
  mode,
  attempts,
  legacyCharacters,
  words,
  ready,
  save,
  clearPlayer,
}: Props) {
  const { t } = useLanguage();
  const audio = useAudio();
  const [player, setPlayer] = useState("");
  const [targetCount, setTargetCount] = useState(1);
  const [maxGuesses, setMaxGuesses] = useState(10);
  const [promptOrder, setPromptOrder] = useState<"database" | "random">(
    "database",
  );
  const [active, setActive] = useState<string | null>(null);
  const [sessionSkipped, setSessionSkipped] = useState<Set<string>>(
    () => new Set(),
  );
  const [answer, setAnswer] = useState("");
  const [error, setError] = useState("");
  const [lastResult, setLastResult] = useState("");
  const [associationFeedback, setAssociationFeedback] =
    useState<AssociationFeedback | null>(null);
  const [showCharacterInfo, setShowCharacterInfo] = useState(false);
  const [showAssociationPrompt, setShowAssociationPrompt] = usePreference(
    "zili-association-prompt-word",
    true,
  );
  const input = useRef<HTMLInputElement>(null);
  const feedbackRef = useRef<HTMLElement>(null);
  const responses = useMemo(
    () => playerResponses(attempts, player, mode, legacyCharacters),
    [attempts, player, mode, legacyCharacters],
  );
  const orderedCharacters = useMemo(() => {
    if (promptOrder === "database") return characterCatalog;
    const seed = `${playerKey(player)}:${mode}`;
    const hash = (value: string) => {
      let result = 2166136261;
      for (const char of value) {
        result ^= char.codePointAt(0) || 0;
        result = Math.imul(result, 16777619);
      }
      return result >>> 0;
    };
    return [...characterCatalog].sort(
      (a, b) => hash(`${seed}:${a.simp}`) - hash(`${seed}:${b.simp}`),
    );
  }, [player, mode, promptOrder]);
  const remaining = orderedCharacters.filter(
    (entry) => !characterComplete(entry, responses, mode, targetCount),
  );
  const entry = characterCatalog.find((row) => row.simp === active);
  const promptWord = useMemo(
    () =>
      mode === "examples" && entry && showAssociationPrompt
        ? associationPromptWord(entry, words)
        : null,
    [mode, entry, showAssociationPrompt, words],
  );
  const promptReading =
    promptWord && entry ? characterReading(promptWord, entry.simp) : null;
  const entryResponses = responses.filter((row) => row.character === active);
  const guesses = entryResponses.flatMap((row) => row.guesses);
  const found = entry ? matchedTargets(entry, guesses, targetCount) : [];
  const savedMaxGuesses = entryResponses.at(-1)?.maxGuesses ?? maxGuesses;
  const surrendered = entryResponses.some((row) => row.surrendered);
  const complete = entry
    ? characterComplete(entry, responses, mode, targetCount)
    : false;
  const players = [
    ...new Set(
      gameResponses(attempts, legacyCharacters).map((row) => row.player),
    ),
  ].sort();
  const vocabulary = useMemo(
    () => [...characterCatalog.flatMap((row) => row.top5), ...words],
    [words],
  );
  const otherExamples = entry
    ? gameResponses(attempts, legacyCharacters)
        .filter(
          (row) =>
            row.attempt.mode === "examples" &&
            row.character === entry.simp &&
            playerKey(row.player) !== playerKey(player),
        )
        .flatMap((row) =>
          row.guesses.map((guess, index) => ({
            id: `${row.attempt.id}:${index}`,
            player: row.player,
            word: cleanExample(guess.word, entry.simp),
          })),
        )
    : [];
  function goNext() {
    audio.stop();
    setActive(
      remaining.find((row) => !sessionSkipped.has(row.simp))?.simp || null,
    );
    setAnswer("");
    setLastResult("");
    setError("");
    setShowCharacterInfo(false);
    setTimeout(() => input.current?.focus(), 0);
  }
  function skipCharacter() {
    if (!entry || complete) return;
    audio.stop();
    const nextSkipped = new Set(sessionSkipped);
    nextSkipped.add(entry.simp);
    setSessionSkipped(nextSkipped);
    setActive(
      remaining.find(
        (row) => row.simp !== entry.simp && !nextSkipped.has(row.simp),
      )?.simp || null,
    );
    setAnswer("");
    setAssociationFeedback(null);
    setLastResult("");
    setError("");
    setShowCharacterInfo(false);
    setTimeout(() => input.current?.focus(), 0);
  }
  function reset() {
    if (!player.trim()) return;
    if (
      !window.confirm(
        t('Clear all {game} answers for "{player}"? This cannot be undone.', {
          game: t(modeNames[mode]),
          player: player.trim(),
        }),
      )
    )
      return;
    if (!clearPlayer(player, mode)) {
      setError("Could not save. Please free up device storage and retry.");
      return;
    }
    audio.stop();
    setActive(null);
    setAnswer("");
    setAssociationFeedback(null);
    setLastResult("");
    setError("");
  }
  function submit(event: React.FormEvent) {
    event.preventDefault();
    if (!entry || complete) return;
    const raw = answer.trim();
    const word = cleanExample(raw, entry.simp);
    if (
      !word.includes(entry.simp) ||
      Array.from(word).length < 2 ||
      !/^\p{Script=Han}+$/u.test(word)
    ) {
      setError("Enter a Chinese word containing the displayed character.");
      return;
    }
    if (promptWord && word === promptWord.chinese) {
      setError("Give a different word from the prompt word.");
      return;
    }
    if (promptWord && promptReading) {
      const knownReadings = vocabulary
        .filter((candidate) => candidate.chinese === word)
        .map((candidate) => characterReading(candidate, entry.simp))
        .filter(Boolean);
      if (knownReadings.length && !knownReadings.includes(promptReading)) {
        setError("Use a word where the character has the same pronunciation.");
        return;
      }
    }
    const now = new Date().toISOString();
    const previous = entryResponses.at(-1);
    const nextGuesses = [...(previous?.guesses || []), { word: raw, at: now }];
    const allGuesses = [
      ...entryResponses.slice(0, -1).flatMap((row) => row.guesses),
      ...nextGuesses,
    ];
    const foundAll =
      mode === "examples" ||
      matchedTargets(entry, allGuesses, targetCount).length === targetCount;
    const forcedGiveUp =
      mode === "top-example" &&
      !foundAll &&
      nextGuesses.length >= savedMaxGuesses;
    const done = foundAll || forcedGiveUp;
    const payload: GameAnswer = {
      kind: "character-game",
      version: 2,
      player: player.trim(),
      character: entry.simp,
      targetCount: mode === "examples" ? 1 : targetCount,
      guesses: nextGuesses,
      completed: done,
      surrendered: forcedGiveUp,
      maxGuesses: mode === "top-example" ? savedMaxGuesses : undefined,
    };
    const attempt: Attempt = {
      id: previous?.attempt.id || crypto.randomUUID(),
      item_id: `char:${entry.idx}`,
      mode,
      direction: "fixed",
      answer: JSON.stringify(payload),
      correct: done,
      overridden: false,
      multiple_choice: false,
      created_at: previous?.attempt.created_at || now,
      updated_at: now,
    };
    if (!save(attempt)) {
      setError("Could not save. Please free up device storage and retry.");
      return;
    }
    if (mode === "examples") {
      setAssociationFeedback({
        character: entry.simp,
        word,
        otherExamples,
      });
      setActive(
        remaining.find(
          (row) => row.simp !== entry.simp && !sessionSkipped.has(row.simp),
        )?.simp || null,
      );
      setAnswer("");
      setError("");
      setLastResult("");
      setShowCharacterInfo(false);
      setTimeout(() => {
        input.current?.focus({ preventScroll: true });
        feedbackRef.current?.scrollIntoView({
          block: "start",
        });
      }, 0);
      return;
    }
    setLastResult(
      forcedGiveUp
        ? "Guess limit reached. The remaining answers are shown below."
        : found.some((row) => row.chinese === word)
          ? "You already found this word. This guess still counts."
          : entry.top5.slice(0, targetCount).some((row) => row.chinese === word)
            ? "You found one of the target words!"
            : "That is not one of the target words. Keep guessing.",
    );
    setAnswer("");
    setError("");
    if (mode === "top-example" && done)
      audio.play(
        entry.top5.slice(0, targetCount).map((word, row) => ({
          text: word.chinese,
          row,
        })),
      );
  }
  function giveUp() {
    if (!entry || mode !== "top-example" || complete) return;
    const now = new Date().toISOString();
    const previous = entryResponses.at(-1);
    const payload: GameAnswer = {
      kind: "character-game",
      version: 2,
      player: player.trim(),
      character: entry.simp,
      targetCount,
      guesses: previous?.guesses || [],
      completed: true,
      surrendered: true,
      maxGuesses: savedMaxGuesses,
    };
    const attempt: Attempt = {
      id: previous?.attempt.id || crypto.randomUUID(),
      item_id: `char:${entry.idx}`,
      mode,
      direction: "fixed",
      answer: JSON.stringify(payload),
      correct: false,
      overridden: false,
      multiple_choice: false,
      created_at: previous?.attempt.created_at || now,
      updated_at: now,
    };
    if (!save(attempt)) {
      setError("Could not save. Please free up device storage and retry.");
      return;
    }
    setError("");
    setLastResult("You gave up. The remaining answers are shown below.");
    audio.play(
      entry.top5.slice(0, targetCount).map((word, row) => ({
        text: word.chinese,
        row,
      })),
    );
  }
  useEffect(() => {
    if (mode !== "top-example" || !entry || !complete) return;
    const advance = (event: KeyboardEvent) => {
      if (
        event.key !== "Enter" ||
        event.isComposing ||
        event.keyCode === 229 ||
        event.repeat
      )
        return;
      const target = event.target as HTMLElement;
      if (
        target.closest("button,input,select,textarea,summary,a") ||
        target.isContentEditable
      )
        return;
      event.preventDefault();
      goNext();
    };
    window.addEventListener("keydown", advance);
    return () => window.removeEventListener("keydown", advance);
  });
  return (
    <Localized>
      {mode === "examples" && associationFeedback && (
        <section
          ref={feedbackRef}
          className="association-feedback"
          aria-live="polite"
        >
          <p role="status">Example saved. There is no single correct answer.</p>
          <ExampleWord
            word={associationFeedback.word}
            character={associationFeedback.character}
            vocabulary={vocabulary}
          />
          {associationFeedback.otherExamples.length ? (
            <details className="other-player-examples">
              <summary>
                {t("Other players entered")} (
                {associationFeedback.otherExamples.length})
              </summary>
              <ol className="example-response-list">
                {associationFeedback.otherExamples.map((row) => (
                  <li key={row.id}>
                    <strong translate="no">{row.player}</strong>
                    <ExampleWord
                      word={row.word}
                      character={associationFeedback.character}
                      vocabulary={vocabulary}
                    />
                  </li>
                ))}
              </ol>
            </details>
          ) : (
            <p className="helper">No other responses for this character yet.</p>
          )}
        </section>
      )}
      {!entry ? (
        <section className="panel character-game-setup">
          <h2>{modeNames[mode]}</h2>
          <p>
            {mode === "examples"
              ? showAssociationPrompt
                ? "Imagine saying a prompt word aloud. Give a different word with the same character and pronunciation to show which character you mean. There is no correct-answer list."
                : "Give a word you would use to explain which character you mean. For example: 看见的见 or 生日的生. There is no correct-answer list."
              : "Guess the ranked word examples for each character. Your score is the number of guesses, including repeated guesses. Fewer is better."}
          </p>
          <form
            onSubmit={(event) => {
              event.preventDefault();
              if (player.trim() && ready) {
                setSessionSkipped(new Set());
                setAssociationFeedback(null);
                setActive(remaining[0]?.simp || null);
              }
            }}
          >
            <div className="field-grid">
              <label className="field">
                <span>Player name</span>
                <input
                  required
                  maxLength={80}
                  value={player}
                  onChange={(event) => {
                    setPlayer(event.target.value);
                    setError("");
                  }}
                  list="character-game-players"
                  autoComplete="off"
                  placeholder="Who is playing?"
                />
              </label>
              <datalist id="character-game-players">
                {players.map((name) => (
                  <option key={name} value={name} />
                ))}
              </datalist>
              {mode === "top-example" && (
                <>
                  <label className="field">
                    <span>Words to find</span>
                    <select
                      value={targetCount}
                      onChange={(event) =>
                        setTargetCount(Number(event.target.value))
                      }
                    >
                      {[1, 2, 3, 4, 5].map((count) => (
                        <option key={count} value={count}>
                          {t("Top {count}", { count })}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label className="field">
                    <span>Guesses before forced give-up</span>
                    <input
                      type="number"
                      min={1}
                      max={100}
                      value={maxGuesses}
                      onChange={(event) => {
                        const value = Number(event.target.value);
                        if (value >= 1 && value <= 100) setMaxGuesses(value);
                      }}
                    />
                  </label>
                </>
              )}
              <label className="field">
                <span>Character order</span>
                <select
                  value={promptOrder}
                  onChange={(event) =>
                    setPromptOrder(event.target.value as "database" | "random")
                  }
                >
                  <option value="database">Database order</option>
                  <option value="random">Random order</option>
                </select>
              </label>
            </div>
            {mode === "examples" && (
              <label className="check-field">
                <input
                  type="checkbox"
                  checked={showAssociationPrompt}
                  onChange={(event) =>
                    setShowAssociationPrompt(event.target.checked)
                  }
                />
                Show a mid-frequency prompt word
              </label>
            )}
            <p>
              {t(
                "{count} characters in a fixed order. Answered characters are skipped for this player.",
                { count: characterCatalog.length },
              )}
            </p>
            {player.trim() && (
              <p role="status">
                {t("{done} completed · {remaining} remaining", {
                  done: characterCatalog.length - remaining.length,
                  remaining: remaining.length,
                })}
              </p>
            )}
            {player.trim() && !remaining.length && (
              <p>All characters are complete for this player.</p>
            )}
            <div className="inline">
              <button
                className="primary"
                disabled={!ready || !player.trim() || !remaining.length}
              >
                Start / Resume →
              </button>
              <button
                type="button"
                className="quiet"
                disabled={!ready || !responses.length}
                onClick={reset}
              >
                Clear this player’s answers
              </button>
            </div>
          </form>
          {error && <p role="alert">{error}</p>}
        </section>
      ) : (
        <section className="panel character-game-play">
          <div className="section-line">
            <button
              className="quiet"
              onClick={() => {
                setActive(null);
                setAssociationFeedback(null);
                setLastResult("");
                setError("");
              }}
            >
              ← Player setup
            </button>
            <span translate="no">{player.trim()}</span>
          </div>
          <p className="helper">
            {t("Character {position} of {total}", {
              position: orderedCharacters.indexOf(entry) + 1,
              total: characterCatalog.length,
            })}
          </p>
          <h1
            className={`character-game-prompt${promptWord ? " with-prompt-word" : ""}`}
            lang="zh-Hans"
            translate="no"
          >
            {entry.simp}
          </h1>
          {promptWord && (
            <p
              className="character-game-prompt-word"
              lang="zh-Hans"
              translate="no"
            >
              {promptWord.chinese}
            </p>
          )}
          <button
            type="button"
            className="quiet character-info-toggle"
            onClick={() => setShowCharacterInfo((value) => !value)}
          >
            {showCharacterInfo
              ? "Hide character pinyin and English"
              : "Show character pinyin and English"}
          </button>
          {showCharacterInfo && (
            <div className="character-prompt-info" aria-live="polite">
              <span translate="no">{entry.pinyin}</span>
              {promptReading && (
                <span>
                  {t("In the prompt word: {reading}", {
                    reading: promptReading,
                  })}
                </span>
              )}
              <span translate="no">{entry.english}</span>
            </div>
          )}
          <p>
            {mode === "examples"
              ? promptWord
                ? "What different word uses this character with the same pronunciation?"
                : "What word would you use to explain this character?"
              : t("Find the top {count} word examples.", {
                  count: targetCount,
                })}
          </p>
          {mode === "top-example" && (
            <>
              <p className="game-score" aria-live="polite">
                {t(
                  "{count} guesses · {found} of {target} words found · limit {limit}",
                  {
                    count: guesses.length,
                    found: found.length,
                    target: targetCount,
                    limit: savedMaxGuesses,
                  },
                )}
              </p>
              <ol className="game-targets">
                {entry.top5.slice(0, targetCount).map((target, index) => (
                  <li key={target.chinese}>
                    <span>{index + 1}.</span>{" "}
                    {found.some((row) => row.chinese === target.chinese) ||
                    surrendered ? (
                      <span translate="no">
                        <strong lang="zh-Hans">{target.chinese}</strong> ·{" "}
                        {target.pinyin} · {target.english}
                      </span>
                    ) : (
                      <span>Not found yet</span>
                    )}
                  </li>
                ))}
              </ol>
            </>
          )}
          {!complete && (
            <form onSubmit={submit}>
              <label className="field">
                <span>
                  {mode === "examples" ? "Your example word" : "Your guess"}
                </span>
                <input
                  ref={input}
                  autoFocus
                  required
                  autoComplete="off"
                  autoCapitalize="off"
                  spellCheck={false}
                  maxLength={100}
                  value={answer}
                  onChange={(event) => setAnswer(event.target.value)}
                  onKeyDown={(event) => {
                    if (event.key !== "Enter") return;
                    event.preventDefault();
                    if (
                      event.nativeEvent.isComposing ||
                      event.keyCode === 229 ||
                      event.repeat
                    )
                      return;
                    if (ready && answer.trim())
                      event.currentTarget.form?.requestSubmit();
                  }}
                />
              </label>
              <button
                type="submit"
                className="primary"
                disabled={!ready || !answer.trim()}
              >
                {mode === "examples" ? "Save example →" : "Submit guess →"}
              </button>
              {mode === "top-example" && (
                <button type="button" className="quiet" onClick={giveUp}>
                  Give up and show answers
                </button>
              )}
              <button type="button" className="quiet" onClick={skipCharacter}>
                Skip character →
              </button>
            </form>
          )}
          {error && <p role="alert">{error}</p>}
          {mode === "top-example" && audio.error && (
            <p role="alert">{audio.error}</p>
          )}
          {lastResult && <p role="status">{lastResult}</p>}
          {mode === "top-example" && guesses.length > 0 && (
            <div className="game-guess-history">
              <h3>Your guesses</h3>
              <ol>
                {guesses.map((guess, index) => (
                  <li key={`${guess.at}:${index}`} translate="no">
                    {guess.word}
                  </li>
                ))}
              </ol>
            </div>
          )}
          {complete && (
            <div className="start-bar">
              <strong>
                {mode === "top-example"
                  ? surrendered
                    ? t("Gave up after {count} guesses", {
                        count: guesses.length,
                      })
                    : t("Score: {count} guesses", { count: guesses.length })
                  : t("Example saved")}
              </strong>
              {mode === "top-example" && (
                <button
                  type="button"
                  className="quiet"
                  onClick={() =>
                    audio.play(
                      entry.top5.slice(0, targetCount).map((word, row) => ({
                        text: word.chinese,
                        row,
                      })),
                    )
                  }
                >
                  ◖)) Replay top words
                </button>
              )}
              <button className="primary" onClick={goNext}>
                {remaining.length ? "Next character →" : "Finish →"}
              </button>
            </div>
          )}
        </section>
      )}
    </Localized>
  );
}
