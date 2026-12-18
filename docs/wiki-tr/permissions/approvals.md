# Onaylar ve istekler

Island onay istediğinde siteyi, sekmeyi ve işlemi kontrol edin. Bir sayfa ajanınızı hedef alan
talimatlar içerebilir. İstek sizin istediğinizin ötesine geçiyorsa **Verme**’yi seçin ve
sayfayı gözden geçirin.

Bir onay isteğinde **İzin ver** ve **Verme** düğmeleri bulunur. Bazı istekler farklı ifadeler
kullanır: sistem panosu erişimi **Bir kez izin ver**, tarayıcı ayarı değişiklikleri **Bir kez uygula** sunar. Bir sekmeye erişim isteğinde (`request_tab`) düğmeler **Ver** ve **Verme**’dir. Ajandan gelen bir soru onay değildir. Ajanın yanıt seçeneklerini veya bir not
alanını gösterir ve **Vazgeç** yanıt vermeyi reddeder. [Bir isteğe yanıt verme](../usage/island.md#bir-isteğe-yanıt-verin)
bölümüne bakın.

Yerel dosyalar, ayrıcalıklı sayfalar ve güven sınırları için
[ajanların neye erişebildiğine](privacy.md) ve [güvenlik modeline](../../development/security-model.md) (İngilizce) bakın.

## Ajana ilk görevi vermeden önce

1. [Herkese açık bir sayfayla](../getting-started/first-session.md) başlayın. Kişisel sekmelerinizi özel tutun.
2. Ajanın oturumu kapalı başlamasını istiyorsanız bağlanmadan önce
   [yeni bir profil seçin](../configuration/browsers.md). Olağan profilinizdeki yeni bir sekme
   hesaplarınızı kullanabilir.
3. [Hassas alan adlarını engelleyin](sites.md#bir-alan-adını-engelleyin) ve tıklamaları gözden
   geçirmek istiyorsanız **ask** modunu seçin. Tüm ajanları durdurmak için island’daki
   **Durdur** düğmesini erişilebilir tutun. Durdurma kısayolu varsayılan olarak
   `Ctrl+Shift+Escape` tuşlarıdır ve [değiştirilebilir](../configuration/settings.md#klavye-kısayolları).

## Modu seçin

Bir sekmeye sağ tıklayın, **Ajan ayarları**nı açın ve **İzin modu** altında **Her işlemde sor**’u
seçin. Veya `geckobridge config mode ask` komutunu çalıştırın. Varsayılana dönmek için
**Otomatik · riskli işlemlerde sorar**’ı seçin veya `geckobridge config mode auto` komutunu
çalıştırın.

Island da geçerli modu küçük bir etiketle gösterir: `auto`, `ask` veya `custom` (Türkçe
arayüzde `otomatik`, `onaylı` veya `özel`). Geçiş yapmak için tıklayın. `custom` yalnızca
`permissions.jsonc` dosyasını oluşturduktan sonra kullanılabilir (aşağıya bakın). Menü, o zamana
kadar **Özel** seçeneğini gizler.

| Erişilebilir bir sekmedeki işlem | auto | ask |
|---|---|---|
| Metin okumak veya ekran görüntüsü almak | İzin verir | İzin verir |
| `together` modu dışında [çerezleri veya site depolama alanını](privacy.md#çerezler-ve-site-depolama-alanı) okumak | İzin verir | İzin verir |
| Gezinmek, tıklamak veya sıradan metin yazmak | İzin verir | Sorar |
| Tanınan bir formu göndermek veya tanınan bir gizli bilgiyi girmek | Sorar | Sorar |
| Dosya yüklemek veya rastgele JavaScript çalıştırmak | Sorar | Sorar |
| Sistem panosunu okumak veya yazmak | Sorar | Sorar |

Özel bir düğme, tanınabilir bir form gönderimi olmadan mesaj gönderebilir veya bir şey satın
alabilir. Tıklamaları gözden geçirmek için **ask** modunu kullanın. Erişimi tamamen engellemek
için [siteyi engelleyin](sites.md).

Yanıtlanmayan bir onay varsayılan olarak 120 saniye sonra sona erer. Bekleyen işlem reddedilir.
Zaten tamamlanmış adımlar geçerliliğini korur.

Bir onay, listelenen adımları mevcut bağlamda kapsar. Bir gezinme veya erişim değişikliği yeni
bir istem gerektirebilir. Bir ajan sizden bir adımı kendiniz yapmanızı istediğinde
[island talimatlarını](../usage/island.md#bir-isteğe-yanıt-verin) izleyin.

## Tek tek işlemleri özelleştirin

Olağan istemleri istediğinizi ama ajanların asla dosya yüklememesini istediğinizi varsayalım.

1. Şablonunuz yoksa oluşturmak için `geckobridge config permissions init` komutunu çalıştırın.
   Daha katı bir başlangıç için `geckobridge config permissions init ask` kullanın.
2. Yapılandırmanızın yanındaki `permissions.jsonc` dosyasını açın. `rules` içinde `file_upload`
   anahtarını bulun ve değerini `"deny"` yapın. Diğer girdileri koruyun.
3. Dosyayı incelemek için `geckobridge config permissions` komutunu çalıştırın, ardından
   etkinleştirmek için `geckobridge config mode custom` çalıştırın.
4. [Site geçersiz kılmalarını](sites.md#tek-bir-sitenin-onay-modunu-değiştirin) kontrol edin. Bir
   geçersiz kılma, o hostta özel kurallarınızın yerine geçer; bu reddi de kapsar.

Tam anahtarlar ve varsayılanlar için [tüm izin işlemlerine](../reference/permissions.md) bakın.

Bu örnek için asgari bir dosya şöyle görünür:

```json
{
  "base": "auto",
  "rules": { "file_upload": "deny" }
}
```

Atlanan işlemler `base` değerini izler. Bir istemi atlamak için `allow`, işlemi gözden
geçirmek için `ask`, reddetmek için `deny` kullanın. Geçersiz bir özel dosya işlemleri engeller.
Yerleşik bir moda geçmek özel dosyayı kullanmayı bırakır.

## Otonom gezinme

Headless bir otonom oturumda her `ask` kuralı `allow` olur. Bu; yerleşik şablonları, özel
kurallarınızı ve `ask` olarak ayarlanmış site geçersiz kılmalarını, form gönderimi ve JavaScript
dahil, kapsar. Üç istisna vardır:

- Sistem panosu işlemleri her zaman reddedilir.
- Yerel bir dosyayı açmak ve dosya yüklemek, kuralları `ask` olduğunda izin verilmek yerine
  reddedilir. Bunlar için özel kurallarınızda açık bir `allow` gerekir.
- Zaten `deny` olan kurallar reddedilmeye devam eder. Site kısıtlamaları yürürlükte kalır.

Bu modlarda hiç kimse soruları yanıtlayamaz, bir devri kabul edemez veya bir görevi
gösteremez. `ask_user`, `hand_to_user` ve `show_me` araçları hata döndürür. Bir site tek
kullanımlık kod gerektiriyorsa önce görünür `agent` profiliyle giriş yapın. `autonomous-agent`
moduna geçmeden önce onu kapatın.

Gözetimsiz bir çalıştırmadan önce [profili](../configuration/browsers.md) kontrol edin,
siteleri sınırlayın ve özel kuralları gözden geçirin. MCP istemcisi bir tarayıcı başlatmadan
önce yine de sorabilir. Kalıcı bir profil zaten çalışıyorsa mevcut davranışını korur. Önce
ajandan çalışan modu kontrol etmesini isteyin.

[Wiki’ye dön](../README.md)
