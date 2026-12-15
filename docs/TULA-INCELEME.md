# Tula Residences (tula.vexos.app) · Akıcılık ve netlik incelemesi

İnceleme tarihi: 15 Aralık 2026. Sayfa: `tula.vexos.app/3d/` (bina 360° "flyby" görünümü ve daire sayfası).
Bunlar tarayıcıdan ölçülerek bulundu (ağ istekleri, sayfa betiği, öğe yapısı). Sunucu tarafı veya render süreci hakkında bildiğimiz bir şey yok; o kısımlar tahmin olarak işaretli.

## Kısa sonuç

Tula'nın akıcılığı ve netliği karmaşık bir teknikten gelmiyor. **Üç basit şey** var:

1. **Kaynak gerçek render.** Dosya adlarında `..._10K` geçiyor (ör. `01_Aerial_005_10K`). Yani kareler yüksek çözünürlüklü gerçek renderdan küçültülmüş. Bizimki 720p yapay zekâ videosu; büyütmek ayrıntı eklemiyor.
2. **Az kare, iki kalite.** Bina turu yalnızca **135 kare**. Aralarındaki kareler küçük (≈90 KB, 1920×1080), ama **her 15. kare "durak" ve büyük** (2560×1440, 570–1050 KB). Hareket sırasında küçük kare göze batmıyor, durunca keskin kare görünüyor.
3. **Hepsi baştan inip bellekte hazır.** Sayfa açılırken tüm kareler indirilip yükleniyor ("360°" düğmesinde yüzde gösterilir). Döndürürken ağa gidilmiyor; kare yoksa donma yok.

Toplam ≈ 126 × 90 KB + 9 × 800 KB ≈ **18 MB**. Bizim kare dizimiz 148 MB.

## Ölçümler

| Konu | Tula | Bizim demo (düzeltmeden önce / sonra) |
|---|---|---|
| Kare sayısı | 135 (bir tur) | 748 / 583 |
| Ara kare boyutu | 1920×1080, ≈90 KB | 1280×720, ≈140 KB / 1920×1080, ≈250 KB |
| Durak kareleri | 9 adet, 2560×1440, 570–1050 KB | yok |
| Toplam indirme (masaüstü) | ≈ 18 MB | 105 MB / 148 MB |
| Önyükleme | Hepsi, öncelik sırasıyla, yüzde göstergesi | İlk sürüklemeye kadar yalnızca seyrek kareler / pencereli |
| Gösterim | `<img src="blob:…">` değiştirme, kare başına ≈ 21–28 ms | tuval (canvas) çizimi |
| Dönüş biçimi | Düğmeyle durak → durak (40° ≈ 0,43 sn); sürükleyince fare hızıyla kare, bırakınca en yakın durağa gider (sürükleme kısmı betik okumasından; elle denemedim) | Serbest sürükleme + ivme |

Tula ayarları (sayfa betiğinden, "Vexos_General" turu):
`numberSlide: {min:0, max:134}`, `controlPoint: [5,20,35,50,65,80,95,110,125]`, `rotateSpeedDefault: 24` (ms/kare), bazı aralıklarda `ms: 40` ile yavaşlatma, `frameWithNorthDirection` ve `startDegCompass` (pusula), `video_keyframes` (bir durakta oynayan kısa mp4 film), `mouseSpeed: 0.5`. Ayrıca bir "Penthouse" turu için ayrı kare klasörü var.

Adres adresine `controlPoint=35` gibi parametre yazılıyor; durak adres çubuğuna yansıyor, bağlantı paylaşılınca aynı açıyla açılıyor.

## Neden bizimki böyle olmuyor (kök nedenler)

