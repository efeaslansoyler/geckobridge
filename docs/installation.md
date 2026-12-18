# Installation

## Requirements

- Node.js 22 or newer.
- An MCP client: Claude Code, Codex, OpenCode or any client that runs a local stdio server.
- Linux, Windows or macOS and a Gecko browser installed in a folder you can write to
  (with `sudo` on Linux/macOS or UAC elevation on Windows if needed). Flatpak and Snap
  installations are read-only and unsupported.

The [weekly compatibility checks](browser-compatibility.md#automated-weekly-checks) run Zen,
Firefox, Firefox ESR, LibreWolf, Floorp and Waterfox headless on all three platforms.
On macOS, they cover Apple Silicon (ARM64) and exclude Intel Macs and visible browser UI.

## Install

```sh
npm install -g geckobridge
geckobridge install
```

If npm can't write its global folder, set a user prefix as in
[npm's guide](https://docs.npmjs.com/resolving-eacces-permissions-errors-when-installing-packages-globally)
rather than running npm as root.

`geckobridge install` adds a small
[autoconfig](https://support.mozilla.org/kb/customizing-firefox-using-autoconfig) loader to
every supported browser installation it finds and copies the bridge files to
`~/.local/share/geckobridge` (`%LOCALAPPDATA%\geckobridge\data` on Windows). It asks for `sudo` (or
Windows UAC approval) when an installation is not writable. If it
doesn't find your browser, pass the folder that contains `application.ini`:

```sh
geckobridge install --browser /path/to/browser
```

On macOS, open a newly downloaded browser once from Finder before running
`geckobridge install` so Gatekeeper completes its first-launch check while the app bundle is
still untouched. To target a specific bundle, pass its `Contents/Resources` folder, for
example `geckobridge install --browser /Applications/Zen.app/Contents/Resources`.
The autoconfig loader changes files under `Contents/Resources`, which invalidates
the app's code signing resource seal (`geckobridge doctor` notes this expected change and
warns if `com.apple.quarantine` still awaits approval or if an unexpected signature error
appears). GeckoBridge never re-signs `.app` bundles or strips quarantine attributes. A full
app replacement can remove the loader — run `install` again if that happens. The content
actor lives under `~/Library/Application Support/geckobridge/Extensions/child/`, so ordinary
bridge updates and reloads need no write access to the app.

Restart the browser once so the loader runs.

Use a global install rather than `npx` for anything that stays: MCP clients and hooks run the
command again and again, and npx may keep an old version or clear the folder they point to.
`npx geckobridge doctor` is fine for a quick look.

## Settings

`geckobridge install` creates a commented `~/.config/geckobridge/config.jsonc` on a fresh
installation (`%APPDATA%\geckobridge\config.jsonc` on Windows, or under `XDG_CONFIG_HOME`).
It refreshes the adjacent `config.schema.json` on every install. The local `$schema` link
gives editors completion and validation without a network connection.

If you already have `config.json`, the bridge and CLI read it until `config.jsonc` exists.
The next settings write, **Show config file…** or `config edit` creates the new file from
your existing settings and leaves the original in place. Both files accept comments and
trailing commas. Choosing **UI layout** from the tab menu edits only `ui.layout` in an
existing `config.jsonc`, keeping your comments and formatting. Other browser and CLI writes
preserve unknown keys but replace custom formatting and comments with the standard ones.
Run `geckobridge config` or
`geckobridge doctor` to find misspelled keys.

```sh
geckobridge config path                     # active file
geckobridge config --json                   # effective settings with defaults
geckobridge config edit                     # VISUAL, then EDITOR, then vi or Notepad
geckobridge config set ui.layout corner
geckobridge config get notifications.when
geckobridge config set notifications.when always
geckobridge config set shortcuts.pick null
geckobridge config set timeouts.approvalSeconds 90
geckobridge config init                     # only if neither file exists
```

The editor command validates the saved file when the editor exits. Use `config init --reset`
only to replace your settings with defaults. You can also locate the file from the tab
menu under **Agent settings → Show config file…**.

| Setting | Default | Choices |
|---|---|---|
| `language` | `auto` | Follow the browser and shell locales or force `en` or `tr` for both |
| `ui.layout` | `island` | [Agent overlay](browser-workflows.md#tabs-and-the-island) at the top center (`island`), bottom right (`corner`) or along the right edge (`sidebar`) |
| `notifications.enabled`, `notifications.when` | `true`, `background` | Disable desktop alerts or use `always` to include focused windows |
| `shortcuts.stop`, `shortcuts.pick` | `Ctrl+Shift+Escape`, `Ctrl+Shift+F` | Use a modifier and key such as `Alt+Shift+S` or `Meta+Shift+K`. Set either to `null` or `""` to disable it |
| `timeouts.approvalSeconds` | `120` | Wait 15–600 seconds for approval |
| `activity.enabled`, `activity.maxSizeMB` | `true`, `5` | Disable new history entries or rotate the log at 1–50 MB |

Browser UI and permission changes apply without restarting. See [permission and site
rules](permissions.md) and [browser selection and startup](browsers.md) for the other settings.

### Customize the island and pop-out

Open `user.css` next to `config.jsonc`. Install creates a [commented starter](../user.css)
and keeps any existing file. Uncomment individual lines or create the file yourself.

```css
:root {
  --geckobridge-surface: #191d2b;
  --geckobridge-text: #f0f3ff;
  --geckobridge-radius: 10px;
}
```

Changes apply to all windows within about two seconds. Remove a declaration to restore
its default, or delete the file to reset the theme. The same theme follows **Island**,
**Corner** and **Sidebar**. Keep enough contrast to read approval prompts and controls.

| Token | Controls |
| --- | --- |
| `--geckobridge-surface` | Island and pop-out backgrounds |
| `--geckobridge-text` | Main text and pop-out controls |
| `--geckobridge-fill` | Button backgrounds, recording name field and thumbnails |
| `--geckobridge-fill-hover` | Hovered controls and recording steps |
| `--geckobridge-line` | Dividers |
| `--geckobridge-radius` | Outer corners, whole pixels from `0px` to `24px` |

Use hex colors or numeric `rgb()`, `rgba()`, `hsl()` and `hsla()` values. GeckoBridge reads
only these tokens from top-level `:root` rules. It ignores other selectors, invalid values,
URLs and `var()` references. The sheet never loads into browser chrome or web pages.

## Connect your MCP client

```sh
claude mcp add --scope user geckobridge -- geckobridge   # Claude Code
codex mcp add geckobridge -- geckobridge                 # Codex
```

For another client, add a local stdio server whose command is `geckobridge`, without
arguments.

Optional extras:

- `geckobridge skill install` installs the agent guide for Claude Code and Codex: which
  tool to use when, from choosing your open tab to handing over logins.
- `geckobridge hooks install` lets picks and recipes you send from the browser reach the
  agent with your next message (Claude Code, Codex, Antigravity CLI) or at once (OpenCode).
  See [sending to an agent](browser-workflows.md#send-an-element-or-a-recipe). The hooks
  remember where Node and the package live, so run it again after you switch Node versions.

## Check the setup

```sh
geckobridge doctor
```

`doctor` shows the installed loaders, the running browsers and which one new sessions use,
the permission mode, and what is missing. [Testing](testing.md#debugging) lists
where to look when something still doesn't work.

## Update

```sh
npm install -g geckobridge@latest
```

Updates are manual. Reconnect your MCP client after installing a package. The server copies
newer bridge files and asks the selected browser to activate them after five seconds without
tool calls. Active work such as a watch, recording, HAR capture or network override delays
activation until it ends. Use `geckobridge doctor` to compare versions.

If a reload fails, the bridge tries to resume the previous version in memory. The new files
remain on disk; check the installation with `geckobridge doctor` before restarting the browser.

An older server will not automatically replace newer files. To intentionally downgrade,
install the desired package, run `geckobridge install` again for your browser, then
reconnect. Avoid mixing clients that launch different package versions.

The server also updates an installed skill, which new agent sessions then read. A skill that a newer version
installed stays. A skill you edited is left alone, and `doctor` says so; `geckobridge skill install` replaces it.

### Nightly

To try unreleased MCP changes, run `npm install -g geckobridge@nightly` and reconnect the
MCP client. For a first install, follow the usual loader setup above. Repeat the npm command
to update manually. A successful main push can produce a new nightly at any time.

To return to stable, run `npm install -g geckobridge@latest`, then `geckobridge install`
for the same browser and reconnect. Finish browser work before switching versions.

## Migrating from zen-browser-mcp

The package was renamed in 0.5.0 and nothing carries over automatically: follow
[Migrating from zen-browser-mcp](../README.md#migrating-from-zen-browser-mcp). `geckobridge install`,
`hooks install` and `skill install` replace the old loader, hooks, OpenCode plugin and skill, and
`geckobridge doctor` lists whatever remains.

## Uninstall

```sh
geckobridge hooks uninstall     # if you installed hooks
geckobridge skill uninstall     # if you installed the skill
geckobridge uninstall
npm uninstall -g geckobridge
```

`uninstall` removes the loader and the bridge files. Restart the browser and remove the `geckobridge`
server from your MCP client. Settings in `~/.config/geckobridge` (`%APPDATA%\geckobridge` on Windows)
and the activity log and recipes in `~/.local/state/geckobridge` (`%LOCALAPPDATA%\geckobridge\state` on
Windows) stay until you delete them.

## From source

To run your own checkout, for example to try a change:

```sh
git clone https://github.com/efeaslansoyler/geckobridge.git
cd geckobridge
npm ci
npm run build
npm link                      # makes the geckobridge command run this checkout
geckobridge install
```

To go back to the published version, run `npm install -g geckobridge@latest`; unlinking
alone leaves no command behind. [Contributing](../CONTRIBUTING.md) covers
the development loop.
