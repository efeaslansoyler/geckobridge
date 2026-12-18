# Documentation

## User wiki

[Getting started](wiki/getting-started/introduction.md) · [Installation](wiki/getting-started/installation.md) · [Your first session](wiki/getting-started/first-session.md)

Browse the [GeckoBridge Wiki](wiki/README.md) to learn how to watch an agent,
share a tab, send a pick and control which sites agents can use.

## Reference guides

| Guide | What it covers |
|---|---|
| [Installation reference](installation.md) | Requirements, connecting clients, hooks and the skill, updating, uninstalling |
| [Browsers, profiles and modes](browsers.md) | Choosing a browser, agent and headless profiles, starting the browser on demand |
| [Browser workflows](browser-workflows.md) | Tabs, the island, sending picks, recording recipes, clipboard, extensions and downloads |
| [Permissions and security](permissions.md) | Approval modes, custom rules, site lists and the local trust boundary |
| [Browser diagnostics](browser-diagnostics.md) | Page and screenshot diffs, inspection, network and HAR, and local Web Vitals |
| [Browser compatibility](browser-compatibility.md) | Weekly headless checks on Linux, Windows and macOS ARM64, tested builds and observed limits |
| [Codex integration](codex.md) | Conversation identity, hooks, pick delivery and socket access |
| [Feature comparison](feature-comparison.md) | Shared-browser tools, Gecko alternatives and general automation |
| [Browser token benchmark](browser-benchmark.md) | Reproducible Codex runs, per-attempt data and [reliability scenarios](browser-benchmark.md#reliability-scenarios) |

## Contributor guides

| Guide | What it covers |
|---|---|
| [Architecture](architecture.md) | MCP server, browser bridge, actors, transport, sessions and permissions |
| [Gecko pitfalls](gecko-pitfalls.md) | Browser behavior to check before debugging |
| [Testing and debugging](testing.md) | Unit tests, every live check, the isolated sandbox and where to look when something breaks |
| [Versions and releases](releasing.md) | Changelog rules, choosing the next version and the release steps |

See [Contributing](../CONTRIBUTING.md) for development setup, the edit loop and the pull
request workflow.
