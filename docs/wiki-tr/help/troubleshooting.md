# Sorun giderme

Terminalde `geckobridge doctor` ile başlayın. Yükleyiciyi, kurulu dosyaları, çalışan tarayıcıyı
ve seçilen profili kontrol edin. Ardından herkese açık bir sayfada
[ilk oturum alıştırmasını](../getting-started/first-session.md) deneyin.

## Tarayıcı bulunamadı

- **Yükleyici yok:** `application.ini` dosyasını içeren kurulum klasörünü bulun ve
  [kurulum](../getting-started/installation.md) rehberini izleyin. Flatpak ve Snap derlemeleri
  desteklenmez. Tarayıcının normal, yazılabilir bir derlemesini kurun, `geckobridge install`
  komutunu yeniden çalıştırın ve yeniden başlatın.
- **Yükleyici kurulu, çalışan tarayıcı yok:** tarayıcıyı tamamen kapatıp yeniden açın.
  `geckobridge doctor` komutunu yeniden çalıştırın. macOS’ta
  [ilk açılış notlarını](../getting-started/installation.md#macos) kontrol edin.
- **Tarayıcı güncellemesinden sonra çalışmayı bıraktı:** uygulamanın tamamen değiştirilmesi
  yükleyiciyi silebilir. Eksikse o tarayıcı için yeniden kurun ve yeniden başlatın. İstemcinizi
  yeniden bağlayın.

## Platform kontrolleri

| Platform | Ne denemeli |
|---|---|
| Windows | Yükleyici eksikse kurulum klasörünü kontrol edin ve kurulum aracını yeniden çalıştırın. UAC istemine dikkat edin. Kullanıcı girdisinde takılan bir indirme için yerel bir Kaydet iletişim kutusu olup olmadığına bakın. |
| macOS | İlk açılışı Finder’dan tamamlayın. Bir tarayıcı güncellemesi uygulamayı değiştirdiyse yükleyiciyi yeniden kontrol edin. [macOS kurulumuna](../getting-started/installation.md#macos) bakın. |
| Linux | Flatpak ve Snap dışında yazılabilir bir kurulum kullanın, ardından `geckobridge install` komutunu yeniden çalıştırın. Codex açık bir pencereye bağlanabiliyor ama yeni bir pencere başlatamıyorsa elle açın veya [ekran ayarlarını kontrol edin](#codex-bir-linux-penceresi-açamıyor). |

## Codex bir Linux penceresi açamıyor

Tarayıcıyı masaüstünüzden başlatın ve görevi yeniden deneyin. Bu işe yararsa mevcut Codex sunucu
girdisinde ekran değişkenlerini GeckoBridge’e aktarın ve yeniden bağlanın. Mevcut komutu ve
diğer ortam girdilerini koruyun.

```toml
env_vars = ["DISPLAY", "WAYLAND_DISPLAY", "XDG_RUNTIME_DIR"]
```

## Island görünmüyor veya başka bir pencerede

- [Tarayıcı seçimini](../configuration/browsers.md#bir-tarayıcı-seçin) kontrol edin ve
  değişikliklerden sonra yeniden bağlanın. Headless modlarda görünür island yoktur.
- Bir görev başlatın ve üst ortaya, sağ alta ve sağ kenara bakın. Bir sekmeye sağ tıklayın ve
  **Arayüz düzeni**’ni inceleyin. Island boştayken gizlenir.
- Görev hızlı bittiyse **Ajan geçmişi**ne bakın. Hiç etkinlik yoksa istemcinizin GeckoBridge’i
  bağlı olarak listelediğini doğrulayın.

## Konuşmam listede yok veya bir pick ulaşmadı

| Belirti | Ne yapmalı |
|---|---|
| Konuşma **Not / Gönder** içinde yok | O konuşmada bir tarayıcı görevi başlatın ve hedef listesini yeniden açın. |
| Pick gönderildi ama ajan sessiz | [Teslim ipucunu](../integrations/clients.md) kontrol edin. Belirtildiği gibi bir mesaj gönderin veya ajandan tarayıcı sekmelerini listelemesini isteyin. |
| Node yükseltmesinden sonra teslim durdu | Kullandığınız hook’ları yeniden kurun. Hemen çözüm için **Pano**’yu seçin ve elle yapıştırın. |

## Ajan sürekli soruyor veya reddediliyor

1. `geckobridge config site list` çalıştırın. Bir üst alan adı kuralına, etkin bir allowlist’e
   veya geçerli sitedeki bir geçersiz kılmaya bakın.
2. `geckobridge config get mode` çalıştırın. Özel modda `geckobridge config permissions`
   komutunu kontrol edin. Bazı [işlemler](../reference/permissions.md) auto modunda bile sorar.
3. Soru bir tarayıcı açmakla ilgiliyse ayrı [başlatma ayarını](../configuration/browsers.md#kapalı-bir-tarayıcıyı-başlatın)
   kontrol edin.

## Ajan beni bekliyor

Ajan bekliyorsa yanıp sönen isteğin üzerine gelin veya tarayıcıda bir dosya iletişim kutusu olup
olmadığına bakın. **Devral**’dan sonra **Geri ver**’i kullanın. **Durdur**’dan sonra **Devam
et**’e basmadan önce zaten neler olduğunu kontrol edin.

## Tema değişiklikleri etki etmiyor

`user.css` dosyasının etkin yapılandırmanın yanında olduğunu kontrol edin. `:root` içinde tek bir
[belgelenmiş token](../customization/themes.md#desteklenen-tokenlar) deneyin, yorum
işaretlerini kaldırın ve kaydedin. İki saniye bekleyin ve island’ı görmek için bir görev başlatın.

## Sorun bildirin

İşletim sistemini, tarayıcı sürümünü, beklenen sonucu ve herkese açık bir sayfada en kısa
yeniden üretme adımlarını ekleyin. Paylaşmadan önce `doctor` çıktısını gözden geçirin ve kişisel
yolları maskeleyin. [Gizlilik kontrol listesini](../permissions/privacy.md#rapor-paylaşmadan-önce)
izleyin. Güvenlik sorunlarını [özel olarak](../../../SECURITY.md) (İngilizce) bildirin.

[Wiki’ye dön](../README.md)
