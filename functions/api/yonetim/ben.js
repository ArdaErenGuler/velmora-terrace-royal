/* GET /api/yonetim/ben  → oturum açık mı, kim? (panel açılışında kullanılır) */
import { json } from "../../../sunucu/guvenlik.js";

export function onRequestGet({ data }) {
  const { ad, eposta } = data.kullanici;
  return json({ ok: true, kullanici: { ad, eposta } });
}
