# İzin işlemleri

Bu anahtarları [özel izinlerdeki](../permissions/approvals.md#tek-tek-işlemleri-özelleştirin)
`rules` nesnesinde kullanın. İki sütun, etkileşimli oturumlardaki yerleşik kararları gösterir.
Sekme erişimi, [site kuralları](../permissions/sites.md) ve
[otonom kısıtlamalar](../permissions/approvals.md#otonom-gezinme) yine geçerlidir. Tek bir işlem
birden fazla kontrol içerebilir. Örneğin bir formu gönderen bir tıklama, gönderme kuralını da
geçmelidir.

Sütun değerleri yapılandırma değerleridir ve çevrilmez: `allow` izin verir, `ask` sorar.

## Okuma ve bakma

| İşlem | auto | ask | Neyi denetler |
|---|---|---|---|
| `tabs_context_mcp` | allow | allow | Ajanın sekmelerini ve açık sekmelerinizi (başlıklar ve adresler) listeler. |
| `read_page` | allow | allow | Bir sayfanın yapısını okur ve öğe başvurularını alır. |
| `find` | allow | allow | Bir sayfadaki öğeleri açıklamayla bulur. |
| `get_page_text` | allow | allow | Bir sayfanın metnini okur. |
| `computer.screenshot` | allow | allow | Bir sayfanın ekran görüntüsünü alır. |
| `save_pdf` | allow | allow | Bir ajan sekmesini geçici bir yerel PDF’e yazdırır. |
| `record.start` | allow | allow | Bir ajan sekmesinin kısa, sessiz bir videosunu başlatır. |
| `record.stop` | allow | allow | Bir ajan sekmesinin yerel videosunu kaydeder. |
| `cookies.list` | allow | allow | Bir ajan tarayıcı profilinde birinci taraf çerezlerini okur. |
| `storage.get` | allow | allow | Bir ajan tarayıcı profilinde sekmenin local veya session storage alanından bir değer okur. |
| `computer.scroll` | allow | allow | Bir sayfayı kaydırır veya bir öğeyi görünüme kaydırır. |
| `computer.hover` | allow | allow | İşaretçiyi bir öğenin üzerine getirir (hover menülerini açabilir). |
| `computer.wait` | allow | allow | Kısa bir süre bekler. |
| `read_console_messages` | allow | allow | Sayfanın konsol mesajlarını okur (sayfanın günlüğe yazdığı verileri içerebilir). |
| `read_network_requests` | allow | allow | Sayfanın ağ isteklerini okur (çerezler ve authorization başlıkları gizlenir). |
| `network_capture.status` | allow | allow | HAR yakalamanızın durumunu okur. |
| `network_capture.stop` | allow | allow | Redakte edilmiş HAR yakalamanızı yerel olarak kaydeder. |
| `network_capture.cancel` | allow | allow | HAR yakalamanızı atar. |
| `web_vitals` | allow | allow | Geçerli sayfanın yerel performans ölçümlerini okur. |
| `wait_for` | allow | allow | Bir sayfa koşulunu (metin, öğe, URL) bekler. |
| `watch` | allow | allow | Bir sayfadaki değişiklikleri arka planda izler. |
| `downloads` | allow | allow | Ajan sekmelerinde başlayan indirmeleri izler. |
| `extensions.read` | allow | allow | Eklentileri listeler ve açık panellerini okur. |
| `browser_settings.read` | allow | allow | Bir sekmenin görünüm alanı ve emülasyon ayarlarını okur. |
| `recipes` | allow | allow | “Bana bir kez göster” ile kaydettiğiniz tarifleri listeler ve okur. |

## Sizinle ve diğer ajanlarla konuşma

| İşlem | auto | ask | Neyi denetler |
|---|---|---|---|
| `ask_user` | allow | allow | Island’da size bir soru sorar. |
| `hand_to_user` | allow | allow | Yalnızca sizin yapmanız gereken bir adımı (girişler, 2FA, ödemeler) size devreder. |
| `highlight` | allow | allow | Bir sayfadaki öğeleri etiketli çerçevelerle gösterir. |
| `show_me` | allow | allow | Sizden bir görevi bir kez göstermenizi ister ve kaydeder. |
| `tab_work` | allow | allow | Paylaşılan bir sekmedeki diğer ajanlara orada ne yaptığını söyler ve notlarını okur. |

## Ajan sekmeleri

| İşlem | auto | ask | Neyi denetler |
|---|---|---|---|
| `tabs_create_mcp` | allow | allow | Ajan için yeni bir sekme açar. |
| `tabs_close_mcp` | allow | allow | Ajanın sekmelerinden birini kapatır. |
| `request_tab.agent_tab` | allow | ask | Başka bir ajanın çalıştığı bir sekmeye katılır (ikisi de orada sırayla çalışır). |

## Sayfalarda işlem yapma

| İşlem | auto | ask | Neyi denetler |
|---|---|---|---|
| `navigate` | allow | ask | Bir adrese gider, yeniden yükler veya geri ya da ileri gider. |
| `computer.click` | allow | ask | Tıklar, sağ tıklar, çift veya üçlü tıklar. |
| `computer.drag` | allow | ask | Sürükler, bir fare düğmesine basar veya bırakır, düğme basılıyken hareket eder. |
| `computer.type` | allow | ask | Odaktaki alana metin yazar. |
| `computer.key` | allow | ask | Tuşlara ve kısayollara basar veya bir tuşu basılı tutup bırakır. |
| `form_input` | allow | ask | Bir form alanının değerini ayarlar, bir kutuyu işaretler veya işaretini kaldırır. |
| `handle_dialog.dismiss` | allow | ask | Bir sayfanın alert, confirm veya prompt iletişim kutusunu kapatır. |
| `extensions.open` | allow | ask | Bir eklentinin araç çubuğu panelini açar. |
| `react` | allow | ask | Sayfada çalıştırılan kodla React bileşenlerini (ve props’larını) inceler. |
| `accessibility` | allow | ask | Sayfada çalıştırılan kodla yerel axe erişilebilirlik kontrollerini çalıştırır. |
| `cookies.set` | allow | ask | Bir ajan tarayıcı profilinde yalnızca host’a ait bir çerez ayarlar. |
| `cookies.delete` | allow | ask | Bir ajan tarayıcı profilinde yalnızca host’a ait bir çerezi siler. |
| `storage.set` | allow | ask | Sekmenin local veya session storage alanına bir değer yazar. |
| `storage.remove` | allow | ask | Sekmenin local veya session storage alanından bir değeri kaldırır. |
| `storage.clear` | allow | ask | Sekmenin local veya session storage alanını temizler. |

## Riskli işlemler

| İşlem | auto | ask | Neyi denetler |
|---|---|---|---|
| `submit` | ask | ask | Bir formu gönderir: bir gönder düğmesine tıklar veya bunun göndermeye yol açtığı yerlerde Enter ya da Space’e basar. Satın almalar, mesajlar ve silmeler genellikle formlardan geçer. |
| `secret_field` | ask | ask | Bir parola, kart veya tek kullanımlık kod alanına yazar. Bunlar için hand_to_user tercih edin. |
| `javascript_tool` | ask | ask | Sayfada herhangi bir JavaScript çalıştırır: sayfadaki her şeyi okuyabilir ve sizin adınıza işlem yapabilir. |
| `network_capture.start` | ask | ask | Yerel bir HAR için ağ trafiğini kaydetmeye başlar. |
| `network_capture.attach` | ask | ask | Size ait bir sekmeyi HAR yakalamasına dahil eder. |
| `network_control.block` | ask | ask | Ajanın açtığı bir sekmede eşleşen HTTP isteklerini engeller. |
| `network_control.mock` | ask | ask | Ajanın açtığı bir sekmede eşleşen HTTP yanıtlarını değiştirir. |
| `network_control.offline` | ask | ask | Ajanın açtığı bir sekmede çevrimdışı HTTP isteklerini simüle eder. |
| `network_control.clear` | ask | ask | Ajanın açtığı bir sekmedeki HTTP kurallarını temizler. |
| `file_upload` | ask | ask | Bilgisayarınızdaki dosyaları bir sayfaya yükler. |
| `navigate.local_file` | ask | ask | Bilgisayarınızdaki bir dosyayı bir ajan sekmesinde açar (ajan sonra onu okuyabilir). |
| `handle_dialog.accept` | ask | ask | Bir sayfanın confirm veya prompt iletişim kutusunu kabul eder (“Silinsin mi?” → Tamam). |
| `extensions.act` | ask | ask | Bir eklentinin paneli içinde tıklar veya yazar (parola yöneticileri, cüzdanlar…). |

## Sizin kaynaklarınız

| İşlem | auto | ask | Neyi denetler |
|---|---|---|---|
| `request_tab` | ask | ask | Kendi sekmelerinizden birini alarak onda çalışır. |
| `clipboard.read` | ask | ask | Sistem panonuzu okur (diğer uygulamalarınızla paylaşılır). |
| `clipboard.write` | ask | ask | Sistem panonuzun içeriğini metinle değiştirir. |
| `clipboard.copy` | ask | ask | Sayfadaki bir seçimi sistem panonuza kopyalar veya keser. |
| `clipboard.paste` | ask | ask | Sistem panonuzdakini bir sayfaya yapıştırır. |
| `browser_settings.change` | ask | ask | Bir sekmenin görünüm alanını, cihaz emülasyonunu veya renk şemasını değiştirir. |
| `extensions.switch_tab` | ask | ask | Bir eklenti üzerinde çalışabilsin diye başka bir sekmeyi seçer (görünümünüzü değiştirir). |
| `recipes.delete` | ask | ask | Tariflerinizden birini siler. |

[Wiki’ye dön](../README.md)
