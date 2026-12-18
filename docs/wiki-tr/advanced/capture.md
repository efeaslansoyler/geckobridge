# Ekran görüntüsü, PDF ve video

İhtiyacınız olan çıktıyı seçin ve ajana hangi sekmeyi kullanacağını söyleyin. Önce sayfada özel
bilgi olup olmadığını kontrol edin. Kendi sekmenizse yakalamadan önce
[erişim verin](../usage/tabs.md).

| Hedef | Örnek istek |
|---|---|
| Ekrana sığanı tam olarak göstermek | “Hata bandı dahil, ödeme sayfasının görünen kısmının ekran görüntüsünü al.” |
| Yazdırılabilir bir belge kaydetmek | “Bu faturayı PDF olarak kaydet ve bana yolunu ve boyutunu söyle.” |
| Bir geçişi göstermek | “Ben menüyü açarken bu sekmenin sonraki on saniyesini kaydet. Durdur ve bana dosya yolunu ver.” |

## Sonucu kontrol edin

Bir PDF, sitenin yazdırma düzenini kullanır. Bir grafik veya düğme yazdırmada kayboluyorsa
ekrandaki görünümünü yakalamak için ekran görüntüsü kullanın.

Sekme videosu, görünüm alanının sessiz, 640 × 360 WebM kaydıdır ve saniyede en fazla dört
kareyle örneklenir. 1–30 saniye seçin. Kısa hareketler karelerin arasına düşebilir. Kodlama,
tarayıcı sürecinin PATH’inde ffmpeg gerektirir. Dosyayı açmadan önce kodlamanın bitmesini bekleyin.

PDF’ler ve videolar geçicidir. Sonucu yaklaşık beş dakika içinde saklamak istediğiniz bir
klasöre kopyalayın. [Yakalama sınırlarına](../reference/diagnostics.md#yeniden-yükleme-pdf-ve-sekme-videosu) bakın.

## Dosya indirmeleri

Özgün bir dosya için ajandan sitenin indirme bağlantısına tıklamasını, tamamlanmasını beklemesini
ve varsa yolu, boyutu ve SHA-256 değerini bildirmesini isteyin. Tarayıcı bir dosya iletişim
kutusu açarsa **Kaydet** veya **İptal**’i kendiniz seçin, ardından ajandan yeniden kontrol
etmesini isteyin.

Büyük dosyalarda başka bir indirmeyi başlatmadan önce ilerleme güncellemesi isteyin. İzlenen bir
indirmeyi iptal etmek kısmi verilerini kaldırır.

## Pano ve eklentiler

Ajandan adı belirtilen bir eklentinin araç çubuğu panelini açmasını ve belirli bir ayarı
okumasını isteyin. Paneli olmayan bir araç çubuğu eylemi de hemen çalışabilir. Yalnızca kenar
çubuğu olan arayüzler ve eklenti arka plan kodu bu iş akışının dışındadır.

Yerleşik etkileşimli modlar pano işlemlerini ayrıca sorar. Bir yapıştırmayı onaylamadan önce
hedefi kontrol edin. Kopyalama, diğer uygulamalarla paylaşılan pano içeriğinin yerine geçebilir.
[Eklenti kontrollerine](../reference/workflows.md#pano-ve-eklentiler) bakın.

[Wiki’ye dön](../README.md)
