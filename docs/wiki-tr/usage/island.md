# Ajan island’ı

Island, bir ajan çalışırken tarayıcınızın üstünde beliren şerittir. Ajanın sekmesine geçmek
için etkinliğe tıklayın veya kendi sekmenizden ayrılmadan sayfayı görmek için üzerine gelin.

![Etkin ajanı, iki oturum simgesini, auto modunu, Devral düğmesini ve kare Durdur düğmesini gösteren island](../../media/island-working.png)

Ekran görüntüleri İngilizce arayüzü gösterir. Metinde Türkçe arayüz etiketleri kullanılır,
örneğin **Take over** yerine **Devral**.

En sağdaki kare tüm ajanları durdurur. Oklar, görüntülediğiniz tarayıcı sekmesini
değiştirmeden etkin ajanlar arasında geçiş yapar. Küçük mod etiketi
[izin modunu](../permissions/approvals.md#modu-seçin) gösterir (`auto`, `ask` ve `custom`
modları Türkçe arayüzde `otomatik`, `onaylı` ve `özel` olarak görünür). `ask`, `auto` ve
`custom` arasında geçiş yapmak için etikete tıklayın. `custom` yalnızca `permissions.jsonc`
dosyasını oluşturduktan sonra görünür.

## Bir görevi başka bir sekmeden izleyin

1. Island’ın üzerine gelin. Birden fazla ajan çalışıyorsa istediğinizi bulmak için okları veya
   ajan simgelerini kullanın.
2. Son altı işlemi, her birinin ne kadar sürdüğünü ve başarılı olup olmadığını görmek için
   **Son adımlar** bölümünü açın. Tüm günlük için **Geçmiş ↗** seçeneğini seçin.
3. Sekmeler veya Zen çalışma alanları arasında geçerken önizlemeyi görünür tutmak için
   **Ayır**’a tıklayın. Yüzen pencereyi taşımak için sürükleyin, sığdırmak için yeniden boyutlandırın.

Bir ajan sekmesine sağ tıklayıp **Pop-out’ta izle** seçeneğini de seçebilirsiniz. Önizlemeye çift
tıklayın veya ona geçmek için **Sekmeye git**’i seçin.

Pop-out, yansıttığı sekmeye baktığınız sürece gizlenir. Yeniden görmek için başka bir sekmeye
geçin. O sekmeyi devralmak veya geri almak pop-out’u kapatır.

## Bir isteğe yanıt verin

Üç tür istek birbirine benzer ama farklı şeyleri yanıtlar.

| İstek | Düğmeler | Yanıtınızın etkisi |
|---|---|---|
| Bir işlem için onay | **İzin ver** ve **Verme**. Pano erişiminde **Bir kez izin ver**, tarayıcı ayarı değişikliklerinde **Bir kez uygula** düğmesi bulunur. Bir sekmeye erişim isteğinde (`request_tab`) düğmeler **Ver** ve **Verme**’dir. | **İzin ver** işlemin çalışmasına izin verir. **Verme** veya yanıt vermemek işlemi reddeder. |
| Ajandan bir soru | Ajanın yanıt seçenekleri veya **Tamam**, isteğe bağlı bir not ve **Vazgeç** | Seçiminizi veya notunuzu geri gönderir. **Vazgeç** yanıt vermeyi reddeder ve bir onay değildir. |
| Sizin yapmanız gereken bir adım | **Bitti** ve **Vazgeç** | **Bitti** ajana işi tamamladığınızı söyler. **Vazgeç** yapamadığınızı söyler. |

Onaylamadan önce önerilen işlemi okuyun. Sayfaya bakarken bir istek yanıp sönen bir çizgiye
küçülürse yeniden genişletmek için çizginin üzerine gelin. Not yazarken istek açık kalır.

Ajan sizden bir tek kullanımlık kod girmek gibi kendi yapmanız gereken bir şey isterse adımı
sayfada tamamlayın ve **Bitti**’ye basın.

![Codex, kullanıcının devraldığı ayrı bir sekmenin üzerinde bir soru soruyor](../../media/island-question.png)

Sorunun üzerindeki ajan adını kontrol edin. Bu örnekte siz Claude’un sekmesinin kontrolünü
elinde tutarken Codex bir seçim yapmanızı istiyor. Bu seçim bir sorunun yanıtıdır, onay değildir.

## Kontrolü ele alın

| Hedefiniz | Kontrol | Ne olur |
|---|---|---|
| Özel olarak giriş yapıp ardından ajanın devam etmesine izin vermek | Mevcut ajan sekmesindeki **Devral** | O sekmedeki işi keser. **Geri ver**’i seçene kadar ajanlar sekmeyi okuyamaz veya kullanamaz. Diğer sekmeler çalışmaya devam eder. |
| Sekmeyi kendinizde tutmak | Sekmeye sağ tıklayın → **Ajandan geri al** | Sekmeyi paylaşan her ajanın erişimini kaldırır. Yeniden paylaşıp paylaşmamaya siz karar verirsiniz. |
| Bu tarayıcıdaki tüm ajanları durdurmak | Island’daki **Durdur** veya durdurma kısayolu (varsayılan `Ctrl+Shift+Escape`, [yapılandırılabilir](../configuration/settings.md#klavye-kısayolları)) | Tarayıcı işlerini iptal eder ve **Devam et**’e basana kadar yeni işlemleri engeller. |

**Geri ver**’i seçmeden önce sayfada nelerin göründüğünü kontrol edin. Bir not bırakmak için
satırın üzerine gelin, örneğin “Giriş yaptım. Siparişler sayfasından devam et.” Ajanın sayfayı
yeniden okuması gerekecek.

![Ayrı Devam et ve Geri ver kontrolleriyle durdurulmuş island](../../media/island-stopped.png)

Bir devralma sırasında otomasyonu durdurduysanız **Devam et** ve **Geri ver** ayrı kararlardır.
**Devam et**, ajanların tarayıcıyı yeniden kullanmasına izin verir. Bir tıklamayı geri almaz ve
yarıda kalan bir görevi yeniden oynatmaz. Ajandan yeniden denemesini istemeden önce sayfayı
kontrol edin.

## Çalışan sürümü kontrol edin

Etkin island’ın üzerine gelin. **Eşleşiyor**, çalışan sürümü kurulu dosyalarla karşılaştırır.
**Güncelleme bekliyor**, işin bitmesini bekler. Bir hatadan sonra boştaki bir yeniden yüklemeyi
yeniden denemek için **Köprüyü yenile**’yi kullanın. [Güncellemelere](../help/maintenance.md) bakın.

## Island’ın konumunu değiştirin

Bir sekmeye sağ tıklayın ve **Arayüz düzeni**’ni seçin. Değişiklik, bir görev sırasında bile
tüm pencerelere hemen uygulanır.

| Düzen | Konum | Ne zaman kullanılır |
|---|---|---|
| Ada (island) | Üst orta | Kontrolleri kompakt tutmak ve üzerine gelince sekmeyi önizlemek için. |
| Köşe | Sağ alt, yukarı doğru açılır | Sayfanın üst kısmını açık tutmak için. |
| Kenar çubuğu | Sağ kenar | İstekleri açık ve son adımları genişletilmiş tutmak için. |

Üçü de boştayken gizlenir. [Renkleri ve köşeleri](../customization/themes.md) de değiştirebilirsiniz.

[Wiki’ye dön](../README.md)
