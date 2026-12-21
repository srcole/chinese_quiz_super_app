"use client";
import { useMemo, useState } from "react";
import type { Attempt, Word } from "@/lib/study";
import { modeNames } from "@/lib/study";
import {
  characterCatalog,
  gameResponses,
  guessFrequencies,
  responseGuesses,
  playerKey,
  type CharacterGameMode,
} from "@/lib/character-games";
import { Localized, useLanguage } from "@/lib/i18n";

export function ExampleWord({
  word,
  character,
  vocabulary,
}: {
  word: string;
  character: string;
  vocabulary: Word[];
}) {
  const entry = vocabulary.find((item) => item.chinese === word);
  const pieces = character ? word.split(character) : [word];
  return (
    <div className="example-word-output" translate="no">
      <p lang="zh-Hans" className="example-word-glyphs">
        {pieces.map((piece, index) => (
          <span key={index}>
            {piece}
            {index < pieces.length - 1 && <mark>{character}</mark>}
          </span>
        ))}
      </p>
      {entry?.pinyin && <p className="pinyin">{entry.pinyin}</p>}
      {entry?.english && <p className="meaning">{entry.english}</p>}
    </div>
  );
}
export default function ExampleResponses({
  attempts,
  characters,
  words,
  clearPlayer,
  renamePlayer,
  ready,
}: {
  attempts: Attempt[];
  characters: Word[];
  words: Word[];
  ready: boolean;
  clearPlayer: (player: string, mode: CharacterGameMode | "both") => boolean;
  renamePlayer: (player: string, nextName: string) => boolean;
}) {
  const { t, language } = useLanguage();
  const [selectedCharacter, setSelectedCharacter] = useState(
    characterCatalog[0].simp,
  );
  const [game, setGame] = useState<CharacterGameMode | "both">("both");
  const [view, setView] = useState("first");
  const [clearName, setClearName] = useState("");
  const [clearMode, setClearMode] = useState<CharacterGameMode | "both">(
    "both",
  );
  const [renameFrom, setRenameFrom] = useState("");
  const [renameTo, setRenameTo] = useState("");
  const [renameMessage, setRenameMessage] = useState("");
  const [message, setMessage] = useState("");
  const responses = useMemo(
    () => gameResponses(attempts, characters),
    [attempts, characters],
  );
  const characterOptions = [
    ...new Set([
      ...characterCatalog.map((row) => row.simp),
      ...responses.map((row) => row.character),
    ]),
  ];
  const rows = responseGuesses(
    responses,
    selectedCharacter,
    game,
    view === "first",
  );
  const frequencies = guessFrequencies(rows, selectedCharacter);
  const people = new Set(rows.map((row) => playerKey(row.player))).size;
  const players = [
    ...new Map(
      responses.map((row) => [playerKey(row.player), row.player]),
    ).values(),
  ].sort();
  const entry = characterCatalog.find((row) => row.simp === selectedCharacter);
  const vocabulary = useMemo(
    () => [...characterCatalog.flatMap((row) => row.top5), ...words],
    [words],
  );
  function clear() {
    if (!clearName) return;
    const label =
      clearMode === "both"
        ? t("both character games")
        : t(modeNames[clearMode]);
    if (
      !window.confirm(
        t('Clear all {game} answers for "{player}"? This cannot be undone.', {
          game: label,
          player: clearName,
        }),
      )
    )
      return;
    if (clearPlayer(clearName, clearMode)) {
      setMessage("Player answers cleared.");
      setClearName("");
    } else
      setMessage("Could not save. Please free up device storage and retry.");
  }
  function rename() {
    const nextName = renameTo.normalize("NFKC").trim().replace(/\s+/g, " ");
    if (!renameFrom || !nextName) return;
    if (renamePlayer(renameFrom, nextName)) {
      setRenameMessage(
        t('Renamed "{from}" to "{to}".', {
          from: renameFrom,
          to: nextName,
        }),
      );
      setRenameFrom("");
      setRenameTo("");
    } else {
      setRenameMessage(
        "Could not save. Please free up device storage and retry.",
      );
    }
  }
  return (
    <Localized>
      <div className="page-heading">
        <div>
          <div className="eyebrow">RESPONSE ANALYSIS</div>
          <h1>Character responses</h1>
          <p>
            Compare people’s first guesses or every guess, and see the most
            popular words.
          </p>
        </div>
      </div>
      <section className="panel example-responses">
        <div className="field-grid">
          <label className="field">
            <span>Character</span>
            <select
              aria-label="Character"
              value={selectedCharacter}
              onChange={(event) => setSelectedCharacter(event.target.value)}
            >
              {characterOptions.map((char) => (
                <option key={char} value={char}>
                  {char}
                </option>
              ))}
            </select>
          </label>
          <label className="field">
            <span>Game</span>
            <select
              aria-label="Game"
              value={game}
              onChange={(event) => setGame(event.target.value as typeof game)}
            >
              <option value="both">Both games</option>
              <option value="examples">Hanzi to word association</option>
              <option value="top-example">Hanzi's top words</option>
            </select>
          </label>
          <label className="field">
            <span>Show</span>
            <select
              aria-label="Show"
              value={view}
              onChange={(event) => setView(event.target.value)}
            >
              <option value="first">First guess per player</option>
              <option value="all">All guesses</option>
            </select>
          </label>
        </div>
        <p>
          {t("{people} players · {count} guesses", {
            people,
            count: rows.length,
          })}
        </p>
        <p className="helper">
          {view === "first"
            ? "Each player’s earliest guess across the selected games."
            : "Every saved guess, including repeated guesses and unfinished games."}
        </p>
        <h2>Most guessed words</h2>
        {frequencies.length ? (
          <div className="table-scroll">
            <table className="guess-frequency-table">
              <thead>
                <tr>
                  <th>Word</th>
                  <th>Guesses</th>
                  <th>Players</th>
                  <th>Share</th>
                </tr>
              </thead>
              <tbody>
                {frequencies.map((row) => (
                  <tr key={row.word}>
                    <td translate="no">
                      <strong lang="zh-Hans">{row.word}</strong>
                    </td>
                    <td>{row.count}</td>
                    <td>{row.players.size}</td>
                    <td>
                      <meter
                        min={0}
                        max={rows.length}
                        value={row.count}
                        aria-label={t("{word}: {count} guesses", {
                          word: row.word,
                          count: row.count,
                        })}
                      />{" "}
                      {Math.round((row.count / rows.length) * 100)}%
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="empty">No guesses for this character and game yet.</p>
        )}
        <h2>Player responses</h2>
        <ol className="example-response-list">
          {rows.map((row) => (
            <li key={row.id}>
              <div className="example-response-meta">
                <strong translate="no">{row.player}</strong>
                <span>{modeNames[row.mode as CharacterGameMode]}</span>
                <time dateTime={row.at}>
                  {new Date(row.at).toLocaleString(
                    language === "zh" ? "zh-CN" : "en-US",
                  )}
                </time>
              </div>
              <ExampleWord
                word={row.word}
                character={selectedCharacter}
                vocabulary={vocabulary}
              />
            </li>
          ))}
        </ol>
        {entry && (
          <details className="ranked-catalog">
            <summary>Ranked examples: pinyin and English</summary>
            <p>
              These rankings are editorial estimates of familiar everyday
              usages.
            </p>
            <ol>
              {entry.top5.map((word) => (
                <li key={word.chinese} translate="no">
                  <strong lang="zh-Hans">{word.chinese}</strong>
                  <span>{word.pinyin}</span>
                  <span>{word.english}</span>
                </li>
              ))}
            </ol>
          </details>
        )}
      </section>
      <section className="panel">
        <h2>Rename a player</h2>
        <p>
          Update this name across all saved answers in both character games.
        </p>
        <div className="field-grid">
          <label className="field">
            <span>Current player name</span>
            <select
              aria-label="Current player name"
              value={renameFrom}
              onChange={(event) => setRenameFrom(event.target.value)}
            >
              <option value="">Choose a player</option>
              {players.map((player) => (
                <option key={player} value={player} translate="no">
                  {player}
                </option>
              ))}
            </select>
          </label>
          <label className="field">
            <span>New player name</span>
            <input
              aria-label="New player name"
              maxLength={80}
              value={renameTo}
              onChange={(event) => setRenameTo(event.target.value)}
            />
          </label>
        </div>
        <button
          className="primary"
          disabled={!ready || !renameFrom || !renameTo.trim()}
          onClick={rename}
        >
          Rename player
        </button>
        {renameMessage && <p role="status">{renameMessage}</p>}
      </section>
      <section className="panel">
        <h2>Clear a player’s answers</h2>
        <p>
          This clears the selected games across all characters for that player.
        </p>
        <div className="field-grid">
          <label className="field">
            <span>Player to clear</span>
            <select
              aria-label="Player to clear"
              value={clearName}
              onChange={(event) => setClearName(event.target.value)}
            >
              <option value="">Choose a player</option>
              {players.map((player) => (
                <option key={player} value={player} translate="no">
                  {player}
                </option>
              ))}
            </select>
          </label>
          <label className="field">
            <span>Games to clear</span>
            <select
              aria-label="Games to clear"
              value={clearMode}
              onChange={(event) =>
                setClearMode(event.target.value as typeof clearMode)
              }
            >
              <option value="both">Both games</option>
              <option value="examples">Hanzi to word association</option>
              <option value="top-example">Hanzi's top words</option>
            </select>
          </label>
        </div>
        <button
          className="danger-button"
          disabled={!ready || !clearName}
          onClick={clear}
        >
          Clear player answers
        </button>
        {message && <p role="status">{message}</p>}
      </section>
    </Localized>
  );
}
