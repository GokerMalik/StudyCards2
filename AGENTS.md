# StudyCards2

StudyCards2 is a flashcard app for language learning. The Windows executable
and online version share a React interface built with Material UI and Vite.

## Branches and releases

Check `git status --short --branch` before editing. The two branches serve
different purposes.

| Branch | Purpose | What belongs here |
| --- | --- | --- |
| `main` | Development and local Windows executable | Shared source, Electron shell, tests and build configuration |
| `gh-pages` | Versioned copy of the website build | Generated `index.html` at the branch root, bundled files under `assets/` and branch-specific documentation |

If it is unclear whether a request concerns `main`, `gh-pages`, or both,
confirm the intended scope with the maintainer before switching branches,
editing files, or publishing.

Make application changes on `main`, including fixes for the online version.
If the checkout is on `gh-pages`, locate the source checkout before editing.
Generated bundles are replaced on the next release.

- **Windows** — Run `npm run portable` on `main`. It rebuilds the interface
  and packages the unsigned x64 executable at `portable-build/StudyCards2.exe`.
  Distribute the executable alone. Study data lives separately.
- **Online** — Preview locally with `npm run build` followed by
  `npm run preview`. Preserve Vite's relative base (`./`) so assets load
  from both the GitHub Pages project path and Electron's local files.

### Manual website deployment

Push the intended source changes to `main`. On GitHub, choose **Actions →
Deploy Website → Run workflow**, select `main` and start the run. The
[deployment workflow](.github/workflows/deploy-website.yml) uses
`workflow_dispatch` only. Pushing to `main` and running `npm run portable`
leave the live site unchanged.

**Keep `dist/` ignored on `main`.** The local computer and GitHub Actions
each build their own copy from source. Deployment works even if the local
`dist/` folder is absent. Unpushed source changes stay local.

1. A GitHub-hosted runner checks out `main`, sets up Node.js 22, runs
   `npm ci` and executes `node --test tests/answersMatch.test.js`. If tests
   pass, `npm run build` creates a fresh `dist/` on the runner.
2. The runner checks out `gh-pages` into `website/`. It synchronizes the
   **contents** of `dist/` to that branch's root. When files change, it
   commits and pushes them with the source commit ID in the message.
   The sync uses `rsync --delete`, so files absent from the build are
   removed unless excluded. The exclusions protect `.git`, `AGENTS.md`,
   `.gitignore`, `.gitattributes`, `CNAME`, `.nojekyll` and `.github`.
3. The runner uploads the same `dist/` as a Pages artifact. The separate
   `deploy` job publishes that artifact, even if the branch needed no
   changes. Set **Settings → Pages → Build and deployment → Source** to
   **GitHub Actions** for this workflow.

Verify the `deploy` job and the live site after a release. The branch
can already contain the new build if the subsequent deployment fails.

## Data and persistence

- `src/models.ts` defines the data format. Categories group decks. Decks and
  workouts (called collections in code and JSON) reference cards by ID.
- Use `src/cardManager.ts` for changes to card membership. Cloning into
  another deck links the same card, so edits and study history are shared.
  Delete a card only when no deck or collection references it.
- Keep shared storage operations in `src/storage.ts`. The browser uses
  `localStorage`. Electron uses JSON files through `window.electronAPI`.
  The two stores do not sync automatically. Preserve compatibility with
  older files that lack collections or optional score fields.
- `main.cjs` handles file access and native dialogs. `preload.cjs` exposes
  the bridge to the renderer. Keep context isolation enabled and Node
  integration disabled. Electron starts with `data.json` in its user data
  directory. Loading a file or using Save As changes the active file for
  that run. Use disposable copies when testing file operations.

## Study behavior

- `src/StudySession.jsx` runs both deck and workout sessions. A deck can
  ask for the front, the back, or either side. In either-side mode, choose
  one direction per card when building the shuffled queue.
- A correct answer removes the item from the queue. An incorrect answer
  pauses input for feedback. Continue requeues the same card and direction.
  Pass requeues it without recording an attempt. A session finishes when
  the queue is empty.

## Alternative answers

Each card keeps one main entry per side so the learner sees a consistent
prompt. The required `front` and `back` strings remain unchanged.
`src/models.ts` adds optional `frontAlternatives` and `backAlternatives`
arrays of strings. Treat missing arrays as empty so older cards work
without migration.

`CardForm` in `src/CardFields.jsx` handles both creation and editing.
Enter one alternative per line so commas can appear inside an answer.
`alternativesFor` trims entries, skips blanks and removes duplicates
using the same matching rules as grading. The main entry takes precedence,
then the first spelling entered. Deck and workout lists label plain entries
**Also accepted** and expressions **Answer rules**.

| Study direction | Prompt | Accepted answers |
| --- | --- | --- |
| Front to back | `front` | `back` and any `backAlternatives` |
| Back to front | `back` | `front` and any `frontAlternatives` |

### Alternative expressions

Only a leading `=` on an alternative line enables expressions. Store the
original trimmed lines in the existing arrays. Keep main entries literal.
Use `\=` to start a literal alternative with an equals sign. Review any
older alternatives beginning with `=` because the prefix now has meaning.

