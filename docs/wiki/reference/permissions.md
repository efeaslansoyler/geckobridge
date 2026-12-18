# Permission operations

Use these keys in the `rules` object in [custom permissions](../permissions/approvals.md#customize-individual-actions).
The two columns show built-in decisions in interactive sessions. Tab access,
[site rules](../permissions/sites.md) and [autonomous restrictions](../permissions/approvals.md#autonomous-browsing)
still apply. One action can involve several checks. For example, a click
that submits a form must also pass the submit rule.

## Reading and looking

| Operation | auto | ask | What it controls |
|---|---|---|---|
| `tabs_context_mcp` | allow | allow | List the agent's tabs and your open tabs (titles and addresses). |
| `read_page` | allow | allow | Read a page's structure and get element references. |
| `find` | allow | allow | Find elements on a page by description. |
| `get_page_text` | allow | allow | Read a page's text. |
| `computer.screenshot` | allow | allow | Take screenshots of a page. |
| `save_pdf` | allow | allow | Print an agent tab to a temporary local PDF. |
| `record.start` | allow | allow | Start a short silent video of an agent tab. |
| `record.stop` | allow | allow | Save a local video of an agent tab. |
| `cookies.list` | allow | allow | Read first-party cookies in an agent browser profile. |
| `storage.get` | allow | allow | Read a value from the tab's local or session storage in an agent browser profile. |
| `computer.scroll` | allow | allow | Scroll a page or scroll an element into view. |
| `computer.hover` | allow | allow | Move the pointer over an element (can open hover menus). |
| `computer.wait` | allow | allow | Wait a moment. |
| `read_console_messages` | allow | allow | Read the page's console messages (can include data the page logs). |
| `read_network_requests` | allow | allow | Read the page's network requests (cookies and authorization headers are hidden). |
| `network_capture.status` | allow | allow | Read the status of your HAR capture. |
| `network_capture.stop` | allow | allow | Save your redacted HAR capture locally. |
| `network_capture.cancel` | allow | allow | Discard your HAR capture. |
| `web_vitals` | allow | allow | Read local performance metrics for the current page. |
| `wait_for` | allow | allow | Wait for a page condition (text, element, URL). |
| `watch` | allow | allow | Watch a page for changes in the background. |
| `downloads` | allow | allow | Follow downloads started in agent tabs. |
| `extensions.read` | allow | allow | List extensions and read their open panels. |
| `browser_settings.read` | allow | allow | Read a tab's viewport and emulation settings. |
| `recipes` | allow | allow | List and read the recipes you recorded with show me once. |

## Talking to you and other agents

| Operation | auto | ask | What it controls |
|---|---|---|---|
| `ask_user` | allow | allow | Ask you a question on the island. |
| `hand_to_user` | allow | allow | Hand you a step only you should do (logins, 2FA, payments). |
| `highlight` | allow | allow | Point out elements on a page with labelled frames. |
| `show_me` | allow | allow | Ask you to show a task once and record it. |
| `tab_work` | allow | allow | Tell the other agents in a shared tab what it is doing there, and read their notes. |

## Agent tabs

| Operation | auto | ask | What it controls |
|---|---|---|---|
| `tabs_create_mcp` | allow | allow | Open a new tab for the agent. |
| `tabs_close_mcp` | allow | allow | Close one of the agent's tabs. |
| `request_tab.agent_tab` | allow | ask | Join a tab another agent works in (both then take turns in it). |

## Acting on pages

| Operation | auto | ask | What it controls |
|---|---|---|---|
| `navigate` | allow | ask | Go to an address, reload, or go back or forward. |
| `computer.click` | allow | ask | Click, right-click, double- or triple-click. |
| `computer.drag` | allow | ask | Drag, press or release a mouse button, move with a button held. |
| `computer.type` | allow | ask | Type text into the focused field. |
| `computer.key` | allow | ask | Press keys and shortcuts, or hold and release a key. |
| `form_input` | allow | ask | Set a form field's value, check or uncheck a box. |
| `handle_dialog.dismiss` | allow | ask | Dismiss a page's alert, confirm or prompt. |
| `extensions.open` | allow | ask | Open an extension's toolbar panel. |
| `react` | allow | ask | Inspect React components (and their props) with code run in the page. |
| `accessibility` | allow | ask | Run local axe accessibility checks with code run in the page. |
| `cookies.set` | allow | ask | Set a host-only cookie in an agent browser profile. |
| `cookies.delete` | allow | ask | Delete a host-only cookie in an agent browser profile. |
| `storage.set` | allow | ask | Set a value in the tab's local or session storage. |
| `storage.remove` | allow | ask | Remove a value from the tab's local or session storage. |
| `storage.clear` | allow | ask | Clear the tab's local or session storage. |

## Risky actions

| Operation | auto | ask | What it controls |
|---|---|---|---|
| `submit` | ask | ask | Submit a form: click a submit button, or press Enter or Space where that submits. Purchases, messages and deletions usually go through forms. |
| `secret_field` | ask | ask | Type into a password, card or one-time-code field. Prefer hand_to_user for these. |
| `javascript_tool` | ask | ask | Run any JavaScript in the page: it can read everything on the page and act as you. |
| `network_capture.start` | ask | ask | Start recording network traffic for a local HAR. |
| `network_capture.attach` | ask | ask | Include an owned tab in the HAR capture. |
| `network_control.block` | ask | ask | Block matching HTTP requests in an agent-opened tab. |
| `network_control.mock` | ask | ask | Replace matching HTTP responses in an agent-opened tab. |
| `network_control.offline` | ask | ask | Simulate offline HTTP requests in an agent-opened tab. |
| `network_control.clear` | ask | ask | Clear the HTTP rules in an agent-opened tab. |
| `file_upload` | ask | ask | Upload files from your computer to a page. |
| `navigate.local_file` | ask | ask | Open a file from your computer in an agent tab (the agent can then read it). |
| `handle_dialog.accept` | ask | ask | Accept a page's confirm or prompt ("Delete this?" → OK). |
| `extensions.act` | ask | ask | Click or type inside an extension's panel (password managers, wallets…). |

## Your things

| Operation | auto | ask | What it controls |
|---|---|---|---|
| `request_tab` | ask | ask | Take one of your own tabs to work in it. |
| `clipboard.read` | ask | ask | Read your system clipboard (shared with your other applications). |
| `clipboard.write` | ask | ask | Replace your system clipboard with text. |
| `clipboard.copy` | ask | ask | Copy or cut a selection on the page to your system clipboard. |
| `clipboard.paste` | ask | ask | Paste your system clipboard into a page. |
| `browser_settings.change` | ask | ask | Change a tab's viewport, device emulation or color scheme. |
| `extensions.switch_tab` | ask | ask | Select another tab so an extension can work on it (changes your view). |
| `recipes.delete` | ask | ask | Delete one of your recipes. |

[Back to the wiki](../README.md)
