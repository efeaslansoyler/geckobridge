# Installation

Install GeckoBridge once on your computer, restart the browser, then connect
each MCP client you want to use. If you're upgrading from the old package,
follow the [migration guide](../help/maintenance.md#migrate-from-zen-browser-mcp) first.

## Before you start

- Check that `node --version` reports **22 or newer** and that npm is available.
- Use a writable installation of Zen, Firefox, Firefox ESR, LibreWolf, Floorp
  or Waterfox. Flatpak and Snap packages are read-only and unsupported. If
  that's what you have, install a regular package or archive of the same
  browser from your distribution or its vendor, then run `geckobridge install`
  again. Add `--browser <folder>` if several installations are found.

The installer adds a startup loader to the browser. New agent tabs can
use your logins, and the default mode allows ordinary clicks and typing.
[Review access before your first task](../permissions/approvals.md#before-your-first-task).

### Linux and Windows

For a single browser, find the folder containing `application.ini` before
running the installer. Common Firefox locations are `/usr/lib/firefox` on
Linux and `C:\Program Files\Mozilla Firefox` on Windows. Quote paths with
spaces. On Linux, check that the folder belongs to a writable installation.

### macOS

On macOS, open a newly downloaded browser once from Finder and quit it before running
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

## Install the browser bridge

Run this in a terminal:

```sh
npm install -g geckobridge
```

If npm can't write to its global folder, follow [npm's guide](https://docs.npmjs.com/resolving-eacces-permissions-errors-when-installing-packages-globally)
to set a user prefix.

A global installation gives clients and hooks a stable command. With
`npx`, a cached version can go stale or disappear.
`npx geckobridge doctor` is fine for a quick look.

Choose **one** of the following commands. The first adds a small startup
loader to every supported browser installation GeckoBridge finds. The second
limits the change to one installation.

```sh
geckobridge install
```

```sh
geckobridge install --browser /path/to/browser
```

Replace the path with the folder containing `application.ini`. On macOS,
that's typically `Contents/Resources` inside the app.

The installer writes an [autoconfig loader](https://support.mozilla.org/kb/customizing-firefox-using-autoconfig)
in the browser installation and stores the [bridge files](../reference/files.md)
in your user directory. Expect a sudo or Windows UAC prompt if the loader
needs elevated access.

**Fully quit and reopen the browser** so it loads GeckoBridge.

## Check the browser

```sh
geckobridge doctor
```

Look for **loader installed** beside your browser and check which running
browser GeckoBridge selected. If several browsers are open, you can
[set a preferred browser](../configuration/browsers.md#choose-a-browser).
For example, these lines from a Zen setup show that the loader is installed
and the browser answered. Your path and versions will differ.

```text
✓ Zen: loader installed (/opt/zen-browser-bin)
...
✓ bridge running in Zen 1.26b (files 0.6.0)
```

If you see only the loader line, [check the running browser](../help/troubleshooting.md#browser-not-found).

## Connect your agent

Run the command for your client in a terminal.

**Claude Code**

```sh
claude mcp add --scope user geckobridge -- geckobridge
```

**Codex**

```sh
codex mcp add geckobridge -- geckobridge
```

**Other MCP clients**

Add a local stdio server named `geckobridge`. Set the command to
`geckobridge` and leave the arguments empty. See the
[client configuration examples](../integrations/clients.md#json-configuration)
if your client uses JSON.

Reconnect your client and check that GeckoBridge appears in its list of MCP
servers. The island stays hidden until there's activity.

For an existing installation, see [updates](../help/maintenance.md#update),
[optional hooks and skills](../integrations/clients.md#hooks-and-skills)
or [removal](../help/maintenance.md#uninstall).

**Next:** [Try your first session](first-session.md).

[Back to the wiki](../README.md)
