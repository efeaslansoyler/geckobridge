# Connect your agent

Start with [client setup](../getting-started/installation.md#connect-your-agent).
Run the [first session exercise](../getting-started/first-session.md) to
confirm the agent can use your browser. Sending a pick in the other direction
depends on the conversation and the client's delivery options.

## Send a pick to a conversation

Open the [picker](../sharing/element-picker.md) on a public page, select
one heading and open **Note / Send**. Check the destination and its delivery
hint before sending.

| Destination label | What to do |
|---|---|
| **now** | Send the pick and check the conversation. Codex can queue it for a later turn. |
| **when you write** | Send a follow-up in that conversation, such as “Which heading did I send?” |
| **on its next action** | Ask the agent to list its GeckoBridge tabs. The pick arrives with the next browser tool result. |

Check the island after sending. If immediate delivery fails, the notice
tells you whether to write a message, request a browser action or paste
from the clipboard. Choose **Clipboard** yourself when the destination
is missing.

## Claude Code

Run `claude mcp add --scope user geckobridge -- geckobridge` once.
For delivery with your next prompt, install the hooks below. For immediate
delivery in a supported interactive session, start Claude Code with
`claude --dangerously-load-development-channels server:geckobridge`.
Use this development channel only with a trusted installation. Print mode
and SDK sessions use other delivery paths.

## Codex

Run `codex mcp add geckobridge -- geckobridge`, reconnect and try a browser task.
Use the destination for the conversation you're working in. Codex can queue
the message for that conversation. A queued message may still be waiting
for the agent to read it.

If the conversation is missing, run a browser task in it first. Install the
hooks below if needed, review them in `/hooks` and start a new session.
See [Codex integration](../../development/integrations/codex.md) for conversation discovery and
sandbox troubleshooting.

## T3 Code

Add GeckoBridge as a local stdio server for the provider you use. Start a
browser task from the intended thread. When the client supplies its own T3
thread context, a pick can arrive as the thread's next turn. A separate
client launched inside a terminal can lack that connection. Check the
destination before sending or use **Clipboard**. On Windows, direct T3
delivery is unavailable. Follow the destination hint instead.

## OpenCode

Configure the local command `geckobridge` with no arguments. The hook
installer adds an OpenCode plugin. Send a message in the intended session
before sending a pick. The plugin uses the session you most recently wrote
to, so check which one that is when switching projects.

## Antigravity CLI

Start Antigravity CLI once so its configuration directory exists. Connect
GeckoBridge as a local stdio server, then run `geckobridge hooks install`.
Send a pick to that client and follow up in the same running CLI process.
Delivery uses the next invocation. If you restarted the CLI, check the
destination again before sending.

## Other MCP clients

Use the [JSON examples](#json-configuration) if
your client uses a server list. Without immediate delivery or a prompt
hook, pending items can arrive with the next browser tool result.

## Hooks and skills

| Optional command | When to use it |
|---|---|
| `geckobridge hooks install` | Set up supported client hooks and the OpenCode plugin for delivery. |
| `geckobridge codex-hooks install` | Install only the Codex hooks. |
| `geckobridge skill install` | Give new Claude Code and Codex sessions guidance on using browser tools. |

Run `geckobridge doctor` to check detected integrations. Reinstall hooks
after switching Node versions because they store executable paths. Replace
`install` with `uninstall` in the corresponding command to remove an extra.

## JSON configuration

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

To give just this client a separate visible profile, add an argument
list to the server entry. Reconnect, request a browser task and approve startup if prompted.
Check that a dedicated browser opens.

```json
{
  "mcpServers": {
    "geckobridge": {
      "command": "geckobridge",
      "args": ["--browser-mode", "agent"]
    }
  }
}
```

[Back to the wiki](../README.md)
