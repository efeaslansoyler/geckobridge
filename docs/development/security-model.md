# Security model

The bridge runs privileged code inside the browser through autoconfig. On Linux and macOS it
listens on a local Unix socket with mode `0600`. On Windows it listens on `127.0.0.1` only, and
every connection must present a random per-bind token stored in your user profile. Programs running
as the same OS user can connect. This design assumes you trust local processes that can access
the browser profile. The project has tests and has not undergone a security audit.

See [access and local data](../wiki/permissions/privacy.md) for user controls
and [permission enforcement](architecture.md#permissions) for the checks on
each call.

## Browser pages and local files

Agents work only on web pages: `http`, `https`, `data` and `about:blank`. Browser-internal pages
(`about:` pages such as settings, `chrome:`, `resource:`, extension pages opened in a tab and
anything else with browser privileges) are closed to them, even in a tab you give them: they
can't open, read or run code there.

Opening a file from your computer (`file:` URLs or a plain path) is the separate operation
`navigate.local_file`, because the agent can then read the file and send it elsewhere. It asks
in both templates, can be set in custom rules, and is denied in the autonomous modes unless a
custom rule allows it.

## Autonomous browser modes

When the MCP launcher starts the bridge in `autonomous` or `autonomous-agent`,
every bridge rule that resolves to `ask` becomes `allow`. This applies to
the built-in templates and custom rules, including JavaScript and recognized
form submission. Custom denials and site rules keep their effect. The system
clipboard is always denied, including clipboard shortcuts routed through it.
Local files stay closed too: `navigate.local_file` and `file_upload` are
denied unless a custom rule allows them.
`ask_user`, `hand_to_user` and `show_me` immediately return
`no user is present (autonomous browser mode)`.

The `launch` setting is checked by the MCP server and can still ask in the MCP client.
If a persistent agent profile is already open, the server reuses the bridge and
its existing permission behavior. The `browserMode` field in `tabs_context_mcp`
reports the running mode.

## PDF, video, site data and network rules

- `save_pdf` and `record.start` / `record.stop` follow the same allow rules as
  screenshots in both templates. Both require access to the tab.
- `cookies.list` and `storage.get` allow in both templates. Cookie writes and
  deletion and Web Storage writes, removals and clears ask in the ask template
  and allow in auto. These tools require an agent browser mode. Cookie calls
  check the tab and the requested URL against the site rules. Web Storage
  applies to the tab's top-level origin. Values are untrusted page data.
- All four `network_control` actions ask in both templates and work only on
  tabs opened by an agent. A tab the user gave to a session is ineligible.
  Rules affect the whole agent tab if sessions share it. Closing or taking back
  the tab, ending the rule owner's session, the island Stop control, and bridge
  reload clear those rules.

## Domain checks

Blocked tabs expose only their IDs to agents. A disallowed iframe can prevent
access to the whole page. During an agent call the blocklist can cancel
requests to blocked hosts. In allowlist mode the network check applies to
document and frame loads, preserving other resources such as CDNs. Site rules
govern agent calls, while the user's own browsing follows the browser's normal
rules.
