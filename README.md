# 字里 · Chinese study

A personal Chinese study room for Chrome on a MacBook and Google Pixel. Six quiz modes, four review modes, Mandarin browser speech, configurable filters, and progress by quiz type and prompt direction.

## Run locally

Requires Node.js 22 or newer.

```sh
npm install
npm run dev
```

Open http://localhost:3000. The app works immediately with bundled study content and browser-local progress. Supabase is optional for local use, required for cross-device progress and cloud content updates.

```sh
npm test
npm run typecheck
npm run build
npm run test:e2e
```

The browser suite uses installed Google Chrome and checks desktop and Pixel-sized layouts. Audio queue behavior is tested with simulated speech; verify voice availability and pronunciation on your actual devices.

## Connect Supabase

1. Create a Supabase project. In its SQL Editor, run `supabase/schema.sql`. This creates content and attempt tables, user-specific access policies, and an administrative content import function.
2. Copy `.env.example` to `.env.local`. Set `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` from your project's Connect/API settings. For content imports, also set `SUPABASE_SECRET_KEY` using a server-only secret key (`sb_secret_…`) from Settings → API Keys → Publishable and secret API keys. Never put the secret key in a `NEXT_PUBLIC_` variable, commit it, or paste it into a browser.
3. Under Authentication → URL Configuration, set the Site URL to your deployed site and allow `http://localhost:3000` during development. Add your exact Vercel production URL when available. If you use previews, allow only the preview URLs you actually use.
4. Enable email sign-in. For private use, invite your own email from the Auth dashboard and disable new-user signups. Existing users can continue using email sign-in links.
5. Run `npm run content:sync` to import the collection atomically. Restart the development server after changing environment variables.
6. In the app's Settings, send yourself a sign-in link. Open it on the same device/browser. Sign in with the same account on both devices. Use “Import this device’s guest progress” to carry local practice into your account.

Attempts save locally first and sync on changes, window focus, reconnection, returning to a visible tab, and every five minutes while the tab is visible. Background polling pauses in hidden tabs; explicit saves still sync promptly. Attempts, written sentences, and priority changes download their full history once per page session, then only server changes. A sync error is visible in Settings and the sidebar. Guest and account history use separate local storage. Account history remains cached on that device after sign-out. The app is designed for your personal devices.

The bundled learning content is publicly downloadable. Answer histories are protected by Supabase row-level security. Avoid putting private information into the source learning files.

## Deploy to Vercel

1. Push this project to your GitHub repository, then import the repository in Vercel.
2. Use the Next.js preset; the build command is `npm run build`.
3. Add `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` in Vercel's environment settings. The administrative secret key is **not needed** in Vercel.
4. Deploy and add the resulting URL to Supabase's Site URL and allowed redirect URLs. Sign in on your MacBook and Pixel using the same email.
5. After changing public environment variables, redeploy because these values are included at build time.

## Update your collection

- Edit `data/mmd_20260909.csv`, `data/trad_to_simp_char.csv`, or `data/grammar_content/grammar-exercises.json`.
- Preserve vocabulary `id`, character `idx`, and grammar rule/exercise IDs when correcting existing content. Give new entries new IDs; never recycle a removed ID for an unrelated entry.
- Remove a row to exclude it from future practice. Its attempt history remains intact. Reintroducing the same ID restores its relationship with history.
- Run `npm run content:prepare` to validate and regenerate bundled content. `dev` and `build` do this automatically.
- Run `npm run content:sync` to update Supabase. The import is transactional: updated rows replace content, new rows are inserted, removed rows become inactive. It does not delete attempts.
- The sync command uses TLS 1.2 to work around a reproduced TLS 1.3 upload failure (`ERR_SSL_SSL/TLS_ALERT_BAD_RECORD_MAC`) with the large import request on this development machine. Encryption and certificate verification remain enabled; the web app's transport is unchanged. The script checks connectivity and reports request size, duration, and network error codes. A network failure leaves the import outcome unknown, unlike a database statement timeout, which rolls back the transaction.
- If an existing installation reports `canceling statement due to statement timeout`, run `supabase/migrations/20261006_optimize_content_import.sql` in the Supabase SQL Editor and retry the sync. This replaces the import function with an indexed staging-table implementation that skips unchanged records. Then run `supabase/migrations/20261006_import_timeout.sql` to give only the administrative import function a 60-second timeout and reload its API configuration. New installations get this function from `supabase/schema.sql`.
- Reload the app to fetch the latest cloud content. Commit source changes and redeploy to update the bundled fallback as well.
- To import another vocabulary filename, set `VOCAB_CSV` in your shell or `.env.local` for `content:sync`. The default build uses `data/mmd_20260909.csv`; rename your updated source to this path or configure the build environment accordingly.

## Study behavior

