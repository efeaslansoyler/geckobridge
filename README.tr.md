# GeckoBridge

Claude Code, Codex ve diğer MCP ajanları her gün kullandığınız tarayıcıda, açık oturumlarınızla çalışır.
Yaptıkları işlemleri tarayıcı penceresinden izleyebilir, onaylayabilir veya durdurabilirsiniz.

[![CI](https://github.com/efeaslansoyler/geckobridge/actions/workflows/ci.yml/badge.svg)](https://github.com/efeaslansoyler/geckobridge/actions/workflows/ci.yml)
[![Compat](https://github.com/efeaslansoyler/geckobridge/actions/workflows/compat.yml/badge.svg)](https://github.com/efeaslansoyler/geckobridge/actions/workflows/compat.yml)
[![npm](https://img.shields.io/npm/v/geckobridge?label=npm)](https://www.npmjs.com/package/geckobridge)
[![nightly](https://img.shields.io/npm/v/geckobridge/nightly?label=nightly)](docs/wiki-tr/help/maintenance.md#nightly)
[![Lisans: MIT](https://img.shields.io/badge/license-MIT-blue)](LICENSE)

[Web sitesi](https://geckobridge.efeaslansoyler.com) · [Dokümantasyon](docs/README.md) · [Uyumluluk](docs/wiki-tr/getting-started/compatibility.md) · [Değişiklik günlüğü](CHANGELOG.md) · [English](README.md) / **[Türkçe](README.tr.md)**

[![Zen'de sayfa öğelerini bir ajanla paylaşma ve bir görevi kaydetme](docs/media/demo.tr.gif)](https://geckobridge.efeaslansoyler.com/media/demo.tr.mp4)

*Videoyu izlemek için görsele tıklayın veya [interaktif demoyu deneyin](https://geckobridge.efeaslansoyler.com).*

## Neden GeckoBridge?

- **Gezinmeye devam edin.** Ajanlar arka planda kendi sekmelerinde veya sizin paylaştığınız
  bir sekmede çalışır. Birden fazla oturum aynı sekmeyi sırayla kullanabilir. Ayrı bir tarayıcıya
  ya da uzaktan hata ayıklama portuna gerek yoktur.
- **Her ajanın ne yaptığını görün.** Pencerenin üstündeki panelden (island) işlemleri izleyin.
  Sekmeyi geçici olarak kullanmak için **Devral**, erişimi kaldırmak için **Ajandan geri al**,
  tüm işlemleri durdurmak için **Tüm ajanları durdur** seçeneğini kullanın.
- **Hassas işlemleri gözden geçirin.** Varsayılan ayarlarda GeckoBridge, bir form gönderimi
  algıladığında, parola girerken, dosya yüklerken veya sayfada JavaScript çalıştırırken onayınızı ister.
- **Giriş bilgilerinizi kendinize saklayın.** Hesabınıza girin, 2FA kodunu yazın veya ödemeyi
  tamamlayın. **Bitti** düğmesine bastığınızda ajan kaldığı yerden devam eder.
- **Sorunu sayfada gösterin.** Öğeleri seçip bir notla ajana gönderin. Desteklenen yerel geliştirme
  sunucularında kaynak dosyanın adı ve satır numarası da ajana iletilebilir.
- **Görevi bir kez kaydedin.** Ajanlar kaydettiğiniz adımları bir tarif olarak tekrar kullanabilir.

## Desteklenen tarayıcılar ve platformlar

| Kategori | Haftalık test kapsamı |
|---|---|
| Tarayıcılar | Zen, Firefox, Firefox ESR, LibreWolf, Floorp, Waterfox |
| Platformlar | Linux, Windows, macOS (Apple Silicon) |

[Haftalık headless testler](docs/wiki-tr/getting-started/compatibility.md#otomatik-haftalık-kontroller) 18 kombinasyonun tamamını kapsar.
Intel Mac’ler ve tarayıcının grafik arayüzü bu testlerin kapsamı dışındadır.

## Hızlı başlangıç

Node.js 22 veya üzeri ve tarayıcının kurulu olduğu klasöre yazma izni gerekir
(gerekirse `sudo` veya Windows UAC onayıyla). macOS’ta yeni indirdiğiniz tarayıcıyı önce Finder’dan bir kez açın.

> **İstemci bağlamadan önce:** Ajan sekmeleri oturum açtığınız hesapları kullanabilir.
> Varsayılan mod sıradan tıklamalara ve yazmaya izin verir. Tıklamaları önce gözden geçirmek
> istiyorsanız 1. adımı tamamlayın, ardından 2. adımdan önce `geckobridge config mode ask`
> komutunu çalıştırın.
> [İlk görevinizden önce erişimi gözden geçirin](docs/wiki-tr/permissions/approvals.md#ajana-ilk-görevi-vermeden-önce).

### 1. Kurun

```sh
npm install -g geckobridge
geckobridge install
```

Tarayıcıyı yeniden başlatın. [Nightly sürümü](docs/wiki-tr/help/maintenance.md#nightly) denemek isterseniz
ilk komutun yerine `npm install -g geckobridge@nightly` çalıştırın.

### 2. MCP istemcinizi bağlayın

**Claude Code CLI**

```sh
claude mcp add --scope user geckobridge -- geckobridge
```

**Codex CLI**

```sh
codex mcp add geckobridge -- geckobridge
```

**Cursor, Windsurf, T3 Code ve diğer MCP istemcilerinde** `geckobridge` komutunu parametre
vermeden yerel bir stdio sunucusu olarak çalıştırın. İstemciniz `mcpServers` kullanıyorsa
şu kaydı ayarlarınıza ekleyin.

```json
{
  "mcpServers": {
    "geckobridge": { "command": "geckobridge" }
  }
}
```

**[VS Code](https://code.visualstudio.com/docs/copilot/reference/mcp-configuration)** kullanıyorsanız
bu kaydı Copilot’un kullanıcı ayarlarına ekleyin (varsayılan dosya `~/.copilot/mcp-config.json`).
Mevcut bir `.vscode/mcp.json` dosyasında ise `mcpServers` yerine `servers` kullanın
ve `"command"` alanının yanına `"type": "stdio"` ekleyin.

### 3. Deneyin

> example.com adresini aç ve sayfada ne yazdığını anlat.

Ajan için bir sekme açılır ve üst panelde yapılan işlemleri görürsünüz. Açık bir sekmeyi paylaşmak
için sekmeye sağ tıklayıp **Oturuma ver…** seçeneğini seçin veya ajanın erişim isteğini onaylayın.

Diğer istemciler, `doctor` komutu, güncelleme, kaldırma ve kaynak koddan çalıştırma için
[Kurulum](docs/wiki-tr/getting-started/installation.md) rehberine bakın.

## Nasıl çalışır?

```text
MCP istemcisi ──stdio──▶ geckobridge ──yerel soket──▶ tarayıcıdaki köprü ──▶ sayfalar
```

`geckobridge install` ile eklenen autoconfig yükleyicisi tarayıcı içinde köprüyü başlatır.
Köprü, özel bir Unix soketi (Linux ve macOS) veya token doğrulamalı bir `127.0.0.1` portu
(Windows) üzerinden aldığı girdileri, sekme arka plandayken bile sayfanın kendi işleminden güvenilir olaylar olarak iletir.

<a name="zen-browser-mcpden-geçiş"></a>

<details>
<summary><strong><code>zen-browser-mcp</code>’den geçiş</strong></summary>

0.5.0 sürümüyle birlikte `zen-browser-mcp` yerini GeckoBridge’e bıraktı. Paket, komut, MCP sunucusunun
adı, klasörler ve ortam değişkenleri değişti. Ortam değişkenlerindeki `ZEN_MCP_*` ön ekini `GECKOBRIDGE_*` olarak güncelleyin.

1. Eski paketi `npm uninstall -g zen-browser-mcp` komutuyla kaldırın.
2. Önce `npm install -g geckobridge`, ardından `geckobridge install` çalıştırın. Kurulum sırasında
   eski `zen-mcp` yükleyicisi her tarayıcıdan kaldırılır. Böylece iki köprü birlikte başlamaz. Tarayıcıyı yeniden başlatın.
3. Kullandığınız her istemcide eski kaydı değiştirin.
   - Claude Code — `claude mcp remove zen && claude mcp add --scope user geckobridge -- geckobridge`.
     Claude Code’u başlatırken `server:zen` yerine `--dangerously-load-development-channels server:geckobridge` kullanın.
   - Codex — `codex mcp remove zen && codex mcp add geckobridge -- geckobridge`.
4. Eski hook’ları ve OpenCode plugin’ini değiştirmek için `geckobridge hooks install`,
   `zen-browser` skill’ini değiştirmek için de `geckobridge skill install` çalıştırın.
5. `~/.config/zen-mcp/config.json` içinden korumak istediğiniz ayarları
   [`~/.config/geckobridge/config.jsonc`](docs/wiki-tr/configuration/settings.md) dosyasına aktarın.
   `permissions.jsonc` dosyasını da aynı klasöre kopyalayın. Varsa `browser.launch` ayarınızı
   `config.jsonc` içinde `launch` olarak kaydedin (varsayılan değer `ask`).
   `~/.local/state/zen-mcp/recipes` klasörünü `~/.local/state/geckobridge/recipes` konumuna kopyalayın.
   Windows’ta bu klasörler `%APPDATA%` ve `%LOCALAPPDATA%` altındadır.

Eski sürümden kalanları ve bunları düzeltmek için gereken komutları görmek üzere `geckobridge doctor` çalıştırın.

</details>

## Güvenlik

Köprü, tarayıcı yetkileriyle çalışır ve oturum açtığınız hesaplarda işlem yapabilir.
Yalnızca güvendiğiniz istemcileri kullanın ve her onay isteğini dikkatle inceleyin.
GeckoBridge’in otomatik testleri vardır ancak proje henüz güvenlik denetiminden geçmemiştir.

[İzinler ve güvenlik](docs/wiki-tr/permissions/approvals.md) rehberi onay modlarını, site kurallarını ve güven sınırını açıklar.
Güvenlik açıklarını [SECURITY.md](SECURITY.md) dosyasında anlatıldığı şekilde özel olarak bildirin.

## Dokümantasyon

| Rehber | İçerik |
|---|---|
| [Kurulum](docs/wiki-tr/getting-started/installation.md) | Gereksinimler, istemciler, hook’lar, skill, güncelleme ve kaldırma |
| [Tarayıcı iş akışları](docs/wiki-tr/README.md) | Sekmeler, üst panel, öğe paylaşımı, tarifler, pano, eklentiler ve indirmeler |
| [İzinler ve güvenlik](docs/wiki-tr/permissions/approvals.md) | Onay modları, özel kurallar ve site listeleri |
| [Tarayıcılar, profiller ve modlar](docs/wiki-tr/configuration/browsers.md) | Tarayıcı seçimi, ajan ve headless profilleri, gerektiğinde başlatma |
| [Tarayıcı tanılama araçları](docs/wiki-tr/reference/diagnostics.md) | Sayfa farkları, referans ekran görüntüleri, ağ, HAR, Web Vitals, PDF ve video |
| [Tüm dokümantasyon](docs/README.md) | Codex entegrasyonu, uyumluluk, mimari ve karşılaştırmalar |

## Katkıda bulunma

Hata bildirimlerinizi, fikirlerinizi ve pull request’lerinizi bekliyoruz. Başlamak için
[katkı rehberine](CONTRIBUTING.md), son değişiklikler için [değişiklik günlüğüne](CHANGELOG.md) bakın.

## Lisans

[MIT](LICENSE). GeckoBridge bağımsız bir projedir. Mozilla veya Zen Browser ekibiyle bağlantısı yoktur
ve bu kuruluşlar tarafından desteklenmez ya da onaylanmaz. Firefox, Mozilla Vakfının ticari markasıdır.
Zen, LibreWolf, Floorp, Waterfox ve diğer adlar sahiplerine aittir ve burada yalnızca uyumlu tarayıcıları belirtmek için kullanılır.
