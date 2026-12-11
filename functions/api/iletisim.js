/* POST /api/iletisim · İletişim formu başvurusu
   Cloudflare Pages Function. Yerelde araclar/gelistirme-sunucusu.mjs aynı dosyayı çalıştırır.

   Ortam değişkenleri (Cloudflare panelinde "Settings → Variables"; yerelde .dev.vars):
     DB                 D1 veritabanı bağlantısı (zorunlu)
     IP_TUZU            IP özeti için gizli rastgele metin (zorunlu, yayında değiştirin)
     BILDIRIM_EPOSTA    başvuruların gideceği adres(ler), virgülle ayrılmış
     GONDEREN_EPOSTA    gönderen adres, ör. "Velmora <form@alanadi.com>" (Resend'de doğrulanmış alan adı)
     RESEND_API_KEY     e-posta servisi anahtarı. Yoksa başvuru yine kaydedilir, yalnızca e-posta gitmez.
     PROJE_ADI          e-posta konusunda görünecek ad (yoksa proje kodu kullanılır)
*/

import { json as yanit, metin, ipOzet as ipOzetle, DAIRE_RE, PROJE_RE } from "../../sunucu/guvenlik.js";

const TERCIHLER = ["whatsapp", "telefon", "eposta"];
const DILLER = ["tr", "en", "ru"];
const KAYNAKLAR = ["genel", "daire", "karsilastirma"];
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const EN_AZ_SURE_MS = 2000;       // formu bundan hızlı dolduran büyük olasılıkla bottur
const SINIR_ADET = 5, SINIR_DK = 10; // aynı IP'den 10 dakikada en fazla 5 başvuru

function dogrula(b) {
  const k = {
    proje: PROJE_RE.test(b.proje) ? b.proje : "bilinmiyor",
    ad: metin(b.ad, 80),
    telefon: metin(b.telefon, 24),
    eposta: metin(b.eposta, 120),
    tercih: TERCIHLER.includes(b.tercih) ? b.tercih : "whatsapp",
    mesaj: metin(b.mesaj, 1000),
    dil: DILLER.includes(b.dil) ? b.dil : "tr",
    kaynak: KAYNAKLAR.includes(b.kaynak) ? b.kaynak : "genel",
    daireler: (Array.isArray(b.daireler) ? b.daireler : []).filter((d) => typeof d === "string" && DAIRE_RE.test(d)).slice(0, 3),
    kvkk: b.kvkk === true,
    pazarlama: b.pazarlama === true,
    aydinlatmaSurumu: metin(b.aydinlatmaSurumu, 40),
    sayfa: metin(b.sayfa, 300),
  };
  const hatalar = [];
  if (k.ad.length < 2) hatalar.push("ad");
  const rakam = k.telefon.replace(/\D/g, "").length;
  if (rakam < 7 || rakam > 15) hatalar.push("telefon");
  if (k.eposta ? !EMAIL_RE.test(k.eposta) : k.tercih === "eposta") hatalar.push("eposta");
  if (!k.kvkk) hatalar.push("kvkk");
  return { k, hatalar };
}

