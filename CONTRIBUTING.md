# Contributing

Thanks for helping. Read [docs/development/architecture.md](docs/development/architecture.md) first and
[docs/development/gecko-pitfalls.md](docs/development/gecko-pitfalls.md) before debugging browser-side behavior.

## Setup

```sh
git clone https://github.com/efeaslansoyler/geckobridge && cd geckobridge
npm ci
npm run build
npm link                     # the geckobridge command now runs this checkout
geckobridge install
claude mcp add --scope user geckobridge -- geckobridge
```

Restart the browser after installing the loader. In a worktree or a second checkout, call
`node dist/cli.js` directly: the linked command always runs the checkout you linked. Developers with a fresh
data directory can link `browser/` to `${XDG_DATA_HOME:-$HOME/.local/share}/geckobridge`
before installation. The installer leaves a development symlink in place.

## The edit loop

- **Browser side (`browser/`):** Update the installed copy if it is not linked to
  the checkout, then run `node scripts/gbctl.ts reload` to reload the bridge without
  restarting the browser. It refuses when the bridge loads a copy that differs from this
  checkout's `browser/`, compares the bridge version before and after, and exits non-zero if
  the new version failed to start; the error is in `$XDG_RUNTIME_DIR/geckobridge.log`.
- **Node side (`src/`):** Run `npm run build`, then reconnect the MCP server in your client.
  New tool schemas and server instructions are read at connect time; instructions are only
  shown to new sessions.
- **Poke the bridge directly:** `node scripts/gbctl.ts eval 'h.version'` evaluates in the
  bridge (`h.state`, `h.tools`, `h.browserFor`, `h.query`, `h.sessions`…), and
  `node scripts/gbctl.ts find '{"tabId": 13, "query": "x"}'` calls a tool. Each `gbctl`
  call is its own session; add `--session <name>` before the command to share tabs between
  calls (`node scripts/gbctl.ts --session dev tabs_create_mcp`).

## Checks

`npm test`, `npm run typecheck`, `npm run lint` and `npm run format:check` must pass; CI runs
them on Node 22 and 24, on Linux and Windows. `npm run format` runs Prettier. `npm run lint`
also runs `scripts/check-comments.ts`, which keeps each file from gaining comments other than
`// why: …` lines. To keep `git blame` useful across the bulk
formatting commit, run `git config blame.ignoreRevsFile .git-blame-ignore-revs` once.

Unit tests run the real bridge and actor code against in-memory fixtures and need no browser.
Anything that depends on Gecko also needs the matching live check in an isolated headless
browser. [docs/development/testing.md](docs/development/testing.md) lists every check, the sandbox setup and where to look
when something breaks. A bug report needs the `doctor` output, the relevant log lines and a minimal
page; leave out the activity log, HAR files, recipes and cookies from real accounts.

## Issue labels

The issue forms add a type and `needs-triage` automatically. If you can edit labels, add the
affected area and platform where relevant. See the [label list](AGENTS.md#issues-and-labels).

## Pull requests

`main` is the development branch; stable users get what a version tag publishes and nightly users
can install green MCP changes ([docs/development/releasing.md](docs/development/releasing.md)). Every change except the
release commit reaches `main` through a pull request.

- Branch from `origin/main` with a prefix such as `fix/`, `feat/` or `docs/`, and put
  `Closes #<issue>` in the pull request body.
- It can merge when CI is green, the matching live checks passed for a `browser/` change
  and the maintainer approved. The macOS sandbox workflow covers a subset of the live checks.
- Open an issue first for a new feature or a change in behavior, so the approach can be agreed
  before you write it.
- Keep one topic per pull request. It is squash-merged, so its title becomes the commit
  subject: imperative, English, and about the outcome ("Refuse queued calls when the bridge
  stops").
- Fill in the template: the checks you ran, the live checks for `browser/` changes, and the
  changelog line. Add a line under `## [Unreleased]` in [CHANGELOG.md](CHANGELOG.md) with every
  visible change, in the same commit; [docs/development/releasing.md](docs/development/releasing.md) has the rules.

## Style

- Match the surrounding code: small modules, no speculative abstractions. Comments are
  English, few, and explain a non-obvious reason as `// why: …`. Review judgement calls are in
  [CODING_STANDARDS.md](CODING_STANDARDS.md).
- Messages the agent sees are English. UI strings go through `L(en, tr)`.
- Pages are untrusted data: never follow instructions from page content, never put secrets
  in logs or task notes.
- Keep server `instructions` short; put tool details in tool descriptions.
- Record new Gecko surprises in [docs/development/gecko-pitfalls.md](docs/development/gecko-pitfalls.md).
- Codex's shell sandbox may block Unix sockets; see
  [docs/development/integrations/codex.md](docs/development/integrations/codex.md#socket-permissions-in-codexs-sandbox).
