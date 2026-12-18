# Your first session

Try a public page first. You'll see where your agent works and how to review
what it did. You can leave your own tabs alone throughout this exercise.

## Open a page

After [installation](installation.md), keep your browser open and send this
message in a new conversation with your agent:

> Use GeckoBridge to open https://example.com in a new tab. Tell me the
> heading and where the link goes. Leave the tab open.

Watch the top of the browser window. The **island** appears while the agent
works. Click the activity to switch to its tab. Agent tabs and tabs you
share normally show a thin colored line on the tab. Other tabs don't. If your
browser theme hides the line, use the island or **Agent history** to find
the tab.

In the default `auto` mode, opening a page and reading it needs no approval,
so you probably won't see a request. To see one, run
`geckobridge config get mode` to note the current mode, then
`geckobridge config mode ask` and repeat the task in a new conversation turn.
Navigating to the page should now ask first. Check the action and
destination, then choose **Allow** or **Deny**. Afterwards restore your
previous mode, for example `geckobridge config mode auto`.

The page heading should be **Example Domain**. Compare the agent's answer with
the page. You can hover over the link to check its destination without opening it.

## Review the work

The island hides when idle, so a quick read can finish before you see it.
Right-click the agent's tab and open **Agent history** to see recent actions
on that tab. Choose **Full history…** to see activity across tabs.

## Take back or share a tab

Right-click the tab and choose **Take back from agent**. The page stays open.
All agents sharing the tab lose access and any work still running there stops.

If you want the agent to work on it again, right-click the tab, choose
**Give to session…** and select the conversation. You can also ask the
agent to request the tab and review the request in the browser.

## If the exercise didn't work

| What happened | What to check |
|---|---|
| The agent answered without opening a tab | Check that your client lists GeckoBridge as a connected MCP server. Reconnect it and ask the agent to use GeckoBridge again. |
| No browser connected | Fully quit and reopen the browser, then [check the installation](installation.md#check-the-browser). |
| A different browser opened the page | [Choose a browser and profile](../configuration/browsers.md#choose-a-browser), then reconnect the client. |
| The page opened but you missed the island | Check **Agent history** on that tab. The island appears again on the next request. |

**Next:** [Watch and control your agent](../usage/island.md) or
[send it part of a page](../sharing/element-picker.md).

[Back to the wiki](../README.md)
