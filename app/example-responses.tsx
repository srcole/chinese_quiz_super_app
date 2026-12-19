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
  const [selectedCharacter, setSelectedCharacter] = useState("");
  const rows = useMemo(() => {
    const characterMap = new Map(
      characters.map((item) => [`char:${item.idx}`, item]),
    );
    return attempts
      .filter(
        (attempt) =>
          attempt.mode === "examples" || attempt.mode === "top-example",
      )
      .map((attempt) => {
        const separator = attempt.answer.indexOf(" | ");
        const name =
          separator < 0
            ? "Unknown"
            : attempt.answer.slice(0, separator).trim() || "Anonymous";
        const savedOutput =
          separator < 0
            ? attempt.answer
            : attempt.answer.slice(separator + 3).trim();
        const example =
          attempt.mode === "top-example"
            ? savedOutput.replace(/^\d+ guesses? \| /, "").split(" / ")[0]
            : savedOutput;
        return {
          attempt,
          name,
          example,
          character: characterMap.get(attempt.item_id),
        };
      })
      .filter((row) => row.example && row.character)
      .sort((a, b) => a.attempt.created_at.localeCompare(b.attempt.created_at));
  }, [attempts, characters]);
  const characterOptions = [
    ...new Set(rows.map((row) => row.character!.simp)),
  ].sort();
  const visible = (() => {
    if (!selectedCharacter) return [];
    const firstByPerson = new Map<string, (typeof rows)[number]>();
    for (const row of rows) {
      if (
        row.character?.simp === selectedCharacter &&
        !firstByPerson.has(row.name)
      )
        firstByPerson.set(row.name, row);
    }
    return [...firstByPerson.values()].sort((a, b) =>
      a.name.localeCompare(b.name),
    );
  })();

  return (
    <>
      <div className="page-heading">
        <div>
          <div className="eyebrow">COLLECTED RESPONSES</div>
          <h1>
            Character <em>examples.</em>
          </h1>
          <p>Choose a character to compare each person’s first response.</p>
        </div>
      </div>
      <section className="panel example-responses">
        <div className="section-line">
          <div>
            <h2>{visible.length} people</h2>
            <p>First submitted response for the selected character</p>
          </div>
          <label className="field">
            <span>Character</span>
            <select
              value={selectedCharacter}
              onChange={(event) => setSelectedCharacter(event.target.value)}
            >
              <option value="">Choose a character</option>
              {characterOptions.map((character) => (
                <option key={character} value={character}>
                  {character}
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
            {selectedCharacter
              ? "No one has submitted an example for this character yet."
              : "Choose a character to see each person’s first response."}
          </p>
        )}
      </section>
    </>
  );
}
