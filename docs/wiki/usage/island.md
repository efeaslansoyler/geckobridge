# The agent island

The island is the strip that appears at the top of your browser while an
agent works. Click the activity to jump to the agent's tab, or hover over it
to see the page without leaving your own tab.

![Island showing the active agent, two session icons, auto mode, Take over and the square Stop button](../../media/island-working.png)

The square at the far right stops all agents. The arrows switch between
active agents without changing which browser tab you're viewing.

## Watch a task from another tab

1. Hover over the island. If several agents are working, use the arrows or
   agent icons to find the one you want.
2. Expand **Recent steps** to see the last six actions, how long each took
   and whether it succeeded. Choose **History ↗** for the full log.
3. Click **Pop out** to keep the preview in view as you switch tabs or Zen
   workspaces. Drag the floating window to move it or resize it to fit.

You can also right-click an agent tab and choose **Watch in pop-out**.
Double-click the preview or choose **Go to tab** to switch to it.

The pop-out hides while you're looking at the tab it mirrors. Switch away
to see it again. Taking over or taking back that tab closes the pop-out.

## Respond to a request

Read the proposed action before approving it. If a request shrinks to a
pulsing line while you're looking at the page, hover over the line to
expand it again. The request stays open while you type a note.

If the agent asks you to do something yourself, such as entering a one-time
code, complete the step on the page and press **Done**. Choose **Cancel** if
you can't complete it.

![Codex asking a question above a separate tab that the user has taken over](../../media/island-question.png)

Check the agent name above the question. In this example, Codex is asking
for a choice while you still control Claude's tab.

## Take control

| Your goal | Control | What happens |
|---|---|---|
| Sign in privately, then let the agent continue | **Take over** on the current agent tab | Interrupts work on that tab. Agents can't read or use it until you choose **Give back**. Other tabs keep working. |
| Keep the tab | Right-click the tab → **Take back from agent** | Removes access for every agent sharing that tab. You decide whether to share it again. |
| Stop all agents in this browser | **Stop** on the island or **Ctrl+Shift+Esc** | Cancels browser work and blocks new actions until you press **Resume**. |

Before choosing **Give back**, check what's visible on the page. Hover over
the row to leave a note such as “I'm signed in now. Continue from the orders
page.” The agent will need to read the page again.

![Stopped island with separate Resume and Give back controls](../../media/island-stopped.png)

If you stopped automation during a takeover, **Resume** and **Give back**
are separate decisions. **Resume** lets agents use the browser again. It won't undo a click or replay
an interrupted task. Check the page before asking the agent to retry.

## Check the running version

Hover over the active island. **In sync** compares the running version to
the installed files. **Update pending** waits for work to finish. Use
**Reload bridge** to retry an idle reload after a failure. See [updates](../help/maintenance.md).

## Move the island

Right-click a tab and choose **UI layout**. The change applies to all windows
immediately, even during a task.

| Layout | Position | When to use it |
|---|---|---|
| Island | Top center | Keep controls compact and preview the tab on hover. |
| Corner | Bottom right, opens upward | Keep the top of the page clear. |
| Sidebar | Right edge | Keep requests open and recent steps expanded. |

All three hide when idle. You can also [change the colors and corners](../customization/themes.md).

[Back to the wiki](../README.md)
