# Desteklenen tarayıcılar

GeckoBridge, aşağıdaki altı tarayıcıda Linux, Windows ve macOS üzerinde çalışır.
Yazılabilir bir [kurulum](installation.md) kullanın. Flatpak ve Snap paketleri desteklenmez.

## Otomatik haftalık kontroller

Tablo tek bir headless çalıştırmayı kaydeder. Test ortamı ve yayımlanan sonuçlar için
[kontrollerin nasıl çalıştığına](../../development/compatibility.md) (İngilizce) bakın.

[17 Aralık 2026 çalıştırması](https://github.com/efeaslansoyler/geckobridge/actions/runs/50063851031)
18 tarayıcı ve işletim sistemi kombinasyonunun tamamını geçti (273/273 kontrol). Tablo,
`application.ini` dosyasının bildirdiği sürümleri gösterir; bunlar paket sürümlerinden farklı
olabilir.

| Tarayıcı | Linux | Windows | macOS ARM64 | İşletim sistemi başına geçen kontrol |
| --- | --- | --- | --- | --- |
| Zen | 1.26b | 1.25.1b | 1.26b | 16/16 |
| Firefox | 162.0.1 | 162.0.1 | 162.0.1 | 15/15 |
| Firefox ESR | 153.9.0 | 153.9.0 | 153.9.0 | 15/15 |
| LibreWolf | 162.0.1 | 162.0.1 | 162.0.1 | 15/15 |
| Floorp | 12.21.6@162.0.1 | 12.21.0@159.0 | 12.21.6@162.0.1 | 15/15 |
| Waterfox | 153.9.0 | 153.9.0 | 153.9.0 | 15/15 |

macOS işi Apple Silicon üzerinde yerel olarak çalışır. Intel Mac’ler ile bir eklenti panelini
açmak veya sistem panosunu kullanmak gibi macOS’ta görünür arayüz etkileşimleri bu test
paketiyle doğrulanmamıştır.

## Gözlenen sınırlar

- Firefox Spotlight başlangıç iletişim kutusu yerel sekme seçimini engeller. Stable ve ESR,
  sekme değiştirmeyi veya bir eklentiyi açmayı gerektiren emülasyonu uygulamadan önce
  iletişim kutusunu kapatmanızı isteyen bir uyarı döndürdü. Kutu kapatıldıktan sonra emülasyon,
  eklenti paneli ve pano kontrolleri geçti.
- LibreWolf sayfa panosu işlemlerini geçti, araç çubuğu panelini açtı ve kullandı. Panel, ilk
  pano yapıştırma onayı sırasında kapandı. Tam pano kontrolü yeni bir profilde yeniden
  denendiğinde geçti.
- Waterfox sayfa panosu işlemlerini geçti. Araç çubuğu paneli ilk iki çalıştırmada açılamadı.
  Hem eklenti hem pano iş akışları yeni bir profilde yeniden denendiğinde geçti. LibreWolf ve
  Waterfox üzerindeki sonraki tekrarlı çalıştırmalar da geçti.
- Waterfox, Gecko bir indirme girdisi eklemeden önce yerel bir dosya işleme iletişim kutusu
  açar. `check-downloads.ts --native-dialog` şunları doğruladı: sekmeye bağlı
  `waiting_for_user` durumu, yerel İptal’in bu durumu temizlemesi, Kaydet’in ardından yol, boyut
  ve SHA-256 ile Kaydet’ten sonra devam eden bir indirmenin iptali. Diğer beş tarayıcıda olağan
  indirme fixture’ı bu iletişim kutusu olmadan tamamlandı.
- Web Vitals fixture’ı geçtiği her yerde TTFB, FCP, LCP ve INP’yi ölçtü. Bu sürümlerde CLS
  desteklenmiyordu. Bunlar aynı fixture’ın yerel ölçümleriydi.

[Wiki’ye dön](../README.md)
