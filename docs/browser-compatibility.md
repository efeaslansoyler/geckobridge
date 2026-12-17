# Browser compatibility

For setup, see the [installation guide](installation.md).

## Automated weekly checks

[Browser Compatibility](../.github/workflows/compat.yml) runs every Monday at 06:00 UTC
(09:00 in Türkiye) and on manual dispatch. One job per OS runs all six browsers sequentially in
isolated [headless sandboxes](../scripts/sandbox.ts) on Linux (`ubuntu-latest`), Windows
(`windows-latest`) and macOS ARM64 (`macos-latest`).
The [suite](../scripts/compat-ci.ts) runs 15 checks per browser plus a workspace check for Zen.
Waterfox uses the native file-handling dialog in the download check.

The [December 17, 2026 run](https://github.com/efeaslansoyler/geckobridge/actions/runs/50063851031)
passed all 18 browser and OS combinations (273/273 checks). The table shows the versions
reported by `application.ini`, which can differ from package versions.

| Browser | Linux | Windows | macOS ARM64 | Checks passed per OS |
| --- | --- | --- | --- | --- |
| Zen | 1.26b | 1.25.1b | 1.26b | 16/16 |
| Firefox | 162.0.1 | 162.0.1 | 162.0.1 | 15/15 |
| Firefox ESR | 153.9.0 | 153.9.0 | 153.9.0 | 15/15 |
| LibreWolf | 162.0.1 | 162.0.1 | 162.0.1 | 15/15 |
| Floorp | 12.21.6@162.0.1 | 12.21.0@159.0 | 12.21.6@162.0.1 | 15/15 |
| Waterfox | 153.9.0 | 153.9.0 | 153.9.0 | 15/15 |

The macOS job runs natively on Apple Silicon. Intel Macs and visible macOS UI interactions
such as opening an extension panel or using the system clipboard remain unverified by this suite.

Each complete run writes a summary and uploads `results.json` as the `compat-matrix-json` artifact.
Scheduled runs on `main` and manual runs on `main` with `publish_results=true` also publish
the report to the `compat-data` branch. Missing or duplicate results block publication.

## Platform notes

- Windows: `check-clipboard.ts` inspects the clipboard formats through PowerShell before it backs up
  and changes the clipboard, and refuses to run while the clipboard holds a non-text format such as
  an image.

## Observed limits

- The Firefox Spotlight startup dialog blocks native tab selection. Stable and ESR both
  returned a prompt to close the dialog before applying emulation that requires a tab switch or
  opening an extension. After dismissal, emulation, extension-panel and clipboard checks passed.
- LibreWolf passed page clipboard operations and opened and operated the toolbar panel. The
  panel closed during an initial clipboard-paste approval workflow. The full clipboard check
  passed on retry in a fresh profile.
- Waterfox passed page clipboard operations. The toolbar panel failed to open in two initial
  runs. Both extension and clipboard workflows passed on retry in a fresh profile. Later
  repeated runs on LibreWolf and Waterfox also passed.
- Waterfox opens a native file-handling dialog before Gecko adds a download entry.
  `check-downloads.ts --native-dialog` verified the tab-scoped `waiting_for_user` status,
  native Cancel clearing it, Save followed by path, size and SHA-256, and cancellation of
  an in-progress download after Save. On the other five browsers, the ordinary download
  fixture completed without this dialog.
- The Web Vitals fixture measured TTFB, FCP, LCP and INP wherever it passed. CLS was unsupported
  in those builds. These were local measurements of the same fixture.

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
