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
npm install -g zen-browser-mcp
zen-browser-mcp install
```

If npm can't write its global folder, set a user prefix as in
[npm's guide](https://docs.npmjs.com/resolving-eacces-permissions-errors-when-installing-packages-globally)
rather than running npm as root.

`zen-browser-mcp install` adds a small
[autoconfig](https://support.mozilla.org/kb/customizing-firefox-using-autoconfig) loader to
every supported browser installation it finds and copies the bridge files to
`~/.local/share/zen-mcp` (`%LOCALAPPDATA%\zen-mcp\data` on Windows). It asks for `sudo` (or
Windows UAC approval) when an installation is not writable. If it
doesn't find your browser, pass the folder that contains `application.ini`:

```sh
zen-browser-mcp install --browser /path/to/browser
```

On macOS, use the folder inside the app, for example
`zen-browser-mcp install --browser /Applications/Zen.app/Contents/Resources`.
The autoconfig loader changes files under `Contents/Resources`, which can invalidate
the app's code signing seal. A full app replacement can remove the loader. Run
`install` again if that happens. The content actor lives under
`~/Library/Application Support/zen-mcp/Extensions/child/`, so ordinary bridge
updates and reloads need no write access to the app.

Restart the browser once so the loader runs.

Use a global install rather than `npx` for anything that stays: MCP clients and hooks run the
command again and again, and npx may keep an old version or clear the folder they point to.
`npx zen-browser-mcp doctor` is fine for a quick look.

## Connect your MCP client

```sh
claude mcp add --scope user zen -- zen-browser-mcp   # Claude Code
codex mcp add zen -- zen-browser-mcp                 # Codex
```

For another client, add a local stdio server whose command is `zen-browser-mcp`, without
arguments.

Optional extras:

- `zen-browser-mcp skill install` installs the agent guide for Claude Code and Codex: which
  tool to use when, from choosing your open tab to handing over logins.
- `zen-browser-mcp hooks install` lets picks and recipes you send from the browser reach the
  agent with your next message (Claude Code, Codex, Antigravity CLI) or at once (OpenCode).
  See [sending to an agent](browser-workflows.md#send-an-element-or-a-recipe). The hooks
  remember where Node and the package live, so run it again after you switch Node versions.

## Check the setup

```sh
zen-browser-mcp doctor
```

`doctor` shows the installed loaders, the running browsers and which one new sessions use,
the permission mode, and what is missing. [Contributing](../CONTRIBUTING.md#debugging) lists
where to look when something still doesn't work.

## Update

```sh
npm install -g zen-browser-mcp@latest
```

Updates are manual. Reconnect your MCP client after installing a package. The server copies
newer bridge files and asks the selected browser to activate them after five seconds without
tool calls. Active work such as a watch, recording, HAR capture or network override delays
activation until it ends. Use `zen-browser-mcp doctor` to compare versions.

**Upgrading from 0.3.0 or earlier:** restart the browser once after reconnecting, when your
work is finished. These bridges cannot wait for a safe reload. Later bridge updates normally
need no browser restart. If a reload fails, the bridge tries to resume the previous version
in memory. Check the installation before restarting. The new files remain on disk.

An older server will not automatically replace newer files. To intentionally downgrade,
install the desired package, run `zen-browser-mcp install` again for your browser, then
reconnect. Avoid mixing clients that launch different package versions.

The server also updates an installed skill, which new agent sessions then read. A skill that a newer version
installed stays. A skill you edited is left alone, and `doctor` says so; `zen-browser-mcp skill install` replaces it.

### Nightly

To try unreleased MCP changes, run `npm install -g zen-browser-mcp@nightly` and reconnect the
MCP client. For a first install, follow the usual loader setup above. Repeat the npm command
to update manually. A successful main push can produce a new nightly at any time.

To return to stable, run `npm install -g zen-browser-mcp@latest`, then `zen-browser-mcp install`
for the same browser and reconnect. Finish browser work before switching versions.

## Uninstall

```sh
zen-browser-mcp hooks uninstall     # if you installed hooks
zen-browser-mcp skill uninstall     # if you installed the skill
zen-browser-mcp uninstall
npm uninstall -g zen-browser-mcp
```

`uninstall` removes the loader and the bridge files. Restart the browser and remove the `zen`
server from your MCP client. Settings in `~/.config/zen-mcp` (`%APPDATA%\zen-mcp` on Windows)
and the activity log and recipes in `~/.local/state/zen-mcp` (`%LOCALAPPDATA%\zen-mcp\state` on
Windows) stay until you delete them.

## From source

To run your own checkout, for example to try a change:

```sh
git clone https://github.com/efeaslansoyler/zen-browser-mcp.git
cd zen-browser-mcp
npm ci
npm run build
npm link                      # makes the zen-browser-mcp command run this checkout
zen-browser-mcp install
```

To go back to the published version, run `npm install -g zen-browser-mcp@latest`; unlinking
alone leaves no command behind. [Contributing](../CONTRIBUTING.md) covers
the development loop.