- `[text]` makes a word, phrase or word fragment optional, as in `=colo[u]r`.
- `(first|second)` requires one choice. Choices can contain multiple words.
- `[(first|second)]` allows either choice or omission. This is the only
  supported nesting. Escape brackets, parentheses, pipes and backslashes
  with a backslash inside an expression.

`src/answerExpressions.js` parses the groups and expands their combinations.
Clean up spacing at omissions without relaxing spacing in submitted answers.
Limit each line to 256 combinations and 65,536 units of estimated work
(source length times combinations). Reject oversized or malformed rules
in the editor and skip invalid lines during grading of imported cards.

Use `analyzeAlternatives` in `src/answersMatch.js` for both the live preview
and grading. Exclude empty expansions and normalized duplicates, preserving
the main entry and then line order. Preview the main entry plus the remaining
variants. Never save the expanded list over the authored rules.

### Grading and feedback

`gradeAnswer` in `src/answersMatch.js` checks for a match before ranking
feedback. Every accepted answer earns full credit for the same card.
Matching ignores surrounding whitespace, case and an optional final
sentence period. Accents, internal spacing and other punctuation matter.

**Similarity only selects feedback after a miss.** Compare the normalized
input with each normalized candidate using Damerau–Levenshtein distance.
An adjacent letter swap counts as one edit. Dividing by the longer
length makes scores comparable across answers of different lengths.

```text
similarity = 1 − distance / max(input length, candidate length)
```

Use the highest similarity of at least 60%. Ties favor the main answer,
then the earliest alternative. Fall back to the main answer if no candidate
qualifies, the input is blank, or the estimated comparison work exceeds
250,000 matrix cells across candidates. This limit never skips a match.

For plain answers, `feedbackParts` highlights affected words while preserving
the selected answer's spelling and punctuation. For expressions, rank every
expansion but display the preferred sentence with all optionals included
and the first choice in every group. Compare the input with the closest
expansion first. Then use `preferredParts` to transfer the error highlights
to the preferred wording. Show a single **Correct answer** line.

For `=I [really] (love|like) this book.`, the submission `I lik this book.`
is closest to `I like this book.`. Show “I really **love** this book.”
The omission of “really” is valid, so leave that word unmarked.

For example, if the front is **Beautiful** with **Pretty** as an alternative,
a back-to-front question accepts either. Typing **Prety** counts as one
miss. At 83% similarity, **Pretty** is the closest match, so feedback
reads “Correct answer: Pretty”. The learner presses Continue and
answers again when the card returns.

## Card statistics and weighted scoring

`src/StudySession.jsx` counts submissions by card ID and saves them when
the session finishes. **Seen** (`totalAnswered`) counts every submitted
answer, including retries. **Correct** (`correctAnswered`) counts successful
submissions. Both directions and all decks and workouts share these totals.

### How time changes the weight

`src/scoreUtils.ts` measures `d` in local calendar days from `lastSeen` to
session completion, falling back to `lastCorrect` if `lastSeen` is absent.
A missing, invalid or future date gives zero elapsed days. The **Day**
label shows `d + 1`, capped at `99+`. Time changes the weight of the next
review. The stored score stays constant between reviews.

| Outcome | Time-based weight | Same-day weight |
| --- | --- | --- |
| Correct | `min(d + 1, 10)` | 1 |
| Incorrect | `min(0.7 × (d + 1), 10)` | 0.7 |

Only one submission per card gets the time-based weight in a session.
If any answer was correct, one correct answer gets that weight, even
when earlier attempts were wrong. All misses then count as 0.7 each,
and any additional correct answers count as 1 each. If every submission
was wrong, one miss gets the time-based weight and the rest count as
0.7 each. Normal sessions require a correct answer to clear each card.

Add all submission weights to `totalAttemptWeight`. Add only correct
weights to `totalReward`. A miss increases the denominator without
subtracting reward. Set `lastSeen` for attempted cards and `lastCorrect`
for successfully answered cards using the session completion timestamp.

### Reading the score

```text
baseWeight = max(10 − correctAnswered, 0)
score = totalReward / (totalAttemptWeight + baseWeight)
```

The base weight keeps a single early success from earning a perfect
score. Each correct answer reduces it by one until it reaches zero.
**Total Weight** displays accumulated attempt weight plus the remaining
base weight. **Score** displays the ratio rounded to two decimal places.
Unseen cards display `n/a` and have an internal score of zero.

For example, a new card answered correctly once earns 1 reward and
1 attempt weight. Its score is `1 / (1 + 9) = 0.10`. Three calendar days
later, the learner misses once and then answers correctly. The correct
answer earns 4 and the miss adds 0.7 to attempt weight. The card now
shows **Seen 3**, **Correct 2**, **Total Weight 5.70 + 8** and **Score
0.36** (`5 / 13.7`). Its raw accuracy is 2 out of 3.

When creating a workout, `src/App.jsx` considers previously studied
cards from the selected decks. If more than 20 qualify, it takes the
20 lowest unrounded scores, breaking ties randomly. The workout stores
the selected IDs, so later score changes do not change its membership.

