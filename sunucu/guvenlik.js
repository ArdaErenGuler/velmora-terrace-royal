/* Sunucu tarafı ortak yardımcılar: yanıt, özet, şifre, oturum.
   Hem Cloudflare fonksiyonları hem de araclar/ altındaki Node betikleri kullanır
   (ikisinde de standart Web Crypto API var). Bu klasör sitede yayınlanmaz. */

const enc = new TextEncoder();
const hex = (buf) => [...new Uint8Array(buf)].map((x) => x.toString(16).padStart(2, "0")).join("");
const hexBayt = (h) => new Uint8Array(h.match(/../g).map((x) => parseInt(x, 16)));

export const json = (govde, status = 200, ekBasliklar = {}) =>
  new Response(JSON.stringify(govde), {
    status,
    headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store", ...ekBasliklar },
  });

export const metin = (v, max) => (typeof v === "string" ? v.trim().slice(0, max) : "");

export async function sha256(s) {
  return hex(await crypto.subtle.digest("SHA-256", enc.encode(s)));
}

export function rastgele(bayt = 32) {
  return hex(crypto.getRandomValues(new Uint8Array(bayt)));
}

// Zamanlama farkından bilgi sızmasın diye sabit süreli karşılaştırma
export function esitMi(a, b) {
  if (typeof a !== "string" || typeof b !== "string" || a.length !== b.length) return false;
  let fark = 0;
  for (let i = 0; i < a.length; i++) fark |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return fark === 0;
}

export async function ipOzet(env, request) {
  return sha256(`${env.IP_TUZU || ""}|${request.headers.get("CF-Connecting-IP") || ""}`);
}

// ---------- Şifre (PBKDF2-SHA256) ----------
// Cloudflare Workers en fazla 100.000 tekrara izin verir.
const TEKRAR = 100000;

async function pbkdf2(sifre, tuzHex, tekrar) {
  const anahtar = await crypto.subtle.importKey("raw", enc.encode(sifre), "PBKDF2", false, ["deriveBits"]);
  const bitler = await crypto.subtle.deriveBits({ name: "PBKDF2", hash: "SHA-256", salt: hexBayt(tuzHex), iterations: tekrar }, anahtar, 256);
  return hex(bitler);
}

export async function sifreOzetle(sifre) {
  const tuz = rastgele(16);
  return `pbkdf2$${TEKRAR}$${tuz}$${await pbkdf2(sifre, tuz, TEKRAR)}`;
}

export async function sifreDogrula(sifre, kayit) {
  const [tur, tekrar, tuz, ozet] = String(kayit || "").split("$");
  if (tur !== "pbkdf2" || !tuz || !ozet) return false;
  return esitMi(await pbkdf2(String(sifre), tuz, Number(tekrar)), ozet);
}

// Kullanıcı yoksa da aynı süre harcansın (hangi e-postaların kayıtlı olduğu anlaşılmasın)
let sahteOzet;
export const sahteKayit = () => (sahteOzet ||= sifreOzetle(rastgele(8)));

// ---------- Oturum ----------
export const CEREZ = "yonetim_oturum";
export const CEREZ_YOLU = "/api/yonetim";
export const OTURUM_GUN = 7;

export function cerezOku(request, ad) {
  const satir = request.headers.get("Cookie") || "";
  for (const parca of satir.split(/;\s*/)) {
    const i = parca.indexOf("=");
    if (i > 0 && parca.slice(0, i) === ad) return parca.slice(i + 1);
  }
  return null;
}

export const oturumCerezi = (belirtec, saniye) =>
  `${CEREZ}=${belirtec}; Path=${CEREZ_YOLU}; HttpOnly; Secure; SameSite=Strict; Max-Age=${saniye}`;

export async function oturumBul(env, request) {
  const belirtec = cerezOku(request, CEREZ);
  if (!belirtec || !/^[0-9a-f]{64}$/.test(belirtec)) return null;
  return env.DB
    .prepare(`SELECT k.id, k.eposta, k.ad FROM oturumlar o JOIN kullanicilar k ON k.id = o.kullanici_id
              WHERE o.belirtec_ozet = ? AND o.bitis > ? AND k.aktif = 1`)
    .bind(await sha256(belirtec), new Date().toISOString())
    .first();
}

// ---------- Ortak doğrulama ----------
export const DURUMLAR = ["satilik", "opsiyon", "satildi"];
export const BASVURU_DURUMLARI = ["yeni", "arandi", "kapandi"];
export const PROJE_RE = /^[a-z0-9-]{1,40}$/;
export const DAIRE_RE = /^[A-Za-z0-9-]{1,20}$/;
