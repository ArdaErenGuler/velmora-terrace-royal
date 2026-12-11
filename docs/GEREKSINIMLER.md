# Velmora Terrace Royal · Gereksinimler ve Yol Haritası

Son güncelleme: 9 Aralık 2026
Temel: Körfez Kuleleri daire seçici demosu (`eef6ace`). Görseller şimdilik demodan geliyor; gerçek render ve videolar 11 Aralık'tan sonra gelecek.

---

## 1. Müşteri görüşmesinden çıkan kararlar

| # | Konu | Karar | Sitede karşılığı |
|---|------|-------|------------------|
| 1 | Proje adı | **Velmora Terrace Royal** | Tüm marka alanları tek ayar dosyasından gelir |
| 2 | Görseller | 11 Aralık'tan sonra gelecek, şimdilik demo görselleri | Görsel değişimi kod değiştirmeden, dosya değiştirerek yapılabilmeli |
| 3 | Ürün modeli | Her projeye özel site; ayar ve takip bizde | Proje bilgileri koddan ayrılır → aynı altyapı sonraki projelerde kullanılır |
| 4 | Satış durumu | "Satıldı" bilgisi gösterilecek, durumu biz güncelleyeceğiz | Şifreli yönetim paneli; kod bilmeden durum değiştirme |
| 5 | Konum | Antalya; çevre drone çekimiyle görünecek | "Konum / Çevre" görünümü + drone görüntüsü |
| 6 | 360° | **Kusursuz** olmalı | Kesintisiz, geçişsiz, tam tur dönen kare dizisi (bkz. §4) |
| 7 | Fiyat | **Gösterilmeyecek**, WhatsApp'a yönlendirilecek | Fiyat siteden ve herkese açık veriden tamamen kalkar |
| 8 | İletişim | İletişim formu eklenecek | Form + KVKK onayı + başvurunun bize ulaşması |
| 9 | Firmalar | İki firma ortak; ikisinin de logosu ve adı görünecek | Üst bar, giriş ekranı ve alt bilgide iki logo |
| 10 | Dil | Türkçe, İngilizce, Rusça | Dil seçici, her dil ayrı adres (`/tr`, `/en`, `/ru`) |
| 11 | Ses / müzik | Opsiyonel; öneri sunulacak, onay sizde | Varsayılan kapalı ses düğmesi (bkz. §6) |
| 12 | Alan adı | İş bitince sizin tarafınızdan alınacak | Site herhangi bir alan adına taşınabilir kurulacak |
| 13 | Elde olanlar | Cephe, iç mekân, ortak alan renderları gelecek | Teslim listesi ve teknik şartlar §4'te |
| 14 | Yapay zekâ işleme | Yapılabilir, **ama hiçbir şey değişmeden**, profesyonel görünüm | Yalnızca netleştirme/büyütme/renk dengesi; içerik değişmez (bkz. §5) |
| — | m² | Görünecek; ayrıntısı sonra | Brüt/net gösterimi ayardan açılıp kapanır |

---

## 2. Demoda hazır olanlar ve değişmesi gerekenler

**Olduğu gibi kullanılabilir**
- Cephede tıklanabilir daireler, daire paneli, filtre, favori, karşılaştırma, yazdır/PDF
- Gündüz/gece geçişi, giriş animasyonu, mobil yatay kaydırma
- 360° tur oynatıcısı (sürükleme, pusula, 8 kamera noktası, kademeli yükleme)

**Değişmesi gerekenler**

| Alan | Bugünkü durum | Yapılacak |
|------|---------------|-----------|
| Marka | "Körfez Kuleleri" HTML ve JS içine dağılmış | Tek `proje` ayar dosyası |
| Fiyat | Araç ipucu, panel, filtre, karşılaştırma ve listede görünüyor; ayrıca `daireler.json` içinde **herkese açık** | Tüm arayüzden ve veri dosyasından silinecek. Arayüzde gizlemek yetmez: veri dosyasında kalırsa isteyen herkes görür |
| Filtre | Fiyat kaydırıcısı var | Fiyat yerine m² aralığı + cephe/manzara filtresi |
| Yazı tipi | Fraunces + Outfit, **Kiril harfi yok** → Rusça bozuk görünür | Kiril destekli yeni yazı tipi çifti (öneri: Cormorant Garamond + Manrope) |
| Dil | Yalnızca Türkçe, metinler koda gömülü | Tüm metinler dil dosyalarına; daire tipi, cephe adı vb. de çevrilir |
| Daire konumları | Cephe görseline göre elle girilmiş dikdörtgenler (`rect`) | Yeni render gelince daireleri işaretlemek için **çizim aracı**; perspektifli cephe için dikdörtgen yerine çokgen |
| Satış durumu | Sabit JSON dosyası | Yönetim panelinden güncellenen veri |
| 360° tur | Veo videosundan 748 kare (149 MB); 2-4. kliplerde yapay zekâ kaynaklı çapraz geçişler var | Gerçek render veya drone + render birleşimi ile yeniden üretilecek (bkz. §4) |
| "Proje" görünümü (artık "Konum") | Tek havadan görsel | Drone çekimi + çevredeki noktalar (havalimanı, plaj, AVM, hastane…) ve mesafeleri |
| İletişim | Yalnızca WhatsApp bağlantısı (sahte numara) | Gerçek numara + iletişim formu |

