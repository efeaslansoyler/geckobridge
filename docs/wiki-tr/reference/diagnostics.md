# Tarayıcı tanılama

Tanılama araçları, MCP oturumunun erişebildiği sekmelerde çalışır. Tam şemalar için
[src/tools.ts](../../../src/tools.ts), politika ve site kuralları için
[izinlere](../../development/security-model.md) (İngilizce) bakın.

## Sayfa okumaları ve ekran görüntüleri

Tekrarlanan `read_page` veya `get_page_text` çağrıları için `diff: true` kullanın. Dönen anlık
görüntü kimliğini kaydedin ve aynı araç ve seçeneklerle `since` olarak gönderin. Dönen satır
hunk’larını, metadata başlığı olmadan önceki metne uygulayın. Uyumsuz, çıkarılmış veya eksik bir
anlık görüntü tam bir okuma döndürür. Başvuruları kullanmadan önce belge veya sekme erişimi
değiştiğinde yeniden okuyun.

Görünüm alanı görüntüsü için `computer` aracını `action: "screenshot"` ile kullanın.
`if_changed` özdeş görüntüleri atlayabilir. `annotate`, üst frame’deki en fazla 80 görünür
kontrolü etiketler. Piksel diff’leri için önce `diff: true` ile yakalayın, sonra daha sonraki bir
yakalamada dönen taban çizgisi kimliğini `diff: true` ile `since` olarak gönderin. Varsayılan taban
çizgileri belgeye özeldir. Bir yeniden yüklemeyi veya aynı oturumun üyesi olduğu başka bir
sekmeyi karşılaştırmak için `baseline_scope: "deploy"` ile kaydedin. Kaynak sekmeye erişimi
koruyun ve görünüm alanını, ölçeği ve kaydırma konumunu eşleştirin. Taban çizgileri bellektedir,
sınırlıdır ve bir saat sonra veya köprü yeniden yüklendiğinde sona erer.

`full_page: true`, işlenmiş belgeyi sınırlı tek bir görüntüde yakalar. Uzun sayfalar daha düşük
çözünürlüğe indirilebilir. İç içe kaydırma kapsayıcıları ve henüz yüklenmemiş içerik mevcut durumunu korur.
Tam sayfa yakalama mevcut görünüm alanı tıklama eşlemesini korur. Tıklama hedefleri için
başvuruları veya bir görünüm alanı görüntüsünü kullanın.

