# StudyCards2 on GitHub Pages

## Branch responsibilities

Check `git status --short --branch` before editing.

- `main` contains the shared application source, tests, build configuration
  and Electron shell. Build both the online app and the portable Windows
  executable there.
- `gh-pages` keeps a versioned copy of the website build. Its root contains
  the generated `index.html`, bundled files under `assets/` and public files
  such as `vite.svg`. GitHub Pages publishes a separate artifact from the
  same build.

If it is unclear whether a request concerns `main`, `gh-pages`, or both,
confirm the intended scope with the maintainer before switching branches,
editing files, or publishing.

For project scripts, architecture, study behavior, scoring, data compatibility
and planned features, consult [AGENTS.md on main](https://github.com/GokerMalik/StudyCards2/blob/main/AGENTS.md).
Read the local copy from this branch with `git show main:AGENTS.md`.

Make application changes on `main`, including browser-only fixes. Hand edits
to generated HTML, JavaScript or CSS will disappear on the next build.
If a request concerns app behavior, use a separate source worktree or
switch to `main` after safeguarding any pending changes.

## Publish an online release

The [Deploy Website workflow](https://github.com/GokerMalik/StudyCards2/blob/main/.github/workflows/deploy-website.yml)
runs manually. Pushing to either branch or running `npm run portable`
leaves the live site unchanged.

1. Confirm the intended source changes are on GitHub's `main` branch.
   The workflow explicitly checks out `main`. Local edits stay local.
2. Check that **Settings → Pages → Build and deployment → Source** is
   set to **GitHub Actions**.
3. When authorized to publish, open [Actions → Deploy Website](https://github.com/GokerMalik/StudyCards2/actions/workflows/deploy-website.yml),
   choose **Run workflow**, select `main` and start the run.

### How the workflow updates this branch

The GitHub runner uses Node.js 22, runs `npm ci` and executes
`node --test tests/answersMatch.test.js`. After the tests pass,
`npm run build` generates a fresh `dist/` on the runner. Keep `dist/`
ignored on `main`. No local build or manual file transfer is needed.

The runner checks out `gh-pages` into `website/` and copies the contents
of `dist/` to its root. If files change, it pushes a commit that records
the source commit ID from `main`.

**The sync uses `rsync --delete`.** Files absent from the build are
removed unless excluded. The workflow preserves `.git`, `AGENTS.md`,
`.gitignore`, `.gitattributes`, `CNAME`, `.nojekyll` and `.github`.
Keep the [user-facing README on main](https://github.com/GokerMalik/StudyCards2/blob/main/README.md).
A separate README here would be removed on the next sync.

## Verify the deployed site

Check both the `build` and `deploy` jobs. The runner uploads `dist/` as
the Pages artifact even when the branch needs no new commit. Conversely,
the branch can update before a deployment fails.

Open [StudyCards2](https://gokermalik.github.io/StudyCards2/) after deployment.
Check that scripts and styles load under `/StudyCards2/` without errors.
If the old version appears, compare the asset names in the served HTML
with the release before investigating caching or deployment status.

The browser stores study data in `localStorage` for the site's origin.
Local preview, the hosted site and the desktop app use separate stores.
Use a disposable browser profile to create a sample deck, complete a
session and reload to verify that cards and statistics persist. Preserve
existing user data when troubleshooting.
