/* Yerel geliştirme sunucusu · ek paket gerektirmez (Node 22.5+)
   - Siteyi yayınlar (statik dosyalar)
   - /api/... isteklerini functions/ altındaki Cloudflare fonksiyonlarına yönlendirir
     (Cloudflare Pages gibi: dosya yolu = adres, _middleware.js dosyaları önce çalışır)
   - Cloudflare D1 veritabanını yerel bir SQLite dosyasıyla taklit eder (.yerel/gelistirme.sqlite)
   - E-posta gönderilmez; gidecek e-posta konsola yazılır

   Kullanım:  node araclar/gelistirme-sunucusu.mjs [port]      (varsayılan 5195)
   Başvuruları görmek için:  node araclar/gelistirme-sunucusu.mjs --basvurular
*/
import http from "node:http";
import { readFile, writeFile, mkdir, stat } from "node:fs/promises";
import { readFileSync, existsSync } from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { KOK, db, D1 } from "./yerel-db.mjs";

if (process.argv.includes("--basvurular")) {
  console.table(db.prepare("SELECT id, zaman, ad, telefon, eposta, tercih, daireler, dil, kaynak, pazarlama_onay AS paz, durum FROM basvurular ORDER BY id DESC LIMIT 20").all());
  process.exit(0);
}

// ---------- Ortam değişkenleri (.dev.vars, KEY=değer satırları) ----------
const env = { DB: D1, GELISTIRME: "1", IP_TUZU: "yerel-gelistirme" };
const devVars = path.join(KOK, ".dev.vars");
if (existsSync(devVars)) {
  for (const satir of readFileSync(devVars, "utf8").split(/\r?\n/)) {
    const m = satir.match(/^\s*([A-Z_][A-Z0-9_]*)\s*=\s*"?(.*?)"?\s*$/);
    if (m) env[m[1]] = m[2];
  }
}

// ---------- Fonksiyon yönlendirme ----------
const FONK = path.join(KOK, "functions");
const yukle = async (dosya) => import(pathToFileURL(dosya).href + "?v=" + (await stat(dosya)).mtimeMs);

async function fonksiyonBul(yol) {
  const parcalar = yol.split("/").filter(Boolean);
  if (parcalar.some((p) => !/^[a-z0-9-]+$/.test(p))) return null;
  for (const aday of [path.join(FONK, ...parcalar) + ".js", path.join(FONK, ...parcalar, "index.js")]) {
    if (existsSync(aday)) {
      // Kökten dosyaya kadar olan klasörlerdeki _middleware.js dosyaları, sırayla
      const ara = [];
      let klasor = FONK;
      for (const p of [null, ...parcalar.slice(0, -1)]) {
        if (p) klasor = path.join(klasor, p);
        const mw = path.join(klasor, "_middleware.js");
        if (existsSync(mw)) ara.push(mw);
      }
      return { dosya: aday, ara };
    }
  }
  return null;
}

async function fonksiyonCalistir(hedef, request) {
  const ad = "onRequest" + request.method[0] + request.method.slice(1).toLowerCase();
  const katmanlar = [];
  for (const mw of hedef.ara) {
    const m = await yukle(mw);
    const f = m[ad] || m.onRequest;
    if (f) katmanlar.push(...[].concat(f));
  }
  const mod = await yukle(hedef.dosya);
  const son = mod[ad] || mod.onRequest;
  if (!son) return new Response("Yöntem desteklenmiyor", { status: 405 });
  katmanlar.push(son);
  const data = {};
  const sira = (i) => (req) => katmanlar[i]({ request: req || request, env, data, params: {}, next: (r) => sira(i + 1)(r) });
  return sira(0)(request);
}

