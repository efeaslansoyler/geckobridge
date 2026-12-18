# Island’ı özelleştirin

Farklı bir konum için bir sekmeye sağ tıklayın ve **Arayüz düzeni**’ni seçin.
[Ada, Köşe ve Kenar çubuğu](../usage/island.md#islandın-konumunu-değiştirin) pop-out ile aynı
temayı paylaşır.

## Tek bir rengi değiştirin

1. `geckobridge config path` komutunu çalıştırın ve aynı klasördeki **user.css** dosyasını
   açın. Kurulum [yorumlu bir başlangıç dosyası](../../../user.css) oluşturur. Eksikse `user.css`
   adında düz metin bir dosya oluşturun.
2. Mevcut `:root` bloğunun içinde surface satırındaki yorumu kaldırın veya
   `--geckobridge-surface: #192338;` ekleyin.
3. Kaydedin ve etkin bir island’ı kontrol edin. Değişiklikler yaklaşık iki saniye içinde tüm
   pencerelere ulaşır. Varsayılanı geri yüklemek için satırı yoruma alın.

## Tema örnekleri

Bir blok seçin. Hangi değerlerin etkin olduğu açık kalsın diye aynı token’lar için önceki
bildirimleri değiştirin. İstekleri okuyabildiğinizi ve düğmeleri hem normal hem de üzerine
gelinmiş durumlarında görebildiğinizi kontrol edin.

### Slate

```css
:root {
  --geckobridge-surface: #182231;
  --geckobridge-text: #f1f5ff;
  --geckobridge-fill: #31415a;
  --geckobridge-fill-hover: #425779;
  --geckobridge-line: #667894;
  --geckobridge-radius: 8px;
}
```

### Plum

```css
:root {
  --geckobridge-surface: #291d30;
  --geckobridge-text: #fff1fc;
  --geckobridge-fill: #493350;
  --geckobridge-fill-hover: #604369;
  --geckobridge-line: #89618a;
  --geckobridge-radius: 18px;
}
```

### Yüksek kontrast

Siyah bir yüzey, beyaz metin ve köşeleri yuvarlatılmamış bir görünüm kullanın. Daha açık hover rengi, imlecin
altındaki kontrolü görmeyi kolaylaştırır.

```css
:root {
  --geckobridge-surface: #000000;
  --geckobridge-text: #ffffff;
  --geckobridge-fill: #242424;
  --geckobridge-fill-hover: #505050;
  --geckobridge-line: #ffffff;
  --geckobridge-radius: 0px;
}
```

## Desteklenen token’lar

| Token | Neyi denetler |
|---|---|
| `--geckobridge-surface` | Arka planlar |
| `--geckobridge-text` | Ana metin ve pop-out kontrolleri |
| `--geckobridge-fill` | Düğmeler, kayıt adı alanı ve küçük resimler |
| `--geckobridge-fill-hover` | Üzerine gelinen kontroller ve kayıt adımları |
| `--geckobridge-line` | Ayırıcılar |
| `--geckobridge-radius` | Dış köşeler, tam piksel olarak `0px` ile `24px` arası |

GeckoBridge bu token’ları yalnızca üst düzey `:root` kurallarında okur. Hex renkler veya sayısal
`rgb()`, `rgba()`, `hsl()` ya da `hsla()` değerleri kullanın. Diğer seçiciler, URL’ler ve `var()`
başvuruları yok sayılır. Dosya web sayfalarına veya tarayıcınızın geri kalanına stil vermez.

[Wiki’ye dön](../README.md)
