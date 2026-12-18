# Claude Code delivery

For [setup](../../wiki/integrations/clients.md#claude-code), register the MCP
server first. For a missing pick, determine which path the session advertised.

## Interactive channel

[Channel detection](../../../src/claude.ts) checks the client process for a
channel flag and `server:geckobridge`. Print mode (`-p` or `--print`) and
stream-json input disable automatic detection. A nonempty
`GECKOBRIDGE_CHANNEL` overrides detection, with `1` enabling the channel.

When enabled, [the server](../../../src/server.ts) declares the experimental
`claude/channel` capability and forwards content and metadata through
`notifications/claude/channel`. This route takes priority over T3 and
OpenCode. Forcing detection cannot make an incompatible client handle it.

## Prompt hook

The MCP subscription reports `CLAUDE_CODE_SESSION_ID` when available.
Running `geckobridge hooks install` registers a
[`UserPromptSubmit` hook](../../../src/hooks.ts) in Claude's settings. The hook reads the session ID from its input,
asks the browser for pending items via `inbox_take` and returns them as
`hookSpecificOutput.additionalContext`. Missing or invalid IDs produce no
hook output. The next browser tool result can also collect pending items.

Check [channel tests](../../../test/claude-channel.test.mjs) for argument
handling and [hook tests](../../../test/hooks.test.mjs) for delivery without
a live conversation.
