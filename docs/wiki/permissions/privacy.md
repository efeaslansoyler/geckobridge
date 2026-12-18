# Access and local data

GeckoBridge runs with browser privileges. Use clients you trust. Other
programs running as your OS user may also be able to connect to the bridge.
See the [security model](../../development/security-model.md) for details.

## What can an agent see?

| Situation | Access |
|---|---|
| Your ordinary, unshared tab | Usually the title and URL. The page contents require tab access. |
| A blocked tab | Only its ID. |
| An agent's own or shared tab | Page content, including signed-in data visible there. |
| A pick you send | The snapshot and [included context](../sharing/element-picker.md#what-the-agent-receives), even if you keep the tab private. |
| Browser settings and privileged internal pages | Closed to page access, even when shared. |

A new tab can use an existing login. Choose a [separate profile](../configuration/browsers.md)
to work with different accounts. Use [site rules](sites.md) for domains you
want to exclude.

## Limit saved history

Right-click a tab and choose **Agent history → Full history…** to inspect
recorded activity. Entries can include URLs, action descriptions and errors.
Run `geckobridge config set activity.enabled false` to stop new entries.
Existing files remain. To keep logging with a smaller rotation threshold,
set `activity.maxSizeMB` in [configuration](../configuration/settings.md).

## Before sharing a report

Review URLs, typed text, screenshots and filenames. Share a small,
redacted excerpt. Keep raw activity logs, cookies, recipes and HAR files
from real accounts private. A pick or recipe sent to a client can remain
in its conversation even after you remove your local copy.

Uninstalling leaves settings, history and recipes on disk. See
[files and directories](../reference/files.md) to locate them.

[Back to the wiki](../README.md)
