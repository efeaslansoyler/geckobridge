# Supported browsers

GeckoBridge runs in the six browsers below on Linux, Windows and macOS.
Use a writable [installation](installation.md). Flatpak and Snap packages
are unsupported.

## Automated weekly checks

The table records one headless run. See [how the checks run](../../development/compatibility.md)
for the test environment and the published results.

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

[Back to the wiki](../README.md)