export async function onRequestPost({ request, env }) {
  let b;
  try { b = await request.json(); } catch { return yanit({ ok: false, hata: "gecersiz" }, 400); }
  if (!b || typeof b !== "object") return yanit({ ok: false, hata: "gecersiz" }, 400);

  // Spam: tuzak alan doluysa ya da form çok hızlı gönderildiyse başarılı gibi yanıt ver, kaydetme
  if (b.website || !(Number(b.sure) >= EN_AZ_SURE_MS)) return yanit({ ok: true });

  const { k, hatalar } = dogrula(b);
  if (hatalar.length) return yanit({ ok: false, hata: "dogrulama", alanlar: hatalar }, 400);

  if (!env.DB) return yanit({ ok: false, hata: "yapilandirma" }, 500);

  const ipOzet = await ipOzetle(env, request);
  const simdi = new Date();

  const son = await env.DB
    .prepare("SELECT COUNT(*) AS n FROM basvurular WHERE ip_ozet = ? AND zaman > ?")
    .bind(ipOzet, new Date(simdi - SINIR_DK * 60e3).toISOString())
    .first();
  if (son && son.n >= SINIR_ADET) return yanit({ ok: false, hata: "cok_sik" }, 429);

  const sonuc = await env.DB
    .prepare(`INSERT INTO basvurular
      (zaman, proje, ad, telefon, eposta, tercih, daireler, mesaj, dil, kaynak, kvkk_onay, aydinlatma_surum, pazarlama_onay, sayfa, ip_ozet)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`)
    .bind(simdi.toISOString(), k.proje, k.ad, k.telefon, k.eposta || null, k.tercih, k.daireler.join(",") || null,
      k.mesaj || null, k.dil, k.kaynak, 1, k.aydinlatmaSurumu || null, k.pazarlama ? 1 : 0, k.sayfa || null, ipOzet)
    .run();
  const id = sonuc && sonuc.meta ? sonuc.meta.last_row_id : null;

  // Bildirim e-postası: başarısız olsa bile başvuru kaydedildiği için ziyaretçiye hata gösterilmez
  try {
    await bildir(env, { ...k, id, zaman: simdi });
  } catch (e) {
    console.error("Bildirim e-postası gönderilemedi:", e && e.message);
  }
  return yanit({ ok: true });
}

// ---------- Satış ekibine e-posta ----------
const DIL_ADI = { tr: "Türkçe", en: "İngilizce", ru: "Rusça" };
const TERCIH_ADI = { whatsapp: "WhatsApp", telefon: "Telefon", eposta: "E-posta" };
const KAYNAK_ADI = { genel: "Genel iletişim", daire: "Daire paneli", karsilastirma: "Karşılaştırma" };
const kacis = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

async function bildir(env, k) {
  const projeAdi = env.PROJE_ADI || k.proje;
  const konu = `[${projeAdi}] Yeni başvuru: ${k.ad}${k.daireler.length ? " · " + k.daireler.join(", ") : ""}`;
  const satirlar = [
    ["Ad Soyad", k.ad],
    ["Telefon", k.telefon],
    ["E-posta", k.eposta || "—"],
    ["İletişim tercihi", TERCIH_ADI[k.tercih]],
    ["Daireler", k.daireler.join(", ") || "—"],
    ["Mesaj", k.mesaj || "—"],
    ["Dil", DIL_ADI[k.dil]],
    ["Kaynak", KAYNAK_ADI[k.kaynak]],
    ["Pazarlama izni", k.pazarlama ? "Var" : "Yok"],
    ["Zaman", k.zaman.toLocaleString("tr-TR", { timeZone: "Europe/Istanbul" })],
    ["Kayıt no", k.id ?? "—"],
  ];
  const text = satirlar.map(([a, b]) => `${a}: ${b}`).join("\n");
  const html = `<h2 style="font-family:Arial,sans-serif">${kacis(projeAdi)} · yeni başvuru</h2>
<table style="font-family:Arial,sans-serif;font-size:14px;border-collapse:collapse">${satirlar
    .map(([a, b]) => `<tr><td style="padding:6px 16px 6px 0;color:#666;vertical-align:top">${kacis(a)}</td><td style="padding:6px 0;white-space:pre-wrap">${kacis(b)}</td></tr>`)
    .join("")}</table>`;

  if (!env.RESEND_API_KEY || !env.BILDIRIM_EPOSTA || !env.GONDEREN_EPOSTA) {
    if (env.GELISTIRME) console.log(`\n--- [yerel] gönderilecek e-posta ---\nKonu: ${konu}\n${text}\n------------------------------------`);
    return;
  }
  const r = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${env.RESEND_API_KEY}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      from: env.GONDEREN_EPOSTA,
      to: env.BILDIRIM_EPOSTA.split(",").map((s) => s.trim()).filter(Boolean),
      reply_to: k.eposta || undefined,
      subject: konu,
      text,
      html,
    }),
  });
  if (!r.ok) throw new Error(`Resend ${r.status}: ${await r.text()}`);
}
