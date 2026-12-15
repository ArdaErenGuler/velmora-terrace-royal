# Renderciye iletilecek liste (Tula düzeninde 360° tur dahil)

Bu liste `docs/GEREKSINIMLER.md` §4'ün güncel ve kısa halidir; Tula incelemesinden (docs/TULA-INCELEME.md) çıkan bina turu şartı eklenmiştir.
Normal render fotoğraflarına ek olarak **asıl isteyeceğiniz şey 360° bina turu karelerdir**; sitenin akıcı ve net görünmesi büyük oranda buna bağlı.

## 1. 360° bina turu (en önemlisi)

Kamera binanın etrafında **tam bir daire** çizer; video değil, **numaralı kare dizisi** istenir.

| Şart | Değer |
|---|---|
| Kare sayısı | **144** (her kare = 2,5°). 180 de olur; 144 en iyisi |
| Çözünürlük | **3840×2160** (en az 2560×1440), PNG veya yüksek kaliteli JPG |
| Yörünge | Bina merkezde, **sabit yükseklik, sabit uzaklık, eşit açı aralığı** |
| Kare 0 | Ön cephe (deniz tarafı), cephe görünümüyle **aynı kamera** |
| Döngü | Son kare (143) ile ilk kare (0) kusursuz bağlanmalı (kapalı daire) |
| Işık | Tüm karelerde **aynı** gün batımı/gündüz ışığı, aynı gökyüzü. Işık kareden kareye değişmemeli |
| Hareket | Araba, insan, dalga, bulut kareler arasında tutarlı olmalı (en iyisi sabit) |
| Yükseklik | Cephe düzeyinde hafif yukarıdan (kuş bakışına yakın) tek yörünge. Ek olarak isterseniz ikinci, daha yüksek bir yörünge ayrı klasörde |
| Gece | Aynı yörünge gece ışığıyla ayrı klasörde (isteğe bağlı, aynı karelerle) |
| Adlandırma | `0000.png … 0143.png` |

**Duraklar:** Her 18. kare (0, 18, 36, 54, 72, 90, 108, 126) sitede ekranda durup kaldığı kareler. Bu 8 kareye ek özen gösterilmesi yeterli.

**Sakın:** Yapay zekâ ile video üretip kare çıkarmak yok. Binanın görünümü kareler arasında bozuluyor, bozuk kareler sitede göze batıyor. Bu kareler 3B modelden gelmeli.

## 2. Cephe ve gece
- Ana cephe render: 3840×2160 (tercihen 5K), gündüz, akşam, gece **birebir aynı kamera**, yalnızca ışık farklı
- Telefon için dikey kadraj (ör. 1440×2560), aynı sahne

## 3. Çevre ve manzara (drone olmadığı için render ile)
- Binayı çevresiyle gösteren havadan görünüm (uydu/arazi modeli üzerine yerleştirilmiş), en az 3840 px
- **Kat manzaraları:** her cephe yönü (deniz, doğu, batı) için farklı kat yüksekliklerinde dışarıya bakan görüntü: 1., 5., 10., 15., 20. kat. Dosya adı: `deniz-10.jpg`
- Çevre noktaları listesi (havalimanı, plaj, AVM, hastane…): ad, uzaklık (km), süre; gerçek adres ve koordinat

## 4. İç mekân
- Her daire tipi için: salon, mutfak, yatak odası, banyo, balkon manzarası, 3840×2160
- **Mümkünse her oda için 360° panorama** (equirectangular, 8192×4096, JPG). Site bunları ileride Tula'daki gibi gezilebilir yapacak. Çekim yüksekliği göz hizası (~1,5 m)
- Ortak alanlar (havuz, lobi, spor salonu, spa…): normal render + mümkünse panorama

## 5. Çizim ve belge
- Kat planları: vektörel PDF veya DWG, her daire tipi için
- Daire listesi: Excel (blok, kat, no, tip, brüt m², net m², cephe)
- Logolar: iki firma ve proje, vektörel (SVG/AI/PDF), açık ve koyu zemin sürümü

## 6. Teknik
- Renk profili sRGB, sıkıştırılmamış veya yüksek kalite (sitede biz küçültüyoruz)
- Aynı sahne için tüm dosyalar aynı kamera ve aynı bina modeli (gece/gündüz farkı dışında değişiklik yok)
- Teslimden önce 3–4 örnek kareyi ön onay için göndersin: ışık ve yörünge doğru mu bakılır, sonra hepsi render edilir
