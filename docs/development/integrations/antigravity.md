# Antigravity CLI delivery

See the [client setup guide](../../wiki/integrations/clients.md#antigravity-cli). Run
`geckobridge hooks install` to register the hook.

Antigravity CLI receives pending browser items on the next invocation.
The MCP process has no conversation ID to advertise, so the browser can
match the hook to the client process.

## Hook registration

[The hook installer](../../../src/hooks.ts) looks for
`~/.gemini/antigravity-cli`. It writes a `geckobridge` entry with a
`PreInvocation` command in `~/.gemini/config/hooks.json`. The command
uses absolute Node and package paths. Reinstall the hooks after changing
Node installations.

The installer backs up an existing file before writing changes. It removes
a legacy `zen-browser` entry only when every registered pre-invocation
command there belongs to GeckoBridge.

## Match and deliver

1. [The MCP subscription](../../../src/server.ts) reports its client PID
   and whether the hook is installed.
2. The hook calls `inbox_take` with its client PID and a valid conversation
   ID if supplied. [Client detection](../../../src/claude.ts) skips known
   launchers so both sides can identify the same process.
3. [The browser](../../../browser/main.js) checks for an exact session ID
   first. Otherwise it matches the supplied PID against subscriptions
   without a conversation ID. Matching arbitrary ancestors could deliver a
   nested client's pick to its parent.
4. The hook places pending text in `injectSteps[0].systemMessage.systemMessage`.
   An empty inbox or a failed browser call produces no hook output.

The next browser tool result can collect the item before the hook runs.
See [hook tests](../../../test/hooks.test.mjs) for process matching, output
shape and configuration updates.
