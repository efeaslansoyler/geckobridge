# CLI komutları

Komut listesi için `geckobridge --help`, kurulu paket sürümü için `geckobridge --version`
çalıştırın. MCP istemciniz tarayıcı araçlarını sunmak için `geckobridge` komutunu argümansız
başlatır.

## Kurulum ve bakım

| `geckobridge` sonrası komut | Amaç |
|---|---|
| `install` | Tespit edilen tarayıcılar için yükleyicileri kurar ve köprü dosyalarını kopyalar. Tek bir kurulum için `--browser <dir>` kullanın. |
| `doctor` | Yükleyicileri, sürümleri, istemci entegrasyonlarını ve tarayıcı seçimini kontrol eder. |
| `hooks install` / `hooks uninstall` | [Teslim hook’larını ve OpenCode plugin’ini](../integrations/clients.md) yönetir. |
| `codex-hooks install` / `codex-hooks uninstall` | Yalnızca Codex hook’larını yönetir. |
| `skill install` / `skill uninstall` | Claude Code ve Codex için ajan rehberini yönetir. |
| `recipes list` / `recipes show <id>` | [Kayıtlı tarifleri](../sharing/recipes.md) bulur ve inceler. |
| `recipes rm <id>` | Kayıtlı bir tarifi kalıcı olarak kaldırır. |
| `reset-agent-profile --browser <name>` | Kapalı kalıcı ajan profilini, girişleri ve site verileri dahil siler. |
| `uninstall` | Tarayıcı yükleyicisini ve köprü dosyalarını kaldırır. [Tam kaldırmaya](../help/maintenance.md#kaldırma) bakın. |

## Yapılandırma komutları

Her girdinin başına `geckobridge config` ekleyin. Örneğin `geckobridge config get ui.layout`
çalıştırın. Anahtarlar, değerler ve varsayılanlar için [tüm seçeneklere](../configuration/settings.md#tüm-seçenekler)
bakın.

| Komut | Amaç |
|---|---|
| Argümansız / `--json` | Ayarları veya etkin JSON’u gösterir. |
| `path` / `edit` | Dosyayı bulur veya düzenleyip doğrular. |
| `init` | Eksik bir yapılandırmayı oluşturur. `--reset` eklemek mevcut ayarları varsayılanlarla değiştirir. |
| `get <key>` / `set <key> <value>` | Bir ayarı okur veya değiştirir. Listeler ve gruplar için editörü kullanın. |
| `browser <name> --profile <profile>` / `browser clear` | İsteğe bağlı profille bir tarayıcı seçer veya otomatik seçimi geri yükler. |
| `browser-mode [mode]` / `launch [rule]` | Profil modunu veya başlatma kuralını okur ya da ayarlar. |
| `workspace <name>` / `container <name>` | Yeni sekmeler için varsayılanları ayarlar. Sıfırlamak için workspace için `current`, container için `off` kullanın. |
| `mode <mode>` | `auto`, `ask` veya `custom` seçer. |
| `permissions init [base]` / `permissions` | [Özel şablonu](../permissions/approvals.md#tek-tek-işlemleri-özelleştirin) oluşturur veya inceler. |
| `site list` / `site mode <list>` | [Site kurallarını](../permissions/sites.md) inceler veya bir listeyi etkinleştirir. |
| `site block <domain>` / `site unblock <domain>` | Bir blocklist girdisi ekler veya kaldırır. |
| `site allow <domain>` / `site disallow <domain>` | Bir allowlist girdisi ekler veya kaldırır. |
| `site rule <domain> <mode>` | `ask` veya `auto` ayarlar ya da geçersiz kılmayı `clear` ile kaldırır. |

[Wiki’ye dön](../README.md)
