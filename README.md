# GeckoBridge

Let Claude Code, Codex and other MCP agents work in your everyday browser.
They can use your signed-in accounts while you watch, approve or stop actions from the browser window.

[![CI](https://github.com/efeaslansoyler/geckobridge/actions/workflows/ci.yml/badge.svg)](https://github.com/efeaslansoyler/geckobridge/actions/workflows/ci.yml)
[![Compat](https://github.com/efeaslansoyler/geckobridge/actions/workflows/compat.yml/badge.svg)](https://github.com/efeaslansoyler/geckobridge/actions/workflows/compat.yml)
[![npm](https://img.shields.io/npm/v/geckobridge?label=npm)](https://www.npmjs.com/package/geckobridge)
[![nightly](https://img.shields.io/npm/v/geckobridge/nightly?label=nightly)](docs/installation.md#nightly)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue)](LICENSE)

[Website](https://geckobridge.efeaslansoyler.com) · [Documentation](docs/README.md) · [Compatibility](docs/browser-compatibility.md) · [Changelog](CHANGELOG.md) · **[English](README.md)** / [Türkçe](README.tr.md)

[![Sharing page elements with an agent and recording a task in Zen](docs/media/demo.gif)](https://geckobridge.efeaslansoyler.com/media/demo.mp4)

*Click the demo to play the video or [try the interactive showcase](https://geckobridge.efeaslansoyler.com).*

## Why GeckoBridge?

- **Keep browsing.** Agents work in background tabs or a tab you share. Multiple sessions can
  take turns in one tab. No separate automation browser or remote debugging port is needed.
- **See what each agent does.** The island at the top of the window shows live activity.
  Use **Take over** for a moment, **Take back from agent** to revoke access or **Stop** to halt all agents.
- **Review sensitive actions.** By default, GeckoBridge asks before recognized form submissions,
  password entry, file uploads and running JavaScript on a page.
- **Handle private steps yourself.** Sign in, enter a 2FA code or complete a payment, then
  press **Done** to let the agent continue without sending it your credentials.
- **Point to the problem.** Pick page elements and send them to an agent with a note.
  On supported local dev servers, the pick can include the source file and line.
- **Record a task once.** Agents can reuse the steps as a recipe.

## Supported browsers and platforms

| Category | Weekly coverage |
|---|---|
| Browsers | Zen, Firefox, Firefox ESR, LibreWolf, Floorp, Waterfox |
| Platforms | Linux, Windows, macOS (Apple Silicon) |

[Weekly headless checks](docs/browser-compatibility.md#automated-weekly-checks) cover all 18 combinations.
Intel Macs and interactions with visible browser windows are outside their scope.

## Quick start

You'll need Node.js 22+ and write access to the browser's installation folder
(via `sudo` or Windows UAC if needed). On macOS, open a new browser once from Finder first.

### 1. Install

```sh
npm install -g geckobridge
geckobridge install
```

Restart your browser. To try [nightly builds](docs/installation.md#nightly), replace the
first command with `npm install -g geckobridge@nightly`.

### 2. Connect your MCP client

**Claude Code CLI**

```sh
claude mcp add --scope user geckobridge -- geckobridge
```

**Codex CLI**

```sh
codex mcp add geckobridge -- geckobridge
```

**Cursor, Windsurf, T3 Code and other MCP clients** can run `geckobridge` as a local
stdio server with no arguments. For clients that use `mcpServers`, add this entry to your config.

```json
{
  "mcpServers": {
    "geckobridge": { "command": "geckobridge" }
  }
}
```

In **[VS Code](https://code.visualstudio.com/docs/copilot/reference/mcp-configuration)**, use
the snippet in Copilot's user config (`~/.copilot/mcp-config.json` by default). For an existing
`.vscode/mcp.json`, change `mcpServers` to `servers` and add `"type": "stdio"` alongside `"command"`.

### 3. Try it

> Open example.com and tell me what the page says.

An agent tab opens and the island shows the work. To share an existing tab, right-click it
and choose **Give to session…** or approve the agent's request.

See [Installation](docs/installation.md) for other clients, `doctor`, updates, uninstalling
and running from source.

## How it works

```text
MCP client ──stdio──▶ geckobridge ──local socket──▶ browser bridge ──▶ pages
```

`geckobridge install` adds an autoconfig loader that starts the in-browser bridge, which listens
on a private Unix socket (Linux and macOS) or a token-authenticated `127.0.0.1` port (Windows).
The page's own process delivers trusted input events, even in background tabs.

<a name="migrating-from-zen-browser-mcp"></a>

<details>
<summary><strong>Migrating from <code>zen-browser-mcp</code></strong></summary>

GeckoBridge replaced `zen-browser-mcp` in 0.5.0. The package, command, MCP server name,
folders and environment variables changed. Rename `ZEN_MCP_*` variables to `GECKOBRIDGE_*`.

1. Remove the old package with `npm uninstall -g zen-browser-mcp`.
2. Run `npm install -g geckobridge`, then `geckobridge install`. The installer removes the
   old `zen-mcp` loader from each browser so the two bridges never start together. Restart the browser.
3. Replace the old entry in each client you use.
   - Claude Code — `claude mcp remove zen && claude mcp add --scope user geckobridge -- geckobridge`.
     Start Claude Code with `--dangerously-load-development-channels server:geckobridge`
     in place of `server:zen`.
   - Codex — `codex mcp remove zen && codex mcp add geckobridge -- geckobridge`.
4. Run `geckobridge hooks install` to replace the old hooks and OpenCode plugin, then
   `geckobridge skill install` to replace the `zen-browser` skill.
5. Copy the settings you want from `~/.config/zen-mcp/config.json` into
   [`~/.config/geckobridge/config.jsonc`](docs/installation.md#settings). Copy `permissions.jsonc`
   alongside it and move any `browser.launch` preference to `launch` in `config.jsonc` (default
   `ask`). Copy `~/.local/state/zen-mcp/recipes` to `~/.local/state/geckobridge/recipes`.
   On Windows, these folders are under `%APPDATA%` and `%LOCALAPPDATA%`.

Run `geckobridge doctor` to find leftovers and the commands to fix them.

</details>

## Security

The bridge runs with browser privileges and can act on your signed-in accounts.
Use trusted clients and review each approval request. GeckoBridge has automated tests and
has not undergone a security audit.

Read [Permissions and security](docs/permissions.md) for approval modes, site rules and the
trust boundary. Report vulnerabilities privately as described in [SECURITY.md](SECURITY.md).

## Documentation

Start with the [GeckoBridge Wiki](docs/wiki/README.md) for a walkthrough of
your [first session](docs/wiki/getting-started/first-session.md), the
[island](docs/wiki/usage/island.md) and the [element picker](docs/wiki/sharing/element-picker.md).

| Guide | What it covers |
|---|---|
| [Installation](docs/installation.md) | Requirements, clients, hooks, the skill, updates and removal |
| [Browser workflows](docs/browser-workflows.md) | Tabs, the island, picks, recipes, clipboard, extensions and downloads |
| [Permissions and security](docs/permissions.md) | Approval modes, custom rules and site lists |
| [Browsers, profiles and modes](docs/browsers.md) | Browser selection, agent and headless profiles, on-demand startup |
| [Browser diagnostics](docs/browser-diagnostics.md) | Page diffs, screenshot baselines, network, HAR, Web Vitals, PDF and video |
| [All documentation](docs/README.md) | Codex integration, compatibility, architecture and comparisons |

## Contributing

We welcome bug reports, ideas and pull requests. Start with the [contributor guide](CONTRIBUTING.md)
and see the [changelog](CHANGELOG.md) for recent changes.

## License

[MIT](LICENSE). GeckoBridge is an independent project. It is not affiliated with, sponsored by or
endorsed by Mozilla or the Zen Browser team. Firefox is a trademark of the Mozilla Foundation.
Zen, LibreWolf, Floorp, Waterfox and other names belong to their owners and appear here only
to identify compatible browsers.
