# Browser tool workflows

Use the [tool index](tools.md) to identify the operation and the
[permission table](permissions.md) to check the built-in templates.
For the browser controls, see [working with tabs](../usage/tabs.md).

## Sessions and tabs

`tabs_context_mcp` separates the caller's tabs, other sessions' agent tabs
(`agentTabs`), and open user tabs (`userTabs`). The latter includes tab metadata.
Live page access needs tab membership. Use **Give to session…** from the tab
menu or approve a `request_tab` call. **Share with session…** adds a member to
an agent tab. **Take back from agent** revokes access for all members and
cancels their active work.

Sessions take turns in a shared tab. `tab_work` posts short task notes and can
hold a tab for an uninterrupted sequence. Read the page again when a result
reports `pageChanged`. A session that closes a shared tab leaves it while
other members can keep working. The [architecture](../../development/architecture.md#sessions-and-tab-access)
describes the hold, lock and reconnect behavior.

## Read and act on a page

- For a known new URL, call `tabs_create_mcp` with `url` to open it and wait for load in
  one call. Without `url`, it opens an empty tab. For an existing agent tab, use `navigate`
  with a URL, `"back"`, or `"forward"`. Opening a new tab with a URL uses the same navigation
  permissions and site rules. If navigation is refused after tab creation, the error includes
  the new tab ID so the agent can close it.
- Add `read: "all"` for text and controls or `read: "interactive"` for controls only.
  The response contains tab metadata followed by the `read_page` output, capped at 8,000
  characters, with refs ready for clicks and form input. The read uses the destination
  page's permissions and leaves diff baselines alone. By default the result is tab metadata.
- Use `read_page`, `find`, or `get_page_text` to understand a page. Prefer
  element refs for clicks and form actions. A covered-target error identifies
  the blocker when the browser can resolve it.
- Use `navigate`, `computer`, `form_input`, and `file_upload` to work on a page.
  `browser_batch` runs several steps in sequence and stops at the first error.
- A click confirms which element received input. Verify the expected page change before
  retrying or reporting success. For example, after sorting a list, use `wait_for` with
  `selector: "#offers li:first-child"` and `text: "Ash 40"` to confirm the expected first
  offer. The same text may already have been visible lower down. A batch can click, wait
  and read the sorted list in one call. If the wait times out, inspect the current page
  before repeating the action. Use `find` to refresh refs for replaced controls.
- After `computer` input completes, a follow-up read can see synchronous input effects.
  Wheel scrolling returns once the scroll position changes or the browser applies its
  fallback after a bounded wait. Use `wait_for` for application updates that happen
  asynchronously after input.
- Use `wait_for` for short page conditions and `watch` for longer or ongoing
  changes. A watch returns a local events file. `live: true` keeps the tab
  active for timer and animation work and cannot be combined with `hold: true`.
- `highlight` points out controls without waiting. `hand_to_user` lets you
  complete an action such as signing in or entering a one-time code. The
  agent continues when you press **Done**.

## Clipboard and extensions

`clipboard` reads or writes system text and can copy, cut, or paste through
the specified tab or its open extension panel. The built-in modes ask separately for
each operation, including standard clipboard shortcuts. A target change while
awaiting consent invalidates the operation. The clipboard is shared with
other apps and approved writes have no automatic undo.

Use `extensions list` to see installed extensions and which have toolbar actions.
`extensions open` invokes the toolbar action. Use `read`, `find`, `computer`,
or `form_input` with panel refs, then `close`. A toolbar action without a popup
can still be invoked. Selecting a different tab for an extension asks in the
built-in modes. Dismiss blocking browser dialogs and read fresh refs after
reopening a panel. Tool access covers toolbar UI. Extension background code
and sidebar-only interfaces are outside this surface.

## Downloads

Use `downloads wait` after a click or navigation that starts a file. When it
finishes the tool returns its path, size and SHA-256 when available. For a
large file, use `until: "start"` and follow the events file for progress.
`downloads cancel` stops a tracked file and removes its partial data.

If `wait` reports `waiting_for_user`, choose Save or Cancel in the browser's
file-handling dialog. Save is followed by another `wait`. Cancel clears the
pending state. The dialog status has no download ID or events file.

[Back to the wiki](../README.md)
