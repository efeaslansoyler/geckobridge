# MCP tools

Use these names to understand an agent's activity or ask for a particular
operation. Type your request in chat. The client supplies arguments using
the [tool schemas](../../../src/tools.ts).

## Tabs and collaboration

| Tools | Purpose |
|---|---|
| `tabs_context_mcp` | List sessions' tabs, user tabs and browser context. |
| `tabs_create_mcp`, `tabs_close_mcp` | Open a tab or close it for the session. |
| `request_tab` | Ask for access to an existing tab. |
| `tab_work` | Coordinate work and reserve a shared tab briefly. |
| `ask_user`, `hand_to_user`, `highlight` | Ask a question, let you perform a step or point out a control. |
| `show_me`, `recipes` | Request a demonstration or work with saved recipes. |
| `connect_session` | Bind picks to the current Codex conversation as a [manual fallback](../../development/integrations/codex.md#hooks-fallback). |

## Page actions

| Tools | Purpose |
|---|---|
| `navigate` | Open a URL, go back or forward, or reload. |
| `read_page`, `get_page_text`, `find` | Inspect controls, extract text or locate an element. |
| `computer`, `form_input` | Take screenshots, click, scroll, type or fill fields. For ordinary inputs and textareas, `form_input` checks the value immediately after the change event. The page can still change it later. |
| `wait_for`, `watch` | Wait for a condition or monitor changes over time. |
| `browser_batch` | Run a sequence and stop at the first error. Earlier actions can still take effect. |
| `handle_dialog`, `file_upload`, `downloads` | Respond to a dialog, provide files or follow downloads. |
| `clipboard`, `extensions` | Use the system clipboard or extension toolbar controls. |
| `javascript_tool` | Run page JavaScript. Review the request carefully on signed-in sites. |

## Inspection and capture

| Tools | Purpose |
|---|---|
| `browser_settings` | Inspect or change tab emulation. |
| `react`, `accessibility` | Inspect component structure or audit accessibility. |
| `read_console_messages`, `read_network_requests` | Investigate console output and requests. |
| `network_capture`, `network_control` | Capture HAR data or apply temporary network rules. |
| `web_vitals` | Read local performance measurements. |
| `save_pdf`, `record` | Print a PDF or capture a short silent video. |
| `cookies`, `storage` | Inspect or change site data in eligible agent profiles. |

See [browser workflows](../reference/workflows.md#read-and-act-on-a-page)
and [diagnostics](../reference/diagnostics.md) for detailed examples and limits.

[Back to the wiki](../README.md)
