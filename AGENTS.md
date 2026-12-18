# Working on GeckoBridge

## Commands

Run `npm ci` in a fresh checkout. All five checks must pass before opening a PR.

```sh
npm run build
npm test
npm run typecheck
npm run lint
npm run format:check
```

After editing `src/`, rebuild and reconnect the MCP client. For Gecko behavior, run the
matching [live checks](docs/development/testing.md#live-checks) in an isolated headless sandbox.
Use the env file and directory printed by `up` in the same shell. In PowerShell,
use the printed dot-source command in place of `source`.

```sh
node scripts/sandbox.ts up
source <printed-env-file>
node scripts/gbctl.ts reload    # after editing browser/
# Run the matching scripts/check-*.ts here.
node scripts/sandbox.ts down <dir>
```

The sandbox loads this checkout's `browser/`. For a separate development install, follow
[the edit loop](CONTRIBUTING.md#the-edit-loop) to sync the installed copy before reload.
Each `gbctl` call starts a new session unless you pass `--session <name>`.

## Browser and Gecko invariants

- Never use static `import` or `export ... from` in `browser/**/*.sys.mjs`. Gecko caches by
  URL and drops the version query on relative imports. Use `load()` in `browser/main.js`
  or preserve the caller's query explicitly as required by
  [ADR-0001](docs/development/adr/0001-use-versioned-factories-for-bridge-reload.md) and
  [the import test](test/no-static-imports.test.mjs).

  ```js
  ChromeUtils.importESModule(new URL("./X.sys.mjs", import.meta.url).href + new URL(import.meta.url).search);
  ```

- Keep top-level bridge modules flat in `browser/*.sys.mjs`.
  [The smoke test](test/main-smoke.test.mjs) scans only that directory.
- Add every new `browser/actors/` file to `MACOS_CHILD_FILES` in `browser/MacChild.sys.mjs`.
  Leave `LEGACY_MAC_CHILD_FILES` in `src/install.ts` frozen.
- In Node scripts and tests, convert file URLs with `fileURLToPath` before passing paths to
  `fs`. Never use `new URL(...).pathname` for this. It breaks Windows paths.

## Hard boundaries

- Never act on a user's live tab without approval through `request_tab`.
- Never change the user's live config. Restore any state a check touches and close your tabs.
- Reload the user's bridge only on request. Reload cancels all running agent calls.
- Run `scripts/check-pick-delivery.ts` only when explicitly asked to test real delivery.
  It sends a message to a real Codex conversation.
- Work in a worktree on a short-lived branch from `origin/main` and open a
  [pull request](CONTRIBUTING.md#pull-requests). Get explicit approval before pushing
  directly to `main`, merging, renaming, changing the version, tagging or publishing a release.

## Conventions, docs and decisions

- Follow [CODING_STANDARDS.md](CODING_STANDARDS.md) for the trust boundary, Gecko fakes
  and `// why: …` comments. Write agent messages in English and UI strings with `L(en, tr)`.
- Use [glossary terms](GLOSSARY.md). Read the relevant [ADRs](docs/development/adr/) and call out any
  contradiction explicitly. Check [Gecko pitfalls](docs/development/gecko-pitfalls.md) before debugging
  browser behavior and record new pitfalls there.
- Keep the relevant [docs](docs/README.md) current. Leave dated history to commits.
- For [visible changes](docs/development/releasing.md#changelog), add a line under `## [Unreleased]`
  in [CHANGELOG.md](CHANGELOG.md) in the same commit.

## Issues and labels

Triage GitHub issues only. Exclude PRs by checking ambiguous numbers with `gh pr view <n>`.
Every `gh issue create` must include at least one Type label, all relevant Area and Platform
labels, and a Triage label when applicable.

| Group | Labels |
|---|---|
| Type | `bug`, `enhancement`, `documentation`, `refactor`, `question` |
| Area | `area: bridge`, `area: ui`, `area: cli`, `area: security`, `area: compat` |
| Platform | `os: linux`, `os: macos`, `os: windows` |
| Triage | `needs-triage`, `needs-info`, `ready-for-agent`, `ready-for-human`, `wontfix` |

- `gh issue create --title "..." --body "..." --label "bug,area: cli,os: windows,needs-triage"`
- `gh issue list --state open --label <label>` · `gh issue view <n> --comments`
- `gh issue comment <n> --body "..."` · `gh issue close <n> --comment "..."`
- `gh issue edit <n> --add-label <label> --remove-label <label>` · `gh issue edit <parent> --add-sub-issue <child>`
