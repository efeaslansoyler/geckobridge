# Updates, migration and removal

## Update

Finish any recordings and browser tasks. Run
`npm install -g geckobridge@latest`, then reconnect your MCP client.
The server copies newer files and asks the browser to load them after
five seconds without tool calls.

Hover over the working island to check the bridge version. **Update pending**
can mean a watch, recording, network capture or override is still active.
Finish that work and compare versions with `geckobridge doctor`.

If a reload fails, the bridge tries to resume the previous version in memory. The new files
remain on disk; check the installation with `geckobridge doctor` before restarting the browser.

An older server will not automatically replace newer files. To intentionally downgrade,
install the desired package, run `geckobridge install` again for your browser, then
reconnect. Avoid mixing clients that launch different package versions.

The server updates an installed skill for new sessions. It preserves newer
versions and local edits. If `doctor` reports a modified skill, back up any
changes you want to keep before replacing it with `geckobridge skill install`.

### Nightly

To try unreleased MCP changes, run `npm install -g geckobridge@nightly` and reconnect the
MCP client. For a first install, follow the [installation guide](../getting-started/installation.md). Repeat the npm command
to update manually. A successful main push can produce a new nightly at any time.

To return to stable, run `npm install -g geckobridge@latest`, then `geckobridge install`
for the same browser and reconnect. Finish browser work before switching versions.

## Migrate from zen-browser-mcp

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
   [`~/.config/geckobridge/config.jsonc`](../configuration/settings.md). Copy `permissions.jsonc`
   alongside it and move any `browser.launch` preference to `launch` in `config.jsonc` (default
   `ask`). Copy `~/.local/state/zen-mcp/recipes` to `~/.local/state/geckobridge/recipes`.
   On Windows, these folders are under `%APPDATA%` and `%LOCALAPPDATA%`.

Run `geckobridge doctor` to find leftovers and the commands to fix them.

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

[Back to the wiki](../README.md)
