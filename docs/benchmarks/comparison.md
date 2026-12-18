# Browser automation alternatives

geckobridge is an MCP bridge for working with an agent in an open Zen or
Firefox-based window. Its browser UI covers approval, tab sharing and take-back,
element picks sent to a conversation, and recording tasks as recipes. The
autoconfig loader requires write access to the browser installation and runs the
bridge with browser privileges. See [browser workflows](../wiki/reference/workflows.md)
and [permissions and security](../development/security-model.md).

## When to use each tool

Based on the linked project documentation, reviewed on December 17, 2026. Shared features cover
different scopes: a connection approval, permission to read a tab and consent to submit a form
are separate decisions.

| Tool | Browser and connection | Where it fits |
|---|---|---|
| **geckobridge** | Autoconfig loader in the running Gecko browser: a local Unix socket (`0600`) on Linux and macOS, an authenticated `127.0.0.1` loopback listener on Windows | Work alongside an agent in the window you use. Grant a live tab to one or more MCP sessions, approve actions in the island, or send an element or recipe to a conversation. |
| [Chrome DevTools MCP](https://github.com/ChromeDevTools/chrome-devtools-mcp) | Chrome through the DevTools protocol, with its own profile by default or a running Chrome you attach to | Debug and profile pages in Chrome: performance traces, network and console inspection, and automation of Chrome. |
| [Playwright MCP](https://github.com/microsoft/playwright-mcp) | Playwright-managed Chromium, Firefox or WebKit, with an optional extension for connecting to an open Chrome tab | Scripted, repeatable automation and testing across engines from accessibility snapshots, mostly in a browser the agent starts. |
| [Claude in Chrome](https://claude.com/chrome) | Anthropic's Chrome extension, driven by Claude | Browse in your signed-in Chrome with Claude when you use Chrome rather than a Gecko browser. |
| Other Zen and Firefox MCP servers, such as [Kitsune](https://github.com/junyeong-nero/kitsune), [ZenPilot](https://github.com/beSaif/zenpilot), [spaxe-dev/zen-mcp](https://github.com/spaxe-dev/zen-mcp) and [Firefox DevTools MCP](https://firefox-source-docs.mozilla.org/ai-agent-tools/firefox-devtools-mcp.html) | WebExtensions, WebDriver BiDi or Marionette, often with a separate or temporary profile | Automate or debug Firefox-family browsers without an autoconfig loader. Each has its own consent model, so compare how it handles your signed-in tabs. |

## What sharing a tab means in geckobridge

- **Read access.** User tabs appear as metadata. The agent needs access from
  `request_tab` or **Give to session…** before it can read the page. A tab
  can have multiple MCP session members, with queued turns and a way to
  revoke access.
- **User participation.** The island shows active work and approval cards.
  The agent can hand off sign-in or another step, and the user can send an
  element back to a conversation or save steps as a recipe.
- **Gecko diagnostics.** The bridge supports viewport diffs across deploys,
  full-page screenshots, redacted HAR, local Web Vitals, React and axe
  inspection, and download tracking. See [browser diagnostics](../wiki/reference/diagnostics.md)
  and the [tested browser builds](../wiki/getting-started/compatibility.md).

## Agent-browser capabilities

| Capability | geckobridge |
|---|---|
| Reload | `navigate` supports reload, cache bypass and an optional page read. |
| PDF | `save_pdf` prints through Gecko, including headless profiles. |
| Video | `record` captures a short silent tab video with ffmpeg. |
| Cookies and storage | `cookies` and `storage` work in dedicated agent profiles. |
| Request mocking and offline | `network_control` operates on agent-opened tabs with Gecko's HTTP hooks. |
| Trace/profiler and pushstate | Outside the scope of these tools. |

See [browser diagnostics](../wiki/reference/diagnostics.md) for arguments and limits.

## Token benchmark

See [the Codex and Zen benchmark](README.md) for measured usage on
common browser tasks in isolated profiles. The measurements do not cover
the sharing and approval workflows described above.
