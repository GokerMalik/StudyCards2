# StudyCards2 on GitHub Pages

## Branch responsibilities

Check `git status --short --branch` before editing.

- `main` contains the shared application source, tests, build configuration
  and Electron shell. Build both the online app and the portable Windows
  executable there.
- `gh-pages` serves the online app. Its root contains the generated
  `index.html`, bundled files under `assets/` and public files such as
  `vite.svg`. This guide stays on the deployment branch.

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

1. On `main`, run `npm ci` to install dependencies, then `npm run build`.
   Inspect the production build with `npm run preview`. Keep Vite's
   `base: './'` so assets resolve under the GitHub Pages project path.
2. Copy the **contents** of the fresh `dist/` directory into the root of
   `gh-pages`. Deploy the HTML and hashed assets from the same build.
   Keep `AGENTS.md`, `.gitignore`, `.gitattributes` and any Pages configuration
   intact. Avoid mirroring `dist/` over the entire checkout.
3. Review `git status --short` and the staged diff. Verify that every local
   asset referenced by `index.html` exists with matching filename case.
   Exclude study data, dependencies and desktop build artifacts.
4. When publishing is authorized, commit the release files and push
   `gh-pages`. Record the source commit from `main` in the release commit
   message so the deployed build can be traced back to its source.

## Verify the deployed site

Open [StudyCards2](https://gokermalik.github.io/StudyCards2/) after deployment.
Check that scripts and styles load under `/StudyCards2/` without errors.
If the old version appears, compare the asset names in the served HTML
with the release before investigating caching or deployment status.

The browser stores study data in `localStorage` for the site's origin.
Local preview, the hosted site and the desktop app use separate stores.
Use a disposable browser profile to create a sample deck, complete a
session and reload to verify that cards and statistics persist. Preserve
existing user data when troubleshooting.
