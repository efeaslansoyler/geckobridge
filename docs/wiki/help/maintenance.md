# Updates, migration and removal

## Update

Finish any recordings and browser tasks. Run
`npm install -g geckobridge@latest`, then reconnect your MCP client.
The server copies newer files and asks the browser to load them after
five seconds without tool calls.

Hover over the working island to check the bridge version. **Update pending**
can mean a watch, recording, network capture or override is still active.
Finish that work and compare versions with `geckobridge doctor`.
If activation failed, [check the installation](troubleshooting.md)
before restarting.

For nightly builds or a deliberate downgrade, follow the
[version switching instructions](../../installation.md#update).

## Migrate from zen-browser-mcp

The old package used different names for the server, paths and environment
variables. Follow the [migration checklist](../../../README.md#migrating-from-zen-browser-mcp)
to replace the client entries and move the settings and recipes you need.
Run `geckobridge doctor` afterward to identify leftovers.

## Uninstall

Remove optional hooks and skills while the CLI is still available. Then
remove the loader and package in the [documented order](../../installation.md#uninstall).
Restart the browser and remove the server entry from each client.

Settings, history and recipes remain on disk. Review the
[local data locations](../reference/files.md) before deciding what to keep.

[Back to the wiki](../README.md)
