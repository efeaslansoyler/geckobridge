# Frequently asked questions

## Can I keep using my browser?

Yes. Ask the agent to work in a new tab. Use the [pop-out](../usage/island.md#watch-a-task-from-another-tab)
to follow along. If you need to type in the same tab, take over first so
the agent can't interrupt you.

## Does a new tab start signed out?

By default it uses your existing profile. Choose a [clean container or
separate profile](../configuration/browsers.md) if the agent needs different
logins. A Zen workspace alone changes where tabs appear.

## Does sending a screenshot give access to my tab?

Sending a [pick](../sharing/element-picker.md) shares the captured details.
It doesn't grant live access or revoke access already granted.

## Can I give the agent a one-time code without putting it in chat?

Open the agent tab, choose **Take over**, enter the code yourself and check
the page before choosing **Give back**. If the agent already handed you the
step, press **Done** after completing it.

## Why did my agent ask twice?

An approval covers the requested steps in the current context. A different
document or a separate clipboard action can need fresh permission.
See [approvals](../permissions/approvals.md).

## Does In sync mean I have the latest release?

It means the running bridge matches the files installed on disk. It doesn't
check npm. Follow the [update instructions](maintenance.md#update) for a
new release.

## Will uninstalling erase my recordings?

Settings, activity logs and saved recipes remain in the
[local directories](../reference/files.md). Temporary video files expire
separately. Copy a video you want to keep soon after recording.

[Back to the wiki](../README.md)
