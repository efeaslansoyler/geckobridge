# Approvals and requests

When the island asks for approval, check the site, tab and action. A page
can contain instructions aimed at your agent. If the request goes beyond
what you asked for, choose **Deny** and review the page.

An approval request has **Allow** and **Deny** buttons. Some requests use
other wording: system clipboard access offers **Allow once** and browser
setting changes offer **Apply once**. A question from an agent is not an
approval. It shows the agent's answer choices or a note field, and
**Cancel** declines to answer. See [respond to a request](../usage/island.md#respond-to-a-request).

See [what agents can access](privacy.md) and the [security model](../../development/security-model.md)
for local files, privileged pages and trust boundaries.

## Before your first task

1. Start with [a public page](../getting-started/first-session.md). Keep personal tabs private.
2. If the agent should start signed out, [choose a fresh profile](../configuration/browsers.md)
   before connecting. A new tab in your usual profile can use your accounts.
3. [Block sensitive domains](sites.md#block-a-domain) and choose **ask**
   if you want to review clicks. Keep the island's **Stop** button within reach to
   stop all agents. The stop shortcut defaults to `Ctrl+Shift+Escape` and can be
   [changed](../configuration/settings.md#keyboard-shortcuts).

## Choose a mode

Right-click a tab, open **Agent settings** and under **Permission mode**
choose **Ask before every action**. Or run `geckobridge config mode ask`.
To restore the default, choose **Automatic · asks before risky actions** or
run `geckobridge config mode auto`.

The island also shows the current mode as a small label: `auto`, `ask` or
`custom`. Click it to switch. `custom` is available only after you create
`permissions.jsonc` (see below). The menu hides **Custom** until then.

| Action on an accessible tab | auto | ask |
|---|---|---|
| Read text or take a screenshot | Allow | Allow |
| Read [cookies or site storage](privacy.md#cookies-and-site-storage) outside `together` mode | Allow | Allow |
| Navigate, click or type ordinary text | Allow | Ask |
| Submit a recognized form or enter a recognized secret | Ask | Ask |
| Upload files or run arbitrary JavaScript | Ask | Ask |
| Read or write the system clipboard | Ask | Ask |

A custom button can send a message or buy something without a recognizable
form submission. Use **ask** to review clicks. To prevent access entirely,
[block the site](sites.md).

An unanswered approval expires after 120 seconds by default. The pending
action is denied. Steps already completed stay in effect.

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

In a headless autonomous session, every `ask` rule becomes `allow`. That
covers the built-in templates, your custom rules and site overrides set to
`ask`, including form submission and JavaScript. There are three exceptions:

- System clipboard operations are always denied.
- Opening a local file and uploading files are denied instead of allowed when
  their rule is `ask`. They need an explicit `allow` in your custom rules.
- Rules that are already `deny` stay denied. Site restrictions remain in force.

No one can answer questions, take a handoff or demonstrate a task in
these modes. The tools `ask_user`, `hand_to_user` and `show_me` return an
error. If a site requires a one-time code, sign in using the visible
`agent` profile first. Close it before switching to `autonomous-agent`.

Before an unattended run, check the [profile](../configuration/browsers.md),
limit sites and review custom rules. The MCP client can still ask before
launching a browser. If a persistent profile was already running, it keeps
its existing behavior. Ask the agent to check the running mode first.

[Back to the wiki](../README.md)
