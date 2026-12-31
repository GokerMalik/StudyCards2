# StudyCards2

StudyCards2 is a flashcard app for language practice in the browser or on
Windows. Type answers in either direction, accept several translations for
one prompt, and build short workouts from cards you find difficult.

[Open StudyCards2](https://gokermalik.github.io/StudyCards2/) · [Read the user guide](https://gokermalik.notion.site/Flashcards2-250104f1a7ad80c3900fce30c59ccf67?source=copy_link)

## Study your first deck

Select **Instructions** on the home screen for a guide you can use offline.

1. Choose or create a category, then add a deck. Select its name to open
   the deck editor.
2. Enter the **Front** and **Back** of a card. If several answers are
   valid, expand **Alternative answers** and enter one per line on the
   corresponding side. Select **Add Card**.
3. Choose whether to answer with the front, the back, or either side.
   Return to the deck list and select **Study**.

For example, put **Beautiful** on the front and **Güzel** on the back.
Add **Pretty** and **Lovely** as front alternatives. When you see **Güzel**,
all three English answers earn full credit. In the other direction, the
prompt is always **Beautiful**. Existing cards with just a front and back
work without conversion.

Matching ignores capitalization, surrounding spaces and an optional final
period. Accents and internal spacing matter. If you type **Prety**, the app
shows “Correct answer: **Pretty**” as the closest match. The miss still
counts. Select **Continue** to put the card back in the queue, or use
**Pass** before submitting to revisit a card without recording an attempt.

### Write several answers on one line

Start an **alternative** with `=` to use an expression. Keep the main
front and back as plain text so questions always read naturally.
Ordinary lines can sit alongside expressions in the same field.

```text
=colo[u]r
=I (want|would like) to go home.
=I [(really|truly)] like it.
```

- Square brackets make text optional. The first line accepts **colour**
  and **color**.
- Parentheses with a vertical bar offer a choice. The second line accepts
  **I want to go home** and **I would like to go home**.
- Combine the two for an optional choice. The third line accepts **I like it**,
  **I really like it** and **I truly like it**.

Open **Preview front answers** or **Preview back answers** to see all
distinct answers, including the main entry. Put your preferred wording
first. When an expression is the closest match, feedback includes optional
text and uses the first choice.

For example, `=I [really] (love|like) this book.` accepts **I like this book**.
If you type **I lik this book**, the correction reads “I really **love**
this book.” Only the mistaken word is highlighted.

Use `\=` at the start of a line for a literal equals sign. Inside an
expression, escape special characters with a backslash, as in `=see \[A\]`.
The editor flags incomplete rules and expressions with more than 256
combinations. Split large rules into separate lines.

## Scores and workouts

Finish the session to save your results. **Seen** counts submitted answers,
including retries. **Correct** counts successful answers. A card shared
across decks keeps the same study history.

**Score** gives more weight to recall after a longer break. A new card
starts with a base weight of 10 that decreases by one per correct answer.
That is why a card answered correctly once shows a score of **0.10**.
See the [scoring formula and worked example](AGENTS.md#card-statistics-and-weighted-scoring)
for details.

To focus on difficult cards, create a **Workout** on the home screen and
select one or more decks. A workout keeps up to 20 previously studied
cards, prioritizing lower scores. Create a new workout to refresh the
selection as your scores change.

## Save and move your study data

The browser and Windows app store data separately. Use the menu's
**Save Table as** and **Load Table** commands to move a JSON file between
them or keep a backup.

- **Browser** — Progress stays in the current browser profile for this
  site. Save a backup before clearing site data or loading another table.
  Loading a table replaces the current browser data.
- **Windows** — The app starts with its default data file. If you use
  a separate JSON file, open it each time you launch the app. Loading
  a file or choosing **Save Table as** makes that file the destination
  for subsequent saves during the current run.

## Run from source

Use the `main` branch and Node.js 22.12 or later in the 22.x series.
From the project root, run the following commands.

```sh
npm ci
npm run dev
```

Open the address Vite prints. For Electron development on Windows, keep
Vite running on port 5173 and run `npm run electron:dev` in a second terminal.

| Task | Command |
| --- | --- |
| Test grading and feedback | `node --test tests/answersMatch.test.js` |
| Check code with ESLint | `npm run lint` |
| Build the shared interface into `dist/` | `npm run build` |
| Preview the latest local build | `npm run preview` |
| Build the portable Windows app | `npm run portable` |

## Windows and website releases

**Windows and website releases are independent.** Both use source from
`main`. Running `npm run portable` rebuilds the interface locally and creates
`portable-build/StudyCards2.exe`. Copy just this unsigned Windows x64
executable and keep your study data separately.

### Publish the website

1. Push the changes you want to publish to `main`. A push alone leaves
   the live website unchanged.
2. Open [Actions → Deploy Website](https://github.com/GokerMalik/StudyCards2/actions/workflows/deploy-website.yml),
   choose **Run workflow**, select `main` and start the run.
3. Check that both `build` and `deploy` succeed, then open the live site.

**Where does GitHub get `dist/` if Git ignores it?** The
[workflow](.github/workflows/deploy-website.yml) checks out `main` on a
temporary runner, installs dependencies, runs the tests and builds its
own fresh `dist/`. Your local build can be absent, and unpushed changes
stay on your computer.

The workflow copies the generated files to the root of `gh-pages` for
version history and publishes the same build to GitHub Pages as a separate
step. A new commit on `gh-pages` alone doesn't confirm a successful deployment.
Make application changes on `main` because the next release replaces generated
files. See [deployment details](AGENTS.md#manual-website-deployment) for
Pages settings and the files preserved during synchronization.

## License and attribution

StudyCards2 is available under the [MIT License](LICENSE).

### AI-assisted development notice

Parts of this codebase were authored with the assistance of Cursor, an AI-powered code generation tool.
All AI-generated content has been reviewed, tested, and accepted by the author before inclusion in the project.

The author makes no claim that AI-assisted code is free from third-party rights.
If you believe any part of this project infringes your rights, please open an issue or contact the author.
