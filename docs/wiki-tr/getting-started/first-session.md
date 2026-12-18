# İlk oturumunuz

Önce herkese açık bir sayfayla deneyin. Ajanınızın nerede çalıştığını ve yaptıklarını nasıl
gözden geçireceğinizi göreceksiniz. Bu alıştırma boyunca kendi sekmelerinize dokunmanız gerekmez.

## Bir sayfa açın

[Kurulumdan](installation.md) sonra tarayıcınızı açık tutun ve ajanınızla yeni bir konuşmada
şu mesajı gönderin:

> GeckoBridge’i kullanarak https://example.com adresini yeni bir sekmede aç.
> Bana başlığı ve bağlantının nereye gittiğini söyle. Sekmeyi açık bırak.

Tarayıcı penceresinin üst kısmına bakın. Ajan çalışırken üstte **island** adlı şerit görünür. Ajanın sekmesine
geçmek için etkinliğe tıklayın. Ajan sekmeleri ve paylaştığınız sekmeler genellikle sekmenin
üzerinde ince renkli bir çizgi gösterir. Diğer sekmelerde bu çizgi olmaz. Tarayıcı temanız
çizgiyi gizliyorsa sekmeyi bulmak için island’ı veya **Ajan geçmişi**ni kullanın.

Varsayılan `auto` modunda bir sayfayı açmak ve okumak onay gerektirmez, bu yüzden büyük
olasılıkla bir istek görmeyeceksiniz. Bir tane görmek için `geckobridge config get mode`
komutuyla geçerli modu not edin, ardından `geckobridge config mode ask` çalıştırın ve görevi
yeni bir konuşma turunda tekrarlayın. Sayfaya gitmek artık önce sormalı. İşlemi ve hedefi
kontrol edin, ardından **İzin ver** veya **Verme** seçeneğini seçin. Sonrasında önceki modunuzu
geri yükleyin, örneğin `geckobridge config mode auto`.

Sayfa başlığı **Example Domain** olmalı. Ajanın yanıtını sayfayla karşılaştırın. Bağlantının
hedefini açmadan kontrol etmek için üzerine gelebilirsiniz.

## Çalışmayı gözden geçirin

Island boştayken gizlenir, bu yüzden kısa bir okuma siz fark etmeden bitebilir. O sekmedeki son
işlemleri görmek için ajanın sekmesine sağ tıklayın ve **Ajan geçmişi**ni açın. Sekmeler
arasındaki etkinliği görmek için **Tüm geçmiş…** seçeneğini seçin.

## Sekmeyi geri alın veya paylaşın

Sekmeye sağ tıklayın ve **Ajandan geri al** seçeneğini seçin. Sayfa açık kalır. Sekmeyi
paylaşan tüm ajanlar erişimi kaybeder ve orada hâlâ çalışan her iş durur.

Ajanın o sekmede yeniden çalışmasını istiyorsanız sekmeye sağ tıklayın, **Oturuma ver…**
seçeneğini seçin ve konuşmayı belirleyin. Ajanın sekmeyi talep etmesini de isteyebilir ve isteği
tarayıcıda gözden geçirebilirsiniz.

## Alıştırma çalışmadıysa

| Ne oldu | Neye bakmalı |
|---|---|
| Ajan sekme açmadan yanıt verdi | İstemcinizin GeckoBridge’i bağlı bir MCP sunucusu olarak listelediğini kontrol edin. Yeniden bağlayın ve ajandan yine GeckoBridge’i kullanmasını isteyin. |
| Hiçbir tarayıcı bağlanmadı | Tarayıcıyı tamamen kapatıp yeniden açın, ardından [kurulumu kontrol edin](installation.md#tarayıcıyı-kontrol-edin). |
| Sayfayı farklı bir tarayıcı açtı | [Bir tarayıcı ve profil seçin](../configuration/browsers.md#bir-tarayıcı-seçin), ardından istemciyi yeniden bağlayın. |
| Sayfa açıldı ama island’ı kaçırdınız | O sekmedeki **Ajan geçmişi**ne bakın. Island bir sonraki istekte yeniden görünür. |

**Sonraki adım:** [Ajanınızı izleyin ve kontrol edin](../usage/island.md) veya
[ona bir sayfanın bir bölümünü gönderin](../sharing/element-picker.md).

[Wiki’ye dön](../README.md)
