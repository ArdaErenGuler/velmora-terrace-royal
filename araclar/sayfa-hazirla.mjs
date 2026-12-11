/* Dil sayfaları ve arama motoru dosyaları.
   index.html'den her dil için ayrı sayfa üretir: / (ilk dil, Türkçe), /en/, /ru/ …
   Her sayfanın başlığı, açıklaması, paylaşım (Open Graph) etiketleri ve görünen metinleri o dildedir;
   arama motorları ve WhatsApp/Telegram önizlemeleri JavaScript çalıştırmadan doğru dili görür.

   Kullanım:  node araclar/sayfa-hazirla.mjs

   Şunlardan biri değişince yeniden çalıştırın: index.html, js/i18n.js, proje.js (ad, diller, alanAdi, onizleme, sahne görseli).
   en/index.html, ru/index.html … bu betik tarafından yazılır; elle düzenlemeyin.

   Üretilenler:
     index.html (yalnızca <head> içindeki işaretli bölüm ve <html> etiketi), <dil>/index.html
     robots.txt; alanAdi doluysa ayrıca sitemap.xml ve img/paylasim.jpg (1200×630 paylaşım görseli)
   onizleme: true iken tüm sayfalara "noindex" eklenir: demo içerik arama sonuçlarına girmez. */
import { readFileSync, writeFileSync, mkdirSync, existsSync, statSync } from "node:fs";
import path from "node:path";
import vm from "node:vm";

const KOK = path.resolve(import.meta.dirname, "..");
const oku = (f) => readFileSync(path.join(KOK, f), "utf8");
const yaz = (f, s) => { mkdirSync(path.dirname(path.join(KOK, f)), { recursive: true }); writeFileSync(path.join(KOK, f), s); };

const window = {};
vm.runInNewContext(oku("js/i18n.js") + "\n" + oku("proje/proje.js"), { window });
const I = window.I18N, P = window.PROJE;
const DILLER = (P.diller || ["tr"]).filter((l) => I[l] && I.diller[l]);
const ANA = DILLER[0];
const ALAN = String(P.alanAdi || "").replace(/\/+$/, "");
if (ALAN && !/^https:\/\/[a-z0-9.-]+\.[a-z]{2,}$/i.test(ALAN)) { console.error(`alanAdi geçersiz: "${ALAN}" (ör. https://www.ornek.com)`); process.exit(1); }

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const L = (v, l) => (v && typeof v === "object" && !Array.isArray(v) ? v[l] ?? v.tr : v);
const doldur = (s, v) => String(s).replace(/\{(\w+)\}/g, (_, k) => v[k] ?? "");
const t = (l, k, v = {}) => { const m = I[l][k] ?? I.tr[k]; return typeof m === "string" ? doldur(m, v) : null; };
const yol = (l) => (l === ANA ? "" : `${l}/`); // kökten göreli
const tam = (l) => `${ALAN}/${yol(l)}`;
const ogDil = (l) => I.diller[l].yerel.replace("-", "_");

// ---------- Paylaşım görseli ----------
let paylasim = "";
if (ALAN) {
  const kaynak = path.join(KOK, P.sahne.gunduz), hedef = path.join(KOK, "img/paylasim.jpg");
  if (!existsSync(hedef) || statSync(hedef).mtimeMs < statSync(kaynak).mtimeMs) {
    const { calistir, ffmpegVarMi } = await import("./ffmpeg.mjs");
    const h = ffmpegVarMi();
    if (h) console.warn("⚠ paylaşım görseli üretilemedi: " + h);
    else { await calistir(["-i", kaynak, "-vf", "scale=1200:630:force_original_aspect_ratio=increase:flags=lanczos,crop=1200:630", "-q:v", "3", "-frames:v", "1", hedef]); console.log("✓ img/paylasim.jpg (1200×630)"); }
  }
  if (existsSync(hedef)) paylasim = `${ALAN}/img/paylasim.jpg`;
}

