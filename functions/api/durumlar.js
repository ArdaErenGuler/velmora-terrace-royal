/* GET /api/durumlar?proje=velmora  → herkese açık: panelden değiştirilen daire durumları
   Site açılışta bunu okur ve proje/daireler.js içindeki ilk durumların üzerine yazar.
   Yalnızca daire numarası ve durum döner; iç notlar ve kimin değiştirdiği asla dönmez. */
import { json, PROJE_RE } from "../../sunucu/guvenlik.js";

export async function onRequestGet({ request, env }) {
  const proje = new URL(request.url).searchParams.get("proje") || "";
  if (!PROJE_RE.test(proje)) return json({ ok: false, hata: "proje" }, 400);
  if (!env.DB) return json({ ok: false, hata: "yapilandirma" }, 500);
  const { results } = await env.DB.prepare("SELECT daire, durum FROM daire_durumlari WHERE proje = ?").bind(proje).all();
  return json(
    { ok: true, durumlar: Object.fromEntries(results.map((r) => [r.daire, r.durum])) },
    200,
    { "Cache-Control": "public, max-age=15" }, // değişiklik en geç ~15 sn içinde ziyaretçiye yansır
  );
}
