/* GET /api/yonetim/gecmis?proje=velmora[&daire=A-11-04][&limit=200]  → durum değişikliği kayıtları, yeniden eskiye */
import { json, PROJE_RE, DAIRE_RE } from "../../../sunucu/guvenlik.js";

export async function onRequestGet({ request, env }) {
  const q = new URL(request.url).searchParams;
  const proje = q.get("proje") || "";
  const daire = q.get("daire");
  if (!PROJE_RE.test(proje) || (daire && !DAIRE_RE.test(daire))) return json({ ok: false, hata: "gecersiz" }, 400);
  const limit = Math.min(Math.max(parseInt(q.get("limit"), 10) || 200, 1), 1000);
  const { results } = await env.DB
    .prepare(`SELECT g.id, g.zaman, g.daire, g.eski, g.yeni, g.aciklama, k.ad AS kullanici
              FROM durum_gecmisi g LEFT JOIN kullanicilar k ON k.id = g.kullanici_id
              WHERE g.proje = ? ${daire ? "AND g.daire = ?" : ""} ORDER BY g.id DESC LIMIT ?`)
    .bind(...(daire ? [proje, daire, limit] : [proje, limit])).all();
  return json({ ok: true, kayitlar: results });
}
