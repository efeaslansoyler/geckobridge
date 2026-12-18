# Tarif kaydetme

Bir tarif, ajana zaten bildiğiniz bir diziyi öğretir. Örneğin ona bir projedeki açık issue’ları
bulmayı bir kez gösterin, sonra aramayı farklı bir etiketle tekrarlamasını isteyin.

Tek bir ekranla ilgili bir soru için [pick](element-picker.md) kullanın. Tıklama ve alan
değişikliklerinin sırası önemliyse bir tarif kullanın.

## Bir aramayı kaydedin

Zararsız örnek veriler kullanın. Kayıt, sitede gerçek işlemler yapar. Bir adımı incelemeden
çıkarmak onu geri almaz. Tanınan gizli alanlar değerlerini içermez, ancak diğer metinler ve
görseller özel bilgiler içerebilir. **Değişir**, özgün değeri örnek olarak saklar. Göndermeden
önce gözden geçirin.

1. Projenin issue sayfasını açın. Filtreleri uygulamadan önce başlayın.
2. Sayfaya sağ tıklayın ve **Ajan için adımları kaydet…** seçeneğini seçin.
3. Açık issue’ları seçin, örnek bir etiket girin ve aramayı çalıştırın. Island’daki adım
   sayısını izleyin.
4. **Bitir**’i seçin. İncelemede tarife “Açık issue’ları etikete göre bul” gibi bir ad verin.
5. Yanlışlıkla eklenen adımları kaldırın. Etiket alanında **Değişir**’i seçin ve değere `label`
   adını verin. Açık durumunu sabit bırakın.
6. Tarifi yerel olarak saklamak için **Kaydet**’i seçin veya bir hedef seçip ajanla paylaşmak
   için **Kaydet ve gönder**’i seçin.

Düğmede **Üzerine yaz** yazıyorsa özgün tarifi korumak için farklı bir ad seçin.

## Yeniden kullanın

Ajana şunu söyleyin:

> “Açık issue’ları etikete göre bul” tarifimi oku. Tarifi “documentation”
> etiketiyle çalıştır ve bana ilk üç issue başlığını söyle. Filtreler
> yer değiştirdiyse dur.

Ajan adımları okur ve tarayıcı araçlarını kullanarak uygular. Olağan sekme erişimi ve onay
kuralları yine geçerlidir. Yeni bir değeri ilk kez kullandığınızda ortaya çıkan filtreleri
kontrol edin.

Bir ajan sizden bir görevi göstermenizi de isteyebilir. Island’daki isteği izleyin, adımları
uygulayın ve kaydetmeden önce gözden geçirin.

## Kayıtlı tarifleri yönetin

İlk sütundaki kimliği bulmak için `geckobridge recipes list` komutunu çalıştırın. Aşağıdaki
komutlarda `<id>` yerine bu kimliği yazın.

| Komut | Sonuç |
|---|---|
| `geckobridge recipes show <id>` | Adımları, örnek değerleri ve görsel yollarını okur. |
| `geckobridge recipes rm <id>` | Yerel tarifi ve görsellerini kalıcı olarak siler. |

Yerel kopyayı silmek, daha önce gönderilen mesajları alıcı istemcide bırakır. Tarif klasörü için
[dosyalar ve klasörler](../reference/files.md) bölümüne bakın.

[Wiki’ye dön](../README.md)
