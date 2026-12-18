# Inspect a page

Use a development page with sample data for these exercises. Ask the
agent to include what it observed so you can reproduce the result.

## Mobile emulation

> Open my test page in a new tab. Capture the desktop layout, then apply
> the mobile preset. Report the measured viewport and check whether the
> navigation overlaps the heading. Take a screenshot and reset the tab.

Review the change and reset requests on the island. Presets approximate a
device in Gecko. A site that chooses its layout on the server may need a
reload. If a browser dialog blocks a change, dismiss it and try again.

## Accessibility and components

> Check the signup form for accessibility issues. For each violation, show
> me the affected field. List any checks that need manual review separately.

The built-in audit runs locally. Follow up with a keyboard walkthrough.
For a React page you can also ask which component renders a control.
Production builds may shorten names. Component props can contain private
data, so request only the fields you need.

## Local Web Vitals

> Read Web Vitals for this tab without reloading. Report the available
> measurements and flag anything provisional or unavailable.

Try interacting with the page and measuring again. LCP describes when the
largest visible content appeared, INP reflects interaction responsiveness,
and CLS measures unexpected layout shifts. Times are in milliseconds and
CLS has no unit. A missing value doesn't mean zero. Browser support,
visibility and recent interactions affect what's available.

These measurements describe this page load on your machine. See
[diagnostic details](../reference/diagnostics.md#local-web-vitals) and
[browser compatibility](../getting-started/compatibility.md).

[Back to the wiki](../README.md)
