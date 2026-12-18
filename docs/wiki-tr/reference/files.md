# Dosyalar ve ortam değişkenleri

Etkin ayar dosyası için `geckobridge config path`, tarayıcı kurulumları ve profiller için
`geckobridge doctor` kullanın.

## Varsayılan klasörler

| İçerik | Linux ve macOS | Windows |
|---|---|---|
| Ayarlar | `~/.config/geckobridge` | `%APPDATA%\geckobridge` |
| Kurulu köprü | `~/.local/share/geckobridge` | `%LOCALAPPDATA%\geckobridge\data` |
| Geçmiş ve tarifler | `~/.local/state/geckobridge` | `%LOCALAPPDATA%\geckobridge\state` |

`XDG_CONFIG_HOME`, `XDG_DATA_HOME` ve `XDG_STATE_HOME`, ilgili üst klasörlerin yerine geçer.
macOS’ta içerik actor’ü ayrıca `~/Library/Application Support/geckobridge/Extensions/child/`
klasörünü kullanır.

| Dosya veya klasör | Nerede bulunur | Amaç |
|---|---|---|
| `config.jsonc` | Ayarlar | [Genel ayarlar](../configuration/settings.md). Eski `config.json`, JSONC oluşana kadar etkin kalır. |
| `config.schema.json` | Ayarlar | Kurulumla yenilenen yerel editör önerileri. |
| `permissions.jsonc` | Ayarlar | Özel modda kullanılan kurallar. |
| `user.css` | Ayarlar | [Tema token’ları](../customization/themes.md). |
| `activity.jsonl` | Geçmiş ve tarifler | Etkinlik girdileri. Boyut eşiğinde önceki günlük aynı klasörde `activity.1.jsonl` olur. |
| `recipes/` | Geçmiş ve tarifler | Kaydedilen iş akışları ve görselleri. |

## İstemciye özel geçersiz kılmalar

Bunları, kullanmasını istediğiniz istemcinin MCP sunucu girdisinde ayarlayın. Düzenledikten sonra
yeniden bağlanın. Tarayıcı seçiminde komut argümanları ortam değişkenlerinden, onlar da kayıtlı
ayarlardan önceliklidir.

| Değişken | Argüman | Amaç |
|---|---|---|
| `GECKOBRIDGE_BROWSER` | `--browser` | Uygulama adı veya kurulum klasörü. |
| `GECKOBRIDGE_PROFILE` | `--profile` | together modunda profil adı veya klasörü. |
| `GECKOBRIDGE_BROWSER_MODE` | `--browser-mode` | Bu istemci için [tarayıcı modu](../configuration/browsers.md). |
| `GECKOBRIDGE_SOCKET` | — | Keşfi ve başlatmayı atlayarak bir endpoint sabitler. Endpoint ayrıntılarını özel tutun. |
| `GECKOBRIDGE_AGENT` | — | Bildirilen ad belirsiz olduğunda istemci tanımlamasını geçersiz kılar. |
| `GECKOBRIDGE_CHANNEL` | — | Claude kanal tespitini geçersiz kılar. `1` etkinleştirir, `0` devre dışı bırakır. İstemcinin yine de kanal desteğine ihtiyacı vardır. |

[Wiki’ye dön](../README.md)
