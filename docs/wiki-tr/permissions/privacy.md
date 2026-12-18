# Erişim ve yerel veriler

GeckoBridge tarayıcı yetkileriyle çalışır. Güvendiğiniz istemcileri kullanın. İşletim sistemi
kullanıcınız olarak çalışan diğer programlar da köprüye bağlanabilir. Ayrıntılar için
[güvenlik modeline](../../development/security-model.md) (İngilizce) bakın.

## Ajan neleri görebilir?

| Durum | Erişim |
|---|---|
| Sıradan, paylaşılmamış sekmeniz | Genellikle başlık ve URL. Sayfa içeriği için sekme erişimi gerekir. |
| Engellenmiş bir sekme | Yalnızca kimliği. |
| Bir ajanın kendi sekmesi veya paylaşılan bir sekme | Orada görünen, oturum açılmış verileri de içeren sayfa içeriği. |
| Gönderdiğiniz bir pick | Sekmeyi özel tutsanız bile anlık görüntü ve [dahil edilen bağlam](../sharing/element-picker.md#ajanın-aldığı-bilgiler). |
| Tarayıcı ayarları ve ayrıcalıklı iç sayfalar | Paylaşılsa bile sayfa erişimine kapalıdır. |

**Gizli pencereler ve diğer pencereler:** Ajanın sekme listesi, gizli pencereler dahil bağlı
tarayıcının tüm pencerelerini kapsar. Başlıklar ve URL’ler orada görünebilir. Bu yalnızca
Zen’de canlı olarak denetlendi. Adresleri gizli kalmalıysa hassas sayfaları bağlı olmayan ayrı
bir tarayıcı profilinde tutun. Sayfa içeriği için yine sekmeye erişim gerekir.

Yeni bir sekme mevcut bir girişi kullanabilir. Farklı hesaplarla çalışmak için
[ayrı bir profil](../configuration/browsers.md) seçin. Dışarıda bırakmak istediğiniz alan
adları için [site kurallarını](sites.md) kullanın.

## Çerezler ve site depolama alanı

`together` modu dışında ajan, uygun sekmelerde `cookies.list` ve `storage.get` kullanabilir.
Her iki yerleşik şablon da bu okumalara onay istemi olmadan izin verir. Sonuçlar HttpOnly çerez
değerlerini ve oturum token’larını içerebilir.

Yazma ayrı bir karardır. `cookies.set`, `cookies.delete`, `storage.set`, `storage.remove` ve
`storage.clear` işlemleri **ask** modunda sorar ancak **auto** modunda izin verilir. Okumaları
engellemek için [özel kurallarınızda](approvals.md#tek-tek-işlemleri-özelleştirin) `cookies.list`
ve `storage.get` değerlerini `deny` yapın. Yazmayı da engellemek için beş yazma işlemini reddedin. Bir hostta özel kuralların yerine geçen
[site geçersiz kılmalarını](sites.md#tek-bir-sitenin-onay-modunu-değiştirin) kontrol edin. Bu
araçları reddetmek, ajanın bir hesabı sayfa üzerinden kullanabilmesini yine de engellemez.

## Kayıtlı geçmişi sınırlayın

Kaydedilen etkinliği incelemek için bir sekmeye sağ tıklayın ve **Ajan geçmişi → Tüm geçmiş…**
seçeneğini seçin. Girdiler URL’leri, işlem açıklamalarını ve hataları içerebilir. Yeni girdileri
durdurmak için `geckobridge config set activity.enabled false` komutunu çalıştırın. Mevcut
dosyalar kalır. [State klasöründe](../reference/files.md) hem `activity.jsonl` hem de
döndürülmüş kopyası `activity.1.jsonl` dosyasını arayın. Günlüğü daha küçük bir döndürme
eşiğiyle sürdürmek için [yapılandırmada](../configuration/settings.md) `activity.maxSizeMB`
değerini ayarlayın.

## Rapor paylaşmadan önce

URL’leri, yazılan metni, ekran görüntülerini ve dosya adlarını gözden geçirin. Küçük, kişisel bilgileri ayıklanmış bir alıntı paylaşın. Gerçek hesaplardan gelen ham etkinlik günlüklerini, çerezleri,
tarifleri ve HAR dosyalarını özel tutun. Bir istemciye gönderilen pick veya tarif, yerel
kopyanızı kaldırsanız bile o konuşmada kalabilir.

Kaldırma işlemi ayarları, geçmişi ve tarifleri diskte bırakır. Bulmak için
[dosyalar ve klasörler](../reference/files.md) bölümüne bakın.

[Wiki’ye dön](../README.md)
