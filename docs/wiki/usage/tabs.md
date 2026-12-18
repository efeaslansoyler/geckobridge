# Working with tabs

Ask your agent to open a new tab when it can start from a URL. Share an
existing tab when the current state matters, such as a search with several
filters applied.

## Share an existing tab

1. Right-click the tab and choose **Give to session…**.
2. Select the conversation that should have access.
3. Tell the agent what to do. For example, “Summarize the visible results
   and leave the filters alone.”

You can also ask the agent to request your tab. Check the title and the
requesting session before approving. Agents can normally see open tab titles
and addresses before you grant access. They need access to read page content.

Sharing keeps your current login and form state. If the agent only needs to
see a small area, [send a pick](../sharing/element-picker.md) instead.

## Work with multiple agents

On an agent tab, the menu changes to **Share with session…**. Choose a second
conversation to let both agents use the same page. Switch between agents on
the [island](island.md) to see who is working.

Agents take turns, but they see each other's changes. If one agent sorts a
table while another compares rows, the row order can change between steps.
Give each agent a separate tab for independent work. Separate tabs can still
share a login and cart. Use [different profiles](../configuration/browsers.md)
when the accounts must stay separate.

An agent can hold a shared tab for 1–10 minutes to finish a sequence.
If the other agent reports a hold, let the first finish or choose **Remove
hold** in the tab menu. Ask the second agent to read the page again before
continuing. A hold can also cover other tabs on the same origin. If one agent
leaves a shared tab, the others can keep using it.

## Take over or end access

- **Just for a moment:** switch to the tab and choose **Take over**. Complete
  the step yourself, then **Give back**. Other agents on that tab must wait too.
- **For everyone:** right-click the tab and choose **Take back from agent**.
  This interrupts work on that tab and removes all its agents. The tab stays open.
- **Across the browser:** use [Stop](island.md#take-control). Review the page
  before resuming. An action may already have reached the site.

![The island confirms you have control and offers a note field beside Give back](../../media/island-give-back.png)

When you see **you have control**, hover over the row to leave an optional
note. Check the page for anything private before you give it back.

Taking back a tab leaves the site available in other tabs. To restrict the
whole domain, use [site rules](../permissions/sites.md).

## Review activity

Right-click a tab and open **Agent history** for recent actions there. Use
**Full history…** to see the wider sequence. Check the session, destination
and any error before asking an agent to repeat an action.

See [local data](../permissions/privacy.md) to limit or disable history.

[Back to the wiki](../README.md)
