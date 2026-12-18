# OpenCode delivery

See the [client setup guide](../../wiki/integrations/clients.md#opencode). Run
`geckobridge hooks install` to register the plugin.

[The installer](../../../src/opencode.ts) writes `geckobridge.js` under
`$XDG_CONFIG_HOME/opencode/plugins`, normally `~/.config/opencode/plugins`.
The plugin runs inside OpenCode, where it can observe chat messages.

## Select the receiving chat

On each `chat.message`, the plugin remembers the session ID, agent and
model. When a browser event arrives, it calls `session.promptAsync` with
those values. Several chats in one process share this destination. The
most recent message decides which chat receives the next push.

## Connect the processes

[The MCP server](../../../src/server.ts) checks that `OPENCODE_PID`
matches its parent PID and that the plugin is installed. The plugin listens
on a PID-specific Unix socket or Windows named pipe. The MCP process sends
a JSON line containing the message and waits for `ok`.

Before the first chat message the plugin has no destination. It declines
the push, leaving the item in the browser inbox. The next `chat.message`
requests pending text with `inbox_take` using the plugin process ID and
appends it to the first text part if present.

See [OpenCode tests](../../../test/opencode.test.mjs) for routing and
installer behavior.
