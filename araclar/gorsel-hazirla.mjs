/* Render hazırlık betiği: büyük PNG/TIFF/JPG renderları web için WebP'ye çevirir.
   Her görselden 3 boyut üretir: <ad>.webp (büyük), <ad>-m.webp (1200 px, telefon), <ad>-t.webp (480 px, önizleme).
   Görseller asla büyütülmez, kırpılmaz veya içerikleri değiştirilmez; yalnızca boyut ve sıkıştırma.

   Kullanım:
     node araclar/gorsel-hazirla.mjs tek    <girdi> <cikti>                 ör. gelen/salon.tif img/i1
     node araclar/gorsel-hazirla.mjs klasor <girdi-klasoru> <cikti-klasoru> ör. gelen/ic-mekan img/ic
     node araclar/gorsel-hazirla.mjs cephe  <gunduz> <gece> [<aksam>]       cephe görselleri + boyut kontrolü

   Seçenekler:  --genislik 2400   büyük sürümün genişliği (varsayılan 2400)
                --kalite 82       WebP kalitesi 0-100 (varsayılan 82)
                --hedef img       cephe görsellerinin yazılacağı klasör (varsayılan img) */
import { existsSync, mkdirSync, statSync, readFileSync } from "node:fs";
import path from "node:path";
import { ffmpegVarMi, calistir, boyut, gorselleriListele, kb } from "./ffmpeg.mjs";

const args = process.argv.slice(2);
const secenek = (ad, varsayilan) => { const i = args.indexOf(ad); if (i < 0) return varsayilan; const v = Number(args[i + 1]); args.splice(i, 2); return v; };
const GENISLIK = secenek("--genislik", 2400);
const KALITE = secenek("--kalite", 82);
const HEDEF = (() => { const i = args.indexOf("--hedef"); if (i < 0) return "img"; const v = args[i + 1]; args.splice(i, 2); return v; })();
const [komut, ...girdiler] = args;

const dur = (m) => { console.error(m); process.exit(1); };
const yardim = () => dur(readFileSync(import.meta.filename, "utf8").match(/\/\*([\s\S]*?)\*\//)[1].replace(/^ {3}/gm, ""));
if (!komut) yardim();
const ffHata = ffmpegVarMi();
if (ffHata) dur(ffHata);

const BOYUTLAR = [["", GENISLIK], ["-m", 1200], ["-t", 480]];

async function hazirla(girdi, ciktiAdi) {
  if (!existsSync(girdi)) throw new Error(`Dosya yok: ${girdi}`);
  const { w, h } = boyut(girdi);
  mkdirSync(path.dirname(ciktiAdi) || ".", { recursive: true });
  const sonuc = [];
  for (const [ek, hedef] of BOYUTLAR) {
    const genislik = Math.min(hedef, w); // asla büyütme
    const cikti = `${ciktiAdi}${ek}.webp`;
    await calistir(["-i", girdi, "-map_metadata", "-1", "-vf", `scale=${genislik}:-2:flags=lanczos`,
      "-c:v", "libwebp", "-quality", String(KALITE), "-compression_level", "6", "-preset", "picture", "-frames:v", "1", cikti]);
    const b = boyut(cikti);
    sonuc.push(`${path.basename(cikti)} ${b.w}×${b.h} ${kb(cikti)}`);
  }
  const uyari = w < GENISLIK ? `  ⚠ kaynak ${w} px, ${GENISLIK} px'ten küçük: büyütülmedi` : "";
  console.log(`✓ ${path.basename(girdi)} (${w}×${h}) → ${sonuc.join(" · ")}${uyari}`);
  return { w, h };
}

const slug = (ad) => ad.toLocaleLowerCase("tr").replace(/ı/g, "i").normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

try {
  if (komut === "tek") {
    const [girdi, cikti] = girdiler;
    if (!girdi || !cikti) yardim();
    await hazirla(girdi, cikti.replace(/\.webp$/i, ""));
  } else if (komut === "klasor") {
    const [klasor, hedef] = girdiler;
    if (!klasor || !hedef || !statSync(klasor).isDirectory()) yardim();
    const dosyalar = gorselleriListele(klasor);
    if (!dosyalar.length) dur("Klasörde görsel bulunamadı (png, jpg, tif, webp).");
    for (const f of dosyalar) await hazirla(f, path.join(hedef, slug(path.parse(f).name)));
    console.log(`\n${dosyalar.length} görsel hazırlandı → ${hedef}`);
  } else if (komut === "cephe") {
    const adlar = ["gunduz", "gece", "aksam"];
    if (girdiler.length < 1) yardim();
    // Daire çokgenleri tüm cephe görsellerinde ortak: kamera ve boyut birebir aynı olmalı
    const olculer = girdiler.map((g) => ({ g, ...boyut(g) }));
    const farkli = olculer.filter((o) => o.w !== olculer[0].w || o.h !== olculer[0].h);
    if (farkli.length) dur(`Cephe görsellerinin boyutları farklı:\n${olculer.map((o) => `  ${o.g}: ${o.w}×${o.h}`).join("\n")}\nGündüz/gece görselleri aynı kameradan, aynı çözünürlükte gelmeli; aksi hâlde daire işaretleri kayar.`);
    for (let i = 0; i < girdiler.length; i++) await hazirla(girdiler[i], path.join(HEDEF, `cephe-${adlar[i]}`));
    const { w, h } = olculer[0];
    const sw = Math.min(GENISLIK, w), sh = Math.round((h * sw) / w);
    console.log(`\nproje/proje.js → sahne bölümünü şöyle güncelleyin:
    genislik: ${sw},
    yukseklik: ${sh},
    gunduz: "${HEDEF}/cephe-gunduz.webp",${girdiler[1] ? `\n    gece: "${HEDEF}/cephe-gece.webp",` : ""}
Ardından daireleri işaretleme aracıyla yeniden çizin: http://localhost:5195/__araclar/isaretleme/`);
  } else {
    yardim();
  }
} catch (e) {
  dur("Hata: " + e.message);
}
