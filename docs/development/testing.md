# Testing and debugging

How to run the unit tests and the live checks, and where to look when something breaks. For the
edit loop and the pull request rules, see [CONTRIBUTING.md](../../CONTRIBUTING.md).

## Tests

`npm test` builds and runs the unit tests: MCP client compatibility, schemas, the wire
protocol, the island, tab access, permissions, downloads, the Codex watcher and more. They run
real bridge and actor code against small in-memory DOM fixtures; no browser needed. If a
sandbox blocks child processes, run `npm run build && node --test --test-isolation=none test/*.test.mjs`.

After a build, run `node --test test/documentation.test.mjs` to check local
links and wiki tables against settings, permission rules, MCP tools and the
CSS starter in both `docs/wiki` and `docs/wiki-tr`. Run
`node --test test/wiki-parity.test.mjs` to check that each Turkish page mirrors its English
page: same paths, heading levels, table shapes, images, link targets, code blocks and inline
code (commands, keys, tool names). Prose, link text, anchors, comments and `text` output may
differ. A new wiki page needs both languages. These checks also run in `npm test`.

Bridge tests build the same `ctx` as `main.js` with `bridgeContext()` from
`test/support/bridge.mjs`: the real modules, plus the fakes you pass in. Because modules call
each other through `ctx`, a fake replaces the real function everywhere. Tool groups can also
be tested alone by calling their factory (`readTools(ctx)` …) with a hand-made `ctx`.

Page actor tests run the real `GeckoBridgeChild` in a VM with `loadActor()` from
`test/support/actor.mjs`; its helper modules are the real ones, and the test passes the Gecko
globals it needs (`Services`, `Cu`, timers).

Island tests set `ChromeUtils` to `{ importESModule }` from `test/support/modules.mjs`, which
resolves the modules the island loads to the real ones.

`test/main-smoke.test.mjs` loads all of `main.js` with stubs and starts it, which catches
temporal dead zone mistakes and missing wiring.

## Diagnostic fixtures

