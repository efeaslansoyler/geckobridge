# Troubleshooting

Start with `geckobridge doctor` in a terminal. Check the loader, installed
files, running browser and selected profile. Then try the
[first session exercise](../getting-started/first-session.md) on a public page.

## Browser not found

- **No loader:** locate the installation folder containing `application.ini`
  and follow [installation](../getting-started/installation.md). Flatpak
  and Snap builds are unsupported. Install a regular, writable build of the
  browser, run `geckobridge install` again and restart.
- **Loader installed, no running browser:** fully quit and reopen the
  browser. Run `geckobridge doctor` again. On macOS, check the
  [first-launch notes](../getting-started/installation.md#macos).
- **Stopped working after a browser update:** a full app replacement can
  remove the loader. If it's missing, reinstall it for that browser and
  restart. Reconnect your client.

## Platform checks

| Platform | What to try |
|---|---|
| Windows | If the loader is missing, check the installation folder and run the installer again. Watch for the UAC prompt. For a download stuck on user input, check for a native Save dialog. |
| macOS | Complete the first launch from Finder. If a browser update replaced the app, check the loader again. See [macOS setup](../getting-started/installation.md#macos). |
| Linux | Use a writable installation outside Flatpak and Snap, then rerun `geckobridge install`. If Codex can connect to an open window but can't launch one, open it manually or [check the display settings](#codex-cannot-open-a-linux-window). |

## Codex cannot open a Linux window

Start the browser from your desktop and retry the task. If that works,
pass the display variables to GeckoBridge in the existing Codex server
entry and reconnect. Keep the existing command and any other environment
entries.

```toml
env_vars = ["DISPLAY", "WAYLAND_DISPLAY", "XDG_RUNTIME_DIR"]
```

## The island is missing or in another window

- Check [browser selection](../configuration/browsers.md#choose-a-browser)
  and reconnect after changes. Headless modes have no visible island.
- Start a task and check the top center, bottom right and right edge.
  Right-click a tab and inspect **UI layout**. The island hides when idle.
- If the task finished quickly, check **Agent history**. If there's no
  activity, confirm that your client lists GeckoBridge as connected.

## My conversation is missing or a pick never arrived

| Symptom | What to do |
|---|---|
| Conversation missing from **Note / Send** | Start a browser task in that conversation and reopen the destination list. |
| Pick sent but the agent is silent | Check the [delivery hint](../integrations/clients.md). Send a message or ask the agent to list browser tabs, as indicated. |
| Delivery stopped after a Node upgrade | Reinstall any hooks you use. For an immediate workaround, choose **Clipboard** and paste manually. |

## The agent keeps asking or gets denied

1. Run `geckobridge config site list`. Look for a parent domain rule,
   an active allowlist or an override on the current site.
2. Run `geckobridge config get mode`. In custom mode, check
   `geckobridge config permissions`. Some [operations](../reference/permissions.md)
   ask even in auto mode.
3. If the question concerns opening a browser, check the separate
   [launch setting](../configuration/browsers.md#start-a-closed-browser).

## The agent is waiting for me

If the agent is waiting, hover over the pulsing request or check the
browser for a file dialog. After **Take over**, use **Give back**.
After **Stop**, check what already happened before pressing **Resume**.

## Theme changes have no effect

Check that `user.css` is next to the active config. Try a single
[documented token](../customization/themes.md#supported-tokens) inside
`:root`, remove comment markers and save. Wait two seconds and start a
task to see the island.

## Report a problem

Include the OS, browser version, expected result and shortest reproduction
on a public page. Review `doctor` output and redact personal paths before
sharing. Follow the [privacy checklist](../permissions/privacy.md#before-sharing-a-report).
Report security problems [privately](../../../SECURITY.md).

[Back to the wiki](../README.md)