1. **Kaynak kalitesi.** 720p yapay zekâ videosu; bazı kliplerde çapraz geçiş hayaleti ve bozulan cephe var. Gerçek render yok. (Kodla kapatılamaz.)
2. **Çok kare, hepsi aynı kalitede.** 583–748 kare × orta kalite. Tula az kareyle başlıyor, kaliteyi duraklara yatırıyor.
3. **Durak kavramı yok.** Bizde serbest dönüş var; her yerde durabilir, o yüzden her karenin keskin olması gerekir. Tula'da durak az ve her biri özenli.
4. **Önyükleme yaklaşımı.** Biz belleği korumak için pencereli yüklüyoruz; hızlı döndürünce komşu kare gösterilebiliyor. Tula'da kare sayısı az olduğu için hepsi bellekte.
5. **Kaynak çözünürlüğü ve ekrana germe.** Telefonda dikey kırpma bizde kareyi 2–3 kat büyütüyor.

## Bizde yapılacaklar (öneri, sırasıyla)

1. **Render firmasından Tula düzenini iste:** 120–180 karelik tek tur (eşit açılı, sabit yükseklik), her 15–20. kare 3840 px (ya da en az 2560) durak, ara kareler 1920 px. Gece/gündüz aynı açı. Bu liste `docs/GEREKSINIMLER.md` §4'e uyuyor; durak şartı eklenmeli.
2. **Oynatıcıya "durak modu" ekle:** düğme ve pusula durak → durak oynatsın (kare başına 24 ms), sürükleme bırakılınca en yakın durağa insin, durakta büyük kare görünsün. Mevcut ivmeli serbest dönüş kalabilir; ikisi birlikte seçenek olabilir.
3. **Küçük tur, hepsi önyüklü:** kare sayısı 150 civarına inince tamamı (≈20 MB) açılışta yüklenebilir; pencereli önbellek gereksizleşir.
4. **Yüzde göstergeli "360°" düğmesi** (yükleme ilerlemesi).
5. **Adres çubuğuna durak yaz** (`#/tur/35`), paylaşılan bağlantı aynı açıyla açılsın.
6. **Tula'da olup bizde olmayanlar** (bu incelemeden): daire sayfasında fotoğraf ızgarası + "tümünü gör", PDF, karşılaştırma (var), fiyat ve ödeme planı (müşterimiz fiyatı göstermek istemiyor), müsait daire listesi, telefon/form. İç mekân gezintisi ayrı bir üç boyutlu panorama motoru (three.js, WebGL küre) ile yapılıyor ve ayrı dosyadan geç yükleniyor; bizde yok, panorama render gelince eklenecek.

## Dürüst notlar

- Tula'nın kare dizisinin hangi araçla üretildiğini bilmiyoruz; yalnızca çıktısını ölçtük.
- Bu ölçümler tek bir sayfa ve tek bir tur (Vexos_General) üzerinden; diğer turlar farklı olabilir.
- Netlik kıyası ekran görüntüsüyle değil dosya boyutu ve çözünürlüğüyle yapıldı; gerçek cihazda yan yana bakmak gerekir.

## Uygulandı (15 Aralık, aynı gün)

- Kare seti Tula düzenine çevrildi: 144 kare (≈20 MB masaüstü, ≈11 MB telefon), 8 keskin durak (`dh/`, `mh/`). Betik: `araclar/tur-iyilestir.py` (`--kare 144 --durak 18`).
- Oynatıcı: düğme/ok/klavye durak durak gider, sürükleme bırakılınca (hızlı savurma bir sonraki, yavaş bırakma en yakın) duraga oturur; durakta keskin kare 220 ms'de belirir; tüm kareler açılıştan sonra indirilir (yüzde göstergesi).
- Eski ham kareler (`tur/d`, `tur/m`, 748 kare) ve ara set (`tur/20261215`) depodan çıkarıldı; `main` dalında ve geçmişte duruyor. Betiği yeniden çalıştırmak için: `git show ce319ed:tur/...` ile geri alınabilir.
- Ölçüm (1280×720): masaüstünde indirme 20,5 MB, 8 adımda tam tur sorunsuz; bir kez 140 ms'lik takılma (ön cepheye dönerken sahne değişimi).
- Kalan sınır: kaynak 720p yapay zekâ videosu. Gerçek render gelince `docs/RENDER-ISTEK-LISTESI.md`'deki yörünge karesiyle aynı betik yeniden çalıştırılır.