// ---------- Sunucu ----------
const TURLER = {
  ".html": "text/html; charset=utf-8", ".css": "text/css; charset=utf-8", ".js": "text/javascript; charset=utf-8",
  ".mjs": "text/javascript; charset=utf-8", ".json": "application/json; charset=utf-8", ".svg": "image/svg+xml",
  ".webp": "image/webp", ".png": "image/png", ".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".ico": "image/x-icon",
  ".mp4": "video/mp4", ".woff2": "font/woff2", ".txt": "text/plain; charset=utf-8",
};
// Sunulmayacak klasörler (yayında da sitenin dışında tutulur)
const GIZLI = /^\/(\.|_|db\/|functions\/|sunucu\/|araclar\/|docs\/|wrangler\.toml|README)/;

const PORT = Number(process.argv.find((a) => /^\d+$/.test(a))) || 5195;

http.createServer(async (req, res) => {
  const url = new URL(req.url, `http://${req.headers.host}`);
  try {
    if (url.pathname.startsWith("/api/")) {
      const hedef = await fonksiyonBul(url.pathname);
      if (!hedef) return gonder(res, 404, "Bulunamadı");
      const govde = ["GET", "HEAD"].includes(req.method) ? undefined : await oku(req);
      const headers = new Headers(Object.entries(req.headers).filter(([, v]) => typeof v === "string"));
      headers.set("CF-Connecting-IP", req.socket.remoteAddress || "");
      const cevap = await fonksiyonCalistir(hedef, new Request(url, { method: req.method, headers, body: govde }));
      for (const [k, v] of cevap.headers) if (k !== "set-cookie") res.setHeader(k, v);
      const cerezler = cevap.headers.getSetCookie();
      if (cerezler.length) res.setHeader("Set-Cookie", cerezler);
      res.writeHead(cevap.status);
      res.end(Buffer.from(await cevap.arrayBuffer()));
      console.log(`${req.method} ${url.pathname} → ${cevap.status}`);
      return;
    }

    // Yalnızca bu bilgisayardan erişilen yerel araçlar (yayına çıkmaz)
    if (url.pathname.startsWith("/__araclar/")) return yerelArac(req, res, url);

    // Statik dosya
    let yol = decodeURIComponent(url.pathname);
    if (GIZLI.test(yol)) return gonder(res, 404, "Bulunamadı");
    if (yol.endsWith("/")) yol += "index.html";
    const tam = path.join(KOK, yol);
    if (!tam.startsWith(KOK + path.sep)) return gonder(res, 403, "Yasak");
    if ((await stat(tam)).isDirectory()) { res.writeHead(301, { Location: url.pathname + "/" }); return res.end(); }
    const veri = await readFile(tam);
    const uzunOnbellek = /^\/(tur|img)\//.test(yol); // yayındaki _headers ile aynı: 360° kareleri ve görseller önbelleğe alınır
    res.writeHead(200, { "Content-Type": TURLER[path.extname(tam).toLowerCase()] || "application/octet-stream", "Cache-Control": uzunOnbellek ? "public, max-age=3600" : "no-cache" });
    res.end(veri);
  } catch (e) {
    if (e.code === "ENOENT" || e.code === "EISDIR") return gonder(res, 404, "Bulunamadı");
    console.error(e);
    gonder(res, 500, "Sunucu hatası");
  }
}).listen(PORT, () => {
  console.log(`Velmora geliştirme sunucusu: http://localhost:${PORT}`);
  console.log(`Yönetim paneli:             http://localhost:${PORT}/yonetim/`);
  console.log(`E-posta: ${env.RESEND_API_KEY ? "Resend ile gönderilir" : "gönderilmez, konsola yazılır"}`);
});

