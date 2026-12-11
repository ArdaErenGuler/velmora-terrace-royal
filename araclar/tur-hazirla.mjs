/* 360° kare hattı: render firmasının kare dizisini (veya bir yörünge videosunu) sitenin tur karelerine çevirir.
   Çıktı: <cikti>/d/0000.webp… (masaüstü) ve <cikti>/m/0000.webp… (telefon). Kare 0 = ön cephe.

   Kullanım:
     node araclar/tur-hazirla.mjs <kaynak> [seçenekler]
       <kaynak>   kare klasörü (png/jpg/tif, adlarına göre sıralanır) veya video dosyası (mp4/mov)

   Seçenekler:
     --kare 360       hedef kare sayısı; kaynaktan eşit aralıklarla seçilir (varsayılan: klasörde tümü, videoda 360)
     --on 0           ön cepheye denk gelen kaynak karenin sırası (0'dan başlar); bu kare 0 olur
     --ters           yörünge ters yönde çekildiyse dönüş yönünü çevirir
     --cikti tur/yeni çıktı klasörü (varsayılan: tur/<tarih>); var olan dolu bir klasörün üzerine yazılmaz
     --d 1280  --m 800   masaüstü / telefon kare genişliği
     --kalite 78      WebP kalitesi

   Bitince proje.js → tur.klasor ve tur.kare değerlerini güncelleyin (betik yazdırır). */
import { existsSync, mkdirSync, readdirSync, writeFileSync, rmSync, statSync, readFileSync } from "node:fs";
import path from "node:path";
import { ffmpegVarMi, calistir, boyut, sure, benzerlik, gorselleriListele, VIDEO_UZANTI } from "./ffmpeg.mjs";

const KOK = path.resolve(import.meta.dirname, "..");
const args = process.argv.slice(2);
const al = (ad, tur = Number) => { const i = args.indexOf(ad); if (i < 0) return undefined; const v = args[i + 1]; args.splice(i, 2); return tur(v); };
const bayrak = (ad) => { const i = args.indexOf(ad); if (i < 0) return false; args.splice(i, 1); return true; };
const HEDEF_KARE = al("--kare");
const ON = al("--on") ?? 0;
const D = al("--d") ?? 1280, M = al("--m") ?? 800;
const KALITE = al("--kalite") ?? 78;
const gun = new Date().toISOString().slice(0, 10).replace(/-/g, "");
const CIKTI = path.resolve(al("--cikti", String) ?? `tur/${gun}`);
const TERS = bayrak("--ters");
const [kaynak] = args;

