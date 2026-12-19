"use client";
import { useMemo, useState } from "react";
import type { Attempt, Word } from "@/lib/study";

export function ExampleWord({
  word,
  character,
  vocabulary,
}: {
  word: string;
  character: string;
  vocabulary: Word[];
}) {
  const translation = vocabulary.find((item) => item.chinese === word)?.english;
  const pieces = word.split(character);
  return (
    <div className="example-word-output">
      <p lang="zh-Hans" className="example-word-glyphs">
        {pieces.map((piece, index) => (
          <span key={index}>
            {piece}
            {index < pieces.length - 1 && <mark>{character}</mark>}
          </span>
        ))}
      </p>
      {translation && <p className="meaning">{translation}</p>}
    </div>
  );
}

export default function ExampleResponses({
  attempts,
  characters,
  words,
}: {
  attempts: Attempt[];
  characters: Word[];
  words: Word[];
}) {
  const [person, setPerson] = useState("all");
  const rows = useMemo(() => {
    const characterMap = new Map(
      characters.map((item) => [`char:${item.idx}`, item]),
    );
    return attempts
      .filter((attempt) => attempt.mode === "examples")
      .map((attempt) => {
        const separator = attempt.answer.indexOf(" | ");
        const name =
          separator < 0
            ? "Unknown"
            : attempt.answer.slice(0, separator).trim() || "Anonymous";
        const example =
          separator < 0
            ? attempt.answer
            : attempt.answer.slice(separator + 3).trim();
        return {
          attempt,
          name,
          example,
          character: characterMap.get(attempt.item_id),
        };
      })
      .filter((row) => row.example && row.character)
      .sort((a, b) => b.attempt.created_at.localeCompare(a.attempt.created_at));
  }, [attempts, characters]);
  const people = [...new Set(rows.map((row) => row.name))].sort((a, b) =>
    a.localeCompare(b),
  );
  const visible =
    person === "all" ? rows : rows.filter((row) => row.name === person);

  return (
    <>
      <div className="page-heading">
        <div>
          <div className="eyebrow">COLLECTED RESPONSES</div>
          <h1>
            Character <em>examples.</em>
          </h1>
          <p>Browse the words people used for each character.</p>
        </div>
      </div>
      <section className="panel example-responses">
        <div className="section-line">
          <div>
            <h2>{visible.length} responses</h2>
            <p>Newest first</p>
          </div>
          <label className="field">
            <span>Person</span>
            <select
              value={person}
              onChange={(event) => setPerson(event.target.value)}
            >
              <option value="all">Everyone</option>
              {people.map((name) => (
                <option key={name} value={name}>
                  {name}
                </option>
              ))}
            </select>
          </label>
        </div>
        {visible.length ? (
          <ol className="example-response-list">
            {visible.map(({ attempt, name, example, character }) => (
              <li key={attempt.id}>
                <div className="example-response-meta">
                  <strong>{name}</strong>
                  <span lang="zh-Hans">{character!.simp}</span>
                  <time dateTime={attempt.created_at}>
                    {new Date(attempt.created_at).toLocaleString()}
                  </time>
                </div>
                <ExampleWord
                  word={example}
                  character={character!.simp}
                  vocabulary={words}
                />
              </li>
            ))}
          </ol>
        ) : (
          <p className="empty">
            No character examples have been submitted yet.
          </p>
        )}
      </section>
    </>
  );
}
