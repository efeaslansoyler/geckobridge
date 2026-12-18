# Files and environment variables

Use `geckobridge config path` for the active settings file and
`geckobridge doctor` for browser installations and profiles.

## Default directories

| Contents | Linux and macOS | Windows |
|---|---|---|
| Settings | `~/.config/geckobridge` | `%APPDATA%\geckobridge` |
| Installed bridge | `~/.local/share/geckobridge` | `%LOCALAPPDATA%\geckobridge\data` |
| History and recipes | `~/.local/state/geckobridge` | `%LOCALAPPDATA%\geckobridge\state` |

`XDG_CONFIG_HOME`, `XDG_DATA_HOME` and `XDG_STATE_HOME` override the
respective parent directories. On macOS the content actor also uses
`~/Library/Application Support/geckobridge/Extensions/child/`.

| File or folder | Where to look | Purpose |
|---|---|---|
| `config.jsonc` | Settings | [General settings](../configuration/settings.md). Older `config.json` remains active until JSONC exists. |
| `config.schema.json` | Settings | Local editor suggestions, refreshed by install. |
| `permissions.jsonc` | Settings | Rules used in custom mode. |
| `user.css` | Settings | [Theme tokens](../customization/themes.md). |
| `activity.jsonl` | History and recipes | Activity entries. At the size threshold the previous log becomes `activity.1.jsonl` in the same directory. |
| `recipes/` | History and recipes | Recorded workflows and their images. |

## Per-client overrides

Set these in the MCP server entry for the client that should use them.
Reconnect after editing. For browser selection, command arguments take
priority over environment variables, then saved settings.

| Variable | Argument | Purpose |
|---|---|---|
| `GECKOBRIDGE_BROWSER` | `--browser` | Application name or installation folder. |
| `GECKOBRIDGE_PROFILE` | `--profile` | Profile name or directory in together mode. |
| `GECKOBRIDGE_BROWSER_MODE` | `--browser-mode` | [Browser mode](../configuration/browsers.md) for this client. |
| `GECKOBRIDGE_SOCKET` | — | Pin an endpoint, bypassing discovery and startup. Keep endpoint details private. |
| `GECKOBRIDGE_AGENT` | — | Override client identification when the reported name is ambiguous. |
| `GECKOBRIDGE_CHANNEL` | — | Override Claude channel detection. `1` enables it and `0` disables it. The client still needs channel support. |

[Back to the wiki](../README.md)
