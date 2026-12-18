# Ağ incelemesi

Yanıtlamanız gereken en küçük soruyla başlayın. Başarısız bir aramada çoğu zaman yalnızca bir
durum kodu ve bir konsol hatası yeterlidir.

## Başarısız bir isteği bulun

> Bu sekmenin konsolunu ve ağ günlüğünü kontrol et. /api/search içeren
> başarısız istekleri bul ve metodu, durumu ve süreyi bildir. Sorgu
> değerlerini ve yanıt gövdelerini dışarıda bırak.

Olağan günlük en fazla 500 isteği tutar ve siteler arasında sıfırlanır. Authorization başlıkları
ve çerezler gizlenir, ancak URL’ler ve gövdeler yine de özel verileri açığa çıkarabilir.

## Siteler arası bir yönlendirmeyi izleyin

Ajandan sorunu yeniden üretmeden **önce** bir HAR yakalaması başlatmasını isteyin. Belirli
sekmeyi onaylayın. İkinci bir sekme açılırsa erişim verin ve bir sonraki adımı yapmadan önce
ekleyin. O sekmenin önceki trafiği dahil edilmez.

Yakalamayı durdurun ve yerel dosyayı 15 dakika içinde inceleyin veya atmak için iptal edin.
Yakalama, eklenen sekmeleri kullanan herkesin işlemlerini içerebilir. Redakte edilmiş bir dışa
aktarma bile ana bilgisayar adlarını ve yolları ele verebilir.
[HAR sınırlarına](../reference/diagnostics.md#hostlar-arası-har-yakalama) bakın.

## Bir isteği engelleyin veya mock’layın

Bir test sitesinde yeni, **ajanın açtığı** bir sekme kullanın. Ajana devrettiğiniz bir sekme
uygun değildir. Kurallar, o ajan sekmesini paylaşan herkesi etkiler.

> Yerel test uygulamamdaki yeni bir sekmede /api/search isteğini HTTP 503 ve
> düz metin gövdesi “Unavailable” olacak şekilde mock’la. Yeni bir arama
> tetikle, yeniden deneme düğmesinin görünüp görünmediğini kontrol et, sonra
> kuralları temizle ve yeniden dene.

Eksik bir kaynağı test etmek için bunun yerine URL’sini engellemesini isteyin. Sekme için bir
bağlantı hatasını simüle etmek için çevrimdışı modu isteyin. Her isteği island’da gözden
geçirin. Desenler birebirdir ve büyük/küçük harfe duyarlıdır. Kısa bir desen birden fazla URL’yle
eşleşebilir.

Yeni bir isteğin kurala ulaştığını doğrulayın. Önbellekteki kaynaklar ve service worker’lar kuralı
atlayabilir. Bazı Gecko derlemelerinde yanıt mock’lama yoktur. Testten sonra kuralları her zaman
temizleyin ve normal davranışın geri geldiğini doğrulayın.
[HTTP kontrollerine](../reference/diagnostics.md#sekme-başına-http-kontrolü) bakın.

[Wiki’ye dön](../README.md)
