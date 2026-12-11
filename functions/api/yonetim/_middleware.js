/* /api/yonetim/* isteklerinin hepsi önce buradan geçer.
   - Durum değiştiren isteklerde isteğin bu siteden geldiğini doğrular (CSRF koruması)
   - Giriş dışındaki tüm isteklerde geçerli oturum ister; kullanıcıyı data.kullanici'ya koyar */
import { json, oturumBul } from "../../../sunucu/guvenlik.js";

const OTURUMSUZ = new Set(["/api/yonetim/giris"]);

export async function onRequest({ request, env, data, next }) {
  const url = new URL(request.url);
  if (!["GET", "HEAD"].includes(request.method)) {
    const kaynak = request.headers.get("Origin");
    if (kaynak !== url.origin) return json({ ok: false, hata: "kaynak" }, 403);
  }
  if (!env.DB) return json({ ok: false, hata: "yapilandirma" }, 500);
  if (!OTURUMSUZ.has(url.pathname)) {
    const kullanici = await oturumBul(env, request);
    if (!kullanici) return json({ ok: false, hata: "oturum" }, 401);
    data.kullanici = kullanici;
  }
  return next();
}
