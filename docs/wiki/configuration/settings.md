# Configuration

Right-click a tab and choose **Agent settings → Show config file…** to find
your settings. In a terminal, run `geckobridge config path`. Both lead to the
active configuration, normally `config.jsonc`.

## Make a change

Try moving the island to the corner. Check the current value first so you
can restore it later.

```sh
geckobridge config get ui.layout
geckobridge config set ui.layout corner
```

Start a browser task and look in the bottom right. To restore the default,
run `geckobridge config set ui.layout island`. You can also use the
**UI layout** tab menu.

For several changes, run `geckobridge config edit`. Merge the keys you want
into the existing file. Keep any other settings and the local `$schema` link.

```json
{
  "ui": { "layout": "corner" },
  "notifications": { "enabled": true, "when": "always" },
  "timeouts": { "approvalSeconds": 90 }
}
```

Comments and trailing commas are allowed. The editor command checks the
file when the editor exits. `geckobridge config`, `get`, `set`, `--json`
and `config edit` warn about unknown keys. Run `geckobridge config --json`
to inspect effective values including defaults.

Most CLI and browser writes regenerate the file. Your own comments and
formatting are replaced by the standard ones, and unknown keys are kept.
The **UI layout** tab menu is the exception: it edits only the layout value
in an existing file and keeps your formatting.

## Example configuration

For a visible agent profile, prompts before clicks and a separate workspace
in Zen, start with this complete example. Replace the browser name if needed.
The blocklist entry covers the example domain and its subdomains.

```json
{
  "$schema": "./config.schema.json",
  "mode": "ask",
  "browser": "Zen",
  "profile": null,
  "browserMode": "agent",
  "launch": "ask",
  "workspace": "Agents",
  "container": null,
  "sites": {
    "mode": "blocklist",
    "blocklist": ["example.org"],
    "allowlist": [],
    "overrides": {}
  },
  "language": "auto",
  "ui": { "layout": "sidebar" },
  "notifications": { "enabled": true, "when": "background" },
  "shortcuts": { "stop": "Ctrl+Shift+Escape", "pick": "Ctrl+Shift+F" },
  "timeouts": { "approvalSeconds": 120 },
  "activity": { "enabled": true, "maxSizeMB": 5 }
}
```

If you still have `config.json`, the next settings write, **Show config file…**
or `geckobridge config edit` creates `config.jsonc` from it. The original
stays in place. Install refreshes the local schema for offline completion.

## All options

A dot separates nested keys. For example, `ui.layout` means `layout` inside
`ui`. Browser UI and permission changes apply live. Reconnect your client
after changing the browser, profile or browser mode.

| Option | Default | Values and effect |
|---|---|---|
| `browser` | `null` | Application name or installation folder. Automatic when unset. |
| `profile` | `null` | Profile name or absolute path in `together` mode. |
| `browserMode` | `together` | `together`, `agent`, `scratch`, `autonomous` or `autonomous-agent`. [Compare modes](browsers.md). |
| `launch` | `ask` | `ask`, `allow` or `deny` startup when the browser is closed. |
| `workspace` | `null` | Zen workspace name. Defaults to the current space. |
| `container` | `null` | Container name for new agent tabs in `together`. Defaults to your logins. |
| `mode` | `auto` | [Approval mode](../permissions/approvals.md) for actions. Choose `auto`, `ask` or `custom`. |
| `sites.mode` | `blocklist` | Active [site list](../permissions/sites.md), `blocklist` or `allowlist`. |
| `sites.blocklist` | `[]` | Array of excluded domains. |
| `sites.allowlist` | `[]` | Array of permitted domains. |
| `sites.overrides` | `{}` | Domain names mapped to `ask` or `auto`. Replaces custom rules on matching sites. |
| `language` | `auto` | Follow the browser and CLI locales or force `en` or `tr`. |
| `ui.layout` | `island` | `island`, `corner` or `sidebar`. [Compare layouts](../usage/island.md#move-the-island). |
| `notifications.enabled` | `true` | Set to `false` to disable desktop alerts. |
| `notifications.when` | `background` | `background` for unfocused windows or `always` for both. |
| `shortcuts.stop` | `Ctrl+Shift+Escape` | Stop all agents in the browser, same as **Stop** on the island. |
| `shortcuts.pick` | `Ctrl+Shift+F` | Start or cancel a pick. |
| `timeouts.approvalSeconds` | `120` | Wait 15–600 whole seconds. An unanswered approval is denied. |
| `activity.enabled` | `true` | Set to `false` to stop writing new history entries. |
| `activity.maxSizeMB` | `5` | Rotate the activity log at 1–50 MB, in whole numbers. |

## Keyboard shortcuts

Combine a modifier such as Ctrl, Shift, Alt or Meta with a key. If another
app uses the picker shortcut, try `geckobridge config set shortcuts.pick Alt+Shift+K`.
Set the value to `null` or an empty string to disable it. You can still
right-click a page and choose **Show to agent…**.

The stop shortcut is configurable the same way. If your system or another
app uses `Ctrl+Shift+Escape`, change `shortcuts.stop` or press **Stop** on the
island instead. The island's Stop tooltip shows the shortcut currently set.

## Notifications

If you miss approvals while the browser is focused, set
`geckobridge config set notifications.when always`. Leave alerts enabled.
To quiet the desktop while keeping island prompts, run
`geckobridge config set notifications.enabled false`. This leaves your
approval rules unchanged.

[Back to the wiki](../README.md)
