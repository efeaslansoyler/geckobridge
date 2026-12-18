# Güncelleme, taşıma ve kaldırma

## Güncelleme

Devam eden kayıtları ve tarayıcı görevlerini bitirin. `npm install -g geckobridge@latest`
komutunu çalıştırın, ardından MCP istemcinizi yeniden bağlayın. Sunucu daha yeni dosyaları
kopyalar ve araç çağrısı olmadan beş saniye geçtikten sonra tarayıcıdan bunları yüklemesini ister.

Köprü sürümünü kontrol etmek için çalışan island’ın üzerine gelin. **Güncelleme bekliyor**,
bir watch, kayıt, ağ yakalaması veya geçersiz kılmanın hâlâ etkin olduğu anlamına gelebilir.
Bu işi bitirin ve sürümleri `geckobridge doctor` ile karşılaştırın.

Yeniden yükleme başarısız olursa köprü, bellekteki önceki sürüme devam etmeye çalışır. Yeni
dosyalar diskte kalır; tarayıcıyı yeniden başlatmadan önce kurulumu `geckobridge doctor` ile
kontrol edin.

Eski bir sunucu daha yeni dosyaların yerine otomatik olarak geçmez. Bilerek eski sürüme dönmek
için istediğiniz paketi kurun, tarayıcınız için `geckobridge install` komutunu yeniden çalıştırın,
ardından yeniden bağlanın. Farklı paket sürümlerini başlatan istemcileri karıştırmaktan kaçının.

Sunucu, kurulu bir skill’i yeni oturumlar için günceller. Daha yeni sürümleri ve yerel
düzenlemeleri korur. `doctor` değiştirilmiş bir skill bildirirse onu `geckobridge skill install`
ile değiştirmeden önce korumak istediğiniz değişiklikleri yedekleyin.

### Nightly

Yayımlanmamış MCP değişikliklerini denemek için `npm install -g geckobridge@nightly` komutunu
çalıştırın ve MCP istemcisini yeniden bağlayın. İlk kurulum için [kurulum rehberini](../getting-started/installation.md)
izleyin. Elle güncellemek için npm komutunu tekrarlayın. Başarılı bir main push’u herhangi bir
zamanda yeni bir nightly üretebilir.

Kararlı sürüme dönmek için `npm install -g geckobridge@latest` komutunu çalıştırın, ardından aynı
tarayıcı için `geckobridge install` çalıştırın ve yeniden bağlanın. Sürümleri değiştirmeden önce
tarayıcı işini bitirin.

## zen-browser-mcp’den geçiş

GeckoBridge, 0.5.0 sürümünde `zen-browser-mcp` paketinin yerini aldı. Paket, komut, MCP sunucu
adı, klasörler ve ortam değişkenleri değişti. `ZEN_MCP_*` değişkenlerini `GECKOBRIDGE_*` olarak
yeniden adlandırın.

1. Eski paketi `npm uninstall -g zen-browser-mcp` komutuyla kaldırın.
2. `npm install -g geckobridge` çalıştırın, ardından `geckobridge install` çalıştırın. Kurulum aracı, iki köprü birlikte başlamasın diye eski `zen-mcp` yükleyicisini her tarayıcıdan kaldırır.
   Tarayıcıyı yeniden başlatın.
3. Kullandığınız her istemcide eski girdiyi değiştirin.
   - Claude Code — `claude mcp remove zen && claude mcp add --scope user geckobridge -- geckobridge`.
     Claude Code’u başlatırken `server:zen` yerine
     `--dangerously-load-development-channels server:geckobridge` kullanın.
   - Codex — `codex mcp remove zen && codex mcp add geckobridge -- geckobridge`.
4. Eski hook’ları ve OpenCode plugin’ini değiştirmek için `geckobridge hooks install`, ardından
   `zen-browser` skill’ini değiştirmek için `geckobridge skill install` çalıştırın.
5. `~/.config/zen-mcp/config.json` dosyasından istediğiniz ayarları
   [`~/.config/geckobridge/config.jsonc`](../configuration/settings.md) dosyasına kopyalayın.
   `permissions.jsonc` dosyasını yanına kopyalayın ve varsa `browser.launch` tercihini
   `config.jsonc` içinde `launch` anahtarına taşıyın (varsayılan `ask`).
   `~/.local/state/zen-mcp/recipes` klasörünü `~/.local/state/geckobridge/recipes` konumuna
   kopyalayın. Windows’ta bu klasörler `%APPDATA%` ve `%LOCALAPPDATA%` altındadır.

Kalıntıları ve onları düzeltecek komutları bulmak için `geckobridge doctor` çalıştırın.

## Kaldırma

```sh
geckobridge hooks uninstall     # hook kurduysanız
geckobridge skill uninstall     # skill kurduysanız
geckobridge uninstall
npm uninstall -g geckobridge
```

`uninstall`, yükleyiciyi ve köprü dosyalarını kaldırır. Tarayıcıyı yeniden başlatın ve
`geckobridge` sunucusunu MCP istemcinizden kaldırın. `~/.config/geckobridge` içindeki ayarlar
(Windows’ta `%APPDATA%\geckobridge`) ile `~/.local/state/geckobridge` içindeki etkinlik günlüğü ve
tarifler (Windows’ta `%LOCALAPPDATA%\geckobridge\state`) siz silene kadar kalır.

[Wiki’ye dön](../README.md)
