/* Daire işaretleme aracı
   Cephe görseli üzerinde her daire için çokgen çizilir; sonuç proje/daireler.js içine "poly" olarak yazılır.
   Koordinatlar sahne koordinatıdır (proje.js → sahne.genislik × sahne.yukseklik), gündüz ve gece görseli aynıdır. */
(() => {
  const P = window.PROJE;
  const W = P.sahne.genislik, H = P.sahne.yukseklik;
  const $ = (s) => document.querySelector(s);
  const NS = "http://www.w3.org/2000/svg";
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const yuvarla = (n) => Math.round(n * 10) / 10;
  const blokAd = (id) => { const b = P.bloklar.find((x) => x.id === id); return b ? b.ad.tr || b.ad : id; };

  const units = structuredClone(window.DAIRELER.daireler);
  const byId = new Map(units.map((u) => [u.id, u]));
  const sirali = units.slice().sort((a, b) => a.blok.localeCompare(b.blok, "tr") || b.kat - a.kat || a.no - b.no);
  const cokgenVar = (u) => Array.isArray(u.poly) && u.poly.length >= 3;

  const st = {
    sel: null,        // seçili daire id
    cizim: false,     // seçili daire için nokta ekleniyor mu
    taslak: [],       // çizilmekte olan noktalar
    imlec: null,      // taslak için imleç konumu (sahne koordinatı)
    degisti: false,
    gecmis: [],
    vb: { x: 0, y: 0, w: W, h: H },
    bosluk: false,
  };

  // ---------- Sahne ----------
  const svg = $("#svg");
  svg.setAttribute("preserveAspectRatio", "xMidYMid meet");
  for (const [id, src] of [["#img-gunduz", P.sahne.gunduz], ["#img-gece", P.sahne.gece]]) {
    const im = $(id);
    im.setAttribute("href", "/" + src);
    im.setAttribute("width", W); im.setAttribute("height", H);
  }
  const vbUygula = () => svg.setAttribute("viewBox", `${st.vb.x} ${st.vb.y} ${st.vb.w} ${st.vb.h}`);
  const olcek = () => 1 / (svg.getScreenCTM()?.a || 1); // ekran pikseli başına sahne birimi
  function sahneNokta(e) {
    const p = svg.createSVGPoint();
    p.x = e.clientX; p.y = e.clientY;
    const q = p.matrixTransform(svg.getScreenCTM().inverse());
    return [q.x, q.y];
  }
  function sigdir() { st.vb = { x: 0, y: 0, w: W, h: H }; vbUygula(); ciz(); }

  svg.addEventListener("wheel", (e) => {
    e.preventDefault();
    const [px, py] = sahneNokta(e);
    const f = Math.exp(e.deltaY * 0.0015);
    const yeniW = Math.min(Math.max(st.vb.w * f, W / 40), W * 1.5);
    const k = yeniW / st.vb.w;
    st.vb = { x: px - (px - st.vb.x) * k, y: py - (py - st.vb.y) * k, w: yeniW, h: st.vb.h * k };
    vbUygula(); ciz();
  }, { passive: false });

  // ---------- Geçmiş (geri al) ----------
  const anlik = () => units.map((u) => (cokgenVar(u) ? u.poly.map((p) => p.slice()) : null));
  function geriKaydet() {
    st.gecmis.push(anlik());
    if (st.gecmis.length > 150) st.gecmis.shift();
    $("#geri-al").disabled = false;
  }
  function geriAl() {
    const s = st.gecmis.pop();
    if (!s) return;
    units.forEach((u, i) => { if (s[i]) u.poly = s[i]; else delete u.poly; });
    $("#geri-al").disabled = !st.gecmis.length;
    st.taslak = []; st.cizim = st.sel ? !cokgenVar(byId.get(st.sel)) : false;
    degisti(); bildir("Geri alındı.");
  }
  function degisti() {
    st.degisti = true;
    $("#kaydet").disabled = false;
    ciz(); listeCiz(); seciliCiz();
  }

  // ---------- Yapışma ----------
  function yapistir(nokta, e, haric) {
    if (!$("#yapis").checked || (e && e.altKey)) return nokta;
    const esik = 8 * olcek();
    let en = null, enD = esik;
    const dene = (p) => { const d = Math.hypot(p[0] - nokta[0], p[1] - nokta[1]); if (d < enD) { enD = d; en = p; } };
    for (const u of units) {
      if (!cokgenVar(u)) continue;
      u.poly.forEach((p, i) => { if (!(haric && haric.u === u && haric.i === i)) dene(p); });
    }
    st.taslak.forEach(dene);
    return en ? [en[0], en[1]] : [yuvarla(nokta[0]), yuvarla(nokta[1])];
  }

  // ---------- Çizim ----------
  function el(ad, ozellik, ebeveyn) {
    const n = document.createElementNS(NS, ad);
    for (const [k, v] of Object.entries(ozellik)) n.setAttribute(k, v);
    ebeveyn.appendChild(n);
    return n;
  }
  function ciz() {
    const o = olcek();
    const gizli = $("#gizle").checked;
    const eski = $("#eski"), cok = $("#cokgenler"), tas = $("#taslak"), tut = $("#tutamaclar");
    eski.replaceChildren(); cok.replaceChildren(); tas.replaceChildren(); tut.replaceChildren();
    if (!gizli) {
      const etiket = o < 0.9; // yakınlaşınca daire numaraları görünür
      for (const u of units) {
        if (cokgenVar(u)) {
          el("polygon", { points: u.poly.map((p) => p.join(",")).join(" "), class: "cg" + (u.id === st.sel ? " is-secili" : ""), "data-id": u.id }, cok);
          if (etiket) {
            const cx = u.poly.reduce((s, p) => s + p[0], 0) / u.poly.length, cy = u.poly.reduce((s, p) => s + p[1], 0) / u.poly.length;
            el("text", { x: cx, y: cy, class: "etiket", "font-size": 11 * o }, cok).textContent = u.id;
          }
        } else if (u.rect) {
          const [x, y, w, h] = u.rect;
          el("rect", { x, y, width: w, height: h, class: "eski" + (u.id === st.sel ? " is-secili" : ""), "data-id": u.id }, eski);
        }
      }
    }
    // Seçili çokgenin köşe tutamaçları + kenar ortaları (tıkla = köşe ekle)
    const u = st.sel && byId.get(st.sel);
    if (u && cokgenVar(u) && !st.cizim) {
      u.poly.forEach((p, i) => {
        const q = u.poly[(i + 1) % u.poly.length];
        el("circle", { cx: (p[0] + q[0]) / 2, cy: (p[1] + q[1]) / 2, r: 3.5 * o, class: "orta", "data-orta": i }, tut);
      });
      u.poly.forEach((p, i) => el("circle", { cx: p[0], cy: p[1], r: 5.5 * o, class: "kose", "data-kose": i }, tut));
    }
    // Taslak
    if (st.cizim && st.taslak.length) {
      const noktalar = [...st.taslak, ...(st.imlec ? [st.imlec] : [])];
      el("polyline", { points: noktalar.map((p) => p.join(",")).join(" "), class: "taslak" }, tas);
      st.taslak.forEach((p, i) => el("circle", { cx: p[0], cy: p[1], r: (i === 0 ? 7 : 4.5) * o, class: i === 0 ? "kose kose--ilk" : "kose", ...(i === 0 ? { "data-ilk": 1 } : {}) }, tas));
    }
  }

  // ---------- Fare ----------
  let surukle = null; // { tur: "kose" | "kaydir", ... }
  svg.addEventListener("pointerdown", (e) => {
    const hedef = e.target;
    if (st.bosluk || e.button === 1 || e.button === 2) {
      surukle = { tur: "kaydir", x: e.clientX, y: e.clientY, vb: { ...st.vb }, o: olcek() };
      svg.setPointerCapture(e.pointerId); svg.classList.add("is-kaydir");
      return e.preventDefault();
    }
    if (e.button !== 0) return;
    const u = st.sel && byId.get(st.sel);
    if (hedef.dataset.kose !== undefined && u && !st.cizim) {
      geriKaydet();
      surukle = { tur: "kose", u, i: Number(hedef.dataset.kose), oynadi: false };
      svg.setPointerCapture(e.pointerId);
      return;
    }
    if (hedef.dataset.orta !== undefined && u) {
      geriKaydet();
      const i = Number(hedef.dataset.orta);
      u.poly.splice(i + 1, 0, [Number(hedef.getAttribute("cx")), Number(hedef.getAttribute("cy"))].map(yuvarla));
      surukle = { tur: "kose", u, i: i + 1, oynadi: true };
      svg.setPointerCapture(e.pointerId);
      degisti();
      return;
    }
    surukle = { tur: "tik", x: e.clientX, y: e.clientY, hedef };
  });

  svg.addEventListener("pointermove", (e) => {
    const [kx, ky] = sahneNokta(e);
    $("#konum").textContent = `x ${Math.round(kx)} · y ${Math.round(ky)}`;
    if (surukle && surukle.tur === "kaydir") {
      st.vb.x = surukle.vb.x - (e.clientX - surukle.x) * surukle.o;
      st.vb.y = surukle.vb.y - (e.clientY - surukle.y) * surukle.o;
      return vbUygula();
    }
    if (surukle && surukle.tur === "kose") {
      surukle.u.poly[surukle.i] = yapistir(sahneNokta(e), e, { u: surukle.u, i: surukle.i });
      surukle.oynadi = true;
      st.degisti = true; $("#kaydet").disabled = false;
      return ciz();
    }
    if (st.cizim && st.taslak.length) { st.imlec = yapistir(sahneNokta(e), e); ciz(); }
  });

  svg.addEventListener("pointerup", (e) => {
    const s = surukle;
    surukle = null;
    svg.classList.remove("is-kaydir");
    if (!s) return;
    if (s.tur === "kose") { if (!s.oynadi) st.gecmis.pop(); listeCiz(); seciliCiz(); return; }
    if (s.tur !== "tik" || Math.hypot(e.clientX - s.x, e.clientY - s.y) > 4) return;
    if (st.cizim) {
      if (s.hedef.dataset.ilk && st.taslak.length >= 3) return bitir();
      st.taslak.push(yapistir(sahneNokta(e), e));
      ciz(); seciliCiz();
      return;
    }
    const id = s.hedef.dataset.id;
    sec(id || null);
  });
  svg.addEventListener("contextmenu", (e) => e.preventDefault());
  svg.addEventListener("dblclick", (e) => {
    // Köşeye çift tık = köşeyi sil (en az 3 köşe kalır)
    const u = st.sel && byId.get(st.sel);
    if (e.target.dataset.kose === undefined || !u || u.poly.length <= 3) return;
    geriKaydet();
    u.poly.splice(Number(e.target.dataset.kose), 1);
    degisti();
  });

  // ---------- Seçim ve çizim adımları ----------
  function sec(id, { kaydir = false } = {}) {
    st.sel = id;
    st.taslak = []; st.imlec = null;
    const u = id && byId.get(id);
    st.cizim = Boolean(u && !cokgenVar(u));
    ciz(); listeCiz(); seciliCiz();
    if (kaydir && u) odakla(u);
  }
  function odakla(u) {
    // Seçilen daire ekranda değilse ona kaydır (yakınlaşmayı korur)
    const pts = cokgenVar(u) ? u.poly : u.rect ? [[u.rect[0], u.rect[1]], [u.rect[0] + u.rect[2], u.rect[1] + u.rect[3]]] : null;
    if (!pts) return;
    const cx = pts.reduce((s, p) => s + p[0], 0) / pts.length, cy = pts.reduce((s, p) => s + p[1], 0) / pts.length;
    const v = st.vb;
    if (cx > v.x + v.w * 0.1 && cx < v.x + v.w * 0.9 && cy > v.y + v.h * 0.1 && cy < v.y + v.h * 0.9) return;
    st.vb = { ...v, x: cx - v.w / 2, y: cy - v.h / 2 };
    vbUygula(); ciz();
  }
  function bitir() {
    const u = st.sel && byId.get(st.sel);
    if (!u || st.taslak.length < 3) return bildir("Çokgen için en az 3 nokta gerekir.", "uyari");
    geriKaydet();
    u.poly = st.taslak.map((p) => p.map(yuvarla));
    st.taslak = []; st.imlec = null; st.cizim = false;
    degisti();
    if ($("#ilerle").checked) {
      const gorunen = gorunenler();
      const i = gorunen.indexOf(u);
      const sonraki = gorunen.slice(i + 1).find((x) => !cokgenVar(x)) || gorunen.find((x) => !cokgenVar(x));
      if (sonraki) { sec(sonraki.id, { kaydir: true }); return bildir(`${u.id} tamam. Sıradaki: ${sonraki.id}`); }
    }
    bildir(`${u.id} işaretlendi.`);
  }
  function cokgenSil() {
    const u = st.sel && byId.get(st.sel);
    if (!u || !cokgenVar(u)) return;
    geriKaydet();
    delete u.poly;
    st.cizim = true; st.taslak = [];
    degisti();
    bildir(`${u.id} çokgeni silindi. Yeniden çizebilirsiniz (Ctrl+Z ile geri alınır).`);
  }

  // ---------- Katlar arası ara değerleme ----------
  // Aynı blok ve daire numarasında, işaretli iki kat arasındaki boş katları doğrusal olarak doldurur.
  function sutunDoldur(blok, no) {
    const sutun = units.filter((u) => u.blok === blok && u.no === no).sort((a, b) => a.kat - b.kat);
    const isaretli = sutun.filter(cokgenVar);
    let dolan = 0, uyumsuz = 0;
    for (let k = 0; k < isaretli.length - 1; k++) {
      const a = isaretli[k], b = isaretli[k + 1];
      const bos = sutun.filter((u) => u.kat > a.kat && u.kat < b.kat && !cokgenVar(u));
      if (!bos.length) continue;
      if (a.poly.length !== b.poly.length) { uyumsuz++; continue; }
      for (const u of bos) {
        const t = (u.kat - a.kat) / (b.kat - a.kat);
        u.poly = a.poly.map((p, i) => [yuvarla(p[0] + (b.poly[i][0] - p[0]) * t), yuvarla(p[1] + (b.poly[i][1] - p[1]) * t)]);
        dolan++;
      }
    }
    return { dolan, uyumsuz };
  }
  function doldurSonucu({ dolan, uyumsuz }, kapsam) {
    if (dolan) degisti(); else st.gecmis.pop();
    if (!dolan && !uyumsuz) return bildir(`${kapsam}: doldurulacak boş kat yok. Önce sütunun alt ve üst katlarını çizin.`, "uyari");
    bildir(`${kapsam}: ${dolan} kat dolduruldu.` + (uyumsuz ? ` ${uyumsuz} aralık atlandı (iki katın köşe sayısı farklı).` : "") + " Sonucu kontrol edin, gerekirse köşeleri düzeltin.", uyumsuz ? "uyari" : "ok");
  }
  $("#sutun-doldur").addEventListener("click", () => {
    const u = byId.get(st.sel);
    if (!u) return;
    geriKaydet();
    doldurSonucu(sutunDoldur(u.blok, u.no), `${blokAd(u.blok)}, ${u.no} numaralı sütun`);
  });
  $("#tumunu-doldur").addEventListener("click", () => {
    geriKaydet();
    const top = { dolan: 0, uyumsuz: 0 };
    const sutunlar = new Set(units.map((u) => u.blok + "|" + u.no));
    for (const s of sutunlar) { const [b, n] = s.split("|"); const r = sutunDoldur(b, Number(n)); top.dolan += r.dolan; top.uyumsuz += r.uyumsuz; }
    doldurSonucu(top, "Tüm bloklar");
  });
  $("#dikdortgen-cevir").addEventListener("click", () => {
    const aday = units.filter((u) => !cokgenVar(u) && u.rect);
    if (!aday.length) return bildir("Çevrilecek dikdörtgen yok.", "uyari");
    geriKaydet();
    for (const u of aday) { const [x, y, w, h] = u.rect; u.poly = [[x, y], [x + w, y], [x + w, y + h], [x, y + h]].map((p) => p.map(yuvarla)); }
    if (st.sel) st.cizim = false;
    degisti();
    bildir(`${aday.length} dikdörtgen çokgene çevrildi.`);
  });

  // ---------- Liste ----------
  const bloklar = [...new Set(units.map((u) => u.blok))];
  $("#blok").innerHTML = `<option value="">Tüm bloklar</option>` + bloklar.map((b) => `<option value="${esc(b)}">${esc(blokAd(b))}</option>`).join("");
  function gorunenler() {
    const ara = $("#ara").value.trim().toUpperCase(), blok = $("#blok").value, bos = $("#sadece-bos").checked;
    return sirali.filter((u) => (!ara || u.id.toUpperCase().includes(ara)) && (!blok || u.blok === blok) && (!bos || !cokgenVar(u) || u.id === st.sel));
  }
  function listeCiz() {
    let son = "";
    const parcalar = [];
    for (const u of gorunenler()) {
      const grup = `${blokAd(u.blok)} · ${u.kat}. kat`;
      if (grup !== son) { parcalar.push(`<div class="liste__grup">${esc(grup)}</div>`); son = grup; }
      const tur = cokgenVar(u) ? "cg" : u.rect ? "eski" : "yok";
      parcalar.push(`<button type="button" role="option" class="liste__oge${u.id === st.sel ? " is-secili" : ""}" aria-selected="${u.id === st.sel}" data-liste="${esc(u.id)}">
        <i class="isaret isaret--${tur}" title="${{ cg: "Çokgen var", eski: "Yalnızca eski dikdörtgen", yok: "Konum yok" }[tur]}"></i>${esc(u.id)}<small>${esc(u.tip)}</small></button>`);
    }
    $("#liste").innerHTML = parcalar.join("") || `<p class="soluk bos">Eşleşen daire yok.</p>`;
    const n = units.filter(cokgenVar).length;
    $("#ilerleme").textContent = `${n} / ${units.length} daire çokgenle işaretli`;
    $("#ilerleme-cubuk").style.width = `${(n / units.length) * 100}%`;
    $(".liste__oge.is-secili")?.scrollIntoView({ block: "nearest" });
  }
  $("#liste").addEventListener("click", (e) => { const b = e.target.closest("[data-liste]"); if (b) sec(b.dataset.liste, { kaydir: true }); });
  for (const id of ["#ara", "#blok", "#sadece-bos"]) $(id).addEventListener("input", listeCiz);

  function seciliCiz() {
    const u = st.sel && byId.get(st.sel);
    $("#yeniden-ciz").disabled = $("#sil").disabled = !(u && cokgenVar(u));
    $("#sutun-doldur").disabled = !u;
    if (!u) {
      $("#secili-ad").textContent = "Daire seçilmedi";
      $("#secili-bilgi").textContent = "Listeden veya görselden bir daire seçin.";
      return;
    }
    $("#secili-ad").textContent = u.id;
    const kunye = `${blokAd(u.blok)} · ${u.kat}. kat · ${u.tip} · ${u.m2} m²`;
    $("#secili-bilgi").innerHTML = esc(kunye) + "<br>" + (st.cizim
      ? `<strong>Çiziliyor:</strong> ${st.taslak.length} nokta. Görselde dairenin köşelerine sırayla tıklayın; bitirmek için Enter'a basın veya ilk noktaya tıklayın.`
      : `Çokgen: ${u.poly.length} köşe. Köşeleri sürükleyerek düzeltin; kenar ortasındaki noktayı sürükleyerek köşe ekleyin, köşeye çift tıklayarak silin.`);
  }
  $("#yeniden-ciz").addEventListener("click", () => {
    const u = byId.get(st.sel);
    if (!u) return;
    geriKaydet(); delete u.poly;
    st.cizim = true; st.taslak = [];
    degisti();
  });
  $("#sil").addEventListener("click", cokgenSil);

  // ---------- Görünüm seçenekleri ----------
  function gorselGuncelle() {
    const gece = $("#gorsel").value === "gece";
    $("#img-gunduz").setAttribute("opacity", gece ? 0 : 1);
    $("#img-gece").setAttribute("opacity", gece ? 1 : $("#ust-uste").checked ? 0.5 : 0);
  }
  $("#gorsel").addEventListener("input", gorselGuncelle);
  $("#ust-uste").addEventListener("input", gorselGuncelle);
  $("#gizle").addEventListener("input", ciz);

  // ---------- Klavye ----------
  addEventListener("keydown", (e) => {
    if (e.target.matches("input, select, textarea")) return;
    if (e.key === " ") { st.bosluk = true; svg.classList.add("is-bosluk"); return e.preventDefault(); }
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "z") { e.preventDefault(); return geriAl(); }
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "s") { e.preventDefault(); return kaydet(); }
    if (e.key === "Enter" && st.cizim) return bitir();
    if (e.key === "Escape") {
      if (st.cizim && st.taslak.length) { st.taslak = []; st.imlec = null; ciz(); seciliCiz(); }
      else sec(null);
      return;
    }
    if (e.key === "Backspace" && st.cizim && st.taslak.length) { e.preventDefault(); st.taslak.pop(); ciz(); seciliCiz(); return; }
    if (e.key === "Delete") return cokgenSil();
    if (e.key === "0") return sigdir();
    const u = st.sel && byId.get(st.sel);
    const ok = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
    if (ok && u && cokgenVar(u) && !st.cizim) {
      e.preventDefault();
      if (!e.repeat) geriKaydet();
      const m = e.shiftKey ? 10 : 1;
      u.poly = u.poly.map((p) => [yuvarla(p[0] + ok[0] * m), yuvarla(p[1] + ok[1] * m)]);
      st.degisti = true; $("#kaydet").disabled = false;
      ciz();
    }
  });
  addEventListener("keyup", (e) => { if (e.key === " ") { st.bosluk = false; svg.classList.remove("is-bosluk"); } });

  // ---------- Kaydet ----------
  async function kaydet() {
    if (!st.degisti) return;
    if (st.cizim && st.taslak.length) return bildir("Önce çizilmekte olan çokgeni bitirin (Enter) veya vazgeçin (Esc).", "uyari");
    $("#kaydet").disabled = true;
    try {
      const r = await fetch("/__araclar/daireler", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ daireler: units }) });
      const metin = await r.text();
      if (!r.ok) { $("#kaydet").disabled = false; return bildir("Kaydedilemedi: " + metin, "hata"); }
      st.degisti = false;
      bildir(`daireler.js kaydedildi. Önceki sürüm yedeklendi: ${JSON.parse(metin).yedek}`);
    } catch {
      $("#kaydet").disabled = false;
      bildir("Geliştirme sunucusuna ulaşılamadı. Araç yalnızca 'node araclar/gelistirme-sunucusu.mjs' ile açıldığında kaydedebilir.", "hata");
    }
  }
  $("#kaydet").addEventListener("click", kaydet);
  $("#geri-al").addEventListener("click", geriAl);
  addEventListener("beforeunload", (e) => { if (st.degisti) { e.preventDefault(); e.returnValue = ""; } });

  let bildirimZaman;
  function bildir(mesaj, tur = "ok") {
    const d = $("#durum");
    d.textContent = mesaj; d.className = "durum durum--" + tur;
    clearTimeout(bildirimZaman);
    bildirimZaman = setTimeout(() => { d.textContent = ""; }, tur === "ok" ? 5000 : 9000);
  }

  // ---------- Başlat ----------
  vbUygula();
  addEventListener("resize", ciz);
  listeCiz(); seciliCiz(); ciz();
  window.__isaretleme = { st, units, sutunDoldur }; // tarayıcı konsolundan inceleme için
})();
