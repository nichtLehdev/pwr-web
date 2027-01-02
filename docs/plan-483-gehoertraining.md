# Plan: Gehörtraining (#483)

Based on `origin/main` at `272e4a99`.

## Scope

A seventh game at `/spiele/gehoer` (working title "Gehörtraining"): higher/lower first, then intervals by ear, chords later. One learning path, no instrument choice, no note names needed, so transposing instruments don't matter.

It reuses what Rhythmus-Diktat already uses: `createLearningPath`, `usePathState`, `PathScreen`, Toni tutorials, hearts, daily training, XP and the stats outbox. `diktat/_components/dictation-game.tsx` is the closest template. No database migration (`GameResult.game` is a string) and no server changes (XP follows `meta.kind`).

## Learning path

| # | Section | Stages | Answers |
|---|---|---|---|
| 1 | Höher oder tiefer | octave or more → fourth/fifth → third → step, with "gleich" | Höher / Tiefer (/ Gleich) |
| 2 | Prime, Sekunde, Terz | major-scale sizes, called by number only | 2–3 |
| 3 | Quarte und Quinte | | 2–4 |
| 4 | Bis zur Oktave | Sexte, Septime, Oktave | 2–4 |
| 5 | Schritt oder Sprung | step vs. leap, mixed directions | Schritt / Sprung |
| 6 | Klein oder groß | Sekunde, Terz, Sexte, Septime, then Tritonus | 2–3 |
| 7 | Abwärts | the same intervals downwards | 2–4 |
| 8 | Zusammenklang | first consonant or dissonant, then intervals with both notes at once | 2–4 |

Sections 1–6 are ascending, except the mixed stage in section 5. Chords (Dur/Moll first) are appended later as new sections, so saved progress stays valid.

Rounds match the Diktat: 8 per lesson, 10 per challenge, 70 % to pass, 10 points on the first try and 5 on the second. In a two-answer stage a second try is a free guess, so there it ends the question: show the answer, no points.

## Playing a round

- "Nochmal hören" is unlimited.
- After answering, tapping another option plays that interval from the same starting note, to compare.
- The feedback shows a small semitone staircase with both notes. Notation is left out of the first version.
- Roots are random, roughly G3 to G5 (E5 where the interval has to be named), so phone speakers can reproduce them and pitch can't be memorised.
- Sound is the existing synthesised brass (`RhythmAudio.scheduleNote`), no audio files, works offline.

### Memory tunes

Toni introduces each interval with a tune. The chorale catalogue covers most ascending ones by their first two notes:

| Interval | Example from the catalogue |
|---|---|
| große Sekunde | O du fröhliche, Stille Nacht |
| kleine Terz | Macht hoch die Tür |
| große Terz | Wie soll ich dich empfangen |
| Quarte | O Haupt voll Blut und Wunden |
| Quinte | Wie schön leuchtet der Morgenstern |
| große Sexte | Jingle Bells (the only one) |
| kleine Terz abwärts | Tochter Zion |

It has no opening with a tritone, seventh, minor sixth or ascending octave, and only "Schneeflöckchen" for the ascending minor second. Those stages either go without a tune or get one you choose. A test reads the catalogue and checks that every tune really starts with its interval.

## Files

New, under `src/app/spiele/(spiel)/gehoer/`:

- `page.tsx`: metadata, as in `diktat/page.tsx`
- `_lib/intervals.ts`: interval names, semitones, MIDI to Hz, memory tunes
- `_lib/path.ts`: sections and stages, `buildRun`
- `_lib/questions.ts`: question generator with injectable `rng` (no immediate repeats, balanced answers)
- `_lib/__tests__/`: generator stays in range, answers match the played notes, every stage builds, tunes match the catalogue
- `_components/ear-game.tsx`: setup, play, result
- `_components/interval-steps.tsx`: the staircase graphic

Changed:

| File | Change |
|---|---|
| `_lib/games.ts` | `GameId` and registry entry (hub, player card, search and shell title follow) |
| `_lib/profiles/scope.ts` | add `gehoer` to the `SCOPED_SUFFIXES` regex, otherwise the first profile doesn't adopt earlier results |
| `_lib/tutorials.ts`, `_components/tutorial.tsx` | new tutorials and demos |
| `_lib/weekly-tasks.ts` | add `gehoer` to the "Spiel n Runden" list |
| `_components/offline-ready-card.tsx` | preload the game chunk |
| `src/app/sitemap.ts`, `src/app/spiele/page.tsx` | new URL and description |

## Order of work

1. **Higher/lower:** registry, route, generator, sections 1–2, tutorials, touchpoints, tests. Playable and shippable on its own.
2. **Intervals:** sections 3–6, staircase, comparison by tapping, memory tunes.
3. **Harder listening:** sections 7–8.
4. **Chords:** its own PR, after students have tried the intervals.

Each step ends with `pnpm check`, `pnpm test` and a run through a lesson in the browser on a phone-sized screen. Sound quality, especially small intervals and two notes at once on the sawtooth tone, needs your ears on a real phone.

## Not included

- **Endless mode and leaderboard.** Possible later through `src/server/games/endless.ts`; the issue doesn't ask for it.
- **Singing or playing the answer** (microphone).
- **#486 (Vortragsprofi)** also trains by ear. Only share code with it once it exists.

## Decisions for you

1. Name and slug: "Gehörtraining" / `gehoer` is a placeholder.
2. Section order: by how easy intervals are to tell apart (above), or the order your teaching uses.
3. Whether the memory tunes are the ones your students know.