---

## 3. Mimari önerisi

**Hedef:** Bir proje = bir ayar klasörü. Velmora'dan sonraki projede kod yazmadan yeni site açılabilsin.

```
proje/
  proje.json        ad, firmalar, iletişim, diller, renkler, konum
  daireler.json     blok, kat, no, tip, m², cephe (fiyat YOK)
  cephe.json        dairelerin render üzerindeki çokgenleri
  i18n/tr.json, en.json, ru.json
  medya/            render, gece, drone, iç mekân, logolar, 360 kareleri
```

**Yönetim paneli ve form için önerilen altyapı: Cloudflare**
- **Pages**: siteyi barındırır; trafik ücretsiz ve sınırsız (360 kareleri için önemli, ~150 MB)
- **D1 veritabanı**: daire durumları ve form başvuruları
- **Access**: yönetim paneline yalnızca sizin e-postalarınızla giriş (şifre saklamayız)
- **Functions**: form gönderimi ve durum güncelleme
- Uyumaz/kapanmaz, birden fazla projeyi tek panelden yönetmeye uygun, alan adı sonradan bağlanır

Alternatifler: Supabase + Netlify (ücretsiz katmanda trafik sınırı var, hareketsiz proje uyutuluyor) veya Google E-Tablolar (kurulumu kolay ama güncelleme gecikmeli ve kurumsal görünmüyor).

---

## 4. 11 Aralık için görsel teslim listesi (render firmasına iletilecek)

"Kusursuz 360°" sonucu, büyük ölçüde gelen malzemenin nasıl üretildiğine bağlı. Bu listeyi render firmasına **önceden** iletmek en kritik adım.

**Önemli:** Bina henüz yapılmadığı için drone çekimi yalnızca boş arsayı ve çevreyi gösterir. Binanın drone görüntüsüne yerleştirilmesi (kamera eşleme + render birleştirme) render firmasının işidir. Bunu yapabildiklerini teyit etmek gerekiyor.

