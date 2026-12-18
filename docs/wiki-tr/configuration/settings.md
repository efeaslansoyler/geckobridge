# Yapılandırma

Ayarlarınızı bulmak için bir sekmeye sağ tıklayın ve **Ajan ayarları → Ayar dosyasını
göster…** seçeneğini seçin. Terminalde `geckobridge config path` çalıştırın. İkisi de etkin
yapılandırmaya, normalde `config.jsonc` dosyasına götürür.

## Bir değişiklik yapın

Island’ı köşeye taşımayı deneyin. Daha sonra geri yükleyebilmek için önce geçerli değeri kontrol
edin.

```sh
geckobridge config get ui.layout
geckobridge config set ui.layout corner
```

Bir tarayıcı görevi başlatın ve sağ alta bakın. Varsayılanı geri yüklemek için
`geckobridge config set ui.layout island` komutunu çalıştırın. **Arayüz düzeni** sekme menüsünü
de kullanabilirsiniz.

Birkaç değişiklik için `geckobridge config edit` çalıştırın. İstediğiniz anahtarları mevcut
dosyayla birleştirin. Diğer ayarları ve yerel `$schema` bağlantısını koruyun.

```json
{
  "ui": { "layout": "corner" },
  "notifications": { "enabled": true, "when": "always" },
  "timeouts": { "approvalSeconds": 90 }
}
```

Yorumlara ve sondaki virgüllere izin verilir. Editör komutu, editör kapandığında dosyayı
kontrol eder. `geckobridge config`, `get`, `set`, `--json` ve `config edit` bilinmeyen
anahtarlar için uyarır. Varsayılanlar dahil etkin değerleri görmek için
`geckobridge config --json` çalıştırın.

Çoğu CLI ve tarayıcı yazması dosyayı yeniden oluşturur. Kendi yorumlarınız ve biçiminiz standart
olanlarla değiştirilir, bilinmeyen anahtarlar korunur. **Arayüz düzeni** sekme menüsü istisnadır:
mevcut bir dosyada yalnızca düzen değerini düzenler ve biçiminizi korur.

## Örnek yapılandırma

Zen’de görünür bir ajan profili, tıklamadan önce onay istemleri ve ayrı bir çalışma alanı için bu
eksiksiz örnekle başlayın. Gerekirse tarayıcı adını değiştirin. Blocklist girdisi örnek alan
adını ve alt alan adlarını kapsar.

```json
{
  "$schema": "./config.schema.json",
  "mode": "ask",
  "browser": "Zen",
  "profile": null,
  "browserMode": "agent",
  "launch": "ask",
  "workspace": "Agents",
  "container": null,
  "sites": {
    "mode": "blocklist",
    "blocklist": ["example.org"],
    "allowlist": [],
    "overrides": {}
  },
  "language": "auto",
  "ui": { "layout": "sidebar" },
  "notifications": { "enabled": true, "when": "background" },
  "shortcuts": { "stop": "Ctrl+Shift+Escape", "pick": "Ctrl+Shift+F" },
  "timeouts": { "approvalSeconds": 120 },
  "activity": { "enabled": true, "maxSizeMB": 5 }
}
```

Hâlâ `config.json` dosyanız varsa bir sonraki ayar yazması, **Ayar dosyasını göster…** veya
`geckobridge config edit` ondan `config.jsonc` oluşturur. Özgün dosya olduğu yerde kalır. Kurulum,
çevrimdışı tamamlama için yerel şemayı yeniler.

## Tüm seçenekler

Bir nokta iç içe anahtarları ayırır. Örneğin `ui.layout`, `ui` içindeki `layout` anlamına gelir.
Tarayıcı arayüzü ve izin değişiklikleri anında uygulanır. Tarayıcıyı, profili veya tarayıcı modunu
değiştirdikten sonra istemcinizi yeniden bağlayın.

| Seçenek | Varsayılan | Değerler ve etkisi |
|---|---|---|
| `browser` | `null` | Uygulama adı veya kurulum klasörü. Ayarlanmamışsa otomatik. |
| `profile` | `null` | `together` modunda profil adı veya mutlak yol. |
| `browserMode` | `together` | `together`, `agent`, `scratch`, `autonomous` veya `autonomous-agent`. [Modları karşılaştırın](browsers.md). |
| `launch` | `ask` | Tarayıcı kapalıyken başlatma için `ask`, `allow` veya `deny`. |
| `workspace` | `null` | Zen çalışma alanı adı. Varsayılan geçerli alandır. |
| `container` | `null` | `together` modunda yeni ajan sekmeleri için container adı. Varsayılan girişlerinizdir. |
| `mode` | `auto` | İşlemler için [onay modu](../permissions/approvals.md). `auto`, `ask` veya `custom` seçin. |
| `sites.mode` | `blocklist` | Etkin [site listesi](../permissions/sites.md), `blocklist` veya `allowlist`. |
| `sites.blocklist` | `[]` | Dışarıda bırakılan alan adları dizisi. |
| `sites.allowlist` | `[]` | İzin verilen alan adları dizisi. |
| `sites.overrides` | `{}` | `ask` veya `auto` değerine eşlenen alan adları. Eşleşen sitelerde özel kuralların yerine geçer. |
| `language` | `auto` | Tarayıcı ve CLI yerel ayarlarını izler veya `en` ya da `tr` zorlar. |
| `ui.layout` | `island` | `island`, `corner` veya `sidebar`. [Düzenleri karşılaştırın](../usage/island.md#islandın-konumunu-değiştirin). |
| `notifications.enabled` | `true` | Masaüstü uyarılarını kapatmak için `false` yapın. |
| `notifications.when` | `background` | Odaklanılmamış pencereler için `background`, odaklı ve odaksız tüm pencereler için `always`. |
| `shortcuts.stop` | `Ctrl+Shift+Escape` | Tarayıcıdaki tüm ajanları durdurur, island’daki **Durdur** ile aynıdır. |
| `shortcuts.pick` | `Ctrl+Shift+F` | Bir pick’i başlatır veya iptal eder. |
| `timeouts.approvalSeconds` | `120` | 15–600 tam saniye bekler. Yanıtlanmayan bir onay reddedilir. |
| `activity.enabled` | `true` | Yeni geçmiş girdileri yazmayı durdurmak için `false` yapın. |
| `activity.maxSizeMB` | `5` | Etkinlik günlüğünü 1–50 MB’ta, tam sayılarla döndürür. |

## Klavye kısayolları

Ctrl, Shift, Alt veya Meta gibi bir değiştirici tuşu bir tuşla birleştirin. Başka bir uygulama
seçici kısayolunu kullanıyorsa `geckobridge config set shortcuts.pick Alt+Shift+K` komutunu
deneyin. Devre dışı bırakmak için değeri `null` veya boş bir dize yapın. Yine de sayfaya sağ
tıklayıp **Ajana göster…** seçeneğini seçebilirsiniz.

Durdurma kısayolu da aynı şekilde yapılandırılabilir. Sisteminiz veya başka bir uygulama
`Ctrl+Shift+Escape` kısayolunu kullanıyorsa `shortcuts.stop` değerini değiştirin veya island’daki
**Durdur**’a basın. Island’daki Durdur ipucu, o anda ayarlı kısayolu gösterir.

## Bildirimler

Tarayıcı odaktayken onayları kaçırıyorsanız `geckobridge config set notifications.when always`
komutunu çalıştırın. Uyarıları açık bırakın. Island istemlerini koruyup masaüstünü sessize
almak için `geckobridge config set notifications.enabled false` çalıştırın. Bu, onay
kurallarınızı değiştirmez.

[Wiki’ye dön](../README.md)
