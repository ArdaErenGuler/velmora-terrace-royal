/* İletişim formu başvuruları (yönetim)
   GET  /api/yonetim/basvurular?proje=velmora[&durum=yeni][&bicim=csv]
   POST /api/yonetim/basvurular  { id, durum?, yonetim_notu? } */
import { json, metin, PROJE_RE, BASVURU_DURUMLARI } from "../../../sunucu/guvenlik.js";

const SUTUNLAR = `b.id, b.zaman, b.ad, b.telefon, b.eposta, b.tercih, b.daireler, b.mesaj, b.dil, b.kaynak,
  b.pazarlama_onay, b.aydinlatma_surum, b.durum, b.yonetim_notu, b.guncelleme, k.ad AS guncelleyen`;

export async function onRequestGet({ request, env }) {
  const q = new URL(request.url).searchParams;
  const proje = q.get("proje") || "";
  const durum = q.get("durum");
  if (!PROJE_RE.test(proje) || (durum && !BASVURU_DURUMLARI.includes(durum))) return json({ ok: false, hata: "gecersiz" }, 400);

  const { results } = await env.DB
    .prepare(`SELECT ${SUTUNLAR} FROM basvurular b LEFT JOIN kullanicilar k ON k.id = b.guncelleyen
              WHERE b.proje = ? ${durum ? "AND b.durum = ?" : ""} ORDER BY b.id DESC LIMIT 2000`)
    .bind(...(durum ? [proje, durum] : [proje])).all();

  if (q.get("bicim") === "csv") return csv(results, proje);

  const { results: sayim } = await env.DB.prepare("SELECT durum, COUNT(*) AS n FROM basvurular WHERE proje = ? GROUP BY durum").bind(proje).all();
  const sayilar = Object.fromEntries(BASVURU_DURUMLARI.map((d) => [d, 0]));
  for (const s of sayim) sayilar[s.durum] = s.n;
  return json({ ok: true, basvurular: results, sayilar });
}

export async function onRequestPost({ request, env, data }) {
  let b;
  try { b = await request.json(); } catch { return json({ ok: false, hata: "gecersiz" }, 400); }
  const id = Number(b && b.id);
  if (!Number.isInteger(id) || id < 1) return json({ ok: false, hata: "gecersiz" }, 400);
  const alanlar = [], degerler = [];
  if (b.durum !== undefined) {
    if (!BASVURU_DURUMLARI.includes(b.durum)) return json({ ok: false, hata: "gecersiz" }, 400);
    alanlar.push("durum = ?"); degerler.push(b.durum);
  }
  if (b.yonetim_notu !== undefined) { alanlar.push("yonetim_notu = ?"); degerler.push(metin(b.yonetim_notu, 1000) || null); }
  if (!alanlar.length) return json({ ok: false, hata: "gecersiz" }, 400);
  const zaman = new Date().toISOString();
  const r = await env.DB.prepare(`UPDATE basvurular SET ${alanlar.join(", ")}, guncelleme = ?, guncelleyen = ? WHERE id = ?`)
    .bind(...degerler, zaman, data.kullanici.id, id).run();
  if (!r.meta.changes) return json({ ok: false, hata: "bulunamadi" }, 404);
  return json({ ok: true, zaman, guncelleyen: data.kullanici.ad });
}

// Excel (Türkçe) ile doğrudan açılsın: UTF-8 BOM, noktalı virgül ayırıcı, Türkiye saati, Türkçe değerler
const ETIKET = {
  tercih: { whatsapp: "WhatsApp", telefon: "Telefon", eposta: "E-posta" },
  dil: { tr: "Türkçe", en: "İngilizce", ru: "Rusça" },
  kaynak: { genel: "Genel", daire: "Daire paneli", karsilastirma: "Karşılaştırma" },
  durum: { yeni: "Yeni", arandi: "Arandı", kapandi: "Kapandı" },
  pazarlama_onay: { 0: "Hayır", 1: "Evet" },
};

function csv(satirlar, proje) {
  const basliklar = [["id", "No"], ["zaman", "Tarih"], ["ad", "Ad Soyad"], ["telefon", "Telefon"], ["eposta", "E-posta"],
    ["tercih", "Tercih"], ["daireler", "Daireler"], ["mesaj", "Mesaj"], ["dil", "Dil"], ["kaynak", "Kaynak"],
    ["pazarlama_onay", "Pazarlama izni"], ["durum", "Durum"], ["yonetim_notu", "Not"], ["guncelleyen", "Güncelleyen"]];
  const deger = (k, v) => {
    if (v == null) return "";
    if (k === "zaman") return new Date(v).toLocaleString("tr-TR", { timeZone: "Europe/Istanbul" });
    if (ETIKET[k]) return ETIKET[k][v] ?? String(v);
    return String(v);
  };
  const hucre = (k, v) => {
    let s = deger(k, v);
    // Telefon "+90 ..." ile başlar; Excel formül sanmasın diye metin olarak yazılır (yalnızca rakam/boşluk/()- içerir)
    if (k === "telefon" && /^\+?[\d\s()-]+$/.test(s)) return `="${s}"`;
    if (/^[=+\-@\t\r]/.test(s)) s = "'" + s; // Excel formül enjeksiyonuna karşı
    return /[;"\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  const govde = [
    basliklar.map(([, b]) => b).join(";"),
    ...satirlar.map((r) => basliklar.map(([k]) => hucre(k, r[k])).join(";")),
  ].join("\r\n");
  const gun = new Date().toISOString().slice(0, 10);
  return new Response("﻿" + govde, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="${proje}-basvurular-${gun}.csv"`,
      "Cache-Control": "no-store",
    },
  });
}
