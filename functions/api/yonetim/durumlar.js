/* Daire durumları (yönetim)
   GET  /api/yonetim/durumlar?proje=velmora   → panelden değiştirilmiş durumlar, iç notlar, kim/ne zaman
   POST /api/yonetim/durumlar  { proje, degisiklikler: [{ daire, durum, aciklama, eski }] }
        Hepsi tek seferde (ya hepsi ya hiçbiri) kaydedilir; her değişiklik durum_gecmisi'ne yazılır.
        "eski": dairenin panelde gördüğü önceki durumu (yalnızca ilk kez değişen dairelerin geçmiş kaydı için). */
import { json, metin, DURUMLAR, PROJE_RE, DAIRE_RE } from "../../../sunucu/guvenlik.js";

const EN_FAZLA = 400;

export async function onRequestGet({ request, env }) {
  const proje = new URL(request.url).searchParams.get("proje");
  if (!PROJE_RE.test(proje || "")) return json({ ok: false, hata: "proje" }, 400);
  const { results } = await env.DB
    .prepare(`SELECT d.daire, d.durum, d.aciklama, d.guncelleme, k.ad AS guncelleyen
              FROM daire_durumlari d LEFT JOIN kullanicilar k ON k.id = d.guncelleyen WHERE d.proje = ?`)
    .bind(proje).all();
  return json({ ok: true, daireler: results });
}

export async function onRequestPost({ request, env, data }) {
  let b;
  try { b = await request.json(); } catch { return json({ ok: false, hata: "gecersiz" }, 400); }
  const proje = b && b.proje;
  const liste = b && b.degisiklikler;
  if (!PROJE_RE.test(proje || "") || !Array.isArray(liste) || !liste.length || liste.length > EN_FAZLA) {
    return json({ ok: false, hata: "gecersiz" }, 400);
  }
  for (const d of liste) {
    if (!d || !DAIRE_RE.test(d.daire || "") || !DURUMLAR.includes(d.durum)) return json({ ok: false, hata: "gecersiz", daire: d && d.daire }, 400);
  }

  const { results } = await env.DB.prepare("SELECT daire, durum, aciklama FROM daire_durumlari WHERE proje = ?").bind(proje).all();
  const mevcut = new Map(results.map((r) => [r.daire, r]));
  const zaman = new Date().toISOString();
  const uid = data.kullanici.id;
  const komutlar = [];
  const gorulen = new Set();

  for (const d of liste) {
    if (gorulen.has(d.daire)) continue;
    gorulen.add(d.daire);
    const aciklama = metin(d.aciklama, 300) || null;
    const onceki = mevcut.get(d.daire);
    const eski = onceki ? onceki.durum : DURUMLAR.includes(d.eski) ? d.eski : null;
    const eskiAciklama = onceki ? onceki.aciklama : null;
    if (eski === d.durum && eskiAciklama === aciklama) continue;
    komutlar.push(
      env.DB.prepare(`INSERT INTO daire_durumlari (proje, daire, durum, aciklama, guncelleme, guncelleyen) VALUES (?, ?, ?, ?, ?, ?)
                      ON CONFLICT (proje, daire) DO UPDATE SET durum = excluded.durum, aciklama = excluded.aciklama,
                      guncelleme = excluded.guncelleme, guncelleyen = excluded.guncelleyen`)
        .bind(proje, d.daire, d.durum, aciklama, zaman, uid),
      env.DB.prepare("INSERT INTO durum_gecmisi (zaman, proje, daire, eski, yeni, aciklama, kullanici_id) VALUES (?, ?, ?, ?, ?, ?, ?)")
        .bind(zaman, proje, d.daire, eski, d.durum, aciklama, uid),
    );
  }
  if (komutlar.length) await env.DB.batch(komutlar);
  return json({ ok: true, degisen: komutlar.length / 2, zaman });
}