// ---------- Yerel araçlar: /__araclar/isaretleme/ ve daireler.js kaydı ----------
const YEREL_IP = new Set(["127.0.0.1", "::1", "::ffff:127.0.0.1"]);
async function yerelArac(req, res, url) {
  if (!YEREL_IP.has(req.socket.remoteAddress)) return gonder(res, 403, "Yalnızca bu bilgisayardan erişilebilir");

  if (url.pathname === "/__araclar/daireler" && req.method === "POST") {
    if (req.headers.origin !== `http://${req.headers.host}`) return gonder(res, 403, "Kaynak reddedildi");
    let veri;
    try { veri = JSON.parse(await oku(req, 4 * 1024 * 1024)); } catch { return gonder(res, 400, "Geçersiz veri"); }
    const hata = dairelerDogrula(veri);
    if (hata) return gonder(res, 400, hata);
    const dosya = path.join(KOK, "proje", "daireler.js");
    const eski = await readFile(dosya, "utf8");
    // Yedek: .yerel/yedek/daireler-<zaman>.js
    const yedekKlasor = path.join(KOK, ".yerel", "yedek");
    await mkdir(yedekKlasor, { recursive: true });
    const yedek = path.join(yedekKlasor, `daireler-${new Date().toISOString().replace(/[:.]/g, "-")}.js`);
    await writeFile(yedek, eski);
    const bas = eski.slice(0, eski.indexOf("window.DAIRELER"));
    const satir = (u) => {
      const { rect, poly, ...geri } = u;
      return "    " + JSON.stringify(poly && poly.length >= 3 ? { ...geri, poly } : { ...geri, rect });
    };
    const govde = `window.DAIRELER = {\n  "guncelleme": ${JSON.stringify(new Date().toISOString().slice(0, 10))},\n  "daireler": [\n${veri.daireler.map(satir).join(",\n")}\n  ]\n};\n`;
    await writeFile(dosya, bas + govde);
    console.log(`daireler.js kaydedildi (${veri.daireler.length} daire) · yedek: ${path.relative(KOK, yedek)}`);
    res.writeHead(200, { "Content-Type": "application/json; charset=utf-8" });
    return res.end(JSON.stringify({ ok: true, yedek: path.relative(KOK, yedek).replace(/\\/g, "/") }));
  }

  // Araç sayfaları: /__araclar/<ad>/... → araclar/<ad>/...
  let yol = decodeURIComponent(url.pathname.slice("/__araclar".length));
  if (yol.endsWith("/")) yol += "index.html";
  const tam = path.join(KOK, "araclar", yol);
  if (!tam.startsWith(path.join(KOK, "araclar") + path.sep) || !/\.(html|js|css)$/.test(tam)) return gonder(res, 404, "Bulunamadı");
  try {
    const veri = await readFile(tam);
    res.writeHead(200, { "Content-Type": TURLER[path.extname(tam)], "Cache-Control": "no-cache" });
    res.end(veri);
  } catch { gonder(res, 404, "Bulunamadı"); }
}

function dairelerDogrula(v) {
  if (!v || !Array.isArray(v.daireler) || !v.daireler.length) return "Daire listesi yok";
  const sayi = (n) => typeof n === "number" && Number.isFinite(n);
  const gorulen = new Set();
  for (const u of v.daireler) {
    if (!u || typeof u.id !== "string" || gorulen.has(u.id)) return `Geçersiz veya tekrar eden daire: ${u && u.id}`;
    gorulen.add(u.id);
    if ("fiyat" in u) return "Daire listesine fiyat eklenemez";
    const poly = u.poly && u.poly.length >= 3;
    if (poly && !u.poly.every((p) => Array.isArray(p) && p.length === 2 && p.every(sayi))) return `${u.id}: çokgen noktaları geçersiz`;
    if (!poly && !(Array.isArray(u.rect) && u.rect.length === 4 && u.rect.every(sayi))) return `${u.id}: konum (rect veya poly) eksik`;
  }
  return null;
}

function gonder(res, kod, mesaj) {
  res.writeHead(kod, { "Content-Type": "text/plain; charset=utf-8" });
  res.end(mesaj);
}
function oku(req, sinir = 64 * 1024) {
  return new Promise((ok, hata) => {
    const parcalar = [];
    let boyut = 0;
    req.on("data", (p) => { boyut += p.length; if (boyut > sinir) { hata(new Error("Gövde çok büyük")); req.destroy(); } else parcalar.push(p); });
    req.on("end", () => ok(Buffer.concat(parcalar)));
    req.on("error", hata);
  });
}
