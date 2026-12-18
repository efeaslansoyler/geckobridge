# GeckoBridge

Let Claude Code, Codex and other MCP agents work in your everyday browser.
They can use your signed-in accounts while you watch, approve or stop actions from the browser window.

[![CI](https://github.com/efeaslansoyler/geckobridge/actions/workflows/ci.yml/badge.svg)](https://github.com/efeaslansoyler/geckobridge/actions/workflows/ci.yml)
[![Compat](https://github.com/efeaslansoyler/geckobridge/actions/workflows/compat.yml/badge.svg)](https://github.com/efeaslansoyler/geckobridge/actions/workflows/compat.yml)
[![npm](https://img.shields.io/npm/v/geckobridge?label=npm)](https://www.npmjs.com/package/geckobridge)
[![nightly](https://img.shields.io/npm/v/geckobridge/nightly?label=nightly)](docs/wiki/help/maintenance.md#nightly)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue)](LICENSE)

[Website](https://geckobridge.efeaslansoyler.com) · [Documentation](docs/README.md) · [Compatibility](docs/wiki/getting-started/compatibility.md) · [Changelog](CHANGELOG.md) · **[English](README.md)** / [Türkçe](README.tr.md)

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

[Weekly headless checks](docs/wiki/getting-started/compatibility.md#automated-weekly-checks) cover all 18 combinations.
Intel Macs and interactions with visible browser windows are outside their scope.

## Quick start

You'll need Node.js 22+ and write access to the browser's installation folder
(via `sudo` or Windows UAC if needed). On macOS, open a new browser once from Finder first.

> **Before you connect a client:** Agent tabs can use your signed-in accounts. The
> default mode allows ordinary clicks and typing. Complete step 1, then run
> `geckobridge config mode ask` before step 2 if you want to review clicks first.
> [Review access before your first task](docs/wiki/permissions/approvals.md#before-your-first-task).

### 1. Install

```sh
npm install -g geckobridge
geckobridge install
```

Restart your browser. To try [nightly builds](docs/wiki/help/maintenance.md#nightly), replace the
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

For [other clients](docs/wiki/integrations/clients.md#json-configuration), add
a local stdio server with the command `geckobridge` and no arguments.

### 3. Try it

> Open example.com and tell me what the page says.

An agent tab opens and the island shows the work. To share an existing tab, right-click it
and choose **Give to session…** or approve the agent's request.

## Documentation

- [User wiki](docs/wiki/README.md) · [First session](docs/wiki/getting-started/first-session.md) · [Troubleshooting](docs/wiki/help/troubleshooting.md)
- [Configuration](docs/wiki/configuration/settings.md) · [Permissions](docs/wiki/permissions/approvals.md) · [Themes](docs/wiki/customization/themes.md)
- [Updates and migration](docs/wiki/help/maintenance.md) · [Developer guides](docs/development/README.md)

## Security

The bridge runs with browser privileges and can act on your signed-in accounts.
Use trusted clients and review each approval request. GeckoBridge has automated tests and
has not undergone a security audit.

Review [site rules](docs/wiki/permissions/sites.md) and the [security model](docs/development/security-model.md). Report vulnerabilities privately as described in [SECURITY.md](SECURITY.md).

## Contributing

We welcome bug reports, ideas and pull requests. Start with the [contributor guide](CONTRIBUTING.md)
and see the [changelog](CHANGELOG.md) for recent changes.

## License

[MIT](LICENSE). GeckoBridge is an independent project. It is not affiliated with, sponsored by or
endorsed by Mozilla or the Zen Browser team. Firefox is a trademark of the Mozilla Foundation.
Zen, LibreWolf, Floorp, Waterfox and other names belong to their owners and appear here only
to identify compatible browsers.
