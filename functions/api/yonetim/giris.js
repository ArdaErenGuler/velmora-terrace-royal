/* POST /api/yonetim/giris  { eposta, sifre }  → oturum çerezi */
import { json, metin, ipOzet, sha256, rastgele, sifreDogrula, sahteKayit, oturumCerezi, OTURUM_GUN } from "../../../sunucu/guvenlik.js";

const PENCERE_DK = 15;
const SINIR_IP = 10;     // aynı IP'den 15 dakikada en fazla 10 hatalı deneme
const SINIR_EPOSTA = 5;  // aynı hesaba 15 dakikada en fazla 5 hatalı deneme

export async function onRequestPost({ request, env }) {
  let b;
  try { b = await request.json(); } catch { return json({ ok: false, hata: "gecersiz" }, 400); }
  const eposta = metin(b && b.eposta, 120).toLowerCase();
  const sifre = typeof (b && b.sifre) === "string" ? b.sifre.slice(0, 200) : "";
  if (!eposta || !sifre) return json({ ok: false, hata: "hatali" }, 401);

  const simdi = new Date();
  const ip = await ipOzet(env, request);
  const once = new Date(simdi - PENCERE_DK * 60e3).toISOString();
  const say = (sutun, deger) => env.DB
    .prepare(`SELECT COUNT(*) AS n FROM giris_denemeleri WHERE ${sutun} = ? AND basarili = 0 AND zaman > ?`)
    .bind(deger, once).first("n");
  if ((await say("ip_ozet", ip)) >= SINIR_IP || (await say("eposta", eposta)) >= SINIR_EPOSTA) {
    return json({ ok: false, hata: "cok_sik", dakika: PENCERE_DK }, 429);
  }

  const k = await env.DB.prepare("SELECT id, eposta, ad, sifre_ozet FROM kullanicilar WHERE eposta = ? AND aktif = 1").bind(eposta).first();
  const dogru = await sifreDogrula(sifre, k ? k.sifre_ozet : await sahteKayit());
  const basarili = Boolean(k && dogru);
  await env.DB.prepare("INSERT INTO giris_denemeleri (zaman, ip_ozet, eposta, basarili) VALUES (?, ?, ?, ?)")
    .bind(simdi.toISOString(), ip, eposta, basarili ? 1 : 0).run();
  if (!basarili) return json({ ok: false, hata: "hatali" }, 401);

  const belirtec = rastgele(32);
  const saniye = OTURUM_GUN * 86400;
  await env.DB.batch([
    env.DB.prepare("INSERT INTO oturumlar (belirtec_ozet, kullanici_id, olusturma, bitis) VALUES (?, ?, ?, ?)")
      .bind(await sha256(belirtec), k.id, simdi.toISOString(), new Date(+simdi + saniye * 1000).toISOString()),
    env.DB.prepare("UPDATE kullanicilar SET son_giris = ? WHERE id = ?").bind(simdi.toISOString(), k.id),
    env.DB.prepare("DELETE FROM oturumlar WHERE bitis < ?").bind(simdi.toISOString()),
  ]);
  return json({ ok: true, kullanici: { ad: k.ad, eposta: k.eposta } }, 200, { "Set-Cookie": oturumCerezi(belirtec, saniye) });
}