- “Fine-tune your word selection” excludes adult-themed words by default. Uncheck “Exclude adult-themed words” to include them in vocabulary, idiom, sentence, and tone quizzes. Presets save this choice; older presets default to exclusion. The filter uses `is_adult=1`; unclassified content remains eligible. For existing Supabase content, run `supabase/migrations/20261106_adult_content_flags.sql` after importing the new words, or run a full content sync, then reload the app.
- Vocabulary excludes idioms. Phrases and sentences are excluded by default; enable “Include phrases” / “Include sentences” or explicitly select the corresponding part of speech to include them. An optional Chinese-character limit narrows vocabulary questions.
- Audio-only vocabulary switches to Chinese → English and hides the written prompt until feedback. It plays the prompt even if general automatic audio is off. Listening shares history with the Chinese → English vocabulary direction.
- Traditional-character answers are correct when the expected simplified character appears anywhere in the response. Examples use larger Chinese text.
- Session summaries list incorrect answers and can read them all in Chinese. Sentence and grammar quizzes read the expected Chinese sentences; other quizzes read words or characters.
- A Chinese example sentence consisting only of a hyphen (with optional surrounding whitespace) is treated as missing, including its pinyin and translation. This applies to imports and existing cloud content.

- New sessions default to 3 questions, English → Chinese. The question count can be cleared while editing; an empty count uses 3 when starting.
- Blank answers submit as incorrect and reveal feedback. Enter advances from feedback; Chinese IME composition does not trigger navigation.
- Tone quizzes default to at most 2 Chinese characters, with prompt audio enabled. Both settings can be changed in quiz setup.
- Traditional-character quizzes support minimum and maximum priority filters.
- Progress defaults to Vocabulary, English → Chinese, maximum priority 6. Practiced and correct-streak counts use eligible items in the current collection as the denominator. The target streak defaults to 2. Detailed statistics show every quiz/direction and exact priority, including unseen items; grammar has no priority.
- Correct/incorrect progress filters apply to individual recorded attempts. Playback reads each matching Chinese item once. An item can have both correct and incorrect historical attempts.

- Vocabulary and idiom answers accept the full English definition or a semicolon/slash-separated definition, with or without a leading “to” (for example, “retire” matches “to retire”). Chinese answers match the stored simplified form. Matching normalizes Unicode width, case, punctuation, and whitespace. It does not guess semantic equivalence.
- “Accept my answer” changes the recorded result to correct and updates streaks. Grammar mismatches are described as unlisted answers, not definite grammatical errors.
- Exclusion uses consecutive correct answers for the same item, quiz mode, and prompt direction. Default: 2. Set 0 to disable. Unattempted items remain eligible. Streak exclusion applies to vocabulary, idiom, tone, and sentence quizzes.
- Tone answers use dictionary tones from `tone_pattern`; neutral tone is 5. Feedback shows `tone_change` when available. Spoken audio may naturally include tone changes.
- HSK uses the lowest listed level; 7–9 is one band. Slang 0.5 counts as 0. Missing values pass an active filter only if “Include unknown values” is checked. Date boundaries are inclusive.
- Character review includes matches in either simplified or traditional spelling. Category choices combine with AND; multiple parts of speech combine with OR.
- Priority review selects an exact priority level. Quiz filters use maximum priority.
- Random sessions have no duplicate questions and cap at the eligible count (maximum 500 per session). Submitted answers save immediately. Leaving a session retains submitted history; unfinished questions are not recorded.
- Idiom feedback displays `literal_translation_complete`. Signed-in sessions use Supabase content, so updating the CSV or redeploying alone does not refresh it. Run `npm run content:sync` to import the current collection, or run `supabase/migrations/20261105_idiom_literal_translations.sql` in the Supabase SQL Editor to fill only missing idiom translations. The targeted repair preserves existing nonblank translations, other content fields, and progress. Reload the app afterward. Truly missing translations are labeled as not provided.
- Grammar data is an authored draft with structural validation, not an independently reviewed linguistic reference.

## Audio

Audio defaults to 1.2× speed with no added pause. Existing installations receive these defaults once; further changes persist. Tone and traditional-character feedback and character exploration use no added pause. Browser voices can still insert natural pauses.

Review reads Chinese words only by default; “Also read Chinese example sentences” includes sentences. Grammar review always reads its example sentences. Each expanded character panel in quiz feedback can read all matching words, including those beyond the displayed first 30.

The app uses the device's Web Speech API and available Chinese voices, with no paid speech service. Install/enable a Mandarin voice in device speech settings if none is available. Use Settings to test the voice. Pronunciation, background playback, and pause/resume behavior depend on Chrome and the operating system; keep the study page active for continuous review. Audio errors are displayed with a retry instruction.

Review playback reads every matching row, including rows initially hidden behind “Show next 50.” The active row is revealed and highlighted. Switching pages or filters cancels playback. No English is spoken.

## Progress backups

### Personal word priorities

Word quiz feedback includes **Increase importance** (lower the number) and **Decrease importance** (raise the number), with priorities from 1 through 10. **Undo** restores the previous override; **Reset to original** follows the current collection priority again. Changes affect future quiz selection, word review, sentence-writing selection, and priority-based progress views. Questions and multiple-choice options already selected for the current quiz remain unchanged.

