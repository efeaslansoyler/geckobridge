# T3 Code delivery

See the [client setup guide](../../wiki/integrations/clients.md#t3-code).

[Thread detection](../../../src/delivery.ts) needs both `T3CODE_THREAD_ID`
and `T3CODE_CLI_PATH`. The ID must contain 8–80 letters, digits, underscores
or hyphens. Claude channel detection takes precedence.

## Codex-backed threads

[Client identification](../../../src/server.ts) runs first. When the client name
matches `codex`, or `GECKOBRIDGE_AGENT` does, the server starts the
[Codex watcher](codex.md) and returns before it subscribes with a T3 route.
Such a thread uses Codex delivery, even though T3 variables are present.
Other clients keep the T3 route described here. The check covers only the
identity Codex reports. It does not inspect which provider T3 selected.

## Reject inherited thread context

An agent launched from a T3 terminal or another agent can inherit the
outer thread's variables. [The ancestry check](../../../src/claude.ts)
rejects a matching thread ID above the client. It also declines the route
when the immediate parent cannot be inspected, is systemd or has PID 1.
A persistent wrapper can make a direct launch look nested.

On Windows, the server cannot inspect the parent environment. The check
therefore disables direct T3 delivery. Browser tools still work. Check the [inbox fallback](../architecture.md#sending-to-a-session-browser--agent)
before diagnosing a missing MCP connection.

## Send the next turn

The server launches the supplied CLI with `thread send <thread> -` and
writes the message to stdin. The `[geckobridge]` prefix identifies the
source. Page content remains untrusted and any metadata follows the body.
The command has a 30-second timeout. A nonzero exit or timeout rejects
the delivery attempt. The item stays in the browser inbox for later collection.

Use [delivery tests](../../../test/delivery.test.mjs) to check thread
selection and stdin handling without sending a real message.