const dur = (m) => { console.error(m); process.exit(1); };
if (!kaynak) dur(readFileSync(import.meta.filename, "utf8").match(/\/\*([\s\S]*?)\*\//)[1].replace(/^ {3}/gm, ""));
if (!existsSync(kaynak)) dur(`Kaynak bulunamadı: ${kaynak}`);
const ffHata = ffmpegVarMi();
if (ffHata) dur(ffHata);
if (existsSync(CIKTI) && readdirSync(CIKTI).length) dur(`Çıktı klasörü dolu: ${CIKTI}\nBaşka bir ad verin (--cikti) ya da klasörü kendiniz boşaltın.`);

const gecici = path.join(KOK, ".yerel", "tur-gecici");
const adim = (m) => console.log(`\n▸ ${m}`);

try {
  // 1) Kaynak kareler
  let kareler;
  if (statSync(kaynak).isDirectory()) {
    kareler = gorselleriListele(kaynak);
    if (kareler.length < 8) dur("Klasörde yeterli kare yok (en az 8).");
    adim(`${kareler.length} kaynak kare bulundu`);
  } else if (VIDEO_UZANTI.test(kaynak)) {
    const n = HEDEF_KARE ?? 360, s = sure(kaynak);
    if (!s) dur("Video süresi okunamadı.");
    adim(`Videodan ${n} kare çıkarılıyor (${s.toFixed(1)} sn)…`);
    rmSync(gecici, { recursive: true, force: true }); // yalnızca bu betiğin kendi geçici klasörü
    mkdirSync(gecici, { recursive: true });
    await calistir(["-i", kaynak, "-vf", `fps=${n}/${s}`, "-q:v", "2", path.join(gecici, "%05d.jpg")]);
    kareler = gorselleriListele(gecici);
    console.log(`  ${kareler.length} kare çıkarıldı. Not: video yörüngesi kusursuz döngü olmayabilir; aşağıdaki dikiş kontrolüne bakın.`);
  } else {
    dur("Kaynak bir klasör veya video dosyası olmalı.");
  }

  // 2) Boyut tutarlılığı (örnekleyerek)
  const ornek = [...new Set([0, ...Array.from({ length: 10 }, (_, i) => Math.floor((i * kareler.length) / 10)), kareler.length - 1])];
  const olcu = boyut(kareler[0]);
  for (const i of ornek) {
    const b = boyut(kareler[i]);
    if (b.w !== olcu.w || b.h !== olcu.h) dur(`Kare boyutları tutarsız: ${path.basename(kareler[0])} ${olcu.w}×${olcu.h}, ${path.basename(kareler[i])} ${b.w}×${b.h}`);
  }
  console.log(`  boyut ${olcu.w}×${olcu.h}`);

  // 3) Seçim, ön cephe ve yön
  let secilen = kareler;
  const N = HEDEF_KARE ?? kareler.length;
  if (N > kareler.length) dur(`--kare ${N}, kaynaktaki ${kareler.length} kareden fazla olamaz (kare uydurulmaz).`);
  if (N < kareler.length) {
    secilen = Array.from({ length: N }, (_, i) => kareler[Math.round((i * kareler.length) / N)]);
    console.log(`  ${kareler.length} kareden eşit aralıkla ${N} kare seçildi`);
  }
  if (ON < 0 || ON >= secilen.length) dur(`--on 0 ile ${secilen.length - 1} arasında olmalı.`);
  secilen = [...secilen.slice(ON), ...secilen.slice(0, ON)];
  if (TERS) secilen = [secilen[0], ...secilen.slice(1).reverse()];
  if (ON || TERS) console.log(`  kare 0 = ${path.basename(secilen[0])}${TERS ? ", yön ters çevrildi" : ""}`);

  // 4) Döngü dikişi: son kare → ilk kare geçişi, normal bir kare adımı kadar yumuşak olmalı
  adim("Döngü dikişi kontrol ediliyor…");
  const adimlar = [];
  for (const i of [0, Math.floor(N / 4), Math.floor(N / 2), Math.floor((3 * N) / 4)]) adimlar.push(await benzerlik(secilen[i], secilen[(i + 1) % N]));
  const normal = adimlar.sort((a, b) => a - b)[1]; // aykırı değere dayanıklı
  const dikis = await benzerlik(secilen[N - 1], secilen[0]);
  console.log(`  normal kare geçişi benzerliği ≈ ${normal.toFixed(3)}, son→ilk geçiş ${dikis.toFixed(3)}`);
  if (dikis < normal - 0.05) console.log("  ⚠ Son kare ilk kareye yumuşak bağlanmıyor: turda bir sıçrama görülebilir. Render firmasından kapalı döngü (son kare = ilk kareden bir adım önce) isteyin.");
  else console.log("  ✓ döngü kusursuz görünüyor");

  // 5) Kodlama: tek ffmpeg süreci, sıralı kare listesiyle
  mkdirSync(CIKTI, { recursive: true });
  const liste = path.join(CIKTI, ".kareler.txt");
  writeFileSync(liste, secilen.map((f) => `file '${path.resolve(f).replace(/\\/g, "/").replace(/'/g, "'\\''")}'`).join("\n"));
  for (const [klasor, genislik] of [["d", D], ["m", M]]) {
    adim(`${klasor === "d" ? "Masaüstü" : "Telefon"} kareleri (${Math.min(genislik, olcu.w)} px) yazılıyor…`);
    mkdirSync(path.join(CIKTI, klasor), { recursive: true });
    const t0 = Date.now();
    await calistir(["-f", "concat", "-safe", "0", "-i", liste, "-fps_mode", "passthrough", "-map_metadata", "-1",
      "-vf", `scale=${Math.min(genislik, olcu.w)}:-2:flags=lanczos`, "-c:v", "libwebp", "-quality", String(KALITE), "-compression_level", "4",
      "-start_number", "0", path.join(CIKTI, klasor, "%04d.webp")]);
    const dosyalar = readdirSync(path.join(CIKTI, klasor));
    const toplam = dosyalar.reduce((s, f) => s + statSync(path.join(CIKTI, klasor, f)).size, 0);
    if (dosyalar.length !== N) dur(`Beklenen ${N} kare, yazılan ${dosyalar.length}. Kaynak karelerde okunamayan dosya olabilir.`);
    console.log(`  ✓ ${dosyalar.length} kare · toplam ${(toplam / 1048576).toFixed(1)} MB · kare başına ~${Math.round(toplam / N / 1024)} KB · ${((Date.now() - t0) / 1000).toFixed(0)} sn`);
  }
  rmSync(liste, { force: true });
  if (existsSync(gecici)) rmSync(gecici, { recursive: true, force: true });

  const goreli = path.relative(KOK, CIKTI).replace(/\\/g, "/");
  console.log(`\nBitti. proje/proje.js → tur bölümünü güncelleyin:
    klasor: "${goreli}",
    kare: ${N},
Duraklardaki dereceler (0°, 45°, …) kare sayısından otomatik hesaplanır. Kare 0'ın cephe görseliyle aynı açıdan bakması gerekir.`);
} catch (e) {
  dur("Hata: " + e.message);
}
