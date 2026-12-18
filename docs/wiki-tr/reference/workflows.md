# Tarayıcı araçları iş akışları

İşlemi belirlemek için [araç dizinini](tools.md), yerleşik şablonları kontrol etmek için
[izin tablosunu](permissions.md) kullanın. Tarayıcı kontrolleri için
[sekmelerle çalışmaya](../usage/tabs.md) bakın.

## Oturumlar ve sekmeler

`tabs_context_mcp`, çağıranın sekmelerini, diğer oturumların ajan sekmelerini (`agentTabs`) ve
açık kullanıcı sekmelerini (`userTabs`) ayırır. Sonuncusu sekme metadata’sını içerir. Canlı sayfa
erişimi sekme üyeliği gerektirir. Sekme menüsünden **Oturuma ver…**’i kullanın veya bir
`request_tab` çağrısını onaylayın. **Oturumla paylaş…** bir ajan sekmesine üye ekler.
**Ajandan geri al**, tüm üyelerin erişimini kaldırır ve etkin işlerini iptal eder.

Oturumlar paylaşılan bir sekmede sırayla çalışır. `tab_work` kısa görev notları gönderir ve
kesintisiz bir dizi için bir sekmeyi tutabilir. Bir sonuç `pageChanged` bildirdiğinde sayfayı
yeniden okuyun. Paylaşılan bir sekmeyi kapatan oturum ondan ayrılır, diğer üyeler çalışmaya
devam edebilir. [Mimari](../../development/architecture.md#sessions-and-tab-access) (İngilizce),
hold, kilit ve yeniden bağlanma davranışını açıklar.

## Bir sayfayı okuyun ve üzerinde işlem yapın

- Bilinen yeni bir URL için, onu açıp yüklenmesini tek çağrıda beklemek üzere `tabs_create_mcp`
  aracını `url` ile çağırın. `url` olmadan boş bir sekme açar. Var olan bir ajan sekmesi için bir
  URL, `"back"` veya `"forward"` ile `navigate` kullanın. URL’li yeni bir sekme açmak aynı
  gezinme izinlerini ve site kurallarını kullanır. Sekme oluşturulduktan sonra gezinme reddedilirse
  hata, ajanın kapatabilmesi için yeni sekme kimliğini içerir.
- Metin ve kontroller için `read: "all"`, yalnızca kontroller için `read: "interactive"` ekleyin.
  Yanıt, sekme metadata’sını ve ardından tıklamalar ve form girdisi için hazır başvurular içeren,
  8.000 karakterle sınırlı `read_page` çıktısını içerir. Okuma, hedef sayfanın izinlerini kullanır
  ve diff taban çizgilerine dokunmaz. Varsayılan olarak sonuç sekme metadata’sıdır.
- Bir sayfayı anlamak için `read_page`, `find` veya `get_page_text` kullanın. Tıklamalar ve form
  işlemleri için öğe başvurularını tercih edin. Başka bir öğenin örttüğü hedefe ilişkin hata,
  tarayıcı çözebildiğinde engelleyen öğeyi belirtir.
- Bir sayfada çalışmak için `navigate`, `computer`, `form_input` ve `file_upload` kullanın.
  `browser_batch` birkaç adımı sırayla çalıştırır ve ilk hatada durur.
- Bir tıklama, girdiyi hangi öğenin aldığını doğrular. Yeniden denemeden veya başarıyı
  bildirmeden önce beklenen sayfa değişikliğini doğrulayın. Örneğin bir listeyi sıraladıktan sonra
  beklenen ilk teklifi doğrulamak için `wait_for` aracını `selector: "#offers li:first-child"` ve
  `text: "Ash 40"` ile kullanın. Aynı metin zaten daha aşağıda görünür olabilirdi. Bir batch,
  sıralı listeyi tek çağrıda tıklayabilir, bekleyebilir ve okuyabilir. Bekleme zaman aşımına
  uğrarsa işlemi tekrarlamadan önce geçerli sayfayı inceleyin. Değiştirilen kontrollerin
  başvurularını yenilemek için `find` kullanın.
- `computer` girdisi tamamlandıktan sonra bir takip okuması eşzamanlı girdi etkilerini görebilir.
  Tekerlek kaydırma, kaydırma konumu değiştiğinde veya tarayıcı sınırlı bir beklemeden sonra
  yedek yolunu uyguladığında döner. Girdiden sonra eşzamansız gerçekleşen uygulama güncellemeleri
  için `wait_for` kullanın.
- Kısa sayfa koşulları için `wait_for`, daha uzun veya süregelen değişiklikler için `watch`
  kullanın. Bir watch yerel bir olaylar dosyası döndürür. `live: true` sekmeyi zamanlayıcı ve
  animasyon işleri için etkin tutar ve `hold: true` ile birleştirilemez.
- `highlight`, beklemeden kontrolleri gösterir. `hand_to_user`, giriş yapmak veya tek kullanımlık
  kod girmek gibi bir işlemi sizin tamamlamanız için size devreder. Ajan, **Bitti**’ye bastığınızda devam
  eder.

## Pano ve eklentiler

`clipboard`, sistem metnini okur veya yazar ve belirtilen sekme ya da açık eklenti paneli
üzerinden kopyalayabilir, kesebilir veya yapıştırabilir. Yerleşik modlar, standart pano
kısayolları dahil her işlemi ayrı ayrı sorar. Onay beklenirken hedefin değişmesi işlemi geçersiz
kılar. Pano diğer uygulamalarla paylaşılır ve onaylanmış yazmaların otomatik geri alması yoktur.

Kurulu eklentileri ve hangilerinin araç çubuğu eylemi olduğunu görmek için `extensions list`
kullanın. `extensions open` araç çubuğu eylemini çağırır. Panel başvurularıyla `read`, `find`,
`computer` veya `form_input` kullanın, ardından `close` yapın. Açılır penceresi olmayan bir araç
çubuğu eylemi yine de çağrılabilir. Bir eklenti için farklı bir sekme seçmek yerleşik modlarda
sorar. Engelleyen tarayıcı iletişim kutularını kapatın ve bir paneli yeniden açtıktan sonra
güncel başvuruları okuyun. Araç erişimi araç çubuğu arayüzünü kapsar. Eklenti arka plan kodu ve
yalnızca kenar çubuğu olan arayüzler bu yüzeyin dışındadır.

## Dosya indirmeleri

Bir dosya başlatan tıklama veya gezinmeden sonra `downloads wait` kullanın. Tamamlandığında araç
yolu, boyutu ve varsa SHA-256 değerini döndürür. Büyük bir dosya için `until: "start"` kullanın
ve ilerleme için olaylar dosyasını izleyin. `downloads cancel`, izlenen bir dosyayı durdurur ve
kısmi verilerini kaldırır.

`wait` `waiting_for_user` bildirirse tarayıcının dosya işleme iletişim kutusunda Kaydet veya
İptal’i seçin. Kaydet’in ardından bir `wait` daha gelir. İptal bekleyen durumu temizler.
İletişim kutusu durumunun indirme kimliği veya olaylar dosyası yoktur.

[Wiki’ye dön](../README.md)
