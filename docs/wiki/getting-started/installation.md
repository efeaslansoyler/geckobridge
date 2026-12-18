# Installation

Install GeckoBridge once on your computer, restart the browser, then connect
each MCP client you want to use. If you're upgrading from the old package,
follow the [migration guide](../../../README.md#migrating-from-zen-browser-mcp) first.

## Before you start

- Check that `node --version` reports **22 or newer** and that npm is available.
- Use a writable installation of Zen, Firefox, Firefox ESR, LibreWolf, Floorp
  or Waterfox. Flatpak and Snap packages are read-only and unsupported.
- On macOS, open a newly downloaded browser once from Finder and quit it.
  Review the [macOS installation notes](../../installation.md#install) before
  proceeding. Adding the loader changes the app's code signing resource seal.

## Install the browser bridge

Run this in a terminal:

```sh
npm install -g geckobridge
```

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
that's typically `Contents/Resources` inside the app. The installer may
request administrator privileges to write the loader.

**Fully quit and reopen the browser** so it loads GeckoBridge.

## Check the browser

```sh
geckobridge doctor
```

Look for **loader installed** beside your browser and check which running
browser GeckoBridge selected. If several browsers are open, you can
[set a preferred browser](../configuration/browsers.md#choose-a-browser).
You can try your first session without installing hooks or a skill.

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
[client configuration examples](../../../README.md#2-connect-your-mcp-client)
if your client uses JSON.

Reconnect your client and check that GeckoBridge appears in its list of MCP
servers. The island stays hidden until there's activity.

**Next:** [Try your first session](first-session.md).

For an existing installation, see [updates](../help/maintenance.md#update),
[optional hooks and skills](../integrations/clients.md#hooks-and-skills)
or [removal](../help/maintenance.md#uninstall).

[Back to the wiki](../README.md)
