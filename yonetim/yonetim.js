/* ==========================================================
   Yönetim paneli
   - Daire durumları: proje/daireler.js ilk durumları verir, panelden değiştirilenler
     sunucudan gelir ve üstüne yazılır. Değişiklikler önce "bekleyen" olarak tutulur,
     "Kaydet" ile tek seferde gönderilir.
   - Başvurular: iletişim formundan gelenler; durum ve not anında kaydedilir.
   - Geçmiş: kim, ne zaman, hangi daireyi neye çevirdi.
   ========================================================== */
(() => {
  const P = window.PROJE;
  const DAIRELER = window.DAIRELER.daireler;
  const API = "../api/yonetim";
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

  const DURUM = { satilik: "Satılık", opsiyon: "Opsiyon", satildi: "Satıldı" };
  const BDURUM = { yeni: "Yeni", arandi: "Arandı", kapandi: "Kapandı" };
  const TERCIH = { whatsapp: "WhatsApp", telefon: "Telefon", eposta: "E-posta" };
  const DIL = { tr: "Türkçe", en: "İngilizce", ru: "Rusça" };
  const KAYNAK = { genel: "Genel form", daire: "Daire paneli", karsilastirma: "Karşılaştırma" };
  const blokAd = (id) => { const b = P.bloklar.find((x) => x.id === id); return b ? b.ad.tr || b.ad : id; };

  // ---------- Zaman ----------
  const rtf = new Intl.RelativeTimeFormat("tr", { numeric: "auto" });
  const tarih = (iso) => new Date(iso).toLocaleString("tr-TR", { day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" });
  function once(iso) {
    if (!iso) return "";
    const sn = (Date.now() - new Date(iso)) / 1000;
    if (sn < 60) return "az önce";
    if (sn < 3600) return rtf.format(-Math.round(sn / 60), "minute");
    if (sn < 86400) return rtf.format(-Math.round(sn / 3600), "hour");
    if (sn < 7 * 86400) return rtf.format(-Math.round(sn / 86400), "day");
    return tarih(iso);
  }

  // ---------- Sunucu ----------
  class OturumYok extends Error {}
  async function api(yol, secenek = {}) {
    const r = await fetch(`${API}/${yol}`, {
      method: secenek.govde ? "POST" : "GET",
      headers: secenek.govde ? { "Content-Type": "application/json" } : {},
      body: secenek.govde ? JSON.stringify(secenek.govde) : undefined,
      credentials: "same-origin",
    });
    if (r.status === 401 && yol !== "giris") { girisGoster(); throw new OturumYok(); }
    const j = await r.json().catch(() => ({ ok: false, hata: "sunucu" }));
    j.status = r.status;
    return j;
  }

  let bildirimZaman;
  function bildir(mesaj, tur = "ok") {
    const b = $("#bildirim");
    b.textContent = mesaj;
    b.className = "bildirim bildirim--" + tur;
    b.hidden = false;
    clearTimeout(bildirimZaman);
    bildirimZaman = setTimeout(() => { b.hidden = true; }, tur === "hata" ? 6000 : 3000);
  }
  const hataBildir = (e) => { if (!(e instanceof OturumYok)) bildir("Sunucuya ulaşılamadı. İnternet bağlantınızı kontrol edip tekrar deneyin.", "hata"); };

  // ---------- Marka ----------
  for (const k of ["g", "u"]) {
    $(`#${k}-harf`).textContent = P.marka.harf;
    $(`#${k}-ad`).innerHTML = `${esc(P.marka.ana)} <em>${esc(P.marka.vurgu)}</em>`;
  }
  document.title = `Yönetim paneli · ${P.ad}`;

  // ---------- Giriş ----------
  function girisGoster() {
    $("#uygulama").hidden = true;
    $("#yukleniyor").hidden = true;
    $("#giris").hidden = false;
    $("#g-eposta").focus();
  }

  $("#giris-form").addEventListener("submit", async (e) => {
    e.preventDefault();
    const hata = $("#g-hata"), dugme = $("#g-dugme");
    const eposta = $("#g-eposta").value.trim(), sifre = $("#g-sifre").value;
    hata.hidden = true;
    if (!eposta || !sifre) { hata.textContent = "E-posta ve şifrenizi yazın."; hata.hidden = false; return; }
    dugme.disabled = true; dugme.textContent = "Giriş yapılıyor…";
    try {
      const j = await api("giris", { govde: { eposta, sifre } });
      if (j.ok) {
        $("#g-sifre").value = "";
        return baslat(j.kullanici);
      }
      hata.textContent = j.status === 429
        ? `Çok fazla hatalı deneme. ${j.dakika || 15} dakika sonra tekrar deneyin.`
        : "E-posta veya şifre hatalı.";
      hata.hidden = false;
    } catch (err) {
      hata.textContent = "Sunucuya ulaşılamadı.";
      hata.hidden = false;
    } finally {
      dugme.disabled = false; dugme.textContent = "Giriş yap";
    }
  });

  $("#cikis").addEventListener("click", async () => {
    if (bekleyen.size && !confirm("Kaydedilmemiş değişiklikler var. Yine de çıkılsın mı?")) return;
    try { await api("cikis", { govde: {} }); } catch {}
    bekleyen.clear(); secili.clear();
    girisGoster();
  });

  async function baslat(kullanici) {
    $("#kullanici").textContent = kullanici.ad;
    $("#giris").hidden = true;
    $("#yukleniyor").hidden = true;
    $("#uygulama").hidden = false;
    await Promise.all([durumlariYukle(), basvurulariYukle()]).catch(hataBildir);
    if (aktifSekme === "gecmis") gecmisYukle().catch(hataBildir);
  }

  // ---------- Sekmeler ----------
  let aktifSekme = "daireler";
  function sekmeAc(ad) {
    aktifSekme = ad;
    for (const t of $$("[data-sekme]")) {
      const acik = t.dataset.sekme === ad;
      t.setAttribute("aria-selected", acik);
      t.tabIndex = acik ? 0 : -1;
      $("#s-" + t.dataset.sekme).hidden = !acik;
    }
    cubukGuncelle();
    if (ad === "gecmis") gecmisYukle().catch(hataBildir);
    if (ad === "basvurular") basvurulariYukle().catch(hataBildir);
    history.replaceState(null, "", "#" + ad);
  }
  $(".sekmeler").addEventListener("click", (e) => { const t = e.target.closest("[data-sekme]"); if (t) sekmeAc(t.dataset.sekme); });
  $(".sekmeler").addEventListener("keydown", (e) => {
    if (!["ArrowLeft", "ArrowRight"].includes(e.key)) return;
    const t = $$("[data-sekme]"), i = t.findIndex((x) => x.dataset.sekme === aktifSekme);
    const yeni = t[(i + (e.key === "ArrowRight" ? 1 : -1) + t.length) % t.length];
    sekmeAc(yeni.dataset.sekme); yeni.focus();
  });

  // =========================================================
  // DAİRELER
  // =========================================================
  const byId = new Map(DAIRELER.map((u) => [u.id, u]));
  const sunucu = new Map();   // daire → { durum, aciklama, guncelleme, guncelleyen }
  const bekleyen = new Map(); // daire → { durum, aciklama }
  const secili = new Set();

  const kayitli = (u) => ({ durum: sunucu.get(u.id)?.durum ?? u.durum, aciklama: sunucu.get(u.id)?.aciklama ?? "" });
  const etkin = (u) => bekleyen.get(u.id) ?? kayitli(u);

  function degistir(id, alanlar) {
    const u = byId.get(id);
    const k = kayitli(u);
    const yeni = { ...etkin(u), ...alanlar };
    if (yeni.durum === k.durum && (yeni.aciklama || "") === (k.aciklama || "")) bekleyen.delete(id);
    else bekleyen.set(id, yeni);
    boya(id);
  }

  async function durumlariYukle() {
    const j = await api("durumlar?proje=" + encodeURIComponent(P.kod));
    if (!j.ok) throw new Error(j.hata);
    sunucu.clear();
    for (const d of j.daireler) sunucu.set(d.daire, d);
    // Kaydedilmiş hâli bekleyenle aynı olanları temizle
    for (const [id] of bekleyen) degistir(id, {});
    cizDaireler();
  }

  // --- Seçenekler ---
  const bloklar = [...new Set(DAIRELER.map((u) => u.blok))];
  const tipler = P.tipSirasi || [...new Set(DAIRELER.map((u) => u.tip))];
  $("#d-blok").innerHTML = `<option value="">Tüm bloklar</option>` + bloklar.map((b) => `<option value="${esc(b)}">${esc(blokAd(b))}</option>`).join("");
  $("#d-tip").innerHTML = `<option value="">Tüm tipler</option>` + tipler.map((t) => `<option>${esc(t)}</option>`).join("");

  const filtre = () => ({ ara: $("#d-ara").value.trim().toUpperCase(), blok: $("#d-blok").value, durum: $("#d-durum").value, tip: $("#d-tip").value });
  function uyar(u, f) {
    if (f.ara && !u.id.toUpperCase().includes(f.ara)) return false;
    if (f.blok && u.blok !== f.blok) return false;
    if (f.tip && u.tip !== f.tip) return false;
    if (f.durum === "bekleyen") return bekleyen.has(u.id);
    if (f.durum && etkin(u).durum !== f.durum) return false;
    return true;
  }

  // --- Özet kartları ---
  function ozetCiz() {
    const say = { satilik: 0, opsiyon: 0, satildi: 0 };
    for (const u of DAIRELER) say[kayitli(u).durum]++;
    const n = DAIRELER.length, yuzde = (x) => Math.round((x / n) * 100);
    $("#ozet").innerHTML =
      `<div class="ozet__kart"><span>Toplam</span><strong>${n}</strong><small>daire</small></div>` +
      Object.entries(DURUM).map(([k, ad]) =>
        `<div class="ozet__kart"><span><i class="nokta nokta--${k}"></i>${ad}</span><strong>${say[k]}</strong><small>%${yuzde(say[k])}</small></div>`).join("") +
      `<div class="ozet__cubuk" aria-hidden="true">${Object.keys(DURUM).map((k) => `<i class="dolgu--${k}" style="width:${(say[k] / n) * 100}%"></i>`).join("")}</div>`;
  }

  // --- Kat planı ızgarası ---
  function izgaraCiz() {
    const f = filtre();
    $("#izgara").innerHTML = bloklar.map((b) => {
      const ud = DAIRELER.filter((u) => u.blok === b);
      const katlar = [...new Set(ud.map((u) => u.kat))].sort((a, c) => c - a);
      return `<div class="blok"><h3>${esc(blokAd(b))}</h3>` + katlar.map((k) =>
        `<div class="kat"><span class="kat__no">${k}</span>` +
        ud.filter((u) => u.kat === k).sort((a, c) => a.no - c.no).map((u) => hucreHTML(u, f)).join("") +
        `</div>`).join("") + `</div>`;
    }).join("");
  }
  const hucreSinif = (u, f) => `hucre hucre--${etkin(u).durum}${secili.has(u.id) ? " is-secili" : ""}${bekleyen.has(u.id) ? " is-bekleyen" : ""}${uyar(u, f) ? "" : " is-soluk"}`;
  const hucreHTML = (u, f) =>
    `<button type="button" class="${hucreSinif(u, f)}" data-hucre="${esc(u.id)}" aria-pressed="${secili.has(u.id)}" title="${esc(u.id)} · ${esc(u.tip)} · ${u.m2} m² · ${DURUM[etkin(u).durum]}">${String(u.no).padStart(2, "0")}</button>`;

  $("#izgara").addEventListener("click", (e) => {
    const h = e.target.closest("[data-hucre]");
    if (h) secimDegistir(h.dataset.hucre, !secili.has(h.dataset.hucre));
  });

  // --- Tablo ---
  const satirHTML = (u) => {
    const e = etkin(u), s = sunucu.get(u.id);
    return `<td class="sec"><input type="checkbox" data-sec="${esc(u.id)}" ${secili.has(u.id) ? "checked" : ""} aria-label="${esc(u.id)} seç"></td>
      <td class="daire-no">${esc(u.id)}${bekleyen.has(u.id) ? ` <span class="etiket-bekleyen">kaydedilmedi</span>` : ""}</td>
      <td class="k-blok">${esc(blokAd(u.blok))}</td><td>${u.kat}</td><td class="k-tip">${esc(u.tip)}</td><td class="k-m2">${u.m2}</td><td class="k-cephe">${esc(u.cephe)}</td>
      <td><div class="segment" role="radiogroup" aria-label="${esc(u.id)} durumu">${Object.entries(DURUM).map(([k, ad]) =>
        `<button type="button" role="radio" aria-checked="${e.durum === k}" data-durum="${k}" class="segment__b segment__b--${k}">${ad}</button>`).join("")}</div></td>
      <td class="k-not"><input type="text" class="not" data-not="${esc(u.id)}" value="${esc(e.aciklama)}" maxlength="300" placeholder="—" aria-label="${esc(u.id)} iç not"></td>
      <td class="k-son soluk">${s ? `${esc(s.guncelleyen || "?")} · <span title="${esc(tarih(s.guncelleme))}">${esc(once(s.guncelleme))}</span>` : "ilk durum"}</td>`;
  };

  function tabloCiz() {
    const sirali = DAIRELER.slice().sort((a, b) => a.blok.localeCompare(b.blok, "tr") || b.kat - a.kat || a.no - b.no);
    $("#d-govde").innerHTML = sirali.map((u) => `<tr data-satir="${esc(u.id)}">${satirHTML(u)}</tr>`).join("");
    filtreUygula();
  }

  function filtreUygula() {
    const f = filtre();
    let n = 0;
    for (const tr of $$("#d-govde tr")) {
      const ok = uyar(byId.get(tr.dataset.satir), f);
      tr.hidden = !ok;
      if (ok) n++;
    }
    $("#d-sayi").textContent = `${n} daire`;
    for (const h of $$("[data-hucre]")) h.classList.toggle("is-soluk", !uyar(byId.get(h.dataset.hucre), f));
    hepsiKutusu();
  }
  for (const id of ["d-ara", "d-blok", "d-durum", "d-tip"]) $("#" + id).addEventListener("input", filtreUygula);

  function cizDaireler() { ozetCiz(); izgaraCiz(); tabloCiz(); cubukGuncelle(); }

  // Tek dairenin görünümünü güncelle (odak ve yazılan notlar kaybolmasın diye tüm tabloyu yeniden çizmeden)
  function boya(id) {
    const u = byId.get(id), f = filtre();
    const h = $(`[data-hucre="${CSS.escape(id)}"]`);
    if (h) { h.className = hucreSinif(u, f); h.setAttribute("aria-pressed", secili.has(id)); h.title = `${u.id} · ${u.tip} · ${u.m2} m² · ${DURUM[etkin(u).durum]}`; }
    const tr = $(`[data-satir="${CSS.escape(id)}"]`);
    if (tr) {
      const e = etkin(u);
      $("[data-sec]", tr).checked = secili.has(id);
      for (const b of $$("[data-durum]", tr)) b.setAttribute("aria-checked", b.dataset.durum === e.durum);
      const not = $("[data-not]", tr);
      if (document.activeElement !== not) not.value = e.aciklama || "";
      const no = $(".daire-no", tr);
      no.innerHTML = esc(id) + (bekleyen.has(id) ? ` <span class="etiket-bekleyen">kaydedilmedi</span>` : "");
      tr.classList.toggle("is-secili", secili.has(id));
    }
    cubukGuncelle();
  }

  $("#d-govde").addEventListener("click", (e) => {
    const b = e.target.closest("[data-durum]");
    if (b) degistir(b.closest("tr").dataset.satir, { durum: b.dataset.durum });
  });
  $("#d-govde").addEventListener("change", (e) => {
    if (e.target.matches("[data-sec]")) secimDegistir(e.target.dataset.sec, e.target.checked);
    if (e.target.matches("[data-not]")) degistir(e.target.dataset.not, { aciklama: e.target.value.trim() });
  });
  // Yazarken de "kaydedilmedi" uyarısı hemen görünsün
  $("#d-govde").addEventListener("input", (e) => {
    if (e.target.matches("[data-not]")) degistir(e.target.dataset.not, { aciklama: e.target.value.trim() });
  });
  $("#d-govde").addEventListener("keydown", (e) => {
    if (e.key === "Enter" && e.target.matches("[data-not]")) e.target.blur();
  });

  // --- Seçim ---
  function secimDegistir(id, acik) {
    if (acik) secili.add(id); else secili.delete(id);
    boya(id);
    hepsiKutusu();
  }
  function hepsiKutusu() {
    const gorunen = $$("#d-govde tr:not([hidden])").map((tr) => tr.dataset.satir);
    const k = $("#d-hepsi");
    const n = gorunen.filter((id) => secili.has(id)).length;
    k.checked = gorunen.length > 0 && n === gorunen.length;
    k.indeterminate = n > 0 && n < gorunen.length;
  }
  $("#d-hepsi").addEventListener("change", (e) => {
    for (const tr of $$("#d-govde tr:not([hidden])")) secimDegistir(tr.dataset.satir, e.target.checked);
  });
  $("#secimi-temizle").addEventListener("click", () => { for (const id of [...secili]) secimDegistir(id, false); });
  $$("[data-toplu]").forEach((b) => b.addEventListener("click", () => {
    for (const id of secili) degistir(id, { durum: b.dataset.toplu });
  }));

  // --- Kaydet çubuğu ---
  function cubukGuncelle() {
    const daireSekmesi = aktifSekme === "daireler";
    $("#cubuk-sec").hidden = !secili.size;
    $("#cubuk-sec-sayi").textContent = `${secili.size} daire seçili`;
    $("#cubuk-kaydet").hidden = !bekleyen.size;
    if (bekleyen.size) {
      const say = {};
      for (const [, d] of bekleyen) say[d.durum] = (say[d.durum] || 0) + 1;
      $("#cubuk-ozet").innerHTML = `<strong>${bekleyen.size} değişiklik kaydedilmedi</strong> <span class="soluk">(${Object.entries(say).map(([k, n]) => `${n} ${DURUM[k]}`).join(", ")})</span>`;
    }
    $("#cubuk").hidden = !daireSekmesi || (!secili.size && !bekleyen.size);
    document.body.classList.toggle("cubuk-acik", !$("#cubuk").hidden);
  }

  $("#vazgec").addEventListener("click", () => {
    const ids = [...bekleyen.keys()];
    bekleyen.clear();
    ids.forEach(boya);
  });

  $("#kaydet").addEventListener("click", async () => {
    const dugme = $("#kaydet");
    const degisiklikler = [...bekleyen].map(([daire, d]) => ({ daire, durum: d.durum, aciklama: d.aciklama || "", eski: kayitli(byId.get(daire)).durum }));
    dugme.disabled = true; dugme.textContent = "Kaydediliyor…";
    try {
      const j = await api("durumlar", { govde: { proje: P.kod, degisiklikler } });
      if (!j.ok) return bildir("Kaydedilemedi. Sayfayı yenileyip tekrar deneyin.", "hata");
      bekleyen.clear();
      for (const id of [...secili]) secili.delete(id);
      await durumlariYukle();
      bildir(`${degisiklikler.length} daire kaydedildi. Sitede en geç birkaç saniye içinde görünür.`);
    } catch (e) {
      hataBildir(e);
    } finally {
      dugme.disabled = false; dugme.textContent = "Kaydet";
    }
  });

  window.addEventListener("beforeunload", (e) => { if (bekleyen.size) { e.preventDefault(); e.returnValue = ""; } });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && secili.size && !e.target.matches("input, select, textarea")) $("#secimi-temizle").click();
  });

  // =========================================================
  // BAŞVURULAR
  // =========================================================
  let basvurular = [], bFiltre = "yeni";

  async function basvurulariYukle() {
    const j = await api("basvurular?proje=" + encodeURIComponent(P.kod));
    if (!j.ok) throw new Error(j.hata);
    basvurular = j.basvurular;
    const s = j.sayilar;
    $("#rozet-yeni").textContent = s.yeni;
    $("#rozet-yeni").hidden = !s.yeni;
    $("#b-filtre").innerHTML = [["yeni", "Yeni"], ["arandi", "Arandı"], ["kapandi", "Kapandı"], ["", "Tümü"]].map(([k, ad]) =>
      `<button type="button" class="cip" data-bfiltre="${k}" aria-pressed="${bFiltre === k}">${ad} <small>${k ? s[k] : basvurular.length}</small></button>`).join("");
    basvurularCiz();
  }

  const waNo = (tel) => tel.replace(/\D/g, "").replace(/^0+/, "");
  function basvuruHTML(b) {
    const daireler = (b.daireler || "").split(",").filter(Boolean);
    return `<article class="basvuru basvuru--${b.durum}" data-basvuru="${b.id}">
      <div class="basvuru__ust">
        <div>
          <h3>${esc(b.ad)}</h3>
          <div class="basvuru__iletisim">
            <a href="tel:${esc(b.telefon.replace(/[^\d+]/g, ""))}">${esc(b.telefon)}</a>
            <a href="https://wa.me/${esc(waNo(b.telefon))}" target="_blank" rel="noopener">WhatsApp ↗</a>
            ${b.eposta ? `<a href="mailto:${esc(b.eposta)}">${esc(b.eposta)}</a>` : ""}
          </div>
        </div>
        <time class="soluk" datetime="${esc(b.zaman)}" title="${esc(tarih(b.zaman))}">${esc(once(b.zaman))}</time>
      </div>
      <dl class="basvuru__bilgi">
        <div><dt>Tercih</dt><dd>${esc(TERCIH[b.tercih] || b.tercih)}</dd></div>
        <div><dt>Dil</dt><dd>${esc(DIL[b.dil] || b.dil)}</dd></div>
        <div><dt>Kaynak</dt><dd>${esc(KAYNAK[b.kaynak] || b.kaynak || "—")}</dd></div>
        <div><dt>Daireler</dt><dd>${daireler.length ? daireler.map((d) => `<button type="button" class="cip cip--kucuk" data-git="${esc(d)}" title="Daireler sekmesinde göster">${esc(d)}</button>`).join(" ") : "—"}</dd></div>
        <div><dt>Pazarlama izni</dt><dd>${b.pazarlama_onay ? `<span class="izin">Var</span>` : "Yok"}</dd></div>
      </dl>
      ${b.mesaj ? `<p class="basvuru__mesaj">${esc(b.mesaj)}</p>` : ""}
      <div class="basvuru__alt">
        <label class="basvuru__durum"><span class="soluk">Durum</span>
          <select data-bdurum="${b.id}">${Object.entries(BDURUM).map(([k, ad]) => `<option value="${k}" ${b.durum === k ? "selected" : ""}>${ad}</option>`).join("")}</select>
        </label>
        <label class="basvuru__not"><span class="soluk">Not</span>
          <input type="text" data-bnot="${b.id}" value="${esc(b.yonetim_notu)}" maxlength="1000" placeholder="Ör. aradım, pazartesi tekrar aranacak">
        </label>
        <span class="soluk basvuru__son">${b.guncelleme ? `${esc(b.guncelleyen || "?")} · ${esc(once(b.guncelleme))}` : ""}</span>
      </div>
    </article>`;
  }

  function basvurularCiz() {
    const ara = $("#b-ara").value.trim().toLocaleLowerCase("tr");
    const liste = basvurular.filter((b) =>
      (!bFiltre || b.durum === bFiltre) &&
      (!ara || [b.ad, b.telefon, b.eposta, b.daireler, b.mesaj, b.yonetim_notu].some((x) => (x || "").toLocaleLowerCase("tr").includes(ara))));
    $("#b-liste").innerHTML = liste.length ? liste.map(basvuruHTML).join("")
      : `<p class="bos">${basvurular.length ? "Bu filtreye uyan başvuru yok." : "Henüz başvuru yok. Sitedeki iletişim formundan gelenler burada görünür."}</p>`;
    $("#b-csv").href = `${API}/basvurular?proje=${encodeURIComponent(P.kod)}${bFiltre ? "&durum=" + bFiltre : ""}&bicim=csv`;
  }

  $("#b-filtre").addEventListener("click", (e) => {
    const c = e.target.closest("[data-bfiltre]");
    if (!c) return;
    bFiltre = c.dataset.bfiltre;
    $$("[data-bfiltre]").forEach((x) => x.setAttribute("aria-pressed", x === c));
    basvurularCiz();
  });
  $("#b-ara").addEventListener("input", basvurularCiz);

  async function basvuruGuncelle(id, alanlar) {
    try {
      const j = await api("basvurular", { govde: { id, ...alanlar } });
      if (!j.ok) return bildir("Kaydedilemedi.", "hata");
      const b = basvurular.find((x) => x.id === id);
      Object.assign(b, alanlar, { guncelleme: j.zaman, guncelleyen: j.guncelleyen });
      bildir("Kaydedildi.");
      return true;
    } catch (e) { hataBildir(e); }
  }

  $("#b-liste").addEventListener("change", async (e) => {
    const d = e.target.closest("[data-bdurum]");
    if (d && await basvuruGuncelle(Number(d.dataset.bdurum), { durum: d.value })) basvurulariYukle().catch(hataBildir);
    const n = e.target.closest("[data-bnot]");
    if (n) basvuruGuncelle(Number(n.dataset.bnot), { yonetim_notu: n.value.trim() });
  });
  $("#b-liste").addEventListener("keydown", (e) => { if (e.key === "Enter" && e.target.matches("[data-bnot]")) e.target.blur(); });
  $("#b-liste").addEventListener("click", (e) => {
    const g = e.target.closest("[data-git]");
    if (!g) return;
    $("#d-ara").value = g.dataset.git;
    $("#d-blok").value = $("#d-durum").value = $("#d-tip").value = "";
    sekmeAc("daireler");
    filtreUygula();
    $(`[data-satir="${CSS.escape(g.dataset.git)}"]`)?.scrollIntoView({ block: "center" });
  });

  // =========================================================
  // GEÇMİŞ
  // =========================================================
  let gecmis = [];
  async function gecmisYukle() {
    const j = await api("gecmis?limit=500&proje=" + encodeURIComponent(P.kod));
    if (!j.ok) throw new Error(j.hata);
    gecmis = j.kayitlar;
    gecmisCiz();
  }
  const durumEtiket = (k) => (k ? `<span class="durum-etiket"><i class="nokta nokta--${k}"></i>${DURUM[k] || esc(k)}</span>` : `<span class="soluk">—</span>`);
  function gecmisCiz() {
    const ara = $("#g-ara").value.trim().toLocaleLowerCase("tr");
    const liste = gecmis.filter((g) => !ara || [g.daire, g.kullanici, g.aciklama].some((x) => (x || "").toLocaleLowerCase("tr").includes(ara)));
    $("#gecmis-govde").innerHTML = liste.length ? liste.map((g) => `<tr>
        <td title="${esc(tarih(g.zaman))}">${esc(tarih(g.zaman))}</td>
        <td>${esc(g.kullanici || "?")}</td>
        <td class="daire-no">${esc(g.daire)}</td>
        <td>${g.eski === g.yeni ? `<span class="soluk">yalnızca not</span>` : `${durumEtiket(g.eski)} <span class="ok">→</span> ${durumEtiket(g.yeni)}`}</td>
        <td>${esc(g.aciklama || "")}</td></tr>`).join("")
      : `<tr><td colspan="5" class="bos">${gecmis.length ? "Aramaya uyan kayıt yok." : "Henüz panelden yapılmış bir değişiklik yok."}</td></tr>`;
  }
  $("#g-ara").addEventListener("input", gecmisCiz);

  // ---------- Açılış ----------
  const ilk = location.hash.slice(1);
  if (["daireler", "basvurular", "gecmis"].includes(ilk)) sekmeAc(ilk);
  api("ben")
    .then((j) => (j.ok ? baslat(j.kullanici) : girisGoster()))
    .catch((e) => { if (!(e instanceof OturumYok)) { $("#yukleniyor").textContent = "Sunucuya ulaşılamadı. Sayfayı yenileyin."; } });
})();
