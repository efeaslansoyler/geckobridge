# Öğe seçici

Sayfanın tam olarak hangi bölümünü kastettiğinizi ajanınıza göstermek için bir **pick**
kullanın. Bir düğme gönderebilir, iki başlığı karşılaştırabilir veya bir yerleşim sorununun
etrafına dikdörtgen çizebilirsiniz. Pick göndermek, sekmeye canlı erişim vermeden ajana bir
anlık görüntü verir.

## Ajana ilk pick’inizi gönderin

1. Bir web sayfası açın ve **Ctrl+Shift+F** tuşlarına basın veya sayfaya sağ tıklayıp
   **Ajana göster…** seçeneğini seçin.
2. Bir düğmenin üzerine gelin. Vurguyu kontrol edin, eklemek için tıklayın. Island’daki
   numaralı rozet sayfadaki renkle eşleşir.
3. **Not / Gönder**’i açın veya **Enter**’a basın. Belirli bir soru deneyin:

   > Bu düğmedeki metin neden ortalanmamış? Bir değişiklik önermeden önce
   > sorumlu CSS kuralını bul.

4. Hedef konuşmayı kontrol edin ve **Gönder**’i seçin. Hedef menüsü, pick’in ne zaman
   ulaşacağını söyler. **yazınca** yazıyorsa o konuşmada bir takip mesajı gönderin.

Konuşmanız listede yoksa **Pano**’yu seçin ve pick’i sohbete kendiniz yapıştırın. Hook’lar ve
diğer teslim seçenekleri için [istemciye göre teslimata](../integrations/clients.md) bakın.

Bir not yazdıktan sonra başka bir öğe eklemeniz gerekirse paneli okuyla katlayın. Siz öğe
seçmeye devam ederken island taslağınızı korur.

## Doğru alanı seçin

Vurgu bir düğmenin yalnızca içindeki simgeyi kaplıyorsa üst öğeye geçmek için **↑** tuşuna
basın. Vurgu düğmenin tamamını kaplayana kadar sayfanın altındaki gezinti yolunu (breadcrumb)
izleyin.

Bir boşluk sorunu için iki öğenin ve aralarındaki boşluğun etrafına bir dikdörtgen sürükleyin.
Bir bölge, kırpılmış bir görsel ve içindeki öğelerle ilgili ayrıntılar içerir.

| Seçim sırasında | İşlem |
|---|---|
| Bir öğeye tıklamak | Pick’e ekler veya pick’ten çıkarır. |
| ↑ / ↓ | Üst öğeye veya bir alt öğeye geçer. |
| ← / → | Kardeş öğeler arasında geçer. |
| R | Bölge modunu açıp kapatır, ardından alanı işaretlemek için sürükleyin. |
| Backspace | Son öğeyi kaldırır. |
| Enter | Not alanını açar. |
| Esc | Bölge modundan çıkar veya pick’i iptal eder. |

Tek bir sayfadan en fazla sekiz öğe ekleyebilirsiniz. Bir öğeye ait kendi notunu eklemek için
yanındaki kalemi kullanın. Örneğin bir düğmeyi “Bu stili koru”, diğerini “Bunu ilkiyle
eşleştir” diye işaretleyin. Her ikisi için de geçerli olan isteği ana nota yazın.

## Ajanın aldığı bilgiler

Bir öğe pick’i sayfa URL’sini, kırpılmış bir ekran görüntüsünü, HTML’i, seçicileri, CSS
kurallarını ve bileşen ayrıntılarını içerebilir. Geliştirme derlemelerinde bir kaynak dosyayı,
satır numarasını ve yakındaki kodu da içerebilir. Kullanılabilir
[kaynak ayrıntıları framework’e bağlıdır](#kaynak-konumları).

Kuyruğa alınmış bir pick oturum bittiğinde sona ererse veya gelen kutusu taşarsa GeckoBridge
onu sistem panosuna kopyalayabilir. Diğer uygulamalar da bunu okuyabilir.

Göndermeden önce vurgulanan alanı ve hedefi kontrol edin. Küçük bir kırpma bile özel metin
içerebilir ve URL hesap ayrıntıları taşıyabilir. Göndermeden çıkmak için **Vazgeç**’i seçin.

Ajanın sayfayla etkileşime girmesini istiyorsanız [sekmeyi](../usage/tabs.md) ayrıca paylaşın.

## Kaynak konumları

React 19 uygulamasının bir geliştirme sayfasında (örneğin Vite veya sunucu ve istemci
bileşenleriyle Next.js app router) her öğe ayrıca **kaynak konumunu** taşır: JSX’inin dosyası ve
satırı, üzerindeki en fazla üç bileşenin çağrı yerleri (`node_modules` içindeki kod atlanır) ve
sayfanın source map’lerinden orijinal kaynağın birkaç satırı (Next.js sunucu bileşenleri için
dev sunucusunun `/__nextjs_source-map` endpoint’inden). HTML bu durumda kısaltılır. Source
map’ler yalnızca sayfanın kendi origin’inden, yalnızca site kurallarınız izin verirse ve iki
saniye içinde okunur; aksi halde pick `Source: unknown` yazar ve HTML’in tamamını korur. Üretim
sayfaları ve bu tür metadata içermeyen yığınlar `Source:` satırı almaz: pick, HTML’in tamamını
ve aşağıdaki CSS kurallarını içerir.

Diğer yığınlar, geliştirme derlemelerinin kaydettiği konumu parçacık olmadan verir. Pick,
framework’ü ve konumun öğenin kendisini mi yoksa yalnızca bileşenini mi gösterdiğini belirtir:

| Yığın | Konum |
| --- | --- |
| React 18 | öğe: JSX dosyası, satır ve sütun, ayrıca bileşen çağrı yerleri |
| Svelte 5 | öğe: dosya, satır ve sütun, ayrıca bileşen çağrı yerleri |
| Astro (dev toolbar açık) | öğe: `.astro` dosyası ve satır |
| Vue 3 | bileşen: en yakın bileşenin dosyası, satır olmadan |
| Angular | bileşen: bileşen sınıfının dosyası ve satırı |

Her öğe ayrıca, sayfada onu biçimlendiren en fazla sekiz CSS kuralını, en spesifik olandan
başlayarak, stil dosyası ve satırıyla birlikte listeler. Tarayıcı varsayılan stilleri dışarıda
bırakılır. Vite geliştirme stilleri orijinal dosyalarını belirtir; satırları yalnızca bir CSS
source map’i varsa (Vite’ın `css.devSourcemap` ayarı) orijinal satırlardır, aksi halde pick
satırın enjekte edilmiş CSS içinde olduğunu söyler. Satır içi bir `<style>` içindeki kurallar
ve betikle oluşturulan kurallar, dosya olmadan, bu şekilde bildirilir.

[Wiki’ye dön](../README.md)
