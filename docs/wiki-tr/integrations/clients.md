# Ajanınızı bağlayın

[İstemci kurulumuyla](../getting-started/installation.md#ajanınızı-bağlayın) başlayın.
Ajanın tarayıcınızı kullanabildiğini doğrulamak için
[ilk oturum alıştırmasını](../getting-started/first-session.md) çalıştırın. Pick’i diğer yönde
göndermek, konuşmaya ve istemcinin teslim seçeneklerine bağlıdır.

## Bir konuşmaya pick gönderin

Herkese açık bir sayfada [seçiciyi](../sharing/element-picker.md) açın, bir başlık seçin ve
**Not / Gönder**’i açın. Her hedef `<konuşma> · <ipucu>` biçiminde görünür. Göndermeden önce
ipucunu kontrol edin.

| Hedef etiketi | Ne yapmalı |
|---|---|
| **hemen** | Pick’i gönderin ve konuşmayı kontrol edin. Codex onu sonraki bir tur için kuyruğa alabilir. |
| **yazınca** | O konuşmada “Hangi başlığı gönderdim?” gibi bir takip mesajı gönderin. |
| **sonraki işleminde** | Ajandan GeckoBridge sekmelerini listelemesini isteyin. Pick, bir sonraki tarayıcı aracı sonucuyla birlikte gelir. |

Gönderdikten sonra island’ı kontrol edin. Anında teslim başarısız olursa bildirim, bir mesaj
yazmanız, bir tarayıcı işlemi istemeniz veya panodan yapıştırmanız gerektiğini söyler. Hedef
eksikse **Pano**’yu kendiniz seçin. İpucu, istemci bağlandığında okunur. Hook’ları kurduktan veya
kaldırdıktan sonra ipucunun eşleşmesi için istemciyi yeniden bağlayın.

## Claude Code

`claude mcp add --scope user geckobridge -- geckobridge` komutunu bir kez çalıştırın.
Bir sonraki prompt’unuzla teslim için aşağıdaki hook’ları kurun. Desteklenen etkileşimli bir
oturumda anında teslim için Claude Code’u
`claude --dangerously-load-development-channels server:geckobridge` ile başlatın.
Bu geliştirme kanalını yalnızca güvenilir bir kurulumda kullanın. Print modu (`-p` veya
`--print`) ve stream-json girdisi kanalı kullanmaz. Bu durumda pick, kuruluysa prompt hook’u
üzerinden veya bir sonraki tarayıcı aracı sonucuyla birlikte gelir.

## Codex

`codex mcp add geckobridge -- geckobridge` komutunu çalıştırın, yeniden bağlanın ve bir tarayıcı
görevi deneyin. Üzerinde çalıştığınız konuşmanın hedefini kullanın. Codex mesajı o konuşma için
kuyruğa alabilir. Kuyruğa alınmış bir mesaj, ajanın onu okumasını hâlâ bekliyor olabilir.

Konuşma listede yoksa önce onda bir tarayıcı görevi çalıştırın. Gerekirse aşağıdaki hook’ları
kurun, `/hooks` içinde gözden geçirin ve yeni bir oturum başlatın. Linux’ta GeckoBridge,
çalışan süreçlere bakarak `codex resume <id>` ile başlatılan bir konuşmayı da tanıyabilir. Bu
arama yalnızca Linux’ta çalışır, bu yüzden macOS ve Windows’ta konuşmaların güvenilir biçimde
görünmesi için hook’ları kurun. Konuşma keşfi ve sandbox sorun giderme için
[Codex entegrasyonuna](../../development/integrations/codex.md) (İngilizce) bakın.

## T3 Code

GeckoBridge’i kullandığınız sağlayıcı için yerel bir stdio sunucusu olarak ekleyin. İlgili
thread’den bir tarayıcı görevi başlatın. İstemci kendi T3 thread bağlamını sağladığında bir pick,
thread’in sonraki turu olarak gelebilir. Bir terminal içinde başlatılan ayrı bir istemcide bu
bağlantı olmayabilir. Göndermeden önce hedefi kontrol edin veya **Pano**’yu kullanın. Windows’ta
doğrudan T3 teslimi kullanılamaz. Bunun yerine hedef ipucunu izleyin.

Codex destekli bir thread, Codex kendini MCP istemcisi olarak bildirdiğinde Codex olarak ele
alınır. T3’ün sonraki tur teslimi yerine [Codex yolunu](#codex) kullanır, dolayısıyla Codex
kurulumu ve hook’ları ona uygulanır.

## OpenCode

OpenCode yapılandırmanıza, örneğin `opencode.json` dosyasına yerel bir sunucu ekleyin. OpenCode
komutu bir dizi olarak alır. Bu girdi, [OpenCode MCP rehberindeki](https://opencode.ai/docs/mcp-servers)
biçimi kullanır. Daha yeni sürümler sunucuları `mcp.servers` altında iç içe tutabilir, bu yüzden
sürümünüzün rehberini izleyin.

```json
{
  "$schema": "https://opencode.ai/config.json",
  "mcp": {
    "geckobridge": { "type": "local", "command": ["geckobridge"] }
  }
}
```

Hook kurulum komutu bir OpenCode plugin’i ekler. Bir pick göndermeden önce ilgili oturumda bir
mesaj gönderin. Plugin, en son yazdığınız oturumu kullanır, bu yüzden projeler arasında geçerken
hangisi olduğunu kontrol edin.

## Antigravity CLI

Yapılandırma klasörü oluşsun diye Antigravity CLI’yı bir kez başlatın. GeckoBridge’i yerel bir
stdio sunucusu olarak bağlayın ([stdio örneğine](#json-yapılandırması) bakın), ardından
`geckobridge hooks install` çalıştırın ve yeniden bağlanın. O istemciye bir pick gönderin ve
aynı çalışan CLI sürecinde takip edin. Teslim bir sonraki çağrıyı kullanır. CLI’yı yeniden
başlattıysanız göndermeden önce hedefi yeniden kontrol edin. Hook kaydedildikten sonra hedef
**yazınca** olarak görünür.

GeckoBridge, istemcinin bildirdiği ad büyük/küçük harf fark etmeksizin `antigravity` içerdiğinde
istemciyi Antigravity olarak tanır. Genel bir ajan olarak görünüyorsa ve ipucu **sonraki
işleminde** diyorsa istemcinizin ortam ayarını kullanarak sunucunun ortamında
`GECKOBRIDGE_AGENT=antigravity` ayarlayın ve yeniden bağlanın.

## Diğer MCP istemcileri

İstemciniz bir sunucu listesi kullanıyorsa [JSON örneklerini](#json-yapılandırması) kullanın.
Anında teslim veya prompt hook’u yoksa bekleyen öğeler bir sonraki tarayıcı aracı sonucuyla
birlikte gelebilir.

## Hook’lar ve skill’ler

| İsteğe bağlı komut | Ne zaman kullanılır |
|---|---|
| `geckobridge hooks install` | Teslim için desteklenen istemci hook’larını ve OpenCode plugin’ini kurar. |
| `geckobridge codex-hooks install` | Yalnızca Codex hook’larını kurar. |
| `geckobridge skill install` | Yeni Claude Code ve Codex oturumlarına tarayıcı araçlarını kullanma rehberliği verir. |

`geckobridge hooks install` yalnızca yapılandırma klasörü zaten var olan istemcileri
yapılandırır. Önce her istemciyi bir kez başlatın ve hangilerini bulduğunu görmek için komutun
çıktısını okuyun. Ardından hedef ipuçları yenilensin diye istemcileri yeniden bağlayın.

`geckobridge doctor` yalnızca Claude Code prompt hook’unu ve OpenCode plugin’ini raporlar.
Codex için hook’ları `/hooks` içinde gözden geçirin. Antigravity CLI kontrol edilmez, bu yüzden
kurulum komutunun çıktısına ve hedef ipucuna güvenin. Hook’lar çalıştırılabilir dosya yollarını sakladığı
için Node sürümlerini değiştirdikten sonra hook’ları yeniden kurun. Bir ek bileşeni kaldırmak
için ilgili komutta `install` yerine `uninstall` yazın.

## JSON yapılandırması

**Cursor, Windsurf, T3 Code ve diğer MCP istemcileri** `geckobridge` komutunu argümansız yerel
bir stdio sunucusu olarak çalıştırabilir. `mcpServers` kullanan istemciler için bu girdiyi
yapılandırmanıza ekleyin.

```json
{
  "mcpServers": {
    "geckobridge": { "command": "geckobridge" }
  }
}
```

**[VS Code](https://code.visualstudio.com/docs/copilot/reference/mcp-configuration)** için
Copilot’un kullanıcı yapılandırmasındaki (varsayılan olarak `~/.copilot/mcp-config.json`)
parçacığı kullanın. Mevcut bir `.vscode/mcp.json` için `mcpServers` anahtarını `servers` olarak
değiştirin ve `"command"` alanının yanına `"type": "stdio"` ekleyin.

Yalnızca bu istemciye ayrı bir görünür profil vermek için sunucu girdisine bir argüman listesi
ekleyin. Yeniden bağlanın, bir tarayıcı görevi isteyin ve istenirse başlatmayı onaylayın.
Ayrı profille bir tarayıcının açıldığını kontrol edin.

```json
{
  "mcpServers": {
    "geckobridge": {
      "command": "geckobridge",
      "args": ["--browser-mode", "agent"]
    }
  }
}
```

[Wiki’ye dön](../README.md)
