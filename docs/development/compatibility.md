# Compatibility checks

See [tested builds and limits](../wiki/getting-started/compatibility.md).

[Browser Compatibility](../../.github/workflows/compat.yml) runs every Monday at 06:00 UTC
(09:00 in Türkiye) and on manual dispatch. One job per OS runs all six browsers sequentially in
isolated [headless sandboxes](../../scripts/sandbox.ts) on Linux (`ubuntu-latest`), Windows
(`windows-latest`) and macOS ARM64 (`macos-latest`).
The [suite](../../scripts/compat-ci.ts) runs 15 checks per browser plus a workspace check for Zen.
Waterfox uses the native file-handling dialog in the download check.

Each complete run writes a summary and uploads `results.json` as the `compat-matrix-json` artifact.
Scheduled runs on `main` and manual runs on `main` with `publish_results=true` also publish
the report to the `compat-data` branch. Missing or duplicate results block publication.

## Platform notes

- Windows: `check-clipboard.ts` inspects the clipboard formats through PowerShell before it backs up
  and changes the clipboard, and refuses to run while the clipboard holds a non-text format such as
  an image.

## Linux test setup

Each upstream package ran from a writable local copy with its own disposable profile, XDG
config, data, state, cache and runtime directories, MCP socket, download folder, Xvfb display,
and session bus. The test waited for Gecko's delayed browser startup before opening a fixture.
The Zen profile skipped the first-run welcome screen. Test-only permission changes stayed in
each isolated configuration. Fork privacy settings stayed at their defaults.

To repeat, [install into a browser copy](testing.md#testing-without-touching-your-browser),
launch it on a separate display for the extension, clipboard and emulation checks, and run the
listed scripts sequentially with the same XDG environment and `GECKOBRIDGE_SOCKET`. The clipboard
check uses `xclip` on X11 and `wl-clipboard` on Wayland. Close the disposable browser after the
checks. The [testing guide](testing.md#live-checks) describes the fixture coverage.

The weekly suite and the manual checks above exclude mobile browsers, Flatpak, Snap and
real conversation delivery through `check-pick-delivery.ts`.
