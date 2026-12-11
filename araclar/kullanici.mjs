/* Yönetim paneli kullanıcıları
   Panelde kayıt sayfası yoktur; kullanıcıları yalnızca bu araçla siz eklersiniz.

   node araclar/kullanici.mjs ekle  <eposta> "<Ad Soyad>"   yeni kullanıcı, şifre otomatik üretilir
   node araclar/kullanici.mjs sifre <eposta>                yeni şifre üretir, açık oturumları kapatır
   node araclar/kullanici.mjs pasif <eposta>                girişi kapatır (kayıtlar ve geçmiş korunur)
   node araclar/kullanici.mjs aktif <eposta>                girişi yeniden açar
   node araclar/kullanici.mjs liste                         (yalnızca yerel)

   Varsayılan olarak yerel veritabanına yazar. Yayındaki veritabanı için sona --uzak ekleyin:
   araç bir SQL dosyası hazırlar ve çalıştırmanız gereken wrangler komutunu yazar.
   Üretilen şifre yalnızca bir kez ekrana yazılır; kullanıcıya güvenli bir yoldan iletin. */
import { writeFileSync, readFileSync } from "node:fs";
import path from "node:path";
import { sifreOzetle } from "../sunucu/guvenlik.js";

const args = process.argv.slice(2);
const uzak = args.includes("--uzak");
const [komut, eposta0, ad0] = args.filter((a) => a !== "--uzak");
const eposta = (eposta0 || "").trim().toLowerCase();
const KOK = path.resolve(import.meta.dirname, "..");

const dur = (mesaj) => { console.error(mesaj); process.exit(1); };
const yardim = () => dur(readFileSync(import.meta.filename, "utf8").match(/\/\*([\s\S]*?)\*\//)[1].replace(/^ {3}/gm, ""));

if (!komut) yardim();
if (komut !== "liste" && !/^[^\s@'"]+@[^\s@'"]+\.[^\s@'"]{2,}$/.test(eposta)) dur("Geçerli bir e-posta adresi yazın.");

// Karıştırılabilen karakterler (0/O, 1/l/I) yok; ~70 bit rastgelelik
function sifreUret() {
  const harfler = "abcdefghjkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  const sinir = 256 - (256 % harfler.length);
  let s = "";
  while (s.length < 12) {
    for (const b of crypto.getRandomValues(new Uint8Array(16))) if (b < sinir && s.length < 12) s += harfler[b % harfler.length];
  }
  return s.match(/.{4}/g).join("-");
}

const q = (v) => (v == null ? "NULL" : `'${String(v).replace(/'/g, "''")}'`);
const simdi = new Date().toISOString();
let sql, sifre;

switch (komut) {
  case "ekle": {
    const ad = (ad0 || "").trim();
    if (ad.length < 2) dur('Ad soyad yazın, ör.: node araclar/kullanici.mjs ekle satis@firma.com "Ayşe Yılmaz"');
    sifre = sifreUret();
    sql = `INSERT INTO kullanicilar (eposta, ad, sifre_ozet, olusturma) VALUES (${q(eposta)}, ${q(ad)}, ${q(await sifreOzetle(sifre))}, ${q(simdi)});`;
    break;
  }
  case "sifre":
    sifre = sifreUret();
    sql = `UPDATE kullanicilar SET sifre_ozet = ${q(await sifreOzetle(sifre))} WHERE eposta = ${q(eposta)};
DELETE FROM oturumlar WHERE kullanici_id = (SELECT id FROM kullanicilar WHERE eposta = ${q(eposta)});`;
    break;
  case "pasif":
    sql = `UPDATE kullanicilar SET aktif = 0 WHERE eposta = ${q(eposta)};
DELETE FROM oturumlar WHERE kullanici_id = (SELECT id FROM kullanicilar WHERE eposta = ${q(eposta)});`;
    break;
  case "aktif":
    sql = `UPDATE kullanicilar SET aktif = 1 WHERE eposta = ${q(eposta)};`;
    break;
  case "liste": {
    if (uzak) dur("Yayındaki kullanıcıları görmek için: npx wrangler d1 execute <veritabani> --remote --command \"SELECT eposta, ad, aktif, son_giris FROM kullanicilar\"");
    const { db } = await import("./yerel-db.mjs");
    console.table(db.prepare("SELECT eposta, ad, aktif, olusturma, son_giris FROM kullanicilar ORDER BY id").all());
    process.exit(0);
  }
  default:
    yardim();
}

if (uzak) {
  const dosya = path.join(KOK, ".yerel", "uzak-kullanici.sql");
  writeFileSync(dosya, sql + "\n");
  const vt = (readFileSync(path.join(KOK, "wrangler.toml"), "utf8").match(/database_name\s*=\s*"([^"]+)"/) || [])[1] || "<veritabani>";
  console.log("Yayındaki veritabanına uygulamak için şu komutu çalıştırın:\n");
  console.log(`  npx wrangler d1 execute ${vt} --remote --file=.yerel/uzak-kullanici.sql\n`);
  console.log("Komut çalıştıktan sonra .yerel/uzak-kullanici.sql dosyasını silin.");
} else {
  const { db } = await import("./yerel-db.mjs");
  if (komut !== "ekle" && !db.prepare("SELECT 1 FROM kullanicilar WHERE eposta = ?").get(eposta)) dur("Bu e-postayla kayıtlı kullanıcı yok.");
  try { db.exec(sql); } catch (e) { dur(/UNIQUE/.test(e.message) ? "Bu e-posta zaten kayıtlı. Şifre yenilemek için: sifre <eposta>" : e.message); }
  console.log({ ekle: "Kullanıcı eklendi.", sifre: "Şifre yenilendi, açık oturumlar kapatıldı.", pasif: "Kullanıcının girişi kapatıldı.", aktif: "Kullanıcının girişi açıldı." }[komut]);
}
if (sifre) console.log(`\n  E-posta: ${eposta}\n  Şifre:   ${sifre}\n\nŞifre yalnızca şimdi gösteriliyor; kullanıcıya güvenli bir yoldan iletin.`);
