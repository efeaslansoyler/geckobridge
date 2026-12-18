# Giriş

GeckoBridge, Zen, Firefox veya başka bir [desteklenen tarayıcıda](compatibility.md)
bir kodlama ajanıyla çalışmanızı sağlar. Talimatlarınızı her zamanki sohbetinizden
verirsiniz. Tarayıcıda ajanın çalışmasını izleyebilir, sorularını yanıtlayabilir ve
bir sekmenin kontrolünü devralabilirsiniz.

## Neyi paylaşacağınızı seçin

Bir ödeme sayfası üzerinde çalıştığınızı düşünün. Ajanınıza bir yerleşim sorununu
gösterebilir, ondan ödeme akışını denemesini isteyebilir veya zaten doldurduğunuz bir
sepeti incelemesine izin verebilirsiniz.

| Ne istiyorsunuz | Ne yapmalısınız | Ajanın eline ne geçer |
|---|---|---|
| Bir düğmenin neden yanlış göründüğünü açıklamak | [Düğmeyi seçin](../sharing/element-picker.md) ve bir not gönderin. | Sayfa ayrıntılarıyla birlikte bir anlık görüntü. Pick (gönderdiğiniz sayfa öğesi) canlı erişim vermez. |
| Akışı baştan denemek | Ajandan mağazayı yeni bir sekmede açmasını isteyin. | Siz gezinmeye devam ederken okuyup kullanabileceği bir sekme. |
| Mevcut sepetinizi incelemek | Sekmesine sağ tıklayın ve **Oturuma ver…** seçeneğini seçin. | Sepetinizin içeriği dahil, o sekmeye canlı erişim. |

## Ajan hangi hesapları kullanabilir?

Varsayılan olarak yeni ajan sekmeleri tarayıcı profilinizi kullanır. Bir sitede oturumunuz
açıksa ajanın oturumu da orada açık olabilir. Bir sekmeyi özel tutmanız, ajanın aynı siteyi
sizin girişinizle kendi sekmesinde açmasını engellemez.

Farklı bir giriş seti için [ayrı bir profil veya container](../configuration/browsers.md) kullanın.
Bir siteyi tamamen erişim dışı bırakmak için [alan adını engelleyin](../permissions/sites.md).

## Kontrol sizde kalsın

Tarayıcı penceresinin üstündeki şerit olan [island](../usage/island.md) ajanın ne yaptığını gösterir. Kendiniz giriş yapmak için bir
sekmeyi devralabilir veya island’daki **Durdur** düğmesiyle ya da
[durdurma kısayoluyla](../configuration/settings.md#klavye-kısayolları) tüm tarayıcı otomasyonunu
durdurabilirsiniz.

Varsayılan izin modu, ajanların her işlem için sormadan tıklamasına ve yazmasına izin verir.
Bazı düğmeler tek bir tıklamayla sipariş verebilir veya mesaj gönderebilir. Tıklamaları
gerçekleşmeden önce gözden geçirmek istiyorsanız [ask modunu](../permissions/approvals.md) seçin.

**Sonraki adım:** [GeckoBridge’i kurun](installation.md) veya [ilk oturumunuzu deneyin](first-session.md).

[Wiki’ye dön](../README.md)
