# Browsers and profiles

Start with the account the agent should use. Then choose whether you want
to see the browser window.

| I want… | Mode | What survives the session |
|---|---|---|
| My usual visible browser | `together` | Your normal profile and logins |
| A visible browser with separate accounts | `agent` | A dedicated persistent profile |
| A visible test window | `scratch` | Temporary data is deleted when the browser exits |
| A fresh headless run | `autonomous` | Temporary data is deleted when the browser exits |
| A headless run with saved agent logins | `autonomous-agent` | The same profile as `agent` |

In [autonomous modes](../permissions/approvals.md#autonomous-browsing), most
actions that would ask for approval proceed automatically. Review the rules
before using saved logins.

## Choose a browser

With several browsers open, new sessions normally use the last focused one.
To pin Zen and a registered profile called Default, run:

```sh
geckobridge config browser Zen --profile Default
geckobridge doctor
```

Reconnect the client. To return to automatic selection, run
`geckobridge config browser clear` and reconnect. If it keeps choosing the
same browser, check the client's [arguments and environment](../reference/files.md).
They take priority over your settings.

You can also use the installation folder containing `application.ini`
as the browser name. The profile can be a registered name or an absolute
directory. A running, unregistered profile also matches its folder name.
An existing session stays with its browser and reports replacement.

## Use a dedicated profile

Run `geckobridge config browser-mode agent` and reconnect. Sign in only to
the accounts needed for the task. To go back, set the mode to `together`
and reconnect. Your dedicated profile keeps its logins.

Before switching between `agent` and `autonomous-agent`, close the dedicated
browser. An already open profile keeps its current window and permission
behavior. A browser started for a dedicated profile normally closes about
two minutes after the last session leaves.

## Containers and Zen workspaces

In `together` mode, right-click a tab and choose **Agent settings → Open
agent tabs in clean container**. New agent tabs use a container called
**Agent**. It separates cookies and site storage within your profile.
History and extensions still belong to the profile. Tabs in the same
container can share logins with one another.

Set a custom container with `geckobridge config container Work`. For a
single clean tab, ask the agent to open one with `clean: true`.

In Zen, use `geckobridge config workspace Agents` to keep new agent tabs in
a separate space. A workspace organizes tabs without separating accounts.
Use `geckobridge config workspace current` or `geckobridge config container off`
to restore the respective defaults.

## Start a closed browser

On Linux, macOS and Windows, the client can ask to open the browser on demand.
Choose **Open** for one launch or **Always open** to remember it.
Use `geckobridge config launch ask` to restore the prompt.
With automatic selection and no running browser, the first detected
installation (Zen first) opens with its default profile. It needs the loader.
If your client can't display the prompt, open the browser manually or
choose a startup rule.

Use `geckobridge config launch allow` to start automatically or
`geckobridge config launch deny` to prevent startup. This setting applies
in every mode. Old `browser.launch` entries in `permissions.jsonc` are
ignored. See [visible startup in Codex](../../development/integrations/codex.md#starting-a-visible-browser-from-codex).

[Back to the wiki](../README.md)
