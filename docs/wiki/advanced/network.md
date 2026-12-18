# Network inspection

Start with the smallest question you need answered. A failed search often
needs only a status code and a console error.

## Find a failed request

> Check the console and network log for this tab. Find failed requests
> containing /api/search and report the method, status and timing. Leave
> out query values and response bodies.

The ordinary log keeps up to 500 requests and resets across sites.
Authorization headers and cookies are hidden, but URLs and bodies can
still expose private data.

## Follow a redirect across sites

Ask the agent to start a HAR capture **before** reproducing the issue.
Approve the specific tab. If a second tab opens, grant access and attach
it before performing the next step. Earlier traffic from that tab won't
be included.

Stop the capture and inspect the local file within 15 minutes, or cancel
to discard it. The capture can include actions by anyone using the
attached tabs. Even a redacted export can reveal hostnames and paths.
See [HAR limits](../../browser-diagnostics.md#cross-host-har-capture).

## Block or mock a request

Use a fresh **agent-opened** tab on a test site. A tab you handed to the
agent is ineligible. Rules affect everyone sharing that agent tab.

> In a new tab on my local test app, mock /api/search with HTTP 503 and
> a plain text body of “Unavailable”. Trigger a new search, check whether
> the retry button appears, then clear the rules and try again.

To test a missing resource, ask to block its URL instead. To simulate a
connection failure for the tab, ask for offline mode. Review each request
on the island. Patterns are literal and case-sensitive. A short pattern
can match several URLs.

Verify that a fresh request reached the rule. Cached resources and service
workers can bypass it. Some Gecko builds lack response mocking. Always
clear the rules after the test and verify normal behavior returns.
See [HTTP controls](../../browser-diagnostics.md#per-tab-http-control).

[Back to the wiki](../README.md)