Görünüm alanı diff iş akışlarına [Agent Browser diffing](https://agent-browser.dev/diffing)
ilham verdi.

## Tarayıcı ayarları ve inceleme

`browser_settings`, sekme başına görünüm alanını, DPR’yi, dokunma geçersiz kılmalarını, user
agent’ı ve renk şemasını okur ve değiştirir. `device`, genel bir mobil, tablet veya masaüstü
Gecko ön ayarı kullanır. İstenen ve ölçülen değerler farklı olabilir. Sunucu tarafı user agent
değişiklikleri yeniden yükleme gerektirebilir. Yerleşik modlarda değişiklikler ve sıfırlama
island’da sorulur. Bir sekme seçmesi gereken bir değişikliği yeniden denemeden önce engelleyen
tarayıcı iletişim kutusunu kapatın. Geçersiz kılmalar sıfırlandığında veya erişim kaybedildiğinde
geri alınır.

`react`, DOM destekli Fiber ağaçlarını ve ata zincirlerini, isteğe bağlı sınırlı commit edilmiş
props’larla okuyabilir. Özel React yapıları ve küçültülmüş adlar sonuçları sınırlayabilir.
`accessibility`, paketlenmiş axe-core’u yerel olarak çalıştırır ve ihlalleri ile tamamlanmamış
kontrolleri öğe başvurularıyla bildirir. Erişilebilir frame’ler ayrı ayrı denetlenir veya tek bir
alt ağaç için `ref` kullanın. Frame’ler arası ilişkiler elle inceleme gerektirir. Props’lar ve
bulgular hassas sayfa verileri içerebilir.

## Konsol, ağ günlüğü ve yeni sekmeler

Sayfa konsol çıktısı için `read_console_messages` kullanın. `read_network_requests`, sekmedeki
HTTP isteklerini listeler. Olağan günlük en fazla 500 isteği tutar ve siteler arası gezinmede
sıfırlanır. Bir URL alt dizesi için `urlPattern`, bir veya daha fazla HTTP metodu için `method`,
bir kod veya `4xx` gibi bir sınıf için `status` ve `fetch`, `xmlhttprequest` veya `document` gibi
bir veya daha fazla Gecko türü için `resource_type` kullanın. Filtreler AND ile birleşir. Bir
`id`, varsa başlıkları ve sınırlı gövde metnini içeren istek ayrıntılarını seçer. Çerezler ve
authorization başlıkları gizlenir. Diğer başlıklar, URL’ler ve gövdeler yine de hassas veri
içerebilir.

Gecko doğrulanabilir bir açıcı (opener) sağladığında girdi sonuçları `openedTabs` bildirebilir.
Gecko, tetikleyen girdi döndükten sonra yeni bir sekme kaydedebilir. Geciken bildirimler için
`tabs_context_mcp` aracını kontrol edin. Erişim kazanmak için olağan `request_tab` akışını
kullanın. Açıcısı bilinmeyen sekmeler yine de sekme listesinde görünebilir.

## Hostlar arası HAR yakalama

1. Gezinmeden önce erişebildiğiniz bir sekmede `network_capture` aracını `action: "start"` ile
   çağırın. Yakalama, o sekmeyi izin verilen hostlar arasında izler.
2. Başka bir sekme için önce erişim alın, ardından `action: "attach"` ve `childTabId` ile
   çağırın. Ekleme, başarılı olduktan sonra başlayan istekleri kapsar.
3. Sayaçlar için `status`, yerel bir HAR dosyası için `stop` veya kaydı atmak için `cancel`
   kullanın. Yalnızca başlatan oturum onu yönetebilir. Start ve attach yerleşik modlarda sorar.

Dışa aktarmayı daraltmak için `stop` sırasında ağ filtrelerini uygulayın. Yakalama en fazla 2.000 girdiyle, 4 MiB tahmini depolama bütçesiyle ve 10 dakikalık süreyle sınırlıdır. Bir sınırda donar ve sonradan
alınabilir. Stop, 15 dakika saklanan yerel bir dosya döndürür ve tamamlanmamış istekleri ve
zamanlaması yetersiz girdileri bildirir. HAR, aşamaları ayıramadığında istek gönderme süresini
wait içine dahil ederek Gecko zamanlamasını kullanır.

Dışa aktarma, sorgu değerlerini ve tanınan hassas yol parçalarını maskeler. Çerezleri,
kimlik bilgilerini, izin listesi dışındaki başlıkları ve rastgele gövdeleri içermez. Başlangıçta
açık bir `response_projection`, tam olarak bir aynı origin HTTPS veya localhost JSON
endpoint’inden seçilmiş boolean veya enum alanlarını içerebilir. Host adları ve maskelenmemiş
yollar yine de kaynakları belirleyebilir. Bir HAR’ı paylaşmadan önce gözden geçirin. Yakalamalar,
eklenen sekmelerdeki trafiği, kullanıcının ve bu sekmeleri paylaşan diğer oturumların etkinliği
dahil gözlemler.

## Yerel Web Vitals

`web_vitals`, geçerli üst düzey belgeyi yeniden yüklemeden okur. Gecko gerekli girdileri
sunduğunda gezinme kilometre taşlarını, TTFB, FCP, LCP, INP ve CLS değerlerini bildirir. LCP ve
INP geçici olabilir. Etkileşim kapsamı, görünürlük ve back-forward cache geri yüklemeleri
ölçümleri sınırlayabilir. Süreler milisaniye cinsindendir ve CLS’in birimi yoktur. Bunlar yerel
sekme ölçümleridir. Gözlenen metrik desteği için [uyumluluk matrisine](../getting-started/compatibility.md)
bakın.

## Yeniden yükleme, PDF ve sekme videosu

- Geçerli sayfayı yeniden yüklemek için `navigate` aracını `url: "reload"` ile çağırın. Gecko
  önbellek atlaması için `bypass_cache: true` veya yüklemeden sonra sayfa başvuruları için
  `read: "interactive"` / `read: "all"` ekleyin.
- `save_pdf`, yazdırma CSS’i dahil Gecko’nun yazdırma düzenini kullanır. Mutlak yolu ve bayt
  sayısını döndürür. Gecko’nun dosyaya yazdırma API’si sayfa sayısı döndürmez.
- `record`, `action: "start"` ve 1–30 saniyelik, varsayılanı 30 olan isteğe bağlı bir `duration`
  alır. Yalnızca sekme görünüm alanını saniyede en fazla dört kareyle örnekler ve sessiz
  640 × 360 WebM kodlamak için köprü sürecinin PATH’indeki ffmpeg’i kullanır. Yavaş bir kare,
  yakalama hızını düşürebilir. Köprü en fazla iki kayıt ve kayıt başına 16 MiB kare verisi tutar.
  Çıktı yaklaşık 16 MiB ile sınırlıdır. `stop`, yolu, kare sayısını ve yakalama zamanlamasını
  döndürür. Süre veya boyut sınırı, sekmenin kapanması, erişim kaybı, oturumun bitmesi ve
  island’daki Durdur da yakalamayı sonlandırır. `start` tarafından döndürülen yol, kodlama
  tamamlandıktan sonra kullanılabilir hale gelir.

PDF ve video dosyaları özeldir ve `$XDG_RUNTIME_DIR/geckobridge-artifacts/` içinde yaklaşık beş
dakika saklanır. Saklamak için başka bir yere kopyalayın. Dosya adını ve klasörü araçlar seçer.

## Çerezler ve Web Storage

Bir ajan tarayıcı modunda `cookies`, geçerli HTTP(S) host’u veya açıkça izin verilen bir `url`
için eşleşen alan adı çerezleri ve HttpOnly çerezler dahil birinci taraf çerezlerini listeler.
En fazla 100 girdi döndürür. `set` ve `delete`, yalnızca host’a ait çerezleri ada ve yola
(varsayılan `/`) göre hedefler. HTTPS yazmaları Secure olur. Yazmalar varsayılan olarak
SameSite=Lax ve oturum ömrüyle yapılır. Kalıcı bir çerez için `expires` değerini Unix
saniyesi, HttpOnly için `http_only: true` yapın. Araç, sekmenin origin özniteliklerini kullanır
ve birinci taraf, bölümlenmemiş jar’ları işler.

`storage`, bir sekmenin üst düzey origin’i için `get`, `set`, `remove` ve `clear` destekler.
localStorage için `area: "local"`, sessionStorage için `area: "session"` seçin. `get`, eksik bir
anahtar için `null` döndürür. Her iki araçtan gelen değerler güvenilmezdir.

## Sekme başına HTTP kontrolü

`network_control` aracını ajanın açtığı bir HTTP(S) sekmesinde çağırın. `block` ve `mock`,
birebir, büyük/küçük harfe duyarlı bir `urlPattern` alt dizesiyle eşleşir. En son eşleşen kural
kazanır. Bir sekme en fazla 32 kural tutar ve aynı desene sahip yeni bir kural öncekinin yerine
geçer. `offline`, Gecko’nun bu sekmeye atfettiği her HTTP(S) kanalını diğer kurallardan önce
iptal eder. `clear`, her iki durum türünü de kaldırır. Başka bir origin’e üst düzey HTTP(S)
gezinmesi kuralları temizler. Sekmenin kapanması, serbest bırakılması, kuralları ayarlayan
oturumun bağlantısının kesilmesi, Durdur ve köprü yeniden yüklemesi de onları temizler.

`mock`, istek sunucuya ulaşmadan önce özgün URL’de sentetik bir HTTP yanıtı döndürür. En fazla
65.536 karakterlik UTF-8 bir `body`, `content_type` ile bir MIME türü (varsayılan `text/plain`),
200–299 veya 400–599 aralığında bir HTTP `status` (varsayılan 200) ve isteğe bağlı `X-*` yanıt
başlıkları ayarlayın. Yerel HTTP yanıtı geçersiz kılma özelliği olmayan Gecko derlemeleri `mock`
isteğini reddeder. Tarayıcı durum başlıkları, yönlendirmeler ve ikili gövdeler aracın kapsamı
dışındadır. Çevrimdışı simülasyon `navigator.onLine` değerini değiştirmez ve offline olayları
yaymaz. Bu kurallar gelecekteki gözlemlenebilir kanallarda çalışır, bu yüzden mevcut bağlantılar,
bellek içi kaynak isabetleri ve service worker yanıtları onları atlayabilir. Bir kuralı kontrol
ederken yeni bir istek kullanın.

[Wiki’ye dön](../README.md)