For older records, each missing weighted total independently defaults
to `totalAnswered × 1`, including `totalReward`. Resetting statistics in
`src/DeckEdit.jsx` clears both counts, both weighted totals and both dates.

## Future targets

These features are planned for future work. The grading and input behavior
described above remains in effect.

### Session-specific answer tolerance

Let learners choose how strictly the app grades answers for each study
session. The choice would apply to main answers and alternatives across
all decks in that session, leaving the stored card text unchanged.

The following levels are cumulative examples, subject to further discussion.

| Level | Differences the session would accept |
| --- | --- |
| 1 | Whitespace only |
| 2 | Level 1 plus capitalization |
| 3 | Level 2 plus punctuation and accents on Latin letters |
| 4 | Level 3 plus minor typos |

#### Recommended approach for grading and feedback

1. Apply the session's normalization rules to both the submission and
   every candidate on the answer side. Keep the original text for display.
   At levels 1–3, accept any exact match after normalization.
2. At level 4, check exact matches first, then allow a small number of
   edits based on each candidate's normalized length. A single substitution
   can change a short word entirely, as in **cat** and **car**.
3. If no candidate passes, rank the main answer and alternatives using
   the **normalized Damerau–Levenshtein similarity** described above.
   Use the same session normalization for ranking and highlighting so
   feedback never marks a difference the session allows. Keep the 60%
   threshold for selecting feedback separate from the grading rules.

One starting point for level 4 is one edit per five characters, capped at
two edits. These limits are illustrative and open for discussion.

| Normalized candidate length | Maximum edits | Example |
| --- | --- | --- |
| 1–4 characters | 0 | `car` for `cat` stays incorrect |
| 5–9 characters | 1 | `Cofefe` for `Coffee` counts as one adjacent swap |
| 10 or more characters | 2 | `restarant` for `restaurant` falls within the allowance |

For example, if **Coffee** is an alternative to **Café**, typing **Cofefe**
at level 3 would be a miss. **Coffee** would lead the feedback at about
83% similarity. At level 4, the proposed one-edit allowance would accept
the same submission for full credit.

### Handwriting and character recognition

Add a graphical writing area where learners can draw characters as answers.
Use OCR-style handwriting recognition to turn the strokes into text that
the app can compare with the card's accepted answers. This would let
learners practise writing Chinese characters, Cyrillic letters used in
Russian, Arabic script and Greek letters without switching keyboards.

### Deck-specific lecture notes

Let learners keep lecture notes with each deck so they can review the
material alongside the cards it covers. Implementation details are open
for discussion.

## Project scripts and verification

Run commands from the repository root on `main`. Install the locked
dependencies with `npm ci`. Run `npm run` to list the scripts in `package.json`.

### Browser and desktop development

| Command | Purpose |
| --- | --- |
| `npm run dev` | Start Vite for browser development. Electron expects `http://localhost:5173`, so check the port Vite reports. |
| `npm run build` | Build the shared React interface into `dist/`. |
| `npm run preview` | Serve the existing `dist/` locally. Rebuild first to include recent changes. |
| `npm run electron:dev` | Start Electron directly in a second Windows terminal while Vite is running. |
| `npm start` | Launch Electron through Electron Forge. Start Vite separately for live changes. |
| `npm run electron:start` | Intended to open the existing production build on Windows. See the caveat below. |

In development, `main.cjs` falls back to `dist/index.html` if the Vite
server cannot be reached. A stale build can therefore hide source changes.

On Windows, the space before `&&` in `electron:start` leaves a trailing
space in `NODE_ENV`. The exact comparison with `production` fails, so a
running Vite server can take precedence. To test the built interface
directly from PowerShell, run `npm run build` and then use the following
command. The environment change stays inside the child process.

```powershell
cmd.exe /d /c 'set NODE_ENV=production&& node_modules\.bin\electron.cmd .'
```

### Desktop packaging

- **Portable Windows release** — `npm run portable` runs `npm run build`
  and then electron-builder with `scripts/portable.json`. The configuration
  includes `dist/**/*`, `main.cjs` and `preload.cjs`. The script targets
  Windows x64, disables publishing and produces `portable-build/StudyCards2.exe`.
- **Packaged app** — `npm run package` automatically runs `prepackage`
  to rebuild with Vite, then Electron Forge creates an app under `out/`.
- **Installers and archives** — `npm run make` automatically runs `premake`
  to rebuild with Vite, then Forge creates platform-specific artifacts
  under `out/make/`. Configured makers cover Squirrel for Windows, ZIP
  for macOS and DEB/RPM for Linux.

The installed Forge loader uses the inline `config.forge` object in
`package.json` before looking for `forge.config.js`. Changes to the
standalone file alone have no effect with the current configuration.

### Checks

- Run `npm run lint` for ESLint and `npm run build` for the production build.
- Run `node --test tests/answersMatch.test.js` for matching and feedback
  tests. There is no `npm test` script.
- For shared behavior changes, check both browser and Electron. Exercise
  deck and workout sessions, then reload to verify saved data.
