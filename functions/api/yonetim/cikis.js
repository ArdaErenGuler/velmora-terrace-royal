/* POST /api/yonetim/cikis  → oturumu kapatır */
import { json, sha256, cerezOku, oturumCerezi, CEREZ } from "../../../sunucu/guvenlik.js";

export async function onRequestPost({ request, env }) {
  const belirtec = cerezOku(request, CEREZ);
  if (belirtec) await env.DB.prepare("DELETE FROM oturumlar WHERE belirtec_ozet = ?").bind(await sha256(belirtec)).run();
  return json({ ok: true }, 200, { "Set-Cookie": oturumCerezi("", 0) });
}
