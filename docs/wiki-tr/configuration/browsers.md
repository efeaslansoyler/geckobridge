# Tarayıcılar ve profiller

Ajanın kullanacağı hesapla başlayın. Ardından tarayıcı penceresini görmek isteyip
istemediğinize karar verin.

| İstediğim… | Mod | Oturum sonrasında ne kalır |
|---|---|---|
| Her zamanki görünür tarayıcım | `together` | Normal profiliniz ve girişleriniz |
| Ayrı hesaplarla görünür bir tarayıcı | `agent` | Ayrı, kalıcı bir profil |
| Görünür bir test penceresi | `scratch` | Geçici veriler tarayıcı kapanınca silinir |
| Temiz bir headless çalıştırma | `autonomous` | Geçici veriler tarayıcı kapanınca silinir |
| Kayıtlı ajan girişleriyle headless bir çalıştırma | `autonomous-agent` | `agent` ile aynı profil |

[Otonom modlarda](../permissions/approvals.md#otonom-gezinme) onay isteyecek işlemlerin çoğu
otomatik olarak ilerler. Kayıtlı girişleri kullanmadan önce kuralları gözden geçirin.

## Bir tarayıcı seçin

Birden fazla tarayıcı açıkken yeni oturumlar normalde en son odaklanılanı kullanır. Zen’i ve
Default adlı kayıtlı bir profili sabitlemek için şunu çalıştırın:

```sh
geckobridge config browser Zen --profile Default
geckobridge doctor
```

İstemciyi yeniden bağlayın. Otomatik seçime dönmek için `geckobridge config browser clear`
komutunu çalıştırın ve yeniden bağlanın. Hâlâ aynı tarayıcıyı seçiyorsa istemcinin
[argümanlarını ve ortamını](../reference/files.md) kontrol edin. Bunlar ayarlarınızdan önceliklidir.

Tarayıcı adı olarak `application.ini` dosyasını içeren kurulum klasörünü de kullanabilirsiniz.
Profil, kayıtlı bir ad veya mutlak bir klasör olabilir. Çalışan, kayıtsız bir profil klasör
adıyla da eşleşir. Mevcut bir oturum kendi tarayıcısında kalır. Tarayıcı başka biriyle değişirse bunu bildirir; önceki sekme kimlikleri ve öğe başvuruları geçersiz olur.

## Ayrı bir profil kullanın

`geckobridge config browser-mode agent` komutunu çalıştırın ve yeniden bağlanın. Yalnızca görev
için gereken hesaplarda oturum açın. Geri dönmek için modu `together` yapın ve yeniden bağlanın.
Ayrı profiliniz girişlerini korur.

`agent` ile `autonomous-agent` arasında geçmeden önce ayrı profilin tarayıcısını kapatın. Zaten açık
bir profil mevcut pencere ve izin davranışını korur. Ayrı bir profil için başlatılan bir tarayıcı normalde son oturum ayrıldıktan yaklaşık iki dakika sonra kapanır.

## Container’lar ve Zen çalışma alanları

`together` modunda bir sekmeye sağ tıklayın ve **Ajan ayarları → Ajan sekmelerini temiz
container içinde aç** seçeneğini seçin. Yeni ajan sekmeleri **Agent** adlı bir container
kullanır. Bu, profiliniz içinde çerezleri ve site depolama alanını ayırır. Geçmiş ve eklentiler
yine profile aittir. Aynı container’daki sekmeler birbirleriyle girişleri paylaşabilir.

Özel bir container ayarlamak için `geckobridge config container Work` komutunu kullanın. Tek
bir temiz sekme için ajandan `clean: true` ile bir tane açmasını isteyin.

Zen’de yeni ajan sekmelerini ayrı bir alanda tutmak için `geckobridge config workspace Agents`
kullanın. Bir çalışma alanı sekmeleri düzenler, hesapları ayırmaz. İlgili varsayılanları geri
yüklemek için `geckobridge config workspace current` veya `geckobridge config container off`
kullanın.

## Kapalı bir tarayıcıyı başlatın

Linux, macOS ve Windows’ta istemci tarayıcıyı isteğe bağlı açmayı isteyebilir. Tek bir açılış
için **Open**’ı veya hatırlaması için **Always open**’ı seçin (bu istemci istemi İngilizcedir).
İstemi geri yüklemek için `geckobridge config launch ask` kullanın.
Otomatik seçimle ve çalışan tarayıcı yokken tespit edilen ilk kurulum (önce Zen) varsayılan
profiliyle açılır. Yükleyiciye ihtiyaç duyar. İstemciniz istemi gösteremiyorsa tarayıcıyı elle
açın veya bir başlatma kuralı seçin.

Otomatik başlatmak için `geckobridge config launch allow`, başlatmayı engellemek için
`geckobridge config launch deny` kullanın. Bu ayar her modda geçerlidir. `permissions.jsonc`
içindeki eski `browser.launch` girdileri yok sayılır. [Codex’ten görünür başlatma](../../development/integrations/codex.md#starting-a-visible-browser-from-codex) (İngilizce) bölümüne bakın.

[Wiki’ye dön](../README.md)
