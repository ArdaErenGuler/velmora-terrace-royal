# Velmora Terrace Royal · Daire Seçici

Antalya'daki Velmora Terrace Royal projesi için interaktif daire seçici: cephede tıklanabilir daireler, müsaitlik, filtre, favori, karşılaştırma, kat planı, iç mekân ve 360° proje turu.

> **Önizleme:** Görseller ve daire listesi şimdilik Körfez Kuleleri demosundan gelir. Gerçek renderlar gelince §Görselleri değiştirme adımlarıyla güncellenir.

Gereksinimler ve yol haritası: [docs/GEREKSINIMLER.md](docs/GEREKSINIMLER.md)

## Çalıştırma
```
node araclar/gelistirme-sunucusu.mjs
```
→ http://localhost:5195 · yönetim paneli: http://localhost:5195/yonetim/
(Node 22.5 veya üstü; ek paket gerekmez. İnternet gerekir: GSAP ve yazı tipleri CDN'den gelir.)

Bu sunucu siteyi yayınlar, iletişim formunu çalıştırır ve başvuruları `.yerel/gelistirme.sqlite` dosyasına kaydeder. E-posta göndermez; gidecek e-postayı konsola yazar. Son başvuruları görmek için:
```
node araclar/gelistirme-sunucusu.mjs --basvurular
```
`python -m http.server` ile de site açılır, ancak form ve yönetim paneli çalışmaz; daireler `daireler.js`'teki durumlarıyla görünür.

## Klasörler
| Klasör | İçerik | Projeye özel mi? |
|--------|--------|------------------|
| `proje/proje.js` | Ad, marka, ortak firmalar, WhatsApp, bloklar, görsel yolları, konum ve çevre noktaları, kat manzaraları, 360° ayarları | **Evet** |
| `proje/daireler.js` | Daire listesi: blok, kat, no, tip, m², cephe, ilk durum, cephe üzerindeki konum (çokgen) | **Evet** |
| `proje/medya/logolar/` | Ortak firma logoları | **Evet** |
| `img/` | Cephe (gündüz/gece), havadan, iç mekân görselleri | **Evet** |
| `tur/d`, `tur/m` | 360° tur kareleri (masaüstü / telefon) | **Evet** |
| `js/app.js`, `css/` | Uygulama ve tasarım; projeler arasında ortak | Hayır |
| `proje/aydinlatma.js` | KVKK aydınlatma metni (TR/EN/RU). **Taslak; avukat onayı gerekir** | **Evet** |
| `yonetim/` | Yönetim paneli (giriş, daire durumları, başvurular, geçmiş) | Hayır |
| `functions/api/` | Sunucu tarafı (Cloudflare Pages Functions): `iletisim.js` form, `durumlar.js` güncel durumlar, `yonetim/` panel API'leri | Hayır |
| `sunucu/` | Sunucu fonksiyonlarının ortak güvenlik kodu (şifre, oturum) | Hayır |
| `db/sema.sql` | Veritabanı tabloları (Cloudflare D1 / SQLite) | Hayır |
| `araclar/` | Yerel geliştirme sunucusu, kullanıcı aracı, daire işaretleme aracı, görsel ve 360° hazırlık betikleri | Hayır |
| `_headers` | Yayındaki güvenlik başlıkları (Cloudflare Pages) | Hayır |

## Diller (TR / EN / RU)
- **Arayüz metinleri:** [js/i18n.js](js/i18n.js). Tüm projelerde ortaktır. Üç dilde de aynı anahtarlar bulunmalıdır.
- **Projeye özel metinler:** `proje.js` içinde `{ tr, en, ru }` biçiminde yazılır (blok adları, 360° durakları, iç mekân adları vb.). Daire listesindeki Türkçe değerler (Deniz, Doğu, Dubleks…) `proje.js → terimler` ile çevrilir.
- **Hangi dilde açılır:** önce adresteki `?lang=en`, sonra ziyaretçinin önceki seçimi, sonra tarayıcı dili. Tarayıcısı Rusça, Belarusça, Kazakça veya Kırgızca olan ziyaretçiye Rusça açılır; listede olmayan dillerde `varsayilanDil` (İngilizce) kullanılır.
- **WhatsApp:** Mesaj ziyaretçinin dilinde gider. Her dil için ayrı numara gerekirse `iletisim.whatsapp` alanına `{ tr, en, ru }` yazılır.

## İletişim formu
- **Açıldığı yerler:** üst bardaki "İletişim" düğmesi (telefonda zarf simgesi), daire panelindeki "veya bilgi formunu doldurun" bağlantısı (daire seçili gelir) ve karşılaştırma penceresi (seçilen daireler gelir).
- **Alanlar:** ad soyad, telefon (ülke koduyla), e-posta (isteğe bağlı; iletişim tercihi e-postaysa zorunlu), iletişim tercihi (WhatsApp / Telefon / E-posta), en fazla 3 daire, mesaj, KVKK onayı (zorunlu), pazarlama izni (isteğe bağlı).
- **Spam koruması:** görünmez tuzak alan, 2 saniyeden hızlı gönderilen formların reddi, aynı IP'den 10 dakikada en fazla 5 başvuru. IP adresinin kendisi saklanmaz, yalnızca tuzlu özeti saklanır. Gerekirse Cloudflare Turnstile eklenebilir.
- **Kayıt:** her başvuru `basvurular` tablosuna yazılır; onaylanan aydınlatma metninin sürümü (`proje.js → form.aydinlatmaSurumu`) da saklanır. Metin her değiştiğinde bu sürüm güncellenmelidir.
- **Pazarlama izni:** kutu işaretlenen kişilere ticari ileti gönderilecekse İYS'ye (İleti Yönetim Sistemi) kayıt gerekir. Kullanılmayacaksa `form.pazarlamaOnayi: false` ile kutu gizlenir.
- **Yayın ayarları** (Cloudflare panelinde; yerelde `.dev.vars`, örnek: `.dev.vars.ornek`):

  | Değişken | Açıklama |
  |----------|----------|
  | `DB` | D1 veritabanı bağlantısı (`wrangler.toml`) |
  | `IP_TUZU` | Gizli rastgele metin (Secret) |
  | `RESEND_API_KEY` | E-posta servisi anahtarı (Secret). Yoksa başvuru kaydedilir ama e-posta gitmez |
  | `GONDEREN_EPOSTA` | Ör. `Velmora <form@alanadi.com>`; alan adı Resend'de doğrulanmış olmalı |
  | `BILDIRIM_EPOSTA` | Başvuruların gideceği adres(ler), virgülle ayrılmış |
  | `PROJE_ADI` | E-posta konusunda görünen ad |

## Yönetim paneli
Adres: sitenin sonuna `/yonetim/` (ör. `https://alanadi.com/yonetim/`). Sitede bu sayfaya bağlantı yoktur ve arama motorlarına kapalıdır.

- **Daireler:** Özet (satılık / opsiyon / satıldı sayıları), kat planı görünümü ve tablo. Daireye tıklayıp seçin, alttaki çubuktan durumunu değiştirin; birden fazla daire seçip hepsini birden değiştirebilirsiniz. Her daireye sitede görünmeyen bir **iç not** yazılabilir (ör. opsiyon kimde, ne zamana kadar). Değişiklikler **Kaydet**'e basılana kadar sitede görünmez; kaydedilince en geç ~15 saniye içinde siteye yansır.
- **Başvurular:** İletişim formundan gelenler. Telefon, WhatsApp ve e-posta tek tıkla açılır; durum (Yeni / Arandı / Kapandı) ve not anında kaydedilir. **Excel'e aktar** seçili filtredeki başvuruları indirir.
- **Geçmiş:** Panelden yapılan her durum değişikliği: kim, ne zaman, hangi daireyi neye çevirdi.

### Kullanıcılar
Panelde kayıt sayfası yoktur; kullanıcıları bu araçla siz eklersiniz. Şifre otomatik üretilir ve yalnızca bir kez ekrana yazılır.
```
node araclar/kullanici.mjs ekle satis@firma.com "Ayşe Yılmaz"
node araclar/kullanici.mjs sifre satis@firma.com      # yeni şifre, açık oturumlar kapanır
node araclar/kullanici.mjs pasif satis@firma.com      # girişi kapatır, geçmiş korunur
node araclar/kullanici.mjs liste
```
Komutlar yerel veritabanına yazar. Yayındaki veritabanı için sona `--uzak` ekleyin; araç çalıştırmanız gereken `wrangler` komutunu yazar.

Yerelde denemek için bir test hesabı hazırdır; bilgileri `.yerel/test-kullanici.txt` dosyasındadır (bu klasör paylaşılmaz).

### Güvenlik
- Şifreler PBKDF2-SHA256 (100.000 tekrar) ile özetlenir; şifrenin kendisi hiçbir yerde saklanmaz.
- Oturum çerezi `HttpOnly`, `Secure`, `SameSite=Strict`, yalnızca `/api/yonetim` yolunda geçerli; 7 gün sonra kendiliğinden kapanır. Veritabanında çerezin yalnızca özeti tutulur.
- Aynı hesaba 15 dakikada 5, aynı IP'den 10 hatalı denemeden sonra giriş geçici olarak kilitlenir. Kayıtlı olmayan e-postalar da aynı sürede yanıt alır (hangi hesapların var olduğu anlaşılmaz).
- Başka sitelerden gelen değiştirme istekleri reddedilir (CSRF koruması).
- Herkese açık `api/durumlar` yalnızca daire numarası ve durumu döner; iç notlar ve kimin değiştirdiği dışarı çıkmaz.

## Kurallar
- **Fiyat sitede hiçbir yerde yer almaz**, `daireler.js` dahil. Bu dosya herkese açıktır. Fiyat talepleri WhatsApp'a gider.
- **Satış durumları yönetim panelinden değiştirilir.** `daireler.js` içindeki `durum` alanı yalnızca *ilk* durumdur; panelden değiştirilen daireler için veritabanındaki durum geçerlidir. Yayından sonra durumları bu dosyadan değiştirmeyin, panel kullanın.

## Görselleri değiştirme
Gerekenler: Node 22.5+ ve ffmpeg (`winget install Gyan.FFmpeg`). Gelen ham dosyaları proje dışında bir klasörde tutun (ör. `gelen/`); siteye yalnızca hazırlanmış WebP'ler girer.

1. **Cephe:** Gündüz ve gece görselleri **aynı kamera açısı ve aynı çözünürlükte** olmalı. Betik bunu kontrol eder, uymazsa durur:
   ```
   node araclar/gorsel-hazirla.mjs cephe gelen/cephe-gunduz.tif gelen/cephe-gece.tif
   ```
   Çıktı `img/cephe-gunduz.webp` ve `img/cephe-gece.webp` olur. Betiğin yazdırdığı `genislik`, `yukseklik` ve dosya yollarını `proje.js → sahne` altına yazın.
2. **Daire konumları:** Geliştirme sunucusu açıkken işaretleme aracını açın: http://localhost:5195/__araclar/isaretleme/ (yalnızca bu bilgisayarda çalışır, yayına çıkmaz).
   - Listeden daireyi seçin, görselde köşelerine sırayla tıklayın, **Enter** ile bitirin. Araç sıradaki işaretsiz daireye geçer.
   - Köşeleri sürükleyerek düzeltin; kenar ortasındaki noktayı sürükleyerek köşe ekleyin, köşeye çift tıklayarak silin. Yeni noktalar yakındaki köşelere yapışır, böylece komşu dairelerin kenarları üst üste oturur.
   - **Hızlı yol:** Bir sütunun (aynı blok, aynı daire numarası) en alt ve en üst katını çizin, **Bu sütunda boş katları doldur** aradaki katları hesaplar. Sonra gerekenleri düzeltin. İki katın köşe sayısı aynı olmalıdır.
   - **Kaydet** (Ctrl+S) `proje/daireler.js` dosyasına yazar; önceki sürüm `.yerel/yedek/` altına yedeklenir. **Ctrl+Z** geri alır.
   - Gece görselini üstüne bindirerek iki görselin örtüştüğünü kontrol edebilirsiniz.
3. **Blok etiketleri:** `proje.js → bloklar → etiket` koordinatlarını yeni görsele göre ayarlayın (işaretleme aracında imleç konumu sahne koordinatıdır).
4. **İç mekân, ortak alanlar, havadan görünüm:** Her görselden üç boyut üretilir (`ad.webp`, `ad-m.webp` 1200 px, `ad-t.webp` 480 px):
   ```
   node araclar/gorsel-hazirla.mjs klasor gelen/ic-mekan img/ic
   node araclar/gorsel-hazirla.mjs tek gelen/havadan.tif img/havadan
   ```
   Dosya adları web uyumlu hâle getirilir ("Salon Görseli.png" → `salon-gorseli.webp`). Yolları `proje.js → icMekan` ve `havadan` altına yazın.
5. **360° tur:** Render firmasının kare dizisi (klasör) veya bir yörünge videosu:
   ```
   node araclar/tur-hazirla.mjs gelen/yorunge --kare 360
   ```
   - `--on 12`: ön cepheye denk gelen kaynak kare 0'a alınır. **Kare 0 cephe görseliyle birebir aynı kadrajı göstermeli.**
   - `--ters`: yörünge ters yönde çekildiyse.
   - Betik son kareden ilk kareye geçişi kontrol eder; kopukluk varsa uyarır (kusursuz 360° için kapalı döngü gerekir).
   - Çıktı yeni bir klasöre yazılır (`tur/<tarih>`); eski kareler silinmez. Betiğin yazdırdığı `klasor` ve `kare` değerlerini `proje.js → tur` altına yazın.
6. **Konum sekmesi (drone):**
   - Havadan fotoğrafı `node araclar/gorsel-hazirla.mjs tek gelen/drone.jpg img/havadan` ile hazırlayın; `proje.js → havadan` altına yolu, `genislik`/`yukseklik` değerini ve binanın görseldeki yerini (`proje: [x, y]`) yazın.
   - Çevre noktalarını `proje.js → cevre` listesine girin: kategori, ad, `km`, `yuru` (yürüme dk) veya `araba` (araçla dk) ve görseldeki yeri `nokta: [x, y]`. Görselin dışında kalan yerler (havalimanı gibi) için o yönde görselin dışına düşen bir nokta verin (ör. `[2900, 200]`): işaret ekran kenarında yön okuyla çıkar. Koordinatlar görselin piksel konumudur; hazırlanan büyük WebP'yi herhangi bir görüntü düzenleyicide açıp (ör. Paint: imleç konumu alt çubukta) okuyabilirsiniz.
   - `adres` ve `harita: { enlem, boylam }` gerçek değerlerle değişmeli: "Yol tarifi" düğmesi buradan Google Haritalar'ı açar. Sitede harita gömülmez, ziyaretçiye üçüncü taraf çerezi yüklenmez.
   - Drone videosu: MP4 (H.264) dosyasını ör. `proje/medya/drone.mp4` olarak koyup `havadan.video` alanına yazın. Boşsa düğme görünmez. Video yalnızca düğmeye basılınca yüklenir.
   - **Şu anki çevre noktaları, adres ve koordinatlar ÖRNEKTİR.**
7. **Kat manzaraları:** Drone fotoğraflarını yön ve kat adıyla bir klasöre koyup (`deniz-10.jpg`, `dogu-01.jpg`…) `node araclar/gorsel-hazirla.mjs klasor gelen/manzara img/manzara` çalıştırın, ardından `proje.js → manzara` listesini güncelleyin (`yon` değeri `daireler.js`'teki cephe adıyla aynı yazılır). Her daire, baktığı her yön için kendi katını geçmeyen en yakın fotoğrafı gösterir. Şu anki `img/manzara/` görselleri demo görselinden kırpılmış yer tutuculardır; gerçekleri gelince silin.
8. **Logolar:** `proje/medya/logolar/firma-1.svg` ve `firma-2.svg` dosyalarını değiştirin, `proje.js → firmalar` altına gerçek adları yazın. Logolar koyu zemin üzerinde görünür; açık renkli sürüm kullanın.
9. Her şey bitince `proje.js → onizleme: false` yapın.

## Dil sayfaları ve arama motorları
`node araclar/sayfa-hazirla.mjs` her dil için ayrı sayfa üretir: `/` (Türkçe), `/en/`, `/ru/`. Başlık, açıklama, paylaşım etiketleri ve görünen metinler o dildedir. Ayrıca `robots.txt` yazılır; `alanAdi` doluysa `sitemap.xml`, hreflang/canonical etiketleri ve 1200×630 paylaşım görseli de üretilir. `onizleme: true` iken tüm sayfalar arama motorlarına kapalıdır (noindex).
**`index.html`, `js/i18n.js` veya `proje.js` her değiştiğinde yeniden çalıştırın.** `en/` ve `ru/` klasörlerini elle düzenlemeyin.

Görsel betikleri yalnızca boyutlandırır ve sıkıştırır: görseller asla büyütülmez, kırpılmaz, içerikleri değiştirilmez. Kaynak, hedef boyuttan küçükse betik uyarır.
