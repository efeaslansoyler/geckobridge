# MCP araçları

Bir ajanın etkinliğini anlamak veya belirli bir işlemi istemek için bu adları kullanın. İsteğinizi
sohbette yazın. İstemci argümanları [araç şemalarına](../../../src/tools.ts) göre sağlar.

## Sekmeler ve iş birliği

| Araçlar | Amaç |
|---|---|
| `tabs_context_mcp` | Oturumların sekmelerini, kullanıcı sekmelerini ve tarayıcı bağlamını listeler. |
| `tabs_create_mcp`, `tabs_close_mcp` | Bir sekme açar veya oturum için kapatır. |
| `request_tab` | Var olan bir sekmeye erişim ister. |
| `tab_work` | Çalışmayı koordine eder ve paylaşılan bir sekmeyi kısa süreliğine ayırır. |
| `ask_user`, `hand_to_user`, `highlight` | Bir soru sorar, bir adımı size devreder veya bir kontrolü gösterir. |
| `show_me`, `recipes` | Bir gösterim ister veya kayıtlı tariflerle çalışır. |
| `connect_session` | Pick’leri geçerli Codex konuşmasına [elle yedek yol](../../development/integrations/codex.md#hooks-fallback) (İngilizce) olarak bağlar. |

## Sayfa işlemleri

| Araçlar | Amaç |
|---|---|
| `navigate` | Bir URL açar, geri veya ileri gider ya da yeniden yükler. |
| `read_page`, `get_page_text`, `find` | Kontrolleri inceler, metin çıkarır veya bir öğeyi bulur. |
| `computer`, `form_input` | Ekran görüntüsü alır, tıklar, kaydırır, yazar veya alanları doldurur. `form_input` normal giriş ve metin alanlarında değeri change olayından hemen sonra kontrol eder. Sayfa değeri daha sonra değiştirebilir. |
| `wait_for`, `watch` | Bir koşulu bekler veya zaman içindeki değişiklikleri izler. |
| `browser_batch` | Bir diziyi çalıştırır ve ilk hatada durur. Önceki işlemler yine de etkisini gösterebilir. |
| `handle_dialog`, `file_upload`, `downloads` | Bir iletişim kutusunu yanıtlar, dosya sağlar veya indirmeleri izler. |
| `clipboard`, `extensions` | Sistem panosunu veya eklenti araç çubuğu kontrollerini kullanır. |
| `javascript_tool` | Sayfa JavaScript’i çalıştırır. Oturum açılmış sitelerde isteği dikkatle gözden geçirin. |

## İnceleme ve yakalama

| Araçlar | Amaç |
|---|---|
| `browser_settings` | Sekme emülasyonunu inceler veya değiştirir. |
| `react`, `accessibility` | Bileşen yapısını inceler veya erişilebilirliği denetler. |
| `read_console_messages`, `read_network_requests` | Konsol çıktısını ve istekleri araştırır. |
| `network_capture`, `network_control` | HAR verisi yakalar veya geçici ağ kuralları uygular. |
| `web_vitals` | Yerel performans ölçümlerini okur. |
| `save_pdf`, `record` | Bir PDF’e yazdırır veya kısa, sessiz bir video yakalar. |
| `cookies`, `storage` | Uygun ajan profillerindeki site verilerini inceler veya değiştirir. |

Ayrıntılı örnekler ve sınırlar için [tarayıcı iş akışlarına](../reference/workflows.md#bir-sayfayı-okuyun-ve-üzerinde-işlem-yapın)
ve [tanılamaya](../reference/diagnostics.md) bakın.

[Wiki’ye dön](../README.md)
