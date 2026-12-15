/* Interaktif daire seçici
   Projeye özel her şey proje/proje.js (window.PROJE) ve proje/daireler.js (window.DAIRELER) dosyalarından gelir.
   Fiyat sitede hiçbir yerde gösterilmez; fiyat talepleri WhatsApp'a yönlendirilir. */
(() => {
  "use strict";

  const P = window.PROJE;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const hasGsap = typeof window.gsap !== "undefined";
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const isTouch = matchMedia("(hover: none)").matches;
  const isMobile = () => matchMedia("(max-width: 760px)").matches;

  const I = window.I18N;
  if (!P || !window.DAIRELER || !I) {
    document.body.insertAdjacentHTML("beforeend", `<p class="load-error">Proje bilgileri yüklenemedi · Project data could not be loaded</p>`);
    return;
  }

  // ---------- Kalıcı tercih (yalnızca tarayıcı kolaylığı) ----------
  const key = (k) => `${P.kod}-${k}`;
  const store = {
    get(k, d) { try { const v = localStorage.getItem(key(k)); return v ? JSON.parse(v) : d; } catch { return d; } },
    set(k, v) { try { localStorage.setItem(key(k), JSON.stringify(v)); } catch { /* yok say */ } },
  };

  // ---------- Dil ----------
  // Öncelik: adresteki ?lang= → ziyaretçinin önceki seçimi → tarayıcı dili → proje varsayılanı
  const LANGS = (P.diller || ["tr"]).filter((l) => I[l] && I.diller[l]);
  const RU_SPEAKING = ["ru", "be", "kk", "ky"]; // tarayıcısı bu dillerde olanlara Rusça açılır
  // Dil sayfaları (araclar/sayfa-hazirla.mjs): / = ilk dil, /en/, /ru/ … Sayfanın dili <html data-sayfa-dili> içinde.
  const SAYFA = document.documentElement.dataset.sayfaDili;
  const KOK_SAYFA = document.documentElement.hasAttribute("data-kok");
  const BOT = /bot|crawl|spider|slurp|yandex|google|bing|facebookexternalhit|whatsapp|telegram|preview/i.test(navigator.userAgent);
  function pickLang() {
    const q = new URLSearchParams(location.search).get("lang");
    if (LANGS.includes(q)) return q;
    // /en/ gibi bir dil sayfası her zaman kendi dilinde açılır; arama motoru botları kök sayfayı da kendi dilinde görür
    if (LANGS.includes(SAYFA) && (!KOK_SAYFA || BOT)) return SAYFA;
    const saved = store.get("lang", null);
    if (LANGS.includes(saved)) return saved;
    for (const n of navigator.languages || [navigator.language || ""]) {
      const b = String(n).slice(0, 2).toLowerCase();
      if (LANGS.includes(b)) return b;
      if (RU_SPEAKING.includes(b) && LANGS.includes("ru")) return "ru";
    }
    return LANGS.includes(P.varsayilanDil) ? P.varsayilanDil : LANGS[0];
  }
  let lang = pickLang();
  // Adres seçili dili gösterir: dil sayfaları varsa /en/, yoksa ?lang=en (paylaşılabilir bağlantı)
  function adresiGuncelle() {
    const url = new URL(location.href);
    if (SAYFA) {
      url.searchParams.delete("lang");
      url.pathname = new URL(lang === LANGS[0] ? "./" : `${lang}/`, document.baseURI).pathname;
    } else url.searchParams.set("lang", lang);
    if (url.href !== location.href) history.replaceState(null, "", url);
  }
  if (SAYFA) adresiGuncelle();
  let plural = new Intl.PluralRules(I.diller[lang].yerel);

  // Arayüz metni: t("count.units", { n: 5 })
  function t(k, v = {}) {
    let s = I[lang][k] ?? I.tr[k] ?? k;
    if (typeof s === "object") s = s[plural.select(v.n ?? 0)] ?? s.other;
    return s.replace(/\{(\w+)\}/g, (_, x) => (v[x] ?? ""));
  }
  // Proje ayarındaki çok dilli değer: { tr, en, ru } veya düz metin
  const L = (v) => (v && typeof v === "object" && !Array.isArray(v) ? v[lang] ?? v.tr : v);
  // Daire verisindeki Türkçe terimler: "Deniz + Doğu" → "Sea + East"
  const term = (s) => String(s).replace(/\p{L}+/gu, (w) => (P.terimler && P.terimler[w] && P.terimler[w][lang]) || w);

  const DURUM = {
    satilik: { cls: "dot--available" },
    opsiyon: { cls: "dot--option" },
    satildi: { cls: "dot--sold" },
  };
  const durumAd = (k) => t("status." + k);
  const SW = P.sahne.genislik, SH = P.sahne.yukseklik;

  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const blokAd = (id) => { const b = P.bloklar.find((x) => x.id === id); return b ? L(b.ad) : id; };
  const tipKisa = (tp) => term((P.tipKisaAd && P.tipKisaAd[tp]) || tp);
  const m2 = (n) => `${n} ${t("m2")}`;

  // ---------- WhatsApp ----------
  // Mesaj ziyaretçinin seçtiği dilde gider; satış ekibi hangi dilde yanıt vereceğini görür.
  const waLink = (msg) => `https://wa.me/${L(P.iletisim.whatsapp)}?text=${encodeURIComponent(msg)}`;
  const waGenel = () => t("wa.general", { ad: P.ad });
  const waDaire = (u) => t("wa.unit", { ad: P.ad, id: u.id, blok: blokAd(u.blok), kat: u.kat, tip: term(u.tip), m2: u.m2 });
  const WA_ICON = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20.5 11.7a8.5 8.5 0 0 1-12.6 7.4L3.5 20.5l1.4-4.3a8.5 8.5 0 1 1 15.6-4.5Z"/><path d="M9 8.2c.1 3.3 3.4 6.6 6.8 6.8l.9-1.7-2-1-1 .9c-1-.5-2.1-1.6-2.6-2.6l.9-1-1-2Z"/></svg>`;

  // ---------- Veri ----------
  const units = window.DAIRELER.daireler;
  const byId = new Map(units.map((u) => [u.id, u]));
  const span = (f) => [Math.min(...units.map(f)), Math.max(...units.map(f))];
  const [KAT_MIN, KAT_MAX] = span((u) => u.kat);
  const [m2a, m2b] = span((u) => u.m2);
  const M2_MIN = Math.floor(m2a / 5) * 5, M2_MAX = Math.ceil(m2b / 5) * 5;

  const freshFilter = () => ({ blok: "*", tip: new Set(), katMin: KAT_MIN, katMax: KAT_MAX, m2Min: M2_MIN, m2Max: M2_MAX, onlyAvailable: true });
  const state = {
    filter: freshFilter(),
    showStatus: false, // cephe temiz başlar; Müsaitlik veya Filtre açılınca renklenir
    time: "day",
    view: "facade",
    active: null,
    favs: new Set(store.get("favs", []).filter((id) => byId.has(id))),
    compare: store.get("cmp", []).filter((id) => byId.has(id)),
  };

  // ---------- Projeyi sayfaya uygula ----------
  function partnersHTML(cls = "") {
    return P.firmalar.map((f) => {
      const img = `<img class="partner ${cls}" src="${esc(f.logo)}" alt="${esc(f.ad)}" title="${esc(f.ad)}">`;
      return f.web ? `<a href="${esc(f.web)}" target="_blank" rel="noopener">${img}</a>` : img;
    }).join(`<span class="partners__sep" aria-hidden="true"></span>`);
  }

  // Bir kez: görseller, ölçüler, logolar, filtre seçenekleri
  function setupProject() {
    const brandHTML = `${esc(P.marka.ana)} <em>${esc(P.marka.vurgu)}</em>`;
    $("#brand-mark").textContent = P.marka.harf;
    $("#brand-text").innerHTML = brandHTML;
    $("#intro-title").innerHTML = brandHTML;

    const scene = $("#scene");
    scene.setAttribute("viewBox", `0 0 ${SW} ${SH}`);
    scene.style.setProperty("--scene-ar", `${SW} / ${SH}`);
    // Gece ve havadan görseli açılışta indirilmez: gece görseli boşta, havadan görsel sekme açılınca yüklenir
    for (const id of ["#img-day", "#img-night"]) { $(id).setAttribute("width", SW); $(id).setAttribute("height", SH); }
    $("#img-day").setAttribute("href", P.sahne.gunduz);
    $("#aerial").style.setProperty("--aerial-ar", (P.havadan.genislik || 2400) / (P.havadan.yukseklik || 1340));
    $("#btn-drone").hidden = !P.havadan.video;
    $("#partners").innerHTML = partnersHTML();
    $("#intro-partners").innerHTML = partnersHTML();
    $("#preview-note").hidden = !P.onizleme;

    // Filtre seçenekleri veriden üretilir
    $("#chips-blok").insertAdjacentHTML("beforeend", P.bloklar.map((b) => `<button class="chip" data-value="${esc(b.id)}">${esc(b.id)}</button>`).join(""));
    const tipler = [...new Set(units.map((u) => u.tip))].sort((a, b) => {
      const o = P.tipSirasi || [];
      return (o.indexOf(a) + 1 || 99) - (o.indexOf(b) + 1 || 99) || a.localeCompare(b, "tr");
    });
    $("#chips-tip").innerHTML = tipler.map((tp) => `<button class="chip" data-value="${esc(tp)}"></button>`).join("");

    // Dil menüsü
    $("#lang").hidden = LANGS.length < 2;
    $("#lang-menu").innerHTML = LANGS.map((l) =>
      `<button role="menuitemradio" class="lang__item" data-lang="${l}" lang="${l}"><span class="lang__code">${I.diller[l].kisa}</span>${I.diller[l].ad}</button>`).join("");
  }
  setupProject();

  // Dil değişince yeniden yazılan her şey
  function renderTexts() {
    document.documentElement.lang = lang;
    document.title = t("meta.title", { ad: P.ad });
    const desc = $('meta[name="description"]');
    if (desc) desc.content = t("meta.description", { ad: P.ad, konum: L(P.konum) });

    $$("[data-i18n]").forEach((el) => { el.textContent = t(el.dataset.i18n); });
    $$("[data-i18n-aria]").forEach((el) => el.setAttribute("aria-label", t(el.dataset.i18nAria)));
    $$("[data-i18n-title]").forEach((el) => { el.title = t(el.dataset.i18nTitle); });
    $$("[data-i18n-ph]").forEach((el) => { el.placeholder = t(el.dataset.i18nPh); });

    $("#brand").setAttribute("aria-label", t("brand.aria", { ad: P.ad }));
    $("#scene").setAttribute("aria-label", t("scene.aria", { ad: P.ad }));
    const kicker = $("#intro-kicker"); // giriş bitince sayfadan kalkar
    if (kicker) kicker.textContent = t("intro.kicker", { konum: L(P.konum), n: units.length });
    $("#img-aerial").alt = L(P.havadan.alt);
    $("#btn-wa").href = $("#wa-fab").href = waLink(waGenel());
    if (P.onizleme) $("#preview-note").textContent = L(P.onizlemeNotu);
    $("#compass-label").textContent = L(P.tur.pusulaEtiketi) || "";
    cevreCiz();

    // Blok etiketleri (cephe üzerinde)
    $("#tower-labels").innerHTML = P.bloklar.map((b) => {
      const ad = L(b.ad), w = Math.max(108, ad.length * 11 + 28);
      return `<g class="tower-label" data-blok="${esc(b.id)}" transform="translate(${b.etiket[0]} ${b.etiket[1]})"><rect x="${-w / 2}" y="-30" width="${w}" height="44" rx="22"/><text y="0">${esc(ad)}</text></g>`;
    }).join("");
    $$("#chips-tip .chip").forEach((c) => { c.textContent = tipKisa(c.dataset.value); });
    RANGES.forEach((r) => { r.out.textContent = r.fmt(state.filter[r.kMin], state.filter[r.kMax]); });

    STOPS.forEach((st) => { const ad = L(st.ad); st.pt.setAttribute("aria-label", `${st.deg}° · ${ad}`); st.pt.title = ad; });

    $("#lang-current").textContent = I.diller[lang].kisa;
    $$("#lang-menu .lang__item").forEach((b) => b.setAttribute("aria-checked", b.dataset.lang === lang));

    // İletişim formu
    $("#kvkk-label").innerHTML = t("form.kvkk", { link: `<button type="button" class="link link--inline" data-kvkk>${esc(t("kvkk.link"))}</button>` });
    $("#f-wa").href = waLink(waGenel());
    showFormErrors(formState.errors);
    renderFormUnits();
    const sendErr = $("#f-send-error");
    if (!sendErr.hidden) sendErr.textContent = t(sendErr.dataset.key);
    if (!$("#kvkk").hidden) $("#kvkk-body").innerHTML = kvkkHTML();

    applyFilter();
    if (state.active) $("#panel-body").innerHTML = unitHTML(byId.get(state.active));
    if (!$("#compare").hidden) renderCompare();
    if (!$("#proje").hidden) projeCiz();
    if (!$("#katlar").hidden) katCiz();
    tourUI();
  }

  function setLang(l) {
    if (!LANGS.includes(l) || l === lang) return;
    lang = l;
    plural = new Intl.PluralRules(I.diller[lang].yerel);
    store.set("lang", l);
    adresiGuncelle();
    renderTexts();
  }

  // Dil menüsü: aç / kapat / seç
  const langBtn = $("#lang-btn"), langMenu = $("#lang-menu");
  const toggleLang = (open) => { langMenu.hidden = !open; langBtn.setAttribute("aria-expanded", open); };
  langBtn.addEventListener("click", (e) => { e.stopPropagation(); toggleLang(langMenu.hidden); });
  langMenu.addEventListener("click", (e) => {
    const b = e.target.closest("[data-lang]");
    if (!b) return;
    toggleLang(false);
    setLang(b.dataset.lang);
    langBtn.focus();
  });
  document.addEventListener("click", (e) => { if (!langMenu.hidden && !e.target.closest("#lang")) toggleLang(false); });
  document.addEventListener("keydown", (e) => { if (e.key === "Escape" && !langMenu.hidden) { e.stopPropagation(); toggleLang(false); langBtn.focus(); } }, true);

  // ---------- Sahne: daire dikdörtgenleri ----------
  function renderUnits() {
    const g = $("#units");
    const ns = "http://www.w3.org/2000/svg";
    const frag = document.createDocumentFragment();
    for (const u of units) {
      let r;
      if (u.poly && u.poly.length >= 3) {
        // İşaretleme aracıyla çizilmiş çokgen (perspektifli renderlar için)
        r = document.createElementNS(ns, "polygon");
        r.setAttribute("points", u.poly.map((p) => p.join(",")).join(" "));
      } else {
        const [x, y, w, h] = u.rect;
        r = document.createElementNS(ns, "rect");
        // 1px iç boşluk: komşu daireler birbirinden ayrılsın
        r.setAttribute("x", x + 1.5); r.setAttribute("y", y + 1.5);
        r.setAttribute("width", w - 3); r.setAttribute("height", h - 3);
        r.setAttribute("rx", 3);
      }
      r.classList.add("u");
      r.dataset.id = u.id;
      r.dataset.durum = u.durum;
      r.setAttribute("tabindex", "-1");
      frag.appendChild(r);
      u.el = r;
    }
    g.appendChild(frag);
    g.classList.toggle("show-status", state.showStatus);

    g.addEventListener("pointermove", onHover);
    g.addEventListener("pointerleave", hideTip);
    g.addEventListener("click", (e) => {
      const id = e.target.dataset && e.target.dataset.id;
      if (id) openUnit(id);
    });
  }

  const tip = $("#tooltip");
  function onHover(e) {
    if (isTouch) return;
    const id = e.target.dataset && e.target.dataset.id;
    if (!id) return hideTip();
    const u = byId.get(id);
    tip.innerHTML =
      `<strong>${esc(u.id)}</strong>` +
      `<div>${esc(term(u.tip))} · ${m2(u.m2)} · ${t("floorN", { n: u.kat })}</div>` +
      `<div class="muted"><i class="dot ${DURUM[u.durum].cls}"></i> ${durumAd(u.durum)}</div>`;
    tip.hidden = false;
    tip.style.left = e.clientX + "px";
    tip.style.top = e.clientY + "px";
  }
  function hideTip() { tip.hidden = true; }

  // ---------- Filtre ----------
  function matches(u) {
    const f = state.filter;
    if (f.blok !== "*" && u.blok !== f.blok) return false;
    if (f.tip.size && !f.tip.has(u.tip)) return false;
    if (u.kat < f.katMin || u.kat > f.katMax) return false;
    if (u.m2 < f.m2Min || u.m2 > f.m2Max) return false;
    if (f.onlyAvailable && u.durum === "satildi") return false;
    return true;
  }

  const rowHTML = (u) =>
    `<li><button data-id="${esc(u.id)}"><i class="dot ${DURUM[u.durum].cls}"></i>` +
    `<span><span class="r-id">${esc(u.id)}</span> <span class="r-meta">· ${esc(term(u.tip))} · ${t("floorN", { n: u.kat })}</span></span>` +
    `<span class="r-area">${m2(u.m2)}</span></button></li>`;
  const byOrder = (a, b) => a.blok.localeCompare(b.blok, "tr") || a.kat - b.kat || a.no - b.no;

  function applyFilter() {
    const hits = [];
    for (const u of units) {
      const ok = matches(u);
      u.el.classList.toggle("is-dim", !ok);
      if (ok) hits.push(u);
    }
    $("#match-count").textContent = hits.length;
    $("#result-text").textContent = t("count.units", { n: hits.length });
    const sorted = hits.slice().sort(byOrder).slice(0, 60);
    $("#result-list").innerHTML = sorted.length
      ? sorted.map(rowHTML).join("") +
        (hits.length > 60 ? `<li class="r-meta" style="padding:8px">${t("count.more", { n: hits.length - 60 })}</li>` : "")
      : `<li class="empty">${t("noMatch")}</li>`;
  }

  $$(".chips").forEach((group) => {
    group.addEventListener("click", (e) => {
      const chip = e.target.closest(".chip");
      if (!chip) return;
      const k = group.dataset.filter;
      if (group.hasAttribute("data-multi")) {
        chip.classList.toggle("is-active");
        const set = state.filter[k];
        set.has(chip.dataset.value) ? set.delete(chip.dataset.value) : set.add(chip.dataset.value);
      } else {
        $$(".chip", group).forEach((c) => c.classList.toggle("is-active", c === chip));
        state.filter[k] = chip.dataset.value;
      }
      applyFilter();
    });
  });

  // Çift uçlu aralık kaydırıcıları (kat, m²)
  const RANGES = [
    { min: $("#kat-min"), max: $("#kat-max"), out: $("#out-kat"), lo: KAT_MIN, hi: KAT_MAX, kMin: "katMin", kMax: "katMax",
      fmt: (a, b) => (a === b ? t("floorN", { n: a }) : `${a} – ${b}`) },
    { min: $("#m2-min"), max: $("#m2-max"), out: $("#out-m2"), lo: M2_MIN, hi: M2_MAX, kMin: "m2Min", kMax: "m2Max",
      fmt: (a, b) => (a === b ? m2(a) : `${a} – ${m2(b)}`) },
  ];
  function resetRange(r) {
    for (const el of [r.min, r.max]) { el.min = r.lo; el.max = r.hi; }
    r.min.value = r.lo; r.max.value = r.hi;
    r.out.textContent = r.fmt(r.lo, r.hi);
  }
  RANGES.forEach((r) => {
    resetRange(r);
    const on = (e) => {
      let a = +r.min.value, b = +r.max.value;
      if (a > b) { if (e.target === r.min) b = a; else a = b; r.min.value = a; r.max.value = b; }
      state.filter[r.kMin] = a; state.filter[r.kMax] = b;
      r.out.textContent = r.fmt(a, b);
      applyFilter();
    };
    r.min.addEventListener("input", on);
    r.max.addEventListener("input", on);
  });

  $("#only-available").addEventListener("change", (e) => { state.filter.onlyAvailable = e.target.checked; applyFilter(); });
  $("#btn-reset").addEventListener("click", () => {
    state.filter = freshFilter();
    $$(".chips .chip").forEach((c) => c.classList.toggle("is-active", c.dataset.value === "*"));
    RANGES.forEach(resetRange);
    $("#only-available").checked = true;
    applyFilter();
  });
  $("#result-list").addEventListener("click", (e) => {
    const b = e.target.closest("button[data-id]");
    if (!b) return;
    if (isMobile()) closeLayer("filters");
    openUnit(b.dataset.id, { scroll: true });
  });
  $("#result-list").addEventListener("pointerover", (e) => {
    const b = e.target.closest("button[data-id]");
    $$(".units .u.is-hover").forEach((r) => r.classList.remove("is-hover"));
    if (b) byId.get(b.dataset.id).el.classList.add("is-hover");
  });
  $("#result-list").addEventListener("pointerleave", () => $$(".units .u.is-hover").forEach((r) => r.classList.remove("is-hover")));

  // ---------- Katmanlar (çekmece / panel / modal) ----------
  function openLayer(id) {
    const el = $("#" + id);
    if (!el.hidden) return;
    el.hidden = false;
    if (id === "filters") $("#btn-filter").setAttribute("aria-expanded", "true");
    if (!hasGsap || reduced) return;
    if (id === "filters" || id === "panel") {
      const from = isMobile() ? { y: 60, opacity: 0 } : { x: id === "panel" ? 40 : -40, opacity: 0 };
      gsap.fromTo(el, from, { x: 0, y: 0, opacity: 1, duration: 0.55, ease: "expo.out" });
    } else {
      gsap.fromTo(el, { opacity: 0 }, { opacity: 1, duration: 0.3 });
      gsap.fromTo(el.firstElementChild, { y: 24, scale: 0.98 }, { y: 0, scale: 1, duration: 0.5, ease: "expo.out" });
    }
  }
  function closeLayer(id) {
    const el = $("#" + id);
    if (el.hidden) return;
    const done = () => { el.hidden = true; el.style.opacity = ""; el.style.transform = ""; };
    if (id === "filters") $("#btn-filter").setAttribute("aria-expanded", "false");
    if (id === "panel") setActive(null);
    if (id === "video-box") $("#drone-video").pause();
    if (!hasGsap || reduced) return done();
    const to = isMobile() ? { y: 40 } : { x: id === "panel" ? 30 : id === "filters" ? -30 : 0 };
    gsap.to(el, { ...to, opacity: 0, duration: 0.25, ease: "power2.in", onComplete: done });
  }
  $$("[data-close]").forEach((b) => b.addEventListener("click", () => closeLayer(b.dataset.close)));
  $$(".modal, .lightbox").forEach((m) => m.addEventListener("click", (e) => { if (e.target === m) closeLayer(m.id); }));
  document.addEventListener("keydown", (e) => {
    if (e.key !== "Escape") return;
    for (const id of ["kvkk", "lightbox", "video-box", "contact", "compare", "proje", "katlar", "panel", "filters"]) if (!$("#" + id).hidden) return closeLayer(id);
  });

  $("#btn-filter").addEventListener("click", () => {
    if (state.view !== "facade") setView("facade");
    if ($("#filters").hidden) { if (isMobile()) closeLayer("panel"); setStatus(true); openLayer("filters"); } else closeLayer("filters");
  });

  // ---------- Daire paneli ----------
  function setActive(id) {
    if (state.active) byId.get(state.active).el.classList.remove("is-active");
    state.active = id;
    if (id) byId.get(id).el.classList.add("is-active");
  }

  function openUnit(id, opts = {}) {
    const u = byId.get(id);
    if (!u) return;
    if (state.view !== "facade") setView("facade");
    if (!isFront()) goFront();
    setActive(id);
    hideTip();
    $("#panel-body").innerHTML = unitHTML(u);
    $("#panel-body").scrollTop = 0;
    if (isMobile()) closeLayer("filters");
    openLayer("panel");
    if (opts.scroll) scrollToUnit(u);
    if (hasGsap && !reduced) gsap.from($$("#panel-body > *"), { y: 14, opacity: 0, duration: 0.5, stagger: 0.04, ease: "expo.out" });
  }

  // İç mekân gezgini: büyük görsel, oklarla oda oda ilerleme, küçük resimlerle atlama
  function viewerHTML(n) {
    const list = P.icMekan, g = list[n], ad = L(g.ad), src = esc(g.src);
    return `<div class="viewer" data-n="${n}">
      <button class="viewer__main" data-img="${src}.webp" data-alt="${esc(t("img.alt", { ad }))}" aria-label="${esc(t("img.enlarge", { ad }))}"><img src="${src}-m.webp" alt="${esc(t("img.alt", { ad }))}"><span class="viewer__cap">${esc(ad)} <i>${n + 1}/${list.length}</i></span></button>
      <button class="viewer__nav viewer__nav--prev" data-vstep="-1" aria-label="${esc(L(list[(n + list.length - 1) % list.length].ad))}">‹</button>
      <button class="viewer__nav viewer__nav--next" data-vstep="1" aria-label="${esc(L(list[(n + 1) % list.length].ad))}">›</button>
      <div class="viewer__thumbs">${list.map((x, k) => `<button class="${k === n ? "is-on" : ""}" data-vgo="${k}" aria-label="${esc(L(x.ad))}"><img src="${esc(x.src)}-t.webp" alt=""></button>`).join("")}</div>
    </div>`;
  }

  function unitHTML(u) {
    const d = DURUM[u.durum];
    const fav = state.favs.has(u.id);
    const cmp = state.compare.includes(u.id);
    const sold = u.durum === "satildi";
    return `
      <div class="u-print-head">${esc(P.ad)} · ${P.firmalar.map((f) => esc(f.ad)).join(" & ")}</div>
      <div class="u-kicker">${esc(blokAd(u.blok))} · ${t("floorN", { n: u.kat })} <span class="u-status"><i class="dot ${d.cls}"></i>${durumAd(u.durum)}</span></div>
      <h2 class="u-title">${t("unit")} <em>${esc(u.id)}</em></h2>
      <dl class="u-specs">
        <div><dt>${t("spec.type")}</dt><dd>${esc(term(u.tip))}</dd></div>
        <div><dt>${t("spec.area")}</dt><dd>${m2(u.m2)}</dd></div>
        <div><dt>${t("spec.facing")}</dt><dd>${esc(term(u.cephe))}</dd></div>
      </dl>
      ${sold
        ? `<div class="u-cta u-cta--sold">
             <p><strong>${t("sold.title")}</strong> ${t("sold.text")}</p>
             <button class="btn btn--primary btn--block" data-act="similar">${t("sold.btn")}</button>
           </div>`
        : `<div class="u-cta">
             <p><strong>${t("cta.title")}</strong> ${t("cta.text")}</p>
             <a class="btn btn--primary btn--block btn--wa" href="${waLink(waDaire(u))}" target="_blank" rel="noopener">${WA_ICON}${t("cta.btn")}</a>
             <button class="link u-cta__form" data-act="form">${t("form.fromUnit")}</button>
           </div>`}
      <div class="u-section"><h3>${t("sec.plan")}</h3><div class="plan">${planSVG(u, t, term)}</div></div>
      ${manzaraHTML(u)}
      <div class="u-section"><h3>${t("sec.interior")}</h3>${viewerHTML(0)}</div>
      <div class="u-actions">
        <button class="btn ${fav ? "is-on" : ""}" data-act="fav" aria-pressed="${fav}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20.5s-7.5-4.6-7.5-10.1A4.4 4.4 0 0 1 12 7.6a4.4 4.4 0 0 1 7.5 2.8c0 5.5-7.5 10.1-7.5 10.1Z"/></svg>${fav ? t("act.favOn") : t("act.fav")}</button>
        <button class="btn ${cmp ? "is-on" : ""}" data-act="cmp" aria-pressed="${cmp}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 4v16M16 4v16M3 8h10M11 16h10"/></svg>${cmp ? t("act.cmpOn") : t("act.cmp")}</button>
        <button class="btn btn--block btn--quiet" data-act="print">${t("act.print")}</button>
      </div>
      <p class="u-note">${t("unit.note")}</p>
      <div class="u-partners"><span class="credits__label">${t("partners")}</span><span class="partners">${partnersHTML("partner--sm")}</span></div>`;
  }

  // Kat manzarası: dairenin baktığı her yön için, katını geçmeyen en yüksek çekim (yoksa en alçak olanı)
  function manzaraSec(u) {
    const liste = P.manzara || [];
    const yonler = String(u.cephe).split(/\s*\+\s*/).filter(Boolean);
    return yonler.map((yon) => {
      const aday = liste.filter((m) => m.yon === yon).sort((a, b) => a.kat - b.kat);
      if (!aday.length) return null;
      return [...aday].reverse().find((m) => m.kat <= u.kat) || aday[0];
    }).filter(Boolean);
  }
  function manzaraHTML(u) {
    const secilen = manzaraSec(u);
    if (!secilen.length) return "";
    return `<div class="u-section"><h3>${t("sec.view")}</h3>
      <div class="views">${secilen.map((m) => {
        const yon = term(m.yon), src = esc(m.src), alt = esc(t("vw.alt", { yon, n: m.kat }));
        return `<button data-img="${src}.webp" data-alt="${alt}" aria-label="${alt}"><img src="${src}-t.webp" srcset="${src}-t.webp 480w, ${src}-m.webp 1200w" sizes="(max-width:760px) 50vw, 220px" alt="${alt}" loading="lazy"><span>${esc(t("vw.cap", { yon, n: m.kat }))}</span></button>`;
      }).join("")}</div>
      <p class="views__note">${t("vw.note")}</p>
    </div>`;
  }

  $("#panel-body").addEventListener("click", (e) => {
    const vgo = e.target.closest("[data-vgo], [data-vstep]");
    if (vgo) {
      const v = vgo.closest(".viewer"), len = P.icMekan.length, cur = +v.dataset.n;
      const n = vgo.dataset.vgo !== undefined ? +vgo.dataset.vgo : (cur + +vgo.dataset.vstep + len) % len;
      v.outerHTML = viewerHTML(n);
      return;
    }
    const img = e.target.closest("[data-img]");
    if (img) {
      $("#lightbox-img").src = img.dataset.img; $("#lightbox-img").alt = img.dataset.alt;
      $("#lightbox").setAttribute("aria-label", img.dataset.alt);
      return openLayer("lightbox");
    }
    const act = e.target.closest("[data-act]");
    if (!act || !state.active) return;
    const id = state.active, u = byId.get(id);
    if (act.dataset.act === "fav") { state.favs.has(id) ? state.favs.delete(id) : state.favs.add(id); store.set("favs", [...state.favs]); }
    if (act.dataset.act === "cmp") {
      const i = state.compare.indexOf(id);
      if (i >= 0) state.compare.splice(i, 1);
      else { state.compare.push(id); if (state.compare.length > 3) state.compare.shift(); }
      store.set("cmp", state.compare);
    }
    if (act.dataset.act === "print") return window.print();
    if (act.dataset.act === "form") return openContact([id], "daire");
    if (act.dataset.act === "similar") {
      $("#btn-reset").click();
      const chip = $(`#chips-tip .chip[data-value="${CSS.escape(u.tip)}"]`);
      if (chip) chip.click();
      closeLayer("panel");
      return openLayer("filters");
    }
    $("#panel-body").innerHTML = unitHTML(u);
    updateBadges();
  });

  function updateBadges() {
    const f = $("#fav-count"), c = $("#cmp-count");
    f.textContent = state.favs.size; f.dataset.n = state.favs.size;
    c.textContent = state.compare.length; c.dataset.n = state.compare.length;
  }

  // Favoriler: filtre listesini favorilerle doldurur
  $("#btn-favs").addEventListener("click", () => {
    const favs = [...state.favs].map((id) => byId.get(id)).filter(Boolean).sort(byOrder);
    if (state.view !== "facade") setView("facade");
    openLayer("filters");
    $("#result-text").textContent = favs.length ? t("count.favs", { n: favs.length }) : t("noFavs");
    $("#result-list").innerHTML = favs.length
      ? favs.map(rowHTML).join("")
      : `<li class="empty">${t("favHelp")}</li>`;
  });

  // ---------- Proje tanıtımı ve kat planı ----------
  const IKON = {
    deniz: "M3 15c2.2 0 2.2-1.6 4.5-1.6S9.700 15 12 15s2.300-1.600 4.500-1.600S18.800 15 21 15M3 19c2.200 0 2.200-1.600 4.500-1.600S9.700 19 12 19s2.300-1.600 4.500-1.600S18.800 19 21 19M12 4v6M8.500 7.500 12 10l3.500-2.500",
    plaj: "M4 19h16M12 19V9M5 11a7 7 0 0 1 14 0Z",
    akilli: "M4 11l8-6 8 6v8H4ZM9 19v-5h6v5M8 9.500c2.500-2 5.500-2 8 0",
    peyzaj: "M12 21v-7M12 14c-4 0-6-2.500-6-6 4 0 6 2 6 6Zm0 0c4 0 6-2.500 6-6-4 0-6 2-6 6ZM5 21h14",
    havuz: "M4 17c1.500 0 1.500-1 3-1s1.500 1 3 1 1.500-1 3-1 1.500 1 3 1 1.500-1 4-1M8 14V6a2 2 0 0 1 4 0M14 14V6a2 2 0 0 1 4 0M8 9h6",
    spa: "M12 20c-4-1.500-6-4.500-6-8 3 0 5 1.500 6 4 1-2.500 3-4 6-4 0 3.500-2 6.500-6 8ZM12 12c-1.500-2-1.500-5 0-8 1.500 3 1.500 6 0 8Z",
    spor: "M3 10v4M6 8v8M18 8v8M21 10v4M6 12h12",
    cocuk: "M12 4a2.500 2.500 0 1 1 0 5 2.500 2.500 0 0 1 0-5ZM6 20l2-7h8l2 7M9 13l-3-3M15 13l3-3",
    bahce: "M5 20c0-9 6-14 14-14 0 8-5 14-14 14ZM5 20c2-4 5-7 9-9",
    kafe: "M5 9h11v5a4 4 0 0 1-4 4H9a4 4 0 0 1-4-4ZM16 10h2a2 2 0 0 1 0 4h-2M8 4v2M12 4v2",
    guvenlik: "M12 3l7 3v6c0 4.500-3 7.500-7 9-4-1.500-7-4.500-7-9V6ZM9 12l2 2 4-4",
    otopark: "M5 4h14v16H5ZM10 16V8h3a2.500 2.500 0 0 1 0 5h-3",
    resepsiyon: "M4 17h16M6 17a6 6 0 0 1 12 0M12 8V6M10 6h4",
  };
  const ikon = (k) => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${IKON[k] || IKON.peyzaj}"/></svg>`;

  function projeCiz() {
    const kat = KAT_MAX, bos = units.filter((u) => u.durum === "satilik").length;
    const stat = (n, l) => `<div class="pj-stat"><b>${n}</b><span>${esc(t(l))}</span></div>`;
    const tipler = [...new Set(units.map((u) => u.tip))].sort();
    const satir = tipler.map((tp) => {
      const g = units.filter((u) => u.tip === tp), [lo, hi] = [Math.min(...g.map((u) => u.m2)), Math.max(...g.map((u) => u.m2))];
      return `<tr><th>${esc(tipKisa(tp))}</th><td>${g.length}</td><td>${lo === hi ? m2(lo) : `${lo}–${hi} ${t("m2")}`}</td><td>${g.filter((u) => u.durum === "satilik").length}</td></tr>`;
    }).join("");
    $("#proje-body").innerHTML = `
      <div class="pj-hero"><h3>${esc(L(P.tanitim.baslik))}</h3><p>${esc(L(P.tanitim.metin))}</p></div>
      <div class="pj-stats">${stat(units.length, "proje.stat.units")}${stat(P.bloklar.length, "proje.stat.blocks")}${stat(kat, "proje.stat.floors")}${stat(`${m2a}–${m2b}`, "proje.stat.area")}${stat(bos, "proje.stat.avail")}</div>
      <h4 class="pj-h">${esc(t("proje.features"))}</h4>
      <div class="pj-grid">${(P.ozellikler || []).map((f) => `<div class="pj-card">${ikon(f.ikon)}<b>${esc(L(f.ad))}</b><span>${esc(L(f.aciklama))}</span></div>`).join("")}</div>
      <h4 class="pj-h">${esc(t("proje.amenities"))}</h4>
      <div class="pj-grid pj-grid--sm">${(P.ortakAlanlar || []).map((f) => `<div class="pj-card pj-card--sm">${ikon(f.ikon)}<b>${esc(L(f.ad))}</b></div>`).join("")}</div>
      <h4 class="pj-h">${esc(t("proje.types"))}</h4>
      <table class="cmp pj-types"><thead><tr><th>${esc(t("proje.col.type"))}</th><th>${esc(t("proje.col.count"))}</th><th>${esc(t("proje.col.area"))}</th><th>${esc(t("proje.col.avail"))}</th></tr></thead><tbody>${satir}</tbody></table>
      <div class="pj-cta"><span>${esc(t("proje.cta"))}</span><a class="btn btn--primary btn--wa" href="${waLink(waGenel())}" target="_blank" rel="noopener">${WA_ICON}${esc(t("cta.btn"))}</a><button class="btn" data-pj="katlar">${esc(t("nav.katlar"))}</button></div>`;
  }

  const kt = { blok: P.bloklar[0].id, kat: Math.min(KAT_MAX, 5), sel: null, sadeceBos: false };
  const katDaireleri = () => units.filter((u) => u.blok === kt.blok && u.kat === kt.kat).sort((x, y) => x.no - y.no);
  function onizlemeHTML(u) {
    if (!u) return "";
    const d = DURUM[u.durum], sold = u.durum === "satildi", g = P.icMekan[0], src = esc(g.src);
    return `<img class="kt-pv__img" src="${src}-m.webp" alt="" loading="lazy">
      <div class="kt-pv__body">
        <div class="u-kicker">${esc(blokAd(u.blok))} · ${t("floorN", { n: u.kat })} <span class="u-status"><i class="dot ${d.cls}"></i>${durumAd(u.durum)}</span></div>
        <h3 class="kt-pv__title">${t("unit")} <em>${esc(u.id)}</em></h3>
        <dl class="u-specs"><div><dt>${t("spec.type")}</dt><dd>${esc(term(u.tip))}</dd></div><div><dt>${t("spec.area")}</dt><dd>${m2(u.m2)}</dd></div><div><dt>${t("spec.facing")}</dt><dd>${esc(term(u.cephe))}</dd></div></dl>
        <button class="btn btn--primary btn--block" data-unit="${esc(u.id)}">${esc(t("katlar.open"))}</button>
        ${sold ? "" : `<a class="btn btn--block btn--wa" href="${waLink(waDaire(u))}" target="_blank" rel="noopener">${WA_ICON}${esc(t("cta.btn"))}</a>`}
      </div>`;
  }
  function katCiz() {
    let liste = katDaireleri();
    if (kt.sadeceBos) liste = liste.filter((u) => u.durum === "satilik");
    if (!kt.sel || !liste.some((u) => u.id === kt.sel)) kt.sel = (liste.find((u) => u.durum === "satilik") || liste[0] || {}).id || null;
    const tum = katDaireleri(), bos = tum.filter((u) => u.durum === "satilik").length;
    const katlar = [];
    for (let k = KAT_MAX; k >= KAT_MIN; k--) {
      const g = units.filter((u) => u.blok === kt.blok && u.kat === k);
      if (!g.length) continue;
      const b = g.filter((u) => u.durum === "satilik").length;
      katlar.push(`<button class="kt-floor ${k === kt.kat ? "is-on" : ""}" data-kat="${k}" aria-pressed="${k === kt.kat}" aria-label="${esc(t("katlar.floor", { n: k }))}"><span>${k}</span><small>${b}</small><i style="--p:${g.length ? Math.round((b / g.length) * 100) : 0}%"></i></button>`);
    }
    const hucre = (u) => `<button class="kt-unit kt-unit--${u.durum} ${u.id === kt.sel ? "is-sel" : ""}" data-unit-pick="${esc(u.id)}" aria-label="${esc(t("unit"))} ${esc(u.id)}, ${esc(term(u.tip))}, ${m2(u.m2)}, ${esc(durumAd(u.durum))}"><i class="dot ${DURUM[u.durum].cls}"></i><b>${u.no}</b><span>${esc(tipKisa(u.tip))}</span><small>${m2(u.m2)}</small></button>`;
    const yarim = Math.ceil(liste.length / 2);
    $("#katlar-body").innerHTML = `
      <div class="kt-top">
        <div class="chips" role="group" aria-label="${esc(t("katlar.title"))}">${P.bloklar.map((b) => `<button class="chip ${b.id === kt.blok ? "is-active" : ""}" data-blok="${esc(b.id)}" aria-pressed="${b.id === kt.blok}">${esc(L(b.ad))}</button>`).join("")}</div>
        <label class="kt-only"><input type="checkbox" data-only ${kt.sadeceBos ? "checked" : ""}> ${esc(t("katlar.only"))}</label>
        <div class="kt-step"><button class="icon-btn" data-step="-1" aria-label="${esc(t("katlar.down"))}">▼</button><b>${esc(t("katlar.floor", { n: kt.kat }))}</b><button class="icon-btn" data-step="1" aria-label="${esc(t("katlar.up"))}">▲</button></div>
      </div>
      <div class="kt-wrap">
        <div class="kt-stack" role="group" aria-label="${esc(t("katlar.stack"))}">${katlar.join("")}</div>
        <div class="kt-plan">
          <p class="kt-count">${esc(t("katlar.count", { n: tum.length, a: bos }))}</p>
          <div class="kt-map">
            <div class="kt-row">${liste.slice(0, yarim).map(hucre).join("")}</div>
            <div class="kt-corridor"><span>${esc(t("katlar.corridor"))}</span></div>
            <div class="kt-row">${liste.slice(yarim).map(hucre).join("")}</div>
          </div>
          <div class="kt-legend"><span><i class="dot dot--available"></i>${esc(durumAd("satilik"))}</span><span><i class="dot dot--option"></i>${esc(durumAd("opsiyon"))}</span><span><i class="dot dot--sold"></i>${esc(durumAd("satildi"))}</span></div>
        </div>
        <aside class="kt-pv" id="kt-pv">${onizlemeHTML(byId.get(kt.sel))}</aside>
      </div>`;
  }
  function katOnizle(id) {
    kt.sel = id;
    $$("#katlar-body .kt-unit").forEach((b) => b.classList.toggle("is-sel", b.dataset.unitPick === id));
    $("#kt-pv").innerHTML = onizlemeHTML(byId.get(id));
  }
  $$(".seg__btn--open").forEach((b) => b.addEventListener("click", () => {
    if (b.dataset.open === "proje") projeCiz(); else katCiz();
    openLayer(b.dataset.open);
  }));
  $("#proje-body").addEventListener("click", (e) => {
    const b = e.target.closest("[data-pj]");
    if (b) { closeLayer("proje"); katCiz(); openLayer("katlar"); }
  });
  function katDegis(k) {
    kt.kat = Math.min(KAT_MAX, Math.max(KAT_MIN, k));
    if (!units.some((u) => u.blok === kt.blok && u.kat === kt.kat)) {
      const ks = units.filter((u) => u.blok === kt.blok).map((u) => u.kat);
      kt.kat = ks.reduce((p, c) => (Math.abs(c - kt.kat) < Math.abs(p - kt.kat) ? c : p), ks[0]);
    }
    kt.sel = null; katCiz();
  }
  $("#katlar-body").addEventListener("click", (e) => {
    const k = e.target.closest("[data-kat]"), bl = e.target.closest("[data-blok]"), st = e.target.closest("[data-step]"), un = e.target.closest("[data-unit]"), pk = e.target.closest("[data-unit-pick]");
    if (un) { closeLayer("katlar"); return openUnit(un.dataset.unit, { scroll: true }); }
    if (pk) return katOnizle(pk.dataset.unitPick);
    if (k) katDegis(+k.dataset.kat);
    else if (bl) { kt.blok = bl.dataset.blok; katDegis(kt.kat); }
    else if (st) katDegis(kt.kat + +st.dataset.step);
  });
  $("#katlar-body").addEventListener("change", (e) => { if (e.target.matches("[data-only]")) { kt.sadeceBos = e.target.checked; katCiz(); } });
  $("#katlar-body").addEventListener("mouseover", (e) => { const pk = e.target.closest("[data-unit-pick]"); if (pk && pk.dataset.unitPick !== kt.sel) katOnizle(pk.dataset.unitPick); });
  document.addEventListener("keydown", (e) => {
    if ($("#katlar").hidden || e.target.closest?.("input, textarea, select")) return;
    if (e.key === "ArrowUp") { e.preventDefault(); katDegis(kt.kat + 1); }
    if (e.key === "ArrowDown") { e.preventDefault(); katDegis(kt.kat - 1); }
  });

  // ---------- Karşılaştırma ----------
  $("#btn-compare").addEventListener("click", () => { renderCompare(); openLayer("compare"); });
  function renderCompare() {
    const us = state.compare.map((id) => byId.get(id)).filter(Boolean);
    if (!us.length) { $("#compare-body").innerHTML = `<p class="empty">${t("cmp.empty")}</p>`; return; }
    const maxM = Math.max(...us.map((u) => u.m2)), maxK = Math.max(...us.map((u) => u.kat));
    const many = us.length > 1;
    const row = (label, fn) => `<tr><th>${label}</th>${us.map((u) => fn(u)).join("")}</tr>`;
    $("#compare-body").innerHTML = `<table class="cmp">
      <tr><th></th>${us.map((u) => `<td><strong>${esc(u.id)}</strong><br><button class="rm link" data-rm="${esc(u.id)}">${t("cmp.remove")}</button></td>`).join("")}</tr>
      ${row(t("cmp.status"), (u) => `<td><i class="dot ${DURUM[u.durum].cls}"></i> ${durumAd(u.durum)}</td>`)}
      ${row(t("cmp.blok"), (u) => `<td>${esc(blokAd(u.blok))}</td>`)}
      ${row(t("spec.type"), (u) => `<td>${esc(term(u.tip))}</td>`)}
      ${row(t("spec.area"), (u) => `<td class="${u.m2 === maxM && many ? "best" : ""}">${m2(u.m2)}</td>`)}
      ${row(t("cmp.floor"), (u) => `<td class="${u.kat === maxK && many ? "best" : ""}">${u.kat}</td>`)}
      ${row(t("spec.facing"), (u) => `<td>${esc(term(u.cephe))}</td>`)}
      ${row("", (u) => `<td><button class="link" data-open="${esc(u.id)}">${t("cmp.open")}</button></td>`)}
    </table>
    <div class="cmp__actions">
      <a class="btn btn--primary btn--wa" href="${waLink(t("wa.multi", { ad: P.ad, ids: us.map((u) => u.id).join(", ") }))}" target="_blank" rel="noopener">${WA_ICON}${t("cmp.wa")}</a>
      <button class="btn" data-cmp-form>${t("form.cmpBtn")}</button>
    </div>`;
  }
  $("#compare-body").addEventListener("click", (e) => {
    if (e.target.closest("[data-cmp-form]")) return openContact(state.compare.slice(), "karsilastirma");
    const rm = e.target.closest("[data-rm]"), op = e.target.closest("[data-open]");
    if (rm) { state.compare = state.compare.filter((x) => x !== rm.dataset.rm); store.set("cmp", state.compare); updateBadges(); renderCompare(); }
    if (op) { closeLayer("compare"); openUnit(op.dataset.open, { scroll: true }); }
  });

  // ---------- İletişim formu ----------
  // Doğrulama sunucuda da aynen yapılır (functions/api/iletisim.js); buradaki yalnızca ziyaretçiye anında geri bildirim içindir.
  const F = P.form || {};
  const cform = $("#contact-form");
  const formState = { units: [], source: "genel", openedAt: 0, errors: [] };
  const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
  const phoneDigits = (s) => String(s).replace(/\D/g, "").length;

  function openContact(ids = [], source = "genel") {
    formState.units = ids.filter((id) => byId.has(id)).slice(0, 3);
    formState.source = source;
    formState.openedAt = performance.now();
    $("#contact-ok").hidden = true;
    cform.hidden = false;
    $("#f-send-error").hidden = true;
    renderFormUnits();
    if (!$("#compare").hidden) closeLayer("compare");
    if (isMobile()) closeLayer("panel");
    openLayer("contact");
    setTimeout(() => $("#f-name").focus({ preventScroll: true }), 60);
  }

  function renderFormUnits() {
    const wrap = $("#f-units-wrap");
    wrap.hidden = !formState.units.length;
    $("#f-units").innerHTML = formState.units.map((id) => {
      const u = byId.get(id);
      return `<span class="chip chip--unit">${esc(id)} <small>${esc(term(u.tip))} · ${m2(u.m2)}</small>` +
        `<button type="button" data-rm-unit="${esc(id)}" aria-label="${esc(t("form.removeUnit", { id }))}">×</button></span>`;
    }).join("");
  }
  $("#f-units").addEventListener("click", (e) => {
    const b = e.target.closest("[data-rm-unit]");
    if (!b) return;
    formState.units = formState.units.filter((x) => x !== b.dataset.rmUnit);
    renderFormUnits();
  });

  function collectForm() {
    const fd = new FormData(cform);
    return {
      ad: String(fd.get("ad") || "").trim(),
      telefon: String(fd.get("telefon") || "").trim(),
      eposta: String(fd.get("eposta") || "").trim(),
      tercih: String(fd.get("tercih") || "whatsapp"),
      mesaj: String(fd.get("mesaj") || "").trim(),
      kvkk: fd.get("kvkk") === "on",
      pazarlama: fd.get("pazarlama") === "on",
      website: String(fd.get("website") || ""), // spam tuzağı
    };
  }
  function validateForm(d) {
    const e = [];
    if (d.ad.length < 2) e.push(["ad", "err.name"]);
    if (phoneDigits(d.telefon) < 7 || phoneDigits(d.telefon) > 15) e.push(["telefon", "err.phone"]);
    if (d.eposta && !EMAIL_RE.test(d.eposta)) e.push(["eposta", "err.email"]);
    else if (!d.eposta && d.tercih === "eposta") e.push(["eposta", "err.emailNeeded"]);
    if (!d.kvkk) e.push(["kvkk", "err.kvkk"]);
    return e;
  }
  function showFormErrors(errs) {
    formState.errors = errs;
    $$(".ff[data-field]", cform).forEach((ff) => {
      const hit = errs.find(([f]) => f === ff.dataset.field);
      ff.classList.toggle("is-invalid", !!hit);
      const input = $("input, textarea", ff);
      if (input) input.setAttribute("aria-invalid", hit ? "true" : "false");
      $(".ff__err", ff).textContent = hit ? t(hit[1]) : "";
    });
  }
  // Hatalı alan düzeltilince hatası hemen kalksın
  cform.addEventListener("input", () => {
    if (formState.errors.length) showFormErrors(validateForm(collectForm()).filter(([f]) => formState.errors.some(([g]) => g === f)));
  });

  function setBusy(on) {
    const b = $("#f-submit");
    b.disabled = on;
    b.textContent = t(on ? "form.sending" : "form.submit");
    cform.setAttribute("aria-busy", on);
  }

  cform.addEventListener("submit", async (e) => {
    e.preventDefault();
    const d = collectForm();
    const errs = validateForm(d);
    showFormErrors(errs);
    $("#f-send-error").hidden = true;
    if (errs.length) {
      const first = $(`.ff[data-field="${errs[0][0]}"] input`, cform);
      if (first) first.focus();
      return;
    }
    setBusy(true);
    try {
      const res = await fetch(F.adres || "/api/iletisim", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...d,
          daireler: formState.units,
          proje: P.kod,
          dil: lang,
          kaynak: formState.source,
          sayfa: location.origin + location.pathname,
          aydinlatmaSurumu: F.aydinlatmaSurumu || "",
          sure: Math.round(performance.now() - formState.openedAt),
        }),
      });
      const j = await res.json().catch(() => ({}));
      if (res.ok && j.ok) {
        cform.reset();
        formState.units = [];
        showFormErrors([]);
        cform.hidden = true;
        $("#contact-ok").hidden = false;
        $("#contact-ok").focus();
      } else {
        throw new Error(res.status === 429 ? "err.tooMany" : "err.send");
      }
    } catch (err) {
      const box = $("#f-send-error");
      box.dataset.key = err.message === "err.tooMany" ? "err.tooMany" : "err.send";
      box.textContent = t(box.dataset.key);
      box.hidden = false;
    } finally {
      setBusy(false);
    }
  });

  // Aydınlatma metni
  const kvkkHTML = () => {
    const A = window.AYDINLATMA || {};
    const firmalar = P.firmalar.map((f) => esc(f.ad)).join(" & ");
    return String(A[lang] || A.tr || "").replaceAll("{firmalar}", firmalar).replaceAll("{proje}", esc(P.ad));
  };
  cform.addEventListener("click", (e) => {
    if (!e.target.closest("[data-kvkk]")) return;
    e.preventDefault();
    $("#kvkk-body").innerHTML = kvkkHTML();
    openLayer("kvkk");
  });

  $("#btn-contact").addEventListener("click", () => openContact([], "genel"));
  $("#contact-fab").addEventListener("click", () => openContact([], "genel"));
  $("#f-marketing-wrap").hidden = F.pazarlamaOnayi === false;

  // ---------- Görünüm / ışık / müsaitlik ----------
  $$(".seg__btn[data-view]").forEach((b) => b.addEventListener("click", () => setView(b.dataset.view)));
  function setView(v) {
    state.view = v;
    $$(".seg__btn[data-view]").forEach((b) => b.classList.toggle("is-active", b.dataset.view === v));
    if (v === "aerial" && !$("#img-aerial").getAttribute("src")) $("#img-aerial").src = P.havadan.gorsel;
    const scene = $("#scroller"), aerial = $("#aerial");
    const show = v === "facade" ? scene : aerial, hide = v === "facade" ? aerial : scene;
    if (v !== "facade") { closeLayer("panel"); closeLayer("filters"); hideTip(); }
    document.body.classList.toggle("view-aerial", v === "aerial");
    $("#orbit-ctl").hidden = v !== "facade";
    $("#tour").hidden = v !== "facade";
    $("#cevre").hidden = $("#poi-layer").hidden = v !== "aerial";
    hide.hidden = true; show.hidden = false;
    tourUI();
    const target = v === "facade" && !isFront() ? $("#tour") : show;
    if (hasGsap && !reduced) {
      // Konum görünümünde ölçek animasyonu yok: işaretler görselle birlikte yerinde kalsın
      if (v === "aerial") gsap.fromTo(target, { opacity: 0 }, { opacity: 1, duration: 0.6, ease: "power2.out", clearProps: "opacity" });
      else gsap.fromTo(target, { opacity: 0, scale: 1.04 }, { opacity: 1, scale: 1, duration: 0.9, ease: "expo.out", transformOrigin: "50% 50%", clearProps: isFront() ? "transform,opacity" : "" });
    }
    if (v === "facade") centerMobile();
    if (v === "aerial") {
      cevreAc(cevre.acik);
      aerialOrtala(P.havadan.mobilMerkezX ?? (P.havadan.proje || [HW / 2])[0], false);
      konumla();
      if (hasGsap && !reduced) gsap.from($$("#poi-layer .poi:not([hidden])"), { opacity: 0, y: -10, duration: 0.5, stagger: 0.05, delay: 0.15, ease: "expo.out", clearProps: "opacity,y" });
    }
  }

  $$(".daynight__btn").forEach((b) => b.addEventListener("click", () => {
    state.time = b.dataset.time;
    $$(".daynight__btn").forEach((x) => x.classList.toggle("is-active", x === b));
    if (state.view !== "facade") setView("facade");
    if (!isFront()) goFront();
    if (state.time === "night") geceYukle();
    $("#img-night").setAttribute("opacity", state.time === "night" ? 1 : 0);
  }));
  function geceYukle() {
    const g = $("#img-night");
    if (P.sahne.gece && !g.getAttribute("href")) g.setAttribute("href", P.sahne.gece);
  }

  // Logo: ana görünüme (ön cephe) dön
  $("#brand").addEventListener("click", (e) => {
    e.preventDefault();
    closeLayer("panel");
    if (state.view !== "facade") setView("facade");
    if (!isFront()) goFront();
  });

  function setStatus(on) {
    state.showStatus = on;
    $("#btn-avail").setAttribute("aria-pressed", on);
    $("#units").classList.toggle("show-status", on);
    $("#legend").classList.toggle("is-off", !on);
  }
  $("#btn-avail").addEventListener("click", () => setStatus(!state.showStatus));

  $("#tower-labels").addEventListener("click", (e) => {
    const t = e.target.closest(".tower-label");
    if (!t) return;
    const chip = $(`#chips-blok .chip[data-value="${CSS.escape(t.dataset.blok)}"]`);
    if (chip) chip.click();
    setStatus(true);
    openLayer("filters");
  });

  // ---------- Konum ve çevre ----------
  // İşaretler havadan görselin [x, y] noktalarına göre ekranda konumlanır. Ekran dışında kalan nokta
  // (görselin dışındaki havalimanı ya da telefonda kaydırılmış alan) kenarda, yön okuyla görünür.
  const HV = P.havadan || {};
  const HW = HV.genislik || 2400, HH = HV.yukseklik || 1340;
  const KATEGORI_SIRA = ["ulasim", "sehir", "sahil", "alisveris", "saglik", "egitim", "kultur"];
  const KAT_IKON = {
    ulasim: '<path d="M2.5 15.5 10 13V6.8a2 2 0 0 1 4 0V13l7.5 2.5v2L14 16v3.3l2.3 1.5v1.2L12 21l-4.3 1v-1.2L10 19.3V16l-7.5 1.5v-2Z"/>',
    sehir: '<path d="M3 21h18M5 21V10l4-2.5V21M9 21V4h7v17M16 21v-9.5l3.5 2V21M11.5 8h2M11.5 12h2M11.5 16h2"/>',
    sahil: '<path d="M7 11a5 5 0 0 1 10 0M2 15c2.5 0 2.5-1.5 5-1.5s2.5 1.5 5 1.5 2.5-1.5 5-1.5 2.5 1.5 5 1.5M2 19.5c2.5 0 2.5-1.5 5-1.5s2.5 1.5 5 1.5 2.5-1.5 5-1.5 2.5 1.5 5 1.5"/>',
    alisveris: '<path d="M5 8h14l-1.2 13H6.2L5 8ZM9 8V6.5a3 3 0 0 1 6 0V8"/>',
    saglik: '<path d="M9.5 3.5h5v6h6v5h-6v6h-5v-6h-6v-5h6v-6Z"/>',
    egitim: '<path d="M2 9.5 12 4.5l10 5-10 5-10-5ZM6 11.5V16c3.5 2.7 8.5 2.7 12 0v-4.5M22 9.5V15"/>',
    kultur: '<path d="M3 21h18M4.5 18h15M4 9h16M12 3 4 7v2h16V7l-8-4ZM6.5 9.5v8M10 9.5v8M14 9.5v8M17.5 9.5v8"/>',
  };
  const katIkon = (k) => `<svg viewBox="0 0 24 24" aria-hidden="true">${KAT_IKON[k] || KAT_IKON.sehir}</svg>`;
  const CEVRE = (P.cevre || []).map((p, i) => ({ ...p, i }));
  const cevre = { kat: "", aktif: null, acik: false, isaretler: [] };

  function mesafe(p) {
    const fmt = (n, d) => n.toLocaleString(I.diller[lang].yerel, { maximumFractionDigits: d });
    const uz = p.km < 1 ? `${fmt(Math.round(p.km * 100) * 10, 0)} m` : `${fmt(p.km, 1)} km`;
    const sure = p.yuru ? t("loc.walk", { n: p.yuru }) : p.araba ? t("loc.drive", { n: p.araba }) : "";
    return { uz, sure };
  }

  // Dil değişince yeniden yazılır
  function cevreCiz() {
    const adres = L(P.adres) || L(P.konum) || "";
    $("#cevre-adres").textContent = adres;
    const h = P.harita;
    $("#btn-route").hidden = !(h && Number.isFinite(h.enlem) && Number.isFinite(h.boylam));
    if (!$("#btn-route").hidden) $("#btn-route").href = `https://www.google.com/maps/dir/?api=1&destination=${h.enlem},${h.boylam}`;

    const katlar = KATEGORI_SIRA.filter((k) => CEVRE.some((p) => p.kategori === k));
    $("#cevre-chips").hidden = katlar.length < 2;
    $("#cevre-chips").innerHTML = [["", t("loc.all")], ...katlar.map((k) => [k, t("loc.cat." + k)])]
      .map(([k, ad]) => `<button class="chip${cevre.kat === k ? " is-active" : ""}" data-kat="${k}" aria-pressed="${cevre.kat === k}">${esc(ad)}</button>`).join("");
    $("#cevre-list").innerHTML = CEVRE.map((p) => {
      const m = mesafe(p);
      return `<li><button class="poi-item" data-i="${p.i}"><span class="poi-item__ic" title="${esc(t("loc.cat." + p.kategori))}">${katIkon(p.kategori)}</span><span class="poi-item__ad">${esc(L(p.ad))}</span><span class="poi-item__m">${m.uz}${m.sure ? `<small>${esc(m.sure)}</small>` : ""}</span></button></li>`;
    }).join("");

    const isaret = (p, ic, cls, ad, alt) => `<button class="poi ${cls}" data-i="${p ? p.i : "proje"}" aria-label="${esc(alt)}"><span class="poi__arrow" aria-hidden="true"></span><span class="poi__ic" aria-hidden="true">${ic}</span><span class="poi__lbl">${ad}</span></button>`;
    $("#poi-layer").innerHTML = [
      HV.proje ? isaret(null, esc(P.marka.harf), "poi--proje", esc(P.ad), t("loc.project", { ad: P.ad })) : "",
      ...CEVRE.filter((p) => p.nokta).map((p) => {
        const m = mesafe(p);
        return isaret(p, katIkon(p.kategori), "", `${esc(L(p.ad))}<small class="poi__m"> · ${m.uz}</small>`, `${L(p.ad)}, ${m.uz}${m.sure ? ", " + m.sure : ""}`);
      }),
    ].join("");
    cevre.isaretler = $$("#poi-layer .poi").map((el) => {
      const p = el.dataset.i === "proje" ? null : CEVRE[+el.dataset.i];
      return { el, p, nokta: p ? p.nokta : HV.proje };
    });
    cevreFiltre();
    if (cevre.aktif !== null) cevreSec(cevre.aktif, { kaydir: false });
    konumla();
  }

  function cevreFiltre() {
    const uygun = (p) => !cevre.kat || p.kategori === cevre.kat;
    $$("#cevre-list .poi-item").forEach((b) => { b.parentElement.hidden = !uygun(CEVRE[+b.dataset.i]); });
    cevre.isaretler.forEach((m) => { if (m.p) m.el.hidden = !uygun(m.p); });
    if (cevre.aktif !== null && !uygun(CEVRE[cevre.aktif])) cevreSec(null);
  }

  function konumla() {
    if (state.view !== "aerial" || !cevre.isaretler.length) return;
    const fr = $("#aerial-frame").getBoundingClientRect();
    const sx = fr.width / HW, sy = fr.height / HH;
    const pay = 26;
    let sol = pay, sag = innerWidth - pay, ust = $(".topbar").getBoundingClientRect().bottom + pay + 4, alt = innerHeight - pay;
    const panel = $("#cevre");
    if (!panel.hidden) {
      const r = panel.getBoundingClientRect();
      if (isMobile()) alt = r.top - pay; else sol = r.right + pay;
    }
    // Telefonda sağ alttaki iletişim/WhatsApp düğmeleri işaretleri örtmesin
    const fab = $("#contact-fab"), fabUst = fab.offsetParent ? fab.getBoundingClientRect().top - pay : Infinity;
    for (const m of cevre.isaretler) {
      const x = fr.left + m.nokta[0] * sx, y = fr.top + m.nokta[1] * sy;
      const cx = Math.min(Math.max(x, sol), sag);
      const cy = Math.min(Math.max(y, ust), cx > sag - 70 ? Math.min(alt, fabUst) : alt);
      const kenar = Math.abs(cx - x) > 0.5 || Math.abs(cy - y) > 0.5;
      const ters = cx + m.el.offsetWidth - 15 > sag && cx > (sol + sag) / 2; // sağa sığmıyorsa etiket simgenin soluna
      m.el.style.transform = `translate(${cx.toFixed(1)}px, ${cy.toFixed(1)}px)${ters ? " translateX(-100%)" : ""}`;
      m.el.classList.toggle("is-edge", kenar);
      if (kenar) m.el.style.setProperty("--ang", Math.atan2(y - cy, x - cx).toFixed(3) + "rad");
      m.el.classList.toggle("is-flip", ters);
    }
  }
  let konumRaf = 0;
  const konumlaSonra = () => { if (!konumRaf) konumRaf = requestAnimationFrame(() => { konumRaf = 0; konumla(); }); };
  addEventListener("resize", () => { cevreYukseklik(); konumlaSonra(); });
  $("#aerial").addEventListener("scroll", konumlaSonra, { passive: true });

  // Telefonda: görselin yatayda kaydırılması
  function aerialOrtala(x, yumusak) {
    if (!isMobile()) return;
    const a = $("#aerial"), w = $("#aerial-frame").offsetWidth;
    a.scrollTo({ left: (x / HW) * w - a.clientWidth / 2, behavior: yumusak && !reduced ? "smooth" : "auto" });
  }
  function cevreYukseklik() {
    if (state.view === "aerial" && isMobile()) document.body.style.setProperty("--cevre-h", $("#cevre").offsetHeight + "px");
  }

  function cevreSec(i, { kaydir = true } = {}) {
    cevre.aktif = i;
    $$("#cevre-list .poi-item").forEach((b) => b.classList.toggle("is-active", +b.dataset.i === i));
    cevre.isaretler.forEach((m) => m.el.classList.toggle("is-active", m.p ? m.p.i === i : false));
    konumlaSonra(); // etiket genişliği değişti
    if (i === null || !kaydir) return;
    const p = CEVRE[i];
    const li = $(`#cevre-list .poi-item[data-i="${i}"]`);
    if (li) li.scrollIntoView({ block: "nearest", behavior: reduced ? "auto" : "smooth" });
    if (p.nokta && p.nokta[0] >= 0 && p.nokta[0] <= HW) aerialOrtala(p.nokta[0], true);
  }

  function cevreVurgu(i, on) {
    $$(`#cevre-list .poi-item[data-i="${i}"], #poi-layer .poi[data-i="${i}"]`).forEach((el) => el.classList.toggle("is-hover", on));
  }

  $("#cevre-chips").addEventListener("click", (e) => {
    const c = e.target.closest(".chip");
    if (!c) return;
    cevre.kat = c.dataset.kat;
    $$("#cevre-chips .chip").forEach((x) => { x.classList.toggle("is-active", x === c); x.setAttribute("aria-pressed", x === c); });
    cevreFiltre();
    cevreYukseklik();
    konumlaSonra();
  });
  $("#cevre-list").addEventListener("click", (e) => {
    const b = e.target.closest(".poi-item");
    if (!b) return;
    const i = +b.dataset.i === cevre.aktif ? null : +b.dataset.i;
    if (i !== null && isMobile()) cevreAc(false); // telefonda liste kapanır, harita noktaya kayar
    cevreSec(i);
  });
  $("#poi-layer").addEventListener("click", (e) => {
    const b = e.target.closest(".poi");
    if (!b) return;
    if (b.dataset.i === "proje") { cevreSec(null); return aerialOrtala(HV.proje[0], true); }
    const i = +b.dataset.i;
    if (i !== cevre.aktif && isMobile() && !cevre.acik) cevreAc(true);
    cevreSec(i === cevre.aktif ? null : i);
  });
  for (const kap of ["#cevre-list", "#poi-layer"]) {
    $(kap).addEventListener("pointerover", (e) => { const b = e.target.closest("[data-i]"); if (b && b.dataset.i !== "proje") cevreVurgu(b.dataset.i, true); });
    $(kap).addEventListener("pointerout", (e) => { const b = e.target.closest("[data-i]"); if (b && b.dataset.i !== "proje") cevreVurgu(b.dataset.i, false); });
  }
  $("#aerial").addEventListener("click", () => cevreSec(null));

  function cevreAc(ac) {
    cevre.acik = ac;
    $("#cevre").classList.toggle("is-open", ac);
    $("#cevre-toggle").setAttribute("aria-expanded", ac);
    cevreYukseklik();
    konumlaSonra();
  }
  $("#cevre-toggle").addEventListener("click", () => cevreAc(!cevre.acik));

  // Drone videosu: dosya yalnızca düğmeye basılınca yüklenir
  $("#btn-drone").addEventListener("click", () => {
    const v = $("#drone-video");
    if (!v.src) { v.poster = HV.videoKapak || HV.gorsel; v.src = HV.video; }
    openLayer("video-box");
    v.play().catch(() => { /* tarayıcı otomatik oynatmaya izin vermezse kontrollerden başlatılır */ });
  });

  // ---------- Mobil: yatay kaydırma ----------
  const scroller = $("#scroller");
  function centerMobile() {
    if (!isMobile()) return;
    requestAnimationFrame(() => {
      const sw = scroller.scrollWidth;
      scroller.scrollLeft = (P.sahne.mobilMerkezX / SW) * sw - scroller.clientWidth / 2;
    });
  }
  function scrollToUnit(u) {
    if (!isMobile()) return;
    const sw = scroller.scrollWidth;
    const xs = u.poly ? u.poly.map((p) => p[0]) : [u.rect[0], u.rect[0] + u.rect[2]];
    const cx = (((Math.min(...xs) + Math.max(...xs)) / 2) / SW) * sw;
    scroller.scrollTo({ left: cx - scroller.clientWidth / 2, behavior: reduced ? "auto" : "smooth" });
  }
  addEventListener("resize", () => { if (state.view === "facade") centerMobile(); });

  // ---------- 360° tur: kare dizisi, sürükledikçe elle oynatılır ----------
  // Kare 0 = ön cephe. Ön cephedeyken etkileşimli SVG sahne (daireler) görünür, dönünce kare dizisi.
  const TN = P.tur.kare;
  const tourCanvas = $("#tour");
  const tctx = tourCanvas.getContext("2d");
  const tourDir = matchMedia("(max-width: 900px)").matches ? "m" : "d";
  const tour = { pos: 0, view: 0, vel: 0 }; // pos = hedef konum, view = gösterilen (yumuşak izler), vel = ivme (kare/ms)
  let tourTween = null;
  const STOPS = P.tur.duraklar.map((d) => ({ deg: d.derece, ad: d.ad }));
  const wrap = (i) => ((i % TN) + TN) % TN;
  const curIdx = () => wrap(Math.round(tour.view));
  const isFront = () => curIdx() === 0;
  const angDist = (a, b) => Math.abs((((a - b) % 360) + 540) % 360 - 180);

  // ---------- Kare önbelleği (Tula düzeni) ----------
  // Tur az kareden oluşur (≈144) ve her DURAK. kare "durak"tır. Ara kareler küçüktür (hareket sırasında göze batmaz);
  // durunca ayrıca hazırlanmış büyük, keskin durak karesi görünür. Tüm ara kareler (≈20 MB) açılıştan sonra
  // sıkıştırılmış halde (Blob) belleğe iner; çözülmüş (decode) kareler yalnızca bakılan konumun çevresinde tutulur.
  const DURAK = P.tur.durakAra || 0;
  const PENCERE = 10;                          // her yönde çözülmüş tutulacak kare
  const ONDE = 1.8;                            // dönüş yönündeki pencere çarpanı
  const AYNI_ANDA = 4;
  const KESIT = Array.isArray(P.tur.kesit) ? P.tur.kesit : []; // bu kareden önce çıkarılmış bir aralık var (yumuşak geçiş)
  const KESIT_GENISLIK = 1.5;                  // geçişin her yandaki kare sayısı
  const KESKIN_KLASOR = tourDir === "m" ? "mh" : "dh";
  const live = new Map();                      // kare → ImageBitmap | Image (çözülmüş)
  const pending = new Set();
  const blobs = new Map();                     // kare (veya "k<kare>") → Blob
  let merkez = 0, yon = 1, tamIndir = false, yuzde = 0;
  const kareUrl = (i) => `${P.tur.klasor}/${tourDir}/${String(i).padStart(4, "0")}.webp`;
  const keskinUrl = (i) => `${P.tur.klasor}/${KESKIN_KLASOR}/${String(i).padStart(4, "0")}.webp`;
  const signed = (d) => { d = wrap(d); return d > TN / 2 ? d - TN : d; };
  const durakMu = (i) => DURAK > 0 && i % DURAK === 0;
  const enYakinDurak = (pos) => (DURAK ? wrap(Math.round(pos / DURAK) * DURAK) : wrap(Math.round(pos)));
  const sonrakiDurak = (pos, dir) => {         // pos'tan dir yönündeki bir sonraki durak (kare numarası, sarmalanmamış olabilir)
    if (!DURAK) return pos + dir;
    return dir > 0 ? (Math.floor(pos / DURAK + 1e-6) + 1) * DURAK : (Math.ceil(pos / DURAK - 1e-6) - 1) * DURAK;
  };
  function tutulur(i) {
    if (durakMu(i)) return true;
    const d = signed(i - merkez), ileri = yon >= 0;
    return d <= (ileri ? PENCERE * ONDE : PENCERE) && d >= -(ileri ? PENCERE : PENCERE * ONDE);
  }
  function birak(im) { if (im && im.close) im.close(); }
  async function blobAl(anahtar, url) {
    if (blobs.has(anahtar)) return blobs.get(anahtar);
    const r = await fetch(url);
    if (!r.ok) throw new Error(r.status);
    const b = await r.blob();
    blobs.set(anahtar, b);
    return b;
  }
  async function coz(b) {
    if (window.createImageBitmap) return createImageBitmap(b);
    const im = new Image(); im.src = URL.createObjectURL(b); await im.decode(); return im;
  }
  async function kareYukle(i) {
    if (live.has(i) || pending.has(i)) return;
    pending.add(i);
    try {
      const im = await coz(await blobAl(i, kareUrl(i)));
      if (tutulur(i)) { live.set(i, im); cizIste(); } else birak(im);
    } catch { /* kare yüklenemedi: çevredeki karelerle devam */ }
    pending.delete(i);
    pump();
  }
  function pump() {
    for (const [i, im] of live) if (!tutulur(i)) { live.delete(i); birak(im); }
    // Öncelik: bakılan kare, sonra dönüş yönündeki, sonra geri; en son duraklar
    const n = Math.round(PENCERE * ONDE), s = yon >= 0 ? 1 : -1;
    const sira = [merkez];
    for (let k = 1; k <= n; k++) { sira.push(wrap(merkez + s * k)); if (k <= PENCERE) sira.push(wrap(merkez - s * k)); }
    if (DURAK) for (let i = 0; i < TN; i += DURAK) sira.push(i);
    for (const i of sira) { if (pending.size >= AYNI_ANDA) break; kareYukle(i); }
  }
  // Tüm kareleri (öncelik sırasıyla) bir kez indir: önce duraklar, sonra seyrek, sonra aradakiler.
  // Hareket başlar başlamaz çalışır; bitince dönüşte ağa hiç gidilmez.
  async function tourTam() {
    if (tamIndir) return; tamIndir = true;
    const sira = [], gor = new Set();
    for (const st of [DURAK || 16, 6, 3, 1]) for (let i = 0; i < TN; i += st) if (!gor.has(i)) { gor.add(i); sira.push(i); }
    let k = 0, bitti = 0;
    const guncelle = () => { const y = Math.min(100, Math.floor((bitti * 100) / TN)); if (y !== yuzde) { yuzde = y; cizIste(); } };
    const isci = async () => {
      while (k < sira.length) {
        const i = sira[k++];
        try { await blobAl(i, kareUrl(i)); } catch { /* sonra yeniden denenir */ }
        bitti++; guncelle();
      }
    };
    await Promise.all([isci(), isci(), isci()]);
    yuzde = 100; cizIste();
    if (DURAK) for (let i = DURAK; i < TN; i += DURAK) blobAl("k" + i, keskinUrl(i)).catch(() => {}); // keskin durak kareleri (≈3 MB)
  }
  const baglanti = navigator.connection || {};
  const tutumlu = baglanti.saveData || /(^|-)2g$/.test(baglanti.effectiveType || "");

  function nearestFrame(i) {
    for (let d = 0; d <= TN / 2; d++) {
      const a = live.get(wrap(i + d)); if (a) return a;
      const b = live.get(wrap(i - d)); if (b) return b;
    }
    return null;
  }

  // Keskin durak karesi: hareket durup bir duraktayken ara karenin üstüne yumuşakça biner
  const keskin = new Map();                    // durak → ImageBitmap (en çok 3)
  let keskinAlfa = 0;
  const keskinBekle = new Set();
  async function keskinHazirla(i) {
    if (keskin.has(i) || keskinBekle.has(i)) return;
    keskinBekle.add(i);
    try {
      const im = await coz(await blobAl("k" + i, keskinUrl(i)));
      keskin.set(i, im);
      while (keskin.size > 3) { const [k0, v0] = keskin.entries().next().value; keskin.delete(k0); birak(v0); }
      cizIste();
    } catch { /* keskin kare yoksa ara kare kalır */ }
    keskinBekle.delete(i);
  }

  function sizeCanvas() {
    const dpr = Math.min(devicePixelRatio || 1, 2);
    const w = Math.min(Math.round(innerWidth * dpr), 2400);
    tourCanvas.width = w;
    tourCanvas.height = Math.round(w * innerHeight / innerWidth);
    tctx.imageSmoothingEnabled = true;
    tctx.imageSmoothingQuality = "high";
  }
  function paint(im, alpha) {
    const cw = tourCanvas.width, ch = tourCanvas.height;
    const iw = im.width || im.naturalWidth, ih = im.height || im.naturalHeight;
    const s = Math.max(cw / iw, ch / ih); // kapla (cover)
    tctx.globalAlpha = alpha;
    tctx.drawImage(im, (cw - iw * s) / 2, (ch - ih * s) / 2, iw * s, ih * s);
    tctx.globalAlpha = 1;
  }
  const yumusak = (t) => { t = Math.min(1, Math.max(0, t)); return t * t * (3 - 2 * t); };
  function drawTour() {
    const p = wrap(tour.view), i0 = Math.floor(p), fr = p - i0;
    // Çıkarılmış aralığın iki yanı: tek kare atlamak yerine kısa bir çapraz geçişle birleştir
    for (const K of KESIT) {
      const t = (p - (K - 0.5)) / (2 * KESIT_GENISLIK) + 0.5;
      if (t > 0 && t < 1) {
        const a = nearestFrame(Math.round(Math.min(p, K - 1))), b = nearestFrame(Math.round(Math.max(p, K)));
        if (a && b) { paint(a, 1); paint(b, yumusak(t)); return; }
      }
    }
    const a = live.get(i0), b = live.get(wrap(i0 + 1));
    if (a && b && fr > 0.03 && !KESIT.includes(wrap(i0 + 1))) { paint(a, 1); paint(b, fr); }
    else { const im = nearestFrame(Math.round(p)); if (im) paint(im, 1); }
    // Durakta: keskin kareyi ara karenin üstüne bindir
    if (keskinAlfa > 0) { const k = keskin.get(curIdx()); if (k) paint(k, keskinAlfa); }
  }
  sizeCanvas();
  addEventListener("resize", () => { sizeCanvas(); drawTour(); });

  // Pusula noktaları (0° = ön cephe, saat yönünde)
  const compass = $("#compass");
  STOPS.forEach((st) => {
    const b = document.createElement("button");
    b.className = "compass__pt"; // etiketleri renderTexts() yazar
    const r = (st.deg * Math.PI) / 180;
    b.style.left = 50 + 37.5 * Math.sin(r) + "%";
    b.style.top = 50 + 37.5 * Math.cos(r) + "%";
    b.addEventListener("click", () => tourTo(enYakinDurak((st.deg / 360) * TN)));
    compass.appendChild(b);
    st.pt = b;
  });

  let wasFront = true;
  function tourUI() {
    const deg = Math.round((curIdx() * 360) / TN) % 360;
    const near = STOPS.reduce((a, b) => (angDist(b.deg, deg) < angDist(a.deg, deg) ? b : a));
    $("#orb-deg").textContent = deg + "°";
    $("#orb-name").textContent = L(near.ad) + (yuzde > 0 && yuzde < 100 ? " · %" + yuzde : "");
    $("#compass-cam").style.transform = `rotate(${-deg}deg)`;
    STOPS.forEach((st) => st.pt.classList.toggle("is-active", st === near && angDist(st.deg, deg) < 3));
    const front = isFront();
    $("#orbit-hint").hidden = front || state.view !== "facade";
    $(".daynight").classList.toggle("is-disabled", !front);
    $("#legend").style.visibility = front && state.view === "facade" ? "" : "hidden";
    $(".stage").classList.toggle("can-drag", !isTouch);
    if (front !== wasFront) {
      // Ön cephe ↔ tur: SVG sahne ile kare dizisi yer değiştirir
      wasFront = front;
      $("#scroller").style.opacity = front ? "" : 0;
      $("#scroller").style.pointerEvents = front ? "" : "none";
      tourCanvas.style.opacity = front ? 0 : 1;
      if (!front) { closeLayer("panel"); hideTip(); }
    }
  }
  // Gösterilen konum (view), hedef konumu (pos) yumuşakça izler; sürükleme bırakılınca ivmeyle devam eder.
  let rafId = 0, sonZaman = 0;
  function cizIste() { if (!rafId) rafId = requestAnimationFrame(adim); }
  function renderTour() { cizIste(); }
  function adim(now) {
    rafId = 0;
    const dt = Math.min(64, sonZaman ? now - sonZaman : 16);
    sonZaman = now;
    let aktif = dragging;
    if (!dragging && Math.abs(tour.vel) > 0.004) {
      tour.pos += tour.vel * dt;
      tour.vel *= Math.exp(-dt / 420);
      aktif = true;
      if (Math.abs(tour.vel) <= 0.004) { tour.vel = 0; tourBitti(); }
    }
    const d = signed(tour.pos - tour.view);
    if (Math.abs(d) > 0.02) {
      tour.view = wrap(tour.view + d * (1 - Math.exp(-dt / (dragging ? 40 : 70))));
      yon = d > 0 ? 1 : -1;
      aktif = true;
    } else if (d) tour.view = wrap(tour.pos);
    const c = curIdx();
    if (c !== merkez) { merkez = c; pump(); }
    // Durakta dinlenince keskin kare yumuşakça belirir; harekette hemen kalkar
    if (!aktif && DURAK && durakMu(c) && c !== 0) {
      keskinHazirla(c);
      if (keskin.has(c) && keskinAlfa < 1) { keskinAlfa = Math.min(1, keskinAlfa + dt / 220); aktif = true; }
    } else keskinAlfa = 0;
    if (!isFront()) drawTour();
    tourUI();
    if (aktif) cizIste(); else sonZaman = 0;
  }
  // Hareket durunca en yakın durağa otur (Tula gibi): durakta keskin kare görünür, ön cephede daireler seçilebilir
  function tourBitti() {
    tour.pos = wrap(tour.pos);
    const hedef = enYakinDurak(tour.pos);
    if (Math.abs(signed(hedef - tour.pos)) > 0.01) tourTo(hedef);
  }

  // Hedef kareye kısa yoldan git (pusula, oklar, klavye)
  function tourTo(target) {
    if (state.view !== "facade") setView("facade");
    if (target) tourTam();
    let d = wrap(target) - wrap(tour.pos);
    if (d > TN / 2) d -= TN;
    if (d < -TN / 2) d += TN;
    if (!d) return;
    if (tourTween) tourTween.kill();
    if (!hasGsap || reduced) { tour.pos = wrap(tour.pos + d); return renderTour(); }
    tourTween = gsap.to(tour, { pos: tour.pos + d, duration: Math.min(2.4, 0.18 + Math.abs(d) * 0.022), ease: "power2.inOut",
      onUpdate: renderTour, onComplete: () => { tour.pos = wrap(Math.round(tour.pos)); renderTour(); } });
  }
  const stepTo = (dir) => tourTo(sonrakiDurak(tour.pos, dir)); // düğme/ok/klavye: bir sonraki duraka
  const goFront = () => tourTo(0);

  $("#orb-prev").addEventListener("click", () => stepTo(-1));
  $("#orb-next").addEventListener("click", () => stepTo(1));
  $("#edge-left").addEventListener("click", () => stepTo(-1));
  $("#edge-right").addEventListener("click", () => stepTo(1));
  $("#orb-front").addEventListener("click", goFront);
  document.addEventListener("keydown", (e) => {
    const el = e.target instanceof Element ? e.target : null;
    if (el?.closest("input, textarea, select") || state.view !== "facade") return;
    if ($(".modal:not([hidden]), .lightbox:not([hidden])")) return; // açık pencere varken arka plan dönmesin
    if (e.key === "ArrowRight") stepTo(1);
    if (e.key === "ArrowLeft") stepTo(-1);
  });

  // Sürükle = kare dizisini elle oynat. Sola çek → kamera saat yönünde döner. Bırakınca ivmeyle biraz daha döner.
  let dragging = false;
  (() => {
    const stage = $(".stage");
    let x0 = null, p0 = 0, moved = false, dragEndAt = 0;
    let ornek = []; // son hareketler: hız hesabı için
    const perPx = () => TN / (innerWidth * 2.4); // ekran genişliği kadar sürükleme ≈ 150°
    stage.addEventListener("pointerdown", (e) => {
      if (e.button !== 0 || state.view !== "facade") return;
      if (isTouch && isFront()) return; // ön cephede parmakla yatay kaydırma var
      if (tourTween) tourTween.kill();
      tour.vel = 0;
      tour.pos = tour.view; // gecikme birikmesin: elin tuttuğu kare gösterilen kare olsun
      x0 = e.clientX; p0 = tour.pos; moved = false; ornek = [];
    });
    addEventListener("pointermove", (e) => {
      if (x0 === null) return;
      const dx = e.clientX - x0;
      if (!moved && Math.abs(dx) < 6) return;
      if (!moved) { moved = true; dragging = true; stage.classList.add("is-dragging"); $("#drag-hint").classList.remove("is-on"); tourTam(); }
      tour.pos = p0 - dx * perPx();
      const t = performance.now();
      ornek.push([t, tour.pos]);
      while (ornek.length > 2 && t - ornek[0][0] > 100) ornek.shift();
      renderTour();
    });
    const birak = () => {
      if (x0 === null) return;
      x0 = null; dragging = false;
      stage.classList.remove("is-dragging");
      if (!moved) return;
      moved = false; dragEndAt = performance.now();
      // Bırakma hızı (kare/ms) → ivme. Duraklayarak bırakılırsa ivme yok.
      const son = ornek[ornek.length - 1], ilk = ornek[0];
      let v = 0;
      if (ornek.length > 1 && dragEndAt - son[0] < 60 && son[0] > ilk[0]) v = (son[1] - ilk[1]) / (son[0] - ilk[0]);
      tour.vel = 0;
      // Hızlı savurma: o yöndeki bir sonraki durağa; yavaş bırakma: en yakın durağa
      if (DURAK && Math.abs(v) >= 0.02) tourTo(sonrakiDurak(tour.pos, v > 0 ? 1 : -1)); else tourBitti();
      renderTour();
    };
    addEventListener("pointerup", birak);
    addEventListener("pointercancel", birak);
    // Sürüklemenin bittiği anda tarayıcının ürettiği tıklama daire açmasın
    stage.addEventListener("click", (e) => { if (performance.now() - dragEndAt < 350) { e.stopPropagation(); e.preventDefault(); } }, true);
  })();

  // Kenar okları: imleç ekran kenarına yaklaşınca belirir
  if (!isTouch) addEventListener("pointermove", (e) => {
    const ok = state.view === "facade" && !dragging;
    $("#edge-left").classList.toggle("is-near", ok && e.clientX < 160);
    $("#edge-right").classList.toggle("is-near", ok && e.clientX > innerWidth - 160);
  });

  // ---------- Sinematik giriş + fare paralaksı ----------
  function intro() {
    const introEl = $("#intro");
    if (!hasGsap || reduced) { introEl.remove(); return; }
    const t = gsap.timeline({ defaults: { ease: "expo.out" } });
    t.from("#scene", { scale: 1.12, duration: 2.6, transformOrigin: "50% 55%" }, 0)
      .from(".intro__kicker", { y: 16, opacity: 0, duration: 1 }, 0.2)
      .from(".intro__title", { y: 30, opacity: 0, duration: 1.2 }, 0.3)
      .from(".intro__partners", { y: 12, opacity: 0, duration: 1 }, 0.6)
      .to(introEl, { opacity: 0, duration: 0.9, ease: "power2.inOut", onComplete: () => introEl.remove() }, 2.1)
      .from(".topbar", { y: -24, opacity: 0, duration: 1 }, 2.4)
      .from(".dock", { y: 24, opacity: 0, duration: 1 }, 2.5)
      .from(".credits", { opacity: 0, duration: 1 }, 2.7)
      // Not: tek tek rect'lerin opaklığı CSS transition ile çakışıyor; grubu canlandır
      .fromTo("#units", { opacity: 0 }, { opacity: 1, duration: 1.2, ease: "power2.out", clearProps: "opacity" }, 2.5);
  }

  if (hasGsap && !reduced && !isTouch) {
    const target = { x: 0, y: 0 }, cur = { x: 0, y: 0 };
    const layer = $("#parallax");
    addEventListener("pointermove", (e) => {
      target.x = (e.clientX / innerWidth - 0.5);
      target.y = (e.clientY / innerHeight - 0.5);
    });
    gsap.ticker.add(() => {
      cur.x += (target.x - cur.x) * 0.05;
      cur.y += (target.y - cur.y) * 0.05;
      // SVG koordinatında küçük kaydırma + hafif büyütme: kenarlar boş kalmasın
      layer.setAttribute("transform", `translate(${(-cur.x * 24).toFixed(2)} ${(-cur.y * 14).toFixed(2)}) scale(1.02) translate(-24 -13)`);
    });
  }

  // ---------- Güncel satış durumları ----------
  // daireler.js ilk durumları verir; yönetim panelinden değiştirilenler sunucudan gelir ve üstüne yazılır.
  // Sunucuya ulaşılamazsa (ör. dosya doğrudan açıldıysa) site daireler.js ile çalışmaya devam eder.
  async function loadStatuses() {
    try {
      const r = await fetch(`api/durumlar?proje=${encodeURIComponent(P.kod)}`);
      if (!r.ok) return;
      const { durumlar } = await r.json();
      let changed = false;
      for (const [id, durum] of Object.entries(durumlar || {})) {
        const u = byId.get(id);
        if (!u || !DURUM[durum] || u.durum === durum) continue;
        u.durum = durum;
        u.el.dataset.durum = durum;
        changed = true;
      }
      if (!changed) return;
      applyFilter();
      if (state.active) $("#panel-body").innerHTML = unitHTML(byId.get(state.active));
      if (!$("#compare").hidden) renderCompare();
    } catch { /* çevrimdışı veya sunucusuz önizleme */ }
  }

  // ---------- Başlat ----------
  renderUnits();
  loadStatuses();
  renderTexts(); // metinler + filtre sonuçları + tur arayüzü
  updateBadges();
  intro();
  centerMobile();
  // Kareler girişten sonra yüklenmeye başlar; ilk ziyarette bir kez ipucu
  setTimeout(() => { pump(); if (!tutumlu) tourTam(); }, reduced ? 0 : 2800);
  addEventListener("load", () => setTimeout(geceYukle, 2500), { once: true });
  if (!isTouch && !store.get("drag-hint", false)) {
    setTimeout(() => {
      $("#drag-hint").classList.add("is-on");
      setTimeout(() => $("#drag-hint").classList.remove("is-on"), 3500);
      store.set("drag-hint", true);
    }, reduced ? 300 : 3900);
  }
})();

