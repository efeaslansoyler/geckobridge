# Sayfayı inceleyin

Bu alıştırmalar için örnek verili bir geliştirme sayfası kullanın. Sonucu yeniden üretebilmeniz
için ajandan gözlemlediklerini de aktarmasını isteyin.

## Mobil emülasyon

> Test sayfamı yeni bir sekmede aç. Masaüstü yerleşimini yakala, ardından mobil
> ön ayarı uygula. Ölçülen görünüm alanını bildir ve gezinmenin başlıkla
> çakışıp çakışmadığını kontrol et. Bir ekran görüntüsü al ve sekmeyi sıfırla.

Değişikliği ve sıfırlama isteklerini island’da gözden geçirin. Ön ayarlar Gecko’da bir cihazı
yaklaşık olarak taklit eder. Yerleşimini sunucuda seçen bir site yeniden yükleme gerektirebilir.
Bir tarayıcı iletişim kutusu değişikliği engelliyorsa kapatın ve yeniden deneyin.

## Erişilebilirlik ve bileşenler

> Kayıt formunu erişilebilirlik sorunları için kontrol et. Her ihlal için
> etkilenen alanı bana göster. Elle inceleme gerektiren kontrolleri ayrıca listele.

Yerleşik denetim yerel olarak çalışır. Ardından bir klavye turuyla devam edin. Bir React sayfası
için bir kontrolü hangi bileşenin oluşturduğunu da sorabilirsiniz. Üretim derlemeleri adları
kısaltabilir. Bileşen props’ları özel veri içerebilir, bu yüzden yalnızca ihtiyacınız olan
alanları isteyin.

## Yerel Web Vitals

> Bu sekmenin Web Vitals değerlerini yeniden yüklemeden oku. Kullanılabilir
> ölçümleri bildir ve geçici veya kullanılamayan her şeyi işaretle.

Sayfayla etkileşime girip yeniden ölçmeyi deneyin. LCP, en büyük görünür içeriğin ne zaman
göründüğünü, INP etkileşim yanıt hızını, CLS ise beklenmedik yerleşim kaymalarını ölçer. Süreler
milisaniye cinsindendir ve CLS’in birimi yoktur. Eksik bir değer sıfır anlamına gelmez. Tarayıcı
desteği, görünürlük ve son etkileşimler nelerin kullanılabilir olduğunu etkiler.

Bu ölçümler, makinenizdeki bu sayfa yüklemesini tanımlar. [Tanılama ayrıntılarına](../reference/diagnostics.md#yerel-web-vitals)
ve [tarayıcı uyumluluğuna](../getting-started/compatibility.md) bakın.

[Wiki’ye dön](../README.md)
