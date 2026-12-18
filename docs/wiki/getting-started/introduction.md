# Introduction

GeckoBridge lets you work with a coding agent in Zen, Firefox or another
[supported browser](../getting-started/compatibility.md). You give instructions in your
usual chat. In the browser, you can watch the agent work, answer questions and
take control of a tab.

## Choose what to share

Suppose you're working on a checkout page. You can show your agent a layout
problem, ask it to try the checkout flow or let it inspect a cart you already filled.

| What you want | What to do | What the agent gets |
|---|---|---|
| Explain why a button looks wrong | [Pick the button](../sharing/element-picker.md) and send a note. | A snapshot with page details. The pick grants no live access. |
| Try the flow from the beginning | Ask the agent to open the store in a new tab. | A tab it can read and use while you keep browsing. |
| Inspect your current cart | Right-click its tab and choose **Give to session…**. | Live access to that tab, including the contents of your cart. |

## Which accounts can the agent use?

By default, new agent tabs use your browser profile. If you're signed in to a
site, the agent may be signed in there too. Keeping a tab private still lets the
agent open the same site in its own tab with your login.

For a different set of logins, use a [separate profile or container](../configuration/browsers.md).
To keep a site off limits, [block its domain](../permissions/sites.md).

## Stay in control

The [island](../usage/island.md) shows what the agent is doing. You can take
over a tab to sign in yourself or stop all browser automation with the
island's **Stop** button or the [stop shortcut](../configuration/settings.md#keyboard-shortcuts).

The default permission mode lets agents click and type without prompting for
every action. Some buttons can place an order or send a message with a single
click. Choose [ask mode](../permissions/approvals.md) if you want to
review clicks before they happen.

**Next:** [Install GeckoBridge](installation.md) or [try your first session](first-session.md).

[Back to the wiki](../README.md)