/* ---------- Kat planı (şematik — gerçek planlar gelince görsel/SVG ile değişecek) ---------- */
function planSVG(u, t, term) {
  const T = u.tip.startsWith("1+1") ? 1 : u.tip.startsWith("2+1") ? 2 : 3;
  const font = "Manrope, sans-serif";
  const ink = "#3b3a36", wall = "#2b2a27", fill = "#fbf8f2", wet = "#e7eef0", bal = "#e6ead9", acc = "#c99a55";
  const R = (x, y, w, h, label, f = fill, sub = "") =>
    `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${f}" stroke="${wall}" stroke-width="3"/>` +
    `<text x="${x + w / 2}" y="${y + h / 2 - (sub ? 6 : 0)}" text-anchor="middle" dominant-baseline="middle" font-size="12" font-family="${font}" fill="${ink}">${label}</text>` +
    (sub ? `<text x="${x + w / 2}" y="${y + h / 2 + 11}" text-anchor="middle" font-size="10" font-family="${font}" fill="#8a8579">${sub}</text>` : "");
  const m = (p) => Math.round(u.m2 * p) + " " + t("m2");
  const bed = (n) => t("plan.bedN", { n });
  let rooms = "";
  if (T === 1) {
    rooms = R(20, 20, 230, 150, t("plan.livingKitchen"), fill, m(0.42)) + R(250, 20, 130, 95, t("plan.bed"), fill, m(0.2)) + R(250, 115, 70, 55, t("plan.bath"), wet) + R(320, 115, 60, 55, t("plan.entry"));
  } else if (T === 2) {
    rooms = R(20, 20, 200, 150, t("plan.living"), fill, m(0.3)) + R(220, 20, 80, 75, t("plan.kitchen"), fill) + R(300, 20, 80, 75, bed(2), fill) +
      R(220, 95, 90, 75, bed(1), fill, m(0.13)) + R(310, 95, 70, 40, t("plan.bath"), wet) + R(310, 135, 70, 35, t("plan.entry"));
  } else {
    rooms = R(20, 20, 180, 150, t("plan.living"), fill, m(0.25)) + R(200, 20, 80, 70, t("plan.kitchen"), fill) + R(280, 20, 100, 70, t("plan.master"), fill, m(0.12)) +
      R(200, 90, 70, 80, bed(2), fill) + R(270, 90, 60, 80, bed(3), fill) + R(330, 90, 50, 45, t("plan.bath"), wet) + R(330, 135, 50, 35, t("plan.wc"), wet);
  }
  const balcony = `<path d="M20 170 H380 V184 C320 214 80 214 20 184 Z" fill="${bal}" stroke="${wall}" stroke-width="2.5"/>` +
    `<text x="200" y="196" text-anchor="middle" font-size="11" font-family="${font}" fill="#5d6a3e">${t("plan.balcony")}</text>`;
  const compass = `<g transform="translate(372 232)"><circle r="11" fill="none" stroke="${acc}"/><path d="M0 -8 L4 4 L0 1 L-4 4 Z" fill="${acc}"/></g>`;
  const note = u.tip.includes("Dubleks") ? t("plan.duplex") : t("plan.note");
  return `<svg viewBox="0 0 400 250" role="img" aria-label="${t("plan.aria", { tip: term(u.tip) })}">${rooms}${balcony}<text x="20" y="236" font-size="11" font-family="${font}" fill="#8a8579">${note}</text>${compass}</svg>`;
}
