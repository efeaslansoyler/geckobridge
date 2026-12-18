# CLI commands

Run `geckobridge --help` for the command list and `geckobridge --version`
for the installed package version. Your MCP client starts `geckobridge`
without arguments to serve browser tools.

## Setup and maintenance

| Command after `geckobridge` | Purpose |
|---|---|
| `install` | Install loaders for detected browsers and copy bridge files. Use `--browser <dir>` for one installation. |
| `doctor` | Check loaders, versions, client integrations and browser selection. |
| `hooks install` / `hooks uninstall` | Manage [delivery hooks and the OpenCode plugin](../integrations/clients.md). |
| `codex-hooks install` / `codex-hooks uninstall` | Manage only Codex hooks. |
| `skill install` / `skill uninstall` | Manage the agent guide for Claude Code and Codex. |
| `recipes list` / `recipes show <id>` | Find and inspect [saved recipes](../sharing/recipes.md). |
| `recipes rm <id>` | Permanently remove a saved recipe. |
| `reset-agent-profile --browser <name>` | Delete the closed persistent agent profile, including its logins and site data. |
| `uninstall` | Remove the browser loader and bridge files. See [full removal](../help/maintenance.md#uninstall). |

## Configuration commands

Prefix each entry with `geckobridge config`. For example, run
`geckobridge config get ui.layout`. See [all options](../configuration/settings.md#all-options)
for keys, values and defaults.

| Command | Purpose |
|---|---|
| No arguments / `--json` | Show settings or effective JSON. |
| `path` / `edit` | Locate the file or edit and validate it. |
| `init` | Create a missing config. Adding `--reset` replaces existing settings with defaults. |
| `get <key>` / `set <key> <value>` | Read or change a setting. Use the editor for lists and groups. |
| `browser <name> --profile <profile>` / `browser clear` | Choose a browser with an optional profile or restore automatic selection. |
| `browser-mode [mode]` / `launch [rule]` | Read or set the profile mode or startup rule. |
| `workspace <name>` / `container <name>` | Set defaults for new tabs. Use `current` for workspace or `off` for container to reset. |
| `mode <mode>` | Choose `auto`, `ask` or `custom`. |
| `permissions init [base]` / `permissions` | Create or inspect the [custom template](../permissions/approvals.md#customize-individual-actions). |
| `site list` / `site mode <list>` | Inspect [site rules](../permissions/sites.md) or activate a list. |
| `site block <domain>` / `site unblock <domain>` | Add or remove a blocklist entry. |
| `site allow <domain>` / `site disallow <domain>` | Add or remove an allowlist entry. |
| `site rule <domain> <mode>` | Set `ask` or `auto`, or remove the override with `clear`. |

[Back to the wiki](../README.md)