| Malzeme | Teknik şart |
|---------|-------------|
| Ana cephe render | En az 3840×2160 (tercihen 5K+), PNG/TIFF, sıkıştırılmamış |
| Gündüz / akşam / gece | **Birebir aynı kamera açısı**, yalnızca ışık farklı (geçiş kaymasın) |
| Mobil cephe | Aynı sahneden dikey kadraj (ör. 1440×2560) |
| 360° yörünge | 3B modelden **sabit yükseklik ve uzaklıkta, eşit açılarla** (her 1°-2°'de bir, 180-360 kare) tam tur. Son kare ilk kareye kusursuz bağlanmalı. Video değil kare dizisi; çapraz geçiş yok |
| Drone · havadan fotoğraf | Projeyi ve çevreyi gösteren en az 1 yüksek çözünürlüklü fotoğraf (en az 3840 px, binanın render ile yerleştirildiği sürüm). Sitede "Konum" sekmesinin zemini olur; çevre noktaları üzerine işaretlenir |
| Drone · video | Çevreyi tanıtan kısa video (30-90 sn, 1080p veya 4K, MP4/H.264). Sitede düğmeyle açılır |
| Drone · kat manzaraları | Arsanın üzerinde, **her cephe yönü için** (deniz, doğu, batı…) farklı kat yüksekliklerinde fotoğraf: ör. 1., 5., 10., 15., 20. kat seviyesi (kat başına ≈ 3 m). Dosya adında yön ve kat olsun (`deniz-10.jpg`). Daire panelinde "Bu kattan manzara" olarak gösterilir |
| Çevre noktaları listesi | Havalimanı, şehir merkezi, plaj, marina, AVM, hastane, okul, kültür noktaları: ad, binaya uzaklık (km) ve araçla/yürüyerek süre. Gerçek adres ve harita koordinatı |
| İç mekân | Her daire tipi için salon, mutfak, yatak odası, banyo, balkon manzarası |
| Ortak alanlar | Havuz, lobi, spor salonu, spa, peyzaj… (listesi müşteriden) |
| Kat planları | Her tip için DWG veya vektörel PDF (şu an şematik çizim gösteriliyor) |
| Daire listesi | Excel: blok, kat, daire no, tip, brüt m², net m², cephe/manzara |
| Logolar | İki firma + Velmora logosu, **vektörel** (SVG/AI/PDF), açık ve koyu zemin sürümleri |

---

## 5. Yapay zekâ ile görsel işleme kuralları

İzin verilen: çözünürlük artırma, gürültü giderme, keskinleştirme, pozlama/renk dengesi, gündüz-gece serisi arasında renk tutarlılığı, web için sıkıştırma ve boyutlandırma.

İzin verilmeyen: binaya, peyzaja, gökyüzüne, insanlara veya araçlara içerik ekleyen ya da değiştiren her türlü üretken düzenleme.

Kontrol: Her işlenmiş görsel orijinaliyle üst üste konup fark haritasıyla kontrol edilir; mimari çizgilerde kayma varsa o görsel elenir.

---

## 6. Ses / müzik önerisi (onayınıza bağlı)

- Varsayılan **kapalı**. Tarayıcılar zaten sesli otomatik oynatmaya izin vermez, ses ziyaretçiyi rahatsız etmemeli
- Alt menüde küçük hoparlör düğmesi; açıldığında yumuşakça yükselir, tercih hatırlanır
- Cephe ekranında hafif Akdeniz ortam sesi (dalga, rüzgâr) + düşük sesli piyano/ambient müzik
- 360° turda sürüklerken çok hafif bir hava/rüzgâr dokusu, gece modunda daha sakin bir müzik
- Yalnızca lisanslı (telifsiz, ticari kullanıma uygun) müzik kullanılır

---

## 7. Yol haritası

| Faz | İçerik | Görsel gerekir mi? |
|-----|--------|--------------------|
| **0 · Temel** ✅ 9 Ara | Proje ayar dosyası, Velmora markası, fiyatların tamamen kaldırılması, WhatsApp akışı, Kiril destekli yazı tipleri, iki firma logosu alanı | Hayır |
| **1 · Dil** ✅ 9 Ara | TR/EN/RU altyapısı, dil seçici, dil bazlı adresler (`?lang=en`) ve WhatsApp mesajı. Çevirilerin anadili İngilizce ve Rusça olan biri tarafından okunması önerilir | Hayır |
| **2 · İletişim** ✅ 9 Ara | İletişim formu (genel, daireden, karşılaştırmadan), KVKK aydınlatma taslağı ve onayı, isteğe bağlı pazarlama izni, spam koruması (tuzak alan, süre, IP sınırı), veritabanına kayıt ve satış ekibine e-posta. Aydınlatma metni avukat onayı bekliyor | Hayır |
| **3 · Yönetim paneli** ✅ 9 Ara | `/yonetim/` adresinde: e-posta + şifreyle giriş (deneme sınırı, 7 günlük oturum), kat planı görünümü ve tablo üzerinden tek tek veya toplu durum değiştirme, dairelere iç not, değişiklik geçmişi (kim/ne zaman), başvuruları görme, durum ve not ekleme, Excel'e aktarma. Site güncel durumları açılışta okur | Hayır |
| **4 · Görsel araçları** ✅ 9 Ara | Sitede çokgen daire desteği; daire işaretleme aracı (çizim, köşe düzeltme, yapışma, katlar arası doldurma, geri alma, yedekli kayıt); render hazırlık betiği (3 boyut WebP, gündüz/gece boyut kontrolü, büyütmez); 360° kare hattı (klasör veya video, kare seçimi, ön cephe/yön ayarı, döngü dikişi kontrolü) | Hayır |
| **5 · Görsel entegrasyonu** | Gerçek render, gece, iç mekân, ortak alan; dairelerin yeniden işaretlenmesi | **Evet** |
| **6 · Konum ve 360°** | Altyapı ✅ 9 Ara: "Konum" sekmesi (havadan görsel üzerinde proje ve çevre noktaları, ekran dışındaki noktalar için kenarda yön oku, kategori filtresi, mesafe/süre listesi, Google Haritalar yol tarifi, drone videosu oynatıcısı); daire panelinde kat yüksekliğine göre manzara. Bekleyen: gerçek drone malzemesi, çevre listesi, adres, kusursuz 360° kareleri | **Evet** |
| **7 · Cila** | Ses (onaylanırsa), hız optimizasyonu, SEO (alan adı belli olunca `/en/`, `/ru/` adresleri ve hreflang etiketleri), analitik, gerçek cihaz testleri | Kısmen |
| **8 · Yayın** | Barındırma, alan adı bağlama, SSL, son kontroller | — |

0–4 arası fazlar görseller gelmeden tamamlanabilir; görseller geldiğinde 5. ve 6. faz doğrudan başlar.

---

## 8. Müşteriden netleşmesi gerekenler

1. Blok sayısı, kat sayısı, toplam daire sayısı ve daire tipleri (Excel listesi)
2. İki firmanın tam adları ve vektörel logoları; sitede hangi sırayla yazılacakları
3. WhatsApp numarası; her dil için ayrı temsilci/numara var mı? (Rusça konuşan alıcılar için önemli)
4. İletişim formu başvuruları hangi e-posta adresine gitsin?
5. "Opsiyonlu" (rezerve) durumu kullanılacak mı, yoksa yalnızca Satılık/Satıldı mı?
6. m²: brüt mü, net mi, ikisi birden mi?
7. Render firması 3B modelden yörünge kare dizisi çıkarabiliyor mu? Binayı drone görüntüsüne yerleştirebiliyor mu?
8. Drone çekimini kim, ne zaman yapacak?
9. Antalya'da tam konum (ilçe/mahalle) ve öne çıkarılacak çevre noktaları
10. Ortak alanların listesi (havuz, spa, spor salonu, otopark…)
11. KVKK aydınlatma metni (hukukçu tarafından hazırlanmalı)
