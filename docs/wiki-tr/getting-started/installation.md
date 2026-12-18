# Kurulum

GeckoBridge’i bilgisayarınıza bir kez kurun, tarayıcıyı yeniden başlatın, ardından
kullanmak istediğiniz her MCP istemcisini bağlayın. Eski paketten yükseltiyorsanız önce
[taşıma rehberini](../help/maintenance.md#zen-browser-mcpden-geçiş) izleyin.

## Başlamadan önce

- `node --version` komutunun **22 veya daha yenisini** gösterdiğinden ve npm’in kullanılabilir
  olduğundan emin olun.
- Zen, Firefox, Firefox ESR, LibreWolf, Floorp veya Waterfox’un yazılabilir bir kurulumunu
  kullanın. Flatpak ve Snap paketleri salt okunurdur ve desteklenmez. Elinizdeki buysa
  dağıtımınızdan veya tarayıcının geliştiricisinden aynı tarayıcının normal bir paketini ya da
  arşivini kurun, ardından `geckobridge install` komutunu yeniden çalıştırın. Birden fazla
  kurulum bulunursa `--browser <folder>` ekleyin.

Kurulum aracı tarayıcıya bir başlangıç yükleyicisi ekler. Yeni ajan sekmeleri giriş bilgilerinizi
kullanabilir ve varsayılan mod sıradan tıklamalara ve yazmaya izin verir.
[İlk görevinizden önce erişimi gözden geçirin](../permissions/approvals.md#ajana-ilk-görevi-vermeden-önce).

### Linux ve Windows

Tek bir tarayıcı için kurulum aracını çalıştırmadan önce `application.ini` dosyasını içeren klasörü
bulun. Yaygın Firefox konumları Linux’ta `/usr/lib/firefox`, Windows’ta
`C:\Program Files\Mozilla Firefox` yoludur. Boşluk içeren yolları tırnak içine alın. Linux’ta
klasörün yazılabilir bir kuruluma ait olduğunu kontrol edin.

### macOS

macOS’ta yeni indirdiğiniz bir tarayıcıyı Finder’dan bir kez açın ve `geckobridge install`
komutunu çalıştırmadan önce kapatın. Böylece Gatekeeper ilk açılış kontrolünü uygulama paketi
henüz değişmemişken tamamlar. Belirli bir pakete yönelmek için onun `Contents/Resources`
klasörünü verin, örneğin `geckobridge install --browser /Applications/Zen.app/Contents/Resources`.
Autoconfig yükleyicisi `Contents/Resources` altındaki dosyaları değiştirir. Bu, uygulamanın kod
imzası kaynak mührünü geçersiz kılar (`geckobridge doctor` bu beklenen değişikliği not eder;
`com.apple.quarantine` hâlâ onay bekliyorsa veya beklenmedik bir imza hatası varsa uyarır).
GeckoBridge `.app` paketlerini asla yeniden imzalamaz ve karantina özniteliklerini kaldırmaz.
Uygulamanın tamamen değiştirilmesi yükleyiciyi silebilir; bu olursa `install` komutunu yeniden
çalıştırın. İçerik actor’ü `~/Library/Application Support/geckobridge/Extensions/child/`
altında bulunur. Bu yüzden olağan köprü güncellemeleri ve yeniden yüklemeler uygulamaya yazma
erişimi gerektirmez.

## Tarayıcı köprüsünü kurun

Bir terminalde şunu çalıştırın:

```sh
npm install -g geckobridge
```

npm global klasörüne yazamıyorsa kullanıcı düzeyinde bir prefix ayarlamak için
[npm’in rehberini](https://docs.npmjs.com/resolving-eacces-permissions-errors-when-installing-packages-globally)
izleyin.

Global kurulum, istemcilere ve hook’lara kararlı bir komut sağlar. `npx` ile önbelleğe alınmış
bir sürüm eskiyebilir veya kaybolabilir. Hızlı bir bakış için `npx geckobridge doctor` yeterlidir.

Aşağıdaki komutlardan **birini** seçin. İlki, GeckoBridge’in bulduğu her desteklenen tarayıcı
kurulumuna küçük bir başlangıç yükleyicisi ekler. İkincisi değişikliği tek bir kuruluma sınırlar.

```sh
geckobridge install
```

```sh
geckobridge install --browser /path/to/browser
```

Yolu, `application.ini` dosyasını içeren klasörle değiştirin. macOS’ta bu genellikle uygulamanın
içindeki `Contents/Resources` klasörüdür.

Kurulum aracı, tarayıcı kurulumuna bir [autoconfig yükleyicisi](https://support.mozilla.org/kb/customizing-firefox-using-autoconfig)
yazar ve [köprü dosyalarını](../reference/files.md) kullanıcı klasörünüzde saklar. Kurulum aracı
yükseltilmiş erişime ihtiyaç duyarsa sudo veya Windows UAC istemi bekleyin.

GeckoBridge’in yüklenmesi için **tarayıcıyı tamamen kapatıp yeniden açın**.

## Tarayıcıyı kontrol edin

```sh
geckobridge doctor
```

Tarayıcınızın yanında **yükleyici kurulu** ifadesini arayın ve GeckoBridge’in çalışan
tarayıcılardan hangisini seçtiğine bakın. Birden fazla tarayıcı açıksa
[tercih ettiğiniz tarayıcıyı ayarlayabilirsiniz](../configuration/browsers.md#bir-tarayıcı-seçin).
Örneğin bir Zen kurulumundaki bu satırlar, yükleyicinin kurulu olduğunu ve tarayıcının yanıt
verdiğini gösterir. Yolunuz ve sürümleriniz farklı olacaktır. Çıktı Türkçe bir ortamda
gösterilir; İngilizce ortamda aynı satırlar `loader installed` ve `bridge running in …`
şeklindedir.

```text
✓ Zen: yükleyici kurulu (/opt/zen-browser-bin)
...
✓ köprü Zen 1.26b içinde çalışıyor (dosyalar 0.6.0)
```

Yalnızca yükleyici satırını görüyorsanız [çalışan tarayıcıyı kontrol edin](../help/troubleshooting.md#tarayıcı-bulunamadı).

## Ajanınızı bağlayın

İstemciniz için komutu bir terminalde çalıştırın.

**Claude Code**

```sh
claude mcp add --scope user geckobridge -- geckobridge
```

**Codex**

```sh
codex mcp add geckobridge -- geckobridge
```

**Diğer MCP istemcileri**

`geckobridge` adında yerel bir stdio sunucusu ekleyin. Komut olarak `geckobridge` girin ve
argümanları boş bırakın. İstemciniz JSON kullanıyorsa
[istemci yapılandırma örneklerine](../integrations/clients.md#json-yapılandırması) bakın.

İstemcinizi yeniden bağlayın ve GeckoBridge’in MCP sunucuları listesinde göründüğünü kontrol
edin. İşlem olmadıkça island gizli kalır.

Mevcut bir kurulum için [güncellemelere](../help/maintenance.md#güncelleme),
[isteğe bağlı hook’lara ve skill’lere](../integrations/clients.md#hooklar-ve-skilller)
veya [kaldırmaya](../help/maintenance.md#kaldırma) bakın.

**Sonraki adım:** [İlk oturumunuzu deneyin](first-session.md).

[Wiki’ye dön](../README.md)