The live fixtures include [agent tools](../../scripts/check-agent-tools.ts), [screenshots](../../scripts/check-screenshots.ts),
[page read diffs](../../scripts/check-read-diff.ts),
[network and HAR](../../scripts/check-network-diagnostics.ts),
[opened tabs](../../scripts/check-opened-tabs.ts),
[inspection](../../scripts/check-inspection.ts),
[input and emulation](../../scripts/check-input.ts), and
[Web Vitals](../../scripts/check-web-vitals.ts). Follow the
[testing guide](#live-checks) for isolation and setup.

## Live checks

Run `node scripts/sandbox.ts check` for the headless regression suite on Linux or macOS.
Pass a browser installation directory or `.app` after `check` to override the default
(`/opt/zen-browser-bin` on Linux and `/Applications/Zen.app` on macOS). The command starts
a disposable browser, pins the checks to its socket and runs click outcomes, clickables,
stale refs, hit testing, loading reads, read diffs and cancellation in order. It stops at
the first failure or two-minute per-script timeout and removes the sandbox on success or
failure. It skips real delivery, native UI and checks that start their own browsers.

Unit tests can't prove Gecko behavior. `scripts/check-*.ts` drive the real browser through a
real MCP server, open and close only their own tabs, and restore anything they change. Run
them in the sandbox described [below](#testing-without-touching-your-browser), not in the
browser you use. A check refuses to start unless `GECKOBRIDGE_SOCKET` is `geckobridge.sock` in a runtime
directory other than your own; import `./support/require-sandbox.ts` in a new one:

| Script | Covers |
|---|---|
| `check-agent-tools.ts <Zen binary>` | Headless reload, PDF, video playback and capture overhead, isolated site data, scoped HTTP control |
| `check-browser-modes.ts <Zen binary>` | Separate profiles, unattended permissions, temporary cleanup, and persistent cookie reuse after the two-minute idle grace period |
| `check-launch.ts <Zen binary>` | On-demand launch from a real stdio MCP tool call, denial, shared startup and process detachment |
| `check-instances.ts <Zen binary>` | Two disposable headless profiles, socket discovery, selection, reload, failover and crash cleanup |
| `check-macos-sandbox.ts` | macOS Seatbelt level and HTTP reads, search and clicks. `--baseline` deliberately points the actor at the unstaged bridge until the next reload. |
| `check-macos-signing.ts --original <app> --sandbox-copy <app>` | macOS `codesign` classification on original, loader-modified and mutated `.app` copies, `doctor` exit 0, and real `xattr` quarantine round-trip plus install refusal. |
| `check-compat.ts --reload` | Claude, Codex and generic identities: read, write, click, keys, screenshots, theming |
| `check-input.ts` | Held keys and buttons, human-like input, `browser_settings` |
| `check-permissions.ts` | Live settings, site overrides, the site blocklist, batch re-checks, redirects, iframes |
| `check-tab-access.ts` | Tab access between sessions: joining, turns in a shared tab, parallel tabs, share and take-back menus, leaving, shutdown, the ask-mode join prompt |
| `check-cancellation.ts`, `check-hit-test.ts` | Stop, covered-click detection |
| `check-click-outcomes.ts` | Missing detail views, delayed sorting and replaced date controls |
| `check-clickables.ts` | Refs for clickables without a role, text search in `find`, reading a large page, click results, `find` ranking, coordinates of screenshots at different scales |
| `check-names.ts` | Field names from table rows, names from hidden text, rows and icons that must stay unnamed |
| `check-loading-reads.ts` | Reads of pages and iframes that are still loading, loaded without content, or filled later |
| `check-skipped-text.ts` | Reads, searches and waits on text in off-screen `content-visibility: auto` sections, which stay unrendered |
| `check-boxless.ts` | Reads, searches, clicks and annotated screenshots of `display: contents` elements |
| `check-tall-iframes.ts` | Scrolling to, clicking and outlining refs in iframes larger than the viewport: nested, cross-origin, in scrollers, under fixed bars |
| `check-scaled-iframes.ts` | Clicks by ref and coordinate, drags and the wheel in scaled, zoomed, rotated, mirrored, skewed, padded, nested and cross-origin iframes |
| `check-scrollers.ts` | Elements, iframes and boxless controls clipped by a scroller inside the window: clicks, `scroll_to`, hover, `highlight`, `ask_user`; covered and collapsed ones stay refused; labels and `(off-screen)` |
| `check-shadow.ts` | Reads, searches, clicks, fields, uploads, iframes, hand-overs and selectors in open, closed and nested shadow roots; slots; reading times |
| `check-read-depth.ts` | Reads at any depth, the notice when a depth leaves something out, a very deep page |
| `check-large-table.ts` | Reads, refs and diffs of a 150-row table, escaping and iframes in cells; prints tree sizes. Set `READ_OUT=<dir>` to keep the trees and compare two checkouts. |
| `check-island.ts` | Requests that shrink to a line, hover, notes, the time a request stays open, a hand-over's buttons |
| `check-layouts.ts` | Live theme edits, isolation and reset, layout changes from config and the tab menu, pop-out clearance and recording review playback |
| `check-takeover.ts [dir]` | Take over and Give back: the island's states (pictures in `dir`), interrupted and waiting calls, watch, network log, video, the read owed, reload, Stop, take back; takes about 90 s |
| `check-dialogs.ts` | Calls right after an answered alert, confirm or prompt, dialogs opened one after another |
| `check-stale-refs.ts` | Refs from before navigations, back/forward, reloads and iframe navigations, or from another tab, send no input |
| `check-read-diff.ts`, `check-multi-pick.ts` | Read diffs, multi-element picks |
| `check-title-change.ts` | A new conversation title, or a prompt in Codex with hooks, during a running call, a queued call and a hold; takes about 40 s |
| `check-delivery-ack.ts` | Legacy and structured delivery acknowledgements, inbox fallback and failure logging in `sandbox.ts` |
| `check-source-stacks.ts [dir] [stack…]` | Source locations on real Next.js (Turbopack, webpack), Vite React 19/18, Svelte, Vue, Astro and Angular dev servers; run in `sandbox.ts`, rerun after a framework major release |
| `check-screenshots.ts`, `check-opened-tabs.ts` | Deploy and full-page screenshots, opener tracking |
| `check-network-diagnostics.ts`, `check-web-vitals.ts` | Network filters, HAR and local performance |
| `check-extensions.ts`, `check-clipboard.ts` | Extension popups with a temporary extension, clipboard consent |
| `check-inspection.ts` | React (development and production builds), axe |
| `check-recordings.ts` | Record a trusted click, review, save, list and retrieve a disposable recipe |
| `check-downloads.ts` | Click and navigation downloads, events file, progress, cancel, tab access |
| `check-watch.ts` | Page watches: match timing, text changes, stop, tab close |
| `check-workspace.ts` | Zen: agent tabs in a configured hidden space, input and screenshots there |
| `check-pick-delivery.ts` | **Sends a real message to a real Codex conversation**; needs `CODEX_THREAD_ID`. Don't run casually. |

## Other scripts

These are not live checks of the bridge:

| Script | Purpose |
|---|---|
| `check-comments.ts` | Part of `npm run lint`: fails on a comment in `src/`, `browser/`, `scripts/` or `test/` that isn't a `// why: …` line |
| `compat-ci.ts run\|record-error\|merge` | Runs the shared live checks against one browser installation and writes a JSON result (`run`), records an installation failure (`record-error`) or merges the results of all browsers and systems (`merge`). The compatibility workflow calls it; see [Browser compatibility](../wiki/getting-started/compatibility.md) |
| `nightly.ts <previous-sha>` | Prints `publish` or `skip` for the nightly workflow by comparing `src/`, `browser/`, `skills/`, `tsconfig.json`, `config.schema.json` and package inputs between the previous push tip and `HEAD` ([Nightly](releasing.md#nightly)) |
| `eval-browser.py` | Python evaluator for Zen workflows and Codex or Claude token use on loopback fixtures; `--self-test` runs its grader controls without a browser or model ([Browser benchmark](../benchmarks/README.md#reliability-scenarios)) |
| `benchmark-browser.py` | Compares this package with other browser MCPs on loopback fixtures using fresh Zen profiles and Codex or Claude sessions. Run `--self-test` for scoring, discovery and metadata controls ([Browser benchmark](../benchmarks/README.md)) |

The source stack check uses Linux `ss` and `ps` to verify that each loopback listener
belongs to the fixture's process group. Cleanup signals only that group. If a listener
remains, the check reports its stack and port.

The page checks require the global mode to be `auto` and refuse to run in `ask` mode.
`check-launch.ts` sets its own rules in a disposable config. `check-input`
(device emulation) and `check-extensions` (toolbar popups) also need the Zen window visible:
on Hyprland a window on a hidden workspace is suspended. For clipboard checks, use
`wl-clipboard` on Wayland or `xclip` on X11. Afterwards check that
`~/.config/geckobridge/config.jsonc` still says `"mode": "auto"`.

Use `node scripts/check-downloads.ts --native-dialog` in a disposable profile on a build that
opens Gecko's file-handling dialog for the fixture. The check verifies the pending status and
answers only the dialog for its own fixture file.

The checks run without anyone clicking: auto mode asks before risky operations, so fixture
setup and inspection use `pageEval` from `scripts/support/fixture.ts` (the check itself, not an
agent) instead of `javascript_tool`, and a check that makes a risky call on purpose answers its
own island card with `approveWhile`. Receivers that stand in for agent sessions subscribe like
a real MCP process (`toolsOnly: true` plus a `push` path), or picks wait in the inbox.

## Testing without touching your browser

`node scripts/sandbox.ts up` starts a headless Zen in its own XDG folders that loads this
checkout's `browser/`, prints an env file to `source`, and `down <dir>` removes it again. Run
gbctl and the live checks from that shell; checks that need a visible window or the native
clipboard still need a private display. By hand, the same setup is:

1. Copy the browser installation to a writable scratch directory. In a dedicated shell,
   set `XDG_CONFIG_HOME`, `XDG_DATA_HOME`, `XDG_STATE_HOME`, `XDG_CACHE_HOME` and
   `XDG_RUNTIME_DIR` to separate scratch directories. Set the runtime directory's mode to
   `0700` and export `GECKOBRIDGE_SOCKET="$XDG_RUNTIME_DIR/geckobridge.sock"`.
2. Run `node dist/cli.js install --browser <copy>` and start the browser copy with
   `--no-remote --profile <tmp-profile>`. Use a private display for native UI and clipboard
   checks. For fixtures without a visible UI requirement, use `--headless`.
3. Run `gbctl` and the check scripts from the same shell so the MCP subprocesses inherit
   the same paths. Close the disposable browser when finished.
4. For `node scripts/check-instances.ts <copy>/zen` and `node scripts/check-launch.ts <copy>/zen`, leave `GECKOBRIDGE_SOCKET` unset and
   put the isolated XDG directories under a short runtime directory, such as one created
   by `mktemp -d /run/user/$(id -u)/zi.XXXXXX`. The script starts and closes both
   headless processes and removes their profiles. Remove the scratch runtime directory
   and installation copy when finished.
   For `check-launch.ts` and `check-browser-modes.ts`, also put `HOME` and the
   installation copy inside the disposable runtime directory. Both launch a real
   stdio server with test-only headless arguments. The browser modes check forces
   the visible modes headless in its spawn callback, preserving their profile and
   permission behavior. It waits about two minutes for the real idle shutdown.
   Both checks clean up detached browsers and their fixtures.
   `check-agent-tools.ts <copy>/zen` uses that same isolated setup and starts
   its own headless together and agent profiles on pinned sockets. Use a
   fresh state directory. It checks for ffmpeg and skips video playback when
   ffmpeg is absent.
5. Serve test pages with `python3 -m http.server 8765`.
6. For console errors add `--marionette --remote-allow-system-access` and read
   `Services.console.getMessageArray()`.

To screenshot browser UI (the island, menus), use the window's
`browsingContext.currentWindowGlobal.drawSnapshot(rect, scale, color)`.

To check the local package contents, run `npm pack --dry-run`.

## Debugging

| Symptom | Where to look |
|---|---|
| "Could not connect", the wrong browser or profile is used, a launch fails | `geckobridge doctor`: versions, installed loaders, running instances, which one is selected and why, the permission mode |
| The bridge did not start, or a reload failed | `node scripts/gbctl.ts ping` (`bridge` version, `startError`, `onDisk`) and `geckobridge.log` in the runtime directory: `$XDG_RUNTIME_DIR`, else `/run/user/<uid>`, else `$TMPDIR` |
| A tool does the wrong thing on a page | Reproduce it in the sandbox with `gbctl` calls, then inspect bridge state with `gbctl eval` (`h.state`, `h.sessions`, `h.access`…) |
| What agents did and when | `~/.local/state/geckobridge/activity.jsonl`, or **Agent history** in the tab menu |
| You need breakpoints in bridge code | The Browser Toolbox (<kbd>Ctrl</kbd>+<kbd>Alt</kbd>+<kbd>Shift</kbd>+<kbd>I</kbd> after setting `devtools.chrome.enabled` and `devtools.debugger.remote-enabled` in `about:config`); bridge modules load from `resource://geckobridge/`, the page actor runs in the content process (multiprocess mode) |

For a bug report, attach the `doctor` output, the relevant log lines and a minimal page that
reproduces the problem. Don't attach the whole activity log, HAR files, recipes or cookies
from real accounts: they hold URLs, typed text and page data.
