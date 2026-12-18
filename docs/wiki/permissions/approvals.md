# Approvals and requests

When the island asks for approval, check the site, tab and action. A page
can contain instructions aimed at your agent. If the request goes beyond
what you asked for, decline it and review the page.

See [what agents can access](privacy.md) and the [security model](../../development/security-model.md)
for local files, privileged pages and trust boundaries.

## Choose a mode

Right-click a tab and open **Agent settings**, or run
`geckobridge config mode ask`. Use `geckobridge config mode auto` to restore
the default.

| Action on an accessible tab | auto | ask |
|---|---|---|
| Read text or take a screenshot | Allow | Allow |
| Navigate, click or type ordinary text | Allow | Ask |
| Submit a recognized form or enter a recognized secret | Ask | Ask |
| Upload files or run arbitrary JavaScript | Ask | Ask |
| Read or write the system clipboard | Ask | Ask |

A custom button can send a message or buy something without a recognizable
form submission. Use **ask** to review clicks. To prevent access entirely,
[block the site](sites.md).

An approval covers the listed steps in their current context. A navigation
or change of access can require another prompt. When an agent asks you to
perform a step yourself, follow the [island instructions](../usage/island.md#respond-to-a-request).

## Customize individual actions

Suppose you want the usual prompts but never want agents to upload files.

1. Run `geckobridge config permissions init` to create the template if you
   don't have one. Use `geckobridge config permissions init ask` for a stricter starting point.
2. Open `permissions.jsonc` next to your config. Find `file_upload` inside
   `rules` and change its value to `"deny"`. Keep the other entries.
3. Run `geckobridge config permissions` to inspect the file, then
   `geckobridge config mode custom` to activate it.
4. Check [site overrides](sites.md#change-one-sites-approval-mode). An
   override replaces your custom rules on that host, including this denial.

See [all permission operations](../reference/permissions.md) for the exact keys and defaults.

A minimal file for this example looks like this:

```json
{
  "base": "auto",
  "rules": { "file_upload": "deny" }
}
```

Omitted operations follow the base. Use `allow` to skip a prompt, `ask` to
review the action, or `deny` to refuse it. An invalid custom file blocks
operations. Switching to a built-in mode stops using the custom file.

## Autonomous browsing

In a headless autonomous session, actions that normally ask become allowed,
including form submission and JavaScript. System clipboard access stays
blocked. Local files and uploads require explicit custom allows. Site
restrictions and applicable denials remain in force.

Before an unattended run, check the [profile](../configuration/browsers.md),
limit sites and review custom rules. The MCP client can still ask before
launching a browser. If a persistent profile was already running, it keeps
its existing behavior. Ask the agent to check the running mode first.

[Back to the wiki](../README.md)
