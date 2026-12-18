# Site kuralları

Belirli alan adlarını dışarıda bırakmak için bir blocklist, ajanları kısa bir listeyle sınırlamak
için bir allowlist kullanın. İki liste de kaydedilir. Erişimi yalnızca etkin liste denetler.
Değişiklik yapmadan önce `geckobridge config site list` ile kontrol edin.

Alan adı listeleri hostlara uygulanır. `data:` ve `about:blank` gibi host içermeyen sayfalar bu
listelerin dışında kalır. Yerel bir dosyayı açmak ayrı `navigate.local_file` kuralını kullanır.
Her iki etkileşimli şablon da önce sorar.

## Bir alan adını engelleyin

Varsayılan blocklist modunda bir web sekmesine sağ tıklayın ve **Ajan ayarları**nın altında
host adını taşıyan **… engellensin** seçeneğini seçin, örneğin **example.org engellensin**. Örnek
bir alan adı için CLI karşılığı:

```sh
geckobridge config site block example.org
geckobridge config site list
```

Bu, `app.example.org` alan adını da kapsar. Menü sitenin bir üst alan adı üzerinden engellendiğini
söylüyorsa üst girdiyi düzenleyin. Bu örneği geri almak için
`geckobridge config site unblock example.org` komutunu çalıştırın.

## Erişimi test sitenizle sınırlayın

Önce mevcut girdileri gözden geçirin. Bir alan adı eklemek önceden izin verilen alan adlarını
korur. Allowlist’i etkinleştirmeden önce ihtiyacınız olan siteleri ekleyin.

```sh
geckobridge config site allow localhost example.org
geckobridge config site mode allowlist
geckobridge config site list
```

Bir girdiyi kaldırmak için `geckobridge config site disallow example.org` kullanın.
`blocklist` değerine geri dönmek, o listenin dışındaki her siteye erişimi açar.

Engellenmiş bir frame, bütün bir sayfaya erişimi önleyebilir. Allowlist ağ kontrolleri
belgeleri ve frame’leri kapsar. Bir CDN’deki görseller gibi diğer kaynaklar yine de
yüklenebilir. Bu kurallar GeckoBridge’deki ajan etkinliğini yönetir. Kendi gezinmeniz
tarayıcının olağan kurallarına tabidir.

## Tek bir sitenin onay modunu değiştirin

İzin verilen bir site için tek bir sekmeye sağ tıklayın ve **Ajan ayarları →** altında
host adını taşıyan **… için izin** seçeneğini seçin. Bir alan adındaki tıklamaları gözden geçirmek için:

```sh
geckobridge config site rule example.org ask
```

En yakın eşleşen alan adı kazanır. `app.example.org` üzerindeki bir kural `example.org`
üzerindekine göre önceliklidir. Üst kuralı yeniden devralmak için
`geckobridge config site rule app.example.org clear` komutuyla temizleyin. Genel moda dönmek
için üst kuralı da aynı şekilde temizleyin.

Ajan doğrudan bir HTTP veya HTTPS URL’sine gittiğinde mevcut ve hedef kurallardan daha katı olanı
uygulanır. Örneğin `ask` olarak ayarlı bir siteden `auto` olarak ayarlı bir siteye geçmek yine de
size sorabilir. Yeni boş bir sekme hedef kuralı kullanır.

**Bir geçersiz kılma, tüm izin şablonunun yerine geçer**, özel reddler de buna dahildir. Etkin
liste tarafından dışarıda bırakılmış bir siteye erişim veremez.
[Otonom kısıtlamalar](approvals.md#otonom-gezinme) yine geçerlidir.

[Wiki’ye dön](../README.md)
