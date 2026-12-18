# Site rules

Use a blocklist to exclude specific domains, or an allowlist to restrict
agents to a short list. Both lists are saved. Only the active list controls
access. Check it with `geckobridge config site list` before making changes.

Domain lists apply to hosts. Pages without a host, such as `data:` and
`about:blank`, fall outside these lists. Opening a local file uses the
separate `navigate.local_file` rule. Both interactive templates ask first.

## Block a domain

In the default blocklist mode, right-click a web tab and choose **Agent
settings → Block** followed by the host name. The CLI equivalent for an
example domain is:

```sh
geckobridge config site block example.org
geckobridge config site list
```

This includes `app.example.org`. If the menu says the site is blocked
through a parent domain, edit the parent entry. To undo this example, run
`geckobridge config site unblock example.org`.

## Limit access to your test site

Review existing entries first. Adding a domain keeps previously allowed
domains. Add the sites you need before activating the allowlist.

```sh
geckobridge config site allow localhost example.org
geckobridge config site mode allowlist
geckobridge config site list
```

Use `geckobridge config site disallow example.org` to remove one entry.
Switching back to `blocklist` opens access to every site outside that list.

A blocked frame can prevent access to a whole page. Allowlist network
checks cover documents and frames. Other resources, such as images from
a CDN, may still load. These rules govern agent activity in GeckoBridge.
Your own browsing follows the browser's normal rules.

## Change one site's approval mode

For an allowed site, right-click a single tab and choose **Agent settings →
Permission on** followed by its host. To review clicks on one domain:

```sh
geckobridge config site rule example.org ask
```

The closest matching domain wins. A rule on `app.example.org` takes
precedence over one on `example.org`. Clear it with
`geckobridge config site rule app.example.org clear` to inherit the parent
rule again. Clear the parent the same way to return to the global mode.

When the agent navigates directly to an HTTP or HTTPS URL, the stricter of the current and destination
rules applies. For example, leaving a site set to `ask` for one set to
`auto` can still prompt you. A new blank tab uses the destination rule.

**An override replaces the whole permission template**, including custom
denials. It cannot grant access to a site excluded by the active list.
[Autonomous restrictions](approvals.md#autonomous-browsing) still apply.

[Back to the wiki](../README.md)
