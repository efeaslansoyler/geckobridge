# Screenshots, PDF and video

Choose the output you need and tell the agent which tab to use. Review the
page for private information first. If it's your own tab, [grant access](../usage/tabs.md)
before capturing it.

| Goal | Example request |
|---|---|
| Show exactly what fits on screen | “Take a screenshot of the visible checkout page, including the error banner.” |
| Save a printable document | “Save this invoice as a PDF and tell me its path and size.” |
| Demonstrate a transition | “Record the next ten seconds of this tab while I expand the menu. Stop and give me the file path.” |

## Check the result

A PDF uses the site's print layout. If a chart or button disappears in
print, use a screenshot to capture its on-screen appearance.

Tab video is a silent 640 × 360 WebM of the viewport, sampled at up to
four frames per second. Choose 1–30 seconds. Short gestures can fall
between frames. Encoding requires ffmpeg on the browser process's PATH.
Wait for encoding to finish before opening the file.

PDFs and videos are temporary. Copy the result to a folder you want to
keep within about five minutes. See [capture limits](../../browser-diagnostics.md#reload-pdf-and-tab-video).

## Downloads

For an original file, ask the agent to click the site's download link,
wait for completion and report the path, size and SHA-256 if available.
If the browser opens a file dialog, choose **Save** or **Cancel** yourself,
then ask the agent to check again.

For large files, ask for a progress update before starting another
download. Canceling a tracked download removes its partial data.

## Clipboard and extensions

Ask the agent to open a named extension's toolbar panel and read a specific
setting. A toolbar action can run immediately even if it has no panel.
Sidebar-only interfaces and extension background code are outside this
workflow.

The built-in interactive modes ask separately for clipboard actions.
Check the destination before approving a paste. Copying can replace
clipboard contents shared with other apps. See [extension controls](../../browser-workflows.md#clipboard-and-extensions).

[Back to the wiki](../README.md)