// ---------- <head> bölümü ----------
function bas(l) {
  const ad = P.ad, konum = L(P.konum, l);
  const baslik = t(l, "meta.title", { ad }), aciklama = t(l, "meta.description", { ad, konum });
  const satir = [
    `<base href="${l === ANA ? "./" : "../"}">`,
    `<title>${esc(baslik)}</title>`,
    `<meta name="description" content="${esc(aciklama)}">`,
  ];
  if (P.onizleme) satir.push(`<meta name="robots" content="noindex, nofollow"><!-- onizleme: true -->`);
  if (ALAN) {
    satir.push(`<link rel="canonical" href="${tam(l)}">`);
    for (const d of DILLER) satir.push(`<link rel="alternate" hreflang="${d}" href="${tam(d)}">`);
    satir.push(`<link rel="alternate" hreflang="x-default" href="${tam(ANA)}">`);
    satir.push(`<meta property="og:url" content="${tam(l)}">`);
  }
  satir.push(
    `<meta property="og:type" content="website">`,
    `<meta property="og:site_name" content="${esc(ad)}">`,
    `<meta property="og:title" content="${esc(baslik)}">`,
    `<meta property="og:description" content="${esc(aciklama)}">`,
    `<meta property="og:locale" content="${ogDil(l)}">`,
    ...DILLER.filter((d) => d !== l).map((d) => `<meta property="og:locale:alternate" content="${ogDil(d)}">`),
  );
  if (paylasim) satir.push(`<meta property="og:image" content="${paylasim}">`, `<meta property="og:image:width" content="1200">`, `<meta property="og:image:height" content="630">`, `<meta name="twitter:card" content="summary_large_image">`);
  // Açılış görseli (en büyük öğe): erken indirilsin
  satir.push(`<link rel="preload" as="image" href="${esc(P.sahne.gunduz)}" fetchpriority="high">`);
  // Yapılandırılmış veri: konut projesi
  const ld = { "@context": "https://schema.org", "@type": "ApartmentComplex", name: ad, description: aciklama,
    address: { "@type": "PostalAddress", addressLocality: konum, addressCountry: "TR", ...(P.adres ? { streetAddress: L(P.adres, l) } : {}) } };
  if (P.harita && Number.isFinite(P.harita.enlem)) ld.geo = { "@type": "GeoCoordinates", latitude: P.harita.enlem, longitude: P.harita.boylam };
  if (ALAN) ld.url = tam(l);
  if (paylasim) ld.image = paylasim;
  satir.push(`<script type="application/ld+json">${JSON.stringify(ld).replace(/</g, "\\u003c")}</script>`);
  return `<!-- seo:basla · araclar/sayfa-hazirla.mjs yazar, elle düzenlemeyin -->\n  ${satir.join("\n  ")}\n  <!-- seo:bitis -->`;
}

// ---------- Görünen metinler (JavaScript'siz okuyucular için) ----------
function metinler(html, l) {
  html = html.replace(/(<[^>]*\sdata-i18n="([^"]+)"[^>]*>)([^<]*)(<)/g, (m, ac, k, eski, son) => { const v = t(l, k, { ad: P.ad }); return v === null ? m : ac + esc(v) + son; });
  html = html.replace(/(<[^>]*\sdata-i18n-aria="([^"]+)"[^>]*>)/g, (etiket, _, k) => { const v = t(l, k, { ad: P.ad }); return v === null ? etiket : etiket.replace(/\saria-label="[^"]*"/, ` aria-label="${esc(v)}"`); });
  html = html.replace(/(<[^>]*\sdata-i18n-ph="([^"]+)"[^>]*>)/g, (etiket, _, k) => { const v = t(l, k); return v === null ? etiket : etiket.replace(/\splaceholder="[^"]*"/, ` placeholder="${esc(v)}"`); });
  return html;
}

// ---------- Sayfalar ----------
let kaynak = oku("index.html");
if (!kaynak.includes("<!-- seo:basla")) {
  // İlk çalıştırma: <title> ve açıklama satırları işaretli bölüme dönüşür
  const r = /<title>[\s\S]*?<\/title>\s*<meta name="description"[^>]*>/;
  if (!r.test(kaynak)) { console.error("index.html içinde <title> ve description bulunamadı."); process.exit(1); }
  kaynak = kaynak.replace(r, "<!-- seo:basla --><!-- seo:bitis -->");
}
const sayfa = (l) => metinler(kaynak, l)
  .replace(/<!-- seo:basla[\s\S]*?<!-- seo:bitis -->/, bas(l))
  .replace(/<html[^>]*>/, `<html lang="${l}" data-sayfa-dili="${l}"${l === ANA ? " data-kok" : ""}>`);

for (const l of DILLER) {
  const dosya = `${yol(l)}index.html`;
  yaz(dosya, sayfa(l));
  console.log(`✓ /${yol(l)}  ${t(l, "meta.title", { ad: P.ad })}`);
}

// ---------- robots.txt ve site haritası ----------
yaz("robots.txt", [
  "User-agent: *",
  P.onizleme ? "Disallow: /   # onizleme: true (yayına hazır olunca proje.js → onizleme: false, sonra bu betiği yeniden çalıştırın)" : "Allow: /",
  "Disallow: /yonetim/",
  "Disallow: /api/",
  ...(ALAN && !P.onizleme ? ["", `Sitemap: ${ALAN}/sitemap.xml`] : []),
  "",
].join("\n"));
console.log("✓ robots.txt" + (P.onizleme ? " (önizleme: arama motorlarına kapalı)" : ""));

if (ALAN) {
  const gun = new Date().toISOString().slice(0, 10);
  const alt = DILLER.map((d) => `    <xhtml:link rel="alternate" hreflang="${d}" href="${tam(d)}"/>`).join("\n");
  yaz("sitemap.xml", `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">
${DILLER.map((l) => `  <url>\n    <loc>${tam(l)}</loc>\n    <lastmod>${gun}</lastmod>\n${alt}\n  </url>`).join("\n")}
</urlset>
`);
  console.log("✓ sitemap.xml");
} else {
  console.log("ℹ alanAdi boş: hreflang, canonical, site haritası ve paylaşım görseli alan adı yazılınca üretilecek.");
}