The **Priority changes** page shows active overrides and the full adjustment/reset history. Search and select changes to download CSV or SQL. The CSV contains `id`, `chinese`, `original_priority`, and `new_priority`. SQL only updates shared content when the ID, Chinese text, and original priority match, preserving independent edits. Downloading does not run SQL or remove personal overrides. Update the repository's main CSV too when promoting changes to the shared collection, then reset the promoted personal overrides if desired.

Existing Supabase installations must run `supabase/migrations/20261112_priority_changes.sql` in the SQL Editor once. New installations get the table from `supabase/schema.sql`. This creates a private per-user, append-only history; it grants no permission to edit shared vocabulary. Vocabulary imports leave personal overrides intact. The latest event by timestamp (then event ID for ties) determines each word's priority; a reset event has a null priority.

Adjustments save on this device immediately and sync when signed in, on focus/reconnection, and every 30 seconds. The Priority changes page also has **Sync now**. Sync failures leave locally saved changes intact and show an error. Guest and account histories are separate; guest adjustments are not automatically transferred when signing in. Priorities apply to vocabulary words, not the separate traditional-character or grammar records.

Export all attempts as JSON from Progress or Settings. Supabase provides cross-device history; local-only history can be lost if browser storage is cleared. Keep exports if studying without sync.

Existing Supabase installations: run `supabase/migrations/20261016_multiple_choice_attempts.sql` before using multiple-choice tracking. Statistics exclude marked multiple-choice attempts by default; enable “Include multiple-choice quizzes” to include them. Older attempts without this marker remain included because their answer format was not recorded.

### Writing your own sentences

Use **Write sentences** to receive a vocabulary prompt (maximum priority 5 by default) and save your own Chinese example. At the bottom of **Write sentences → Your written sentences**, search by word, pinyin, English meaning, or your sentence, and filter by UTC dates. Copy or download all matching entries as JSON containing only the target word and learner sentence. Successful clipboard copies mark those entries as copied for feedback; they are hidden by default. Uncheck “Hide sentences already copied for feedback” to see their indicators or reset them with “Mark as not copied”. Downloads do not change copied status. Writing is kept separate from graded quiz statistics.

Sentences save on the current device first, separately for guests and each account. Signed-in users also sync their writing across devices. Existing Supabase installations must run `supabase/migrations/20261017_written_sentences.sql` to create the protected writing table. If sync is unavailable, writing remains saved locally. Guest sentences stay in the guest library when signing in; return to guest mode to export them.

For synced copied-for-feedback indicators on existing installations, run `supabase/migrations/20261017_written_sentences_feedback_status.sql` after the written-sentences migration.

### Reduce history sync egress

Existing Supabase installations: run `supabase/migrations/20261202_incremental_history.sql` in the SQL Editor, then reload open app tabs. Apply the earlier history-table migrations first if those tables are missing. New installations include this in `supabase/schema.sql`. Until the function is installed, the app falls back to full-history reads at the reduced polling frequency.

Incremental sync uses server revisions rather than device timestamps, so delayed offline uploads are still discovered. Per-user transaction locks keep download cursors from skipping uncommitted writes. Reloading starts a complete reconciliation; subsequent syncs retain the server baseline in memory and fetch only changed rows. Existing local saves, conflict resolution, and account isolation remain in place. This protocol covers inserts and updates; history deletion is not an app feature.

### Character games

Both **Hanzi to word association** (open responses, no correctness grading) and
**Hanzi's top words** use `data/character-example-ground-truth.json` in its
array order. The catalog starts with 700 characters and five editorially ranked
words per character, with pinyin and English for both the character and each
example. The first 20 prompts mix more specific characters into the order.
These rankings are estimates of familiar usages, not measured corpus frequency.
Edit the rankings or append more entries
in that file; keep each `id` stable (`han:字`). Run
`npm run content:build-character-examples` to validate the catalog. The command
validates your edits and never replaces them with study-priority rankings.

Players enter their names and resume at their first unfinished character. Both
games default to database order and can use a stable random order for each
player. The ranked game supports finding the top 1–5 words, in any guess order. Increasing
the target count reopens characters whose additional target words have not been
found. Every guess is saved immediately, including repeated and incorrect
ranked-game guesses. Names are matched after trimming whitespace and ignoring
Latin-letter case; different people should use different names.

**Analysis** can show the first guess per player or every guess, filter either
game, and count guessed words and distinct players. Clearing answers removes
that player's guesses in the selected game(s); empty synchronization tombstones
prevent older offline copies from restoring them. Guest and signed-in records
remain separate, as with other app history. The English/中文 button changes the
interface language; submitted text and vocabulary glosses remain unchanged.

For an existing Supabase installation, run
`supabase/migrations/20261220_character_games.sql` in the SQL Editor to permit the
two game modes. New installations include this in `supabase/schema.sql`.
