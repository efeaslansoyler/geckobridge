# Sekmelerle çalışma

Ajan bir URL’den başlayabiliyorsa ondan yeni bir sekme açmasını isteyin. Birkaç filtre
uygulanmış bir arama gibi mevcut durum önemliyse var olan bir sekmeyi paylaşın.

## Var olan bir sekmeyi paylaşın

1. Sekmeye sağ tıklayın ve **Oturuma ver…** seçeneğini seçin.
2. Erişim alması gereken konuşmayı seçin.
3. Ajana ne yapacağını söyleyin. Örneğin: “Görünen sonuçları özetle ve filtrelere dokunma.”

Ajanın sekmenizi talep etmesini de isteyebilirsiniz. Onaylamadan önce başlığı ve isteği yapan
oturumu kontrol edin. Ajanlar, siz erişim vermeden önce normalde açık sekmelerin başlıklarını
ve adreslerini görebilir. Sayfa içeriğini okumak için erişime ihtiyaçları vardır.

Paylaşım mevcut girişinizi ve form durumunuzu korur. Ajanın yalnızca küçük bir alanı görmesi
gerekiyorsa bunun yerine [pick gönderin](../sharing/element-picker.md).

## Birden fazla ajanla çalışın

Bir ajan sekmesinde menü **Oturumla paylaş…** olarak değişir. Her iki ajanın da aynı sayfayı
kullanması için ikinci bir konuşma seçin. Kimin çalıştığını görmek için [island](island.md)
üzerinden ajanlar arasında geçiş yapın.

Ajanlar sırayla çalışır, ancak birbirlerinin değişikliklerini görür. Bir ajan bir tabloyu
sıralarken diğeri satırları karşılaştırıyorsa satır sırası adımlar arasında değişebilir.
Bağımsız işler için her ajana ayrı bir sekme verin. Ayrı sekmeler yine de bir girişi ve bir
sepeti paylaşabilir. Hesapların ayrı kalması gerekiyorsa
[farklı profiller](../configuration/browsers.md) kullanın.

Bir ajan, bir dizi adımı bitirmek için paylaşılan bir sekmeyi 1–10 dakika boyunca tutabilir
(hold). Diğer ajan bir hold bildirirse ilkinin bitmesine izin verin veya sekme menüsünden
**Tutmayı kaldır**’ı seçin. Devam etmeden önce ikinci ajandan sayfayı yeniden okumasını isteyin.
Bir hold aynı origin’deki diğer sekmeleri de kapsayabilir. Bir ajan paylaşılan bir sekmeden
ayrılırsa diğerleri onu kullanmaya devam edebilir.

## Devralın veya erişimi sonlandırın

- **Yalnızca bir an için:** sekmeye geçin ve **Devral**’ı seçin. Adımı kendiniz tamamlayın,
  ardından **Geri ver**’i seçin. O sekmedeki diğer ajanların da beklemesi gerekir.
- **Herkes için:** sekmeye sağ tıklayın ve **Ajandan geri al**’ı seçin. Bu, o sekmedeki işi keser
  ve tüm ajanlarını kaldırır. Sekme açık kalır.
- **Tüm tarayıcıda:** [Durdur](island.md#kontrolü-ele-alın)’u kullanın. Devam etmeden önce sayfayı
  gözden geçirin. Bir işlem siteye zaten ulaşmış olabilir.

![Island kontrolün sizde olduğunu doğrular ve Geri ver’in yanında bir not alanı sunar](../../media/island-give-back.png)

**kontrol sende** ifadesini gördüğünüzde isteğe bağlı bir not bırakmak için satırın üzerine
gelin. Ekran görüntüsünde bu ifade İngilizce (*you have control*) görünür. Sekmeyi geri vermeden önce sayfada özel bir şey olup olmadığını kontrol edin.

Bir sekmeyi geri almak siteyi diğer sekmelerde kullanılabilir bırakır. Tüm alan adını kısıtlamak
için [site kurallarını](../permissions/sites.md) kullanın.

## Etkinliği inceleyin

O sekmedeki son işlemler için bir sekmeye sağ tıklayın ve **Ajan geçmişi**ni açın. Daha geniş
sırayı görmek için **Tüm geçmiş…** seçeneğini kullanın. Bir ajandan bir işlemi tekrarlamasını
istemeden önce oturumu, hedefi ve varsa hatayı kontrol edin.

Geçmişi sınırlamak veya devre dışı bırakmak için [yerel verilere](../permissions/privacy.md) bakın.

[Wiki’ye dön](../README.md)
