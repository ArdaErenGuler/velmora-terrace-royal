/* ==========================================================
   Velmora Terrace Royal · PROJE AYARLARI
   Projeye özel her şey burada. Yeni bir projede yalnızca bu
   klasör (proje/) değişir; js/ ve css/ dokunulmadan kalır.

   Çok dilli alanlar { tr, en, ru } biçimindedir. Bir dil eksikse
   Türkçesi gösterilir. Tek dilli bırakmak için düz metin yazılabilir.
   ========================================================== */
window.PROJE = {
  kod: "velmora", // tarayıcıda favori/karşılaştırma/dil kayıtlarının ön eki

  // ---------- Yayın adresi ----------
  // Alan adı alınınca yazılır (ör. "https://www.velmoraterrace.com"), ardından: node araclar/sayfa-hazirla.mjs
  // Boşken arama motoru etiketlerinin tam adres gerektirenleri (hreflang, canonical, site haritası, paylaşım görseli) üretilmez.
  alanAdi: "",

  // ---------- Diller ----------
  // Sitede sunulacak diller (sıra, dil menüsündeki sıradır).
  diller: ["tr", "en", "ru"],
  // Ziyaretçinin tarayıcı dili bu listede yoksa açılacak dil
  varsayilanDil: "en",

  // ---------- Marka ----------
  ad: "Velmora Terrace Royal", // marka adı çevrilmez
  marka: { ana: "Velmora", vurgu: "Terrace Royal", harf: "V" }, // "vurgu" altın renkte, italik yazılır
  konum: { tr: "Antalya", en: "Antalya", ru: "Анталья" },

  // ---------- Ortak firmalar ----------
  // Logolar koyu zemin üzerinde görünür: açık renkli (beyaz/altın) SVG veya şeffaf PNG kullanın.
  // Sıra, sitede görünme sırasıdır. Firma adları çevrilmez.
  firmalar: [
    { ad: "Ortak Firma 1", logo: "proje/medya/logolar/firma-1.svg", web: "" },
    { ad: "Ortak Firma 2", logo: "proje/medya/logolar/firma-2.svg", web: "" },
  ],

  // ---------- İletişim ----------
  // Fiyatlar sitede gösterilmez; tüm fiyat talepleri WhatsApp'a gider.
  // Numara ülke koduyla, boşluksuz: 90 5xx xxx xx xx → "905xxxxxxxxx"
  // Her dil için ayrı temsilci varsa: whatsapp: { tr: "90…", en: "90…", ru: "90…" }
  iletisim: {
    whatsapp: "900000000000",
  },

  // ---------- İletişim formu ----------
  // Başvurular sunucuda saklanır ve satış ekibine e-postayla bildirilir (functions/api/iletisim.js).
  // Bildirim adresi gibi gizli ayarlar burada DEĞİL, sunucu ortam değişkenlerinde tutulur.
  form: {
    adres: "/api/iletisim",
    pazarlamaOnayi: true, // "kampanyalardan haberdar olmak istiyorum" kutusu (İYS kaydı gerektirir)
    // Ziyaretçinin onay verdiği aydınlatma metninin sürümü; başvuruyla birlikte kaydedilir.
    // Metin (proje/aydinlatma.js) her değiştiğinde güncellenmeli.
    aydinlatmaSurumu: "taslak-2026-12-09",
  },

  // ---------- Daireler ----------
  // Blok adları ve cephe görselinde blok etiketinin duracağı nokta (sahne koordinatı)
  bloklar: [
    { id: "A", ad: { tr: "A Blok", en: "Block A", ru: "Корпус A" }, etiket: [975, 922] },
    { id: "B", ad: { tr: "B Blok", en: "Block B", ru: "Корпус B" }, etiket: [1515, 922] },
  ],
  // Filtrede tiplerin sırası ve kısa adları
  tipSirasi: ["1+1", "2+1", "3+1", "4+1 Dubleks"],
  tipKisaAd: { "4+1 Dubleks": "Dubleks" },

  // Daire listesindeki (daireler.js) Türkçe değerlerin çevirileri.
  // Kelime kelime uygulanır: "Deniz + Doğu" → "Sea + East"
  terimler: {
    "Deniz": { en: "Sea", ru: "Море" },
    "Doğu": { en: "East", ru: "Восток" },
    "Batı": { en: "West", ru: "Запад" },
    "Kuzey": { en: "North", ru: "Север" },
    "Güney": { en: "South", ru: "Юг" },
    "Dubleks": { en: "Duplex", ru: "Дуплекс" },
  },

  // ---------- Cephe sahnesi ----------
  // Görsel değişince: yeni dosyaları koyup yolları ve boyutu güncelleyin,
  // ardından daireler işaretleme aracıyla yeniden çizilir (bkz. README → Görselleri değiştirme).
  sahne: {
    genislik: 2400,
    yukseklik: 1340,
    gunduz: "img/d1.webp",
    gece: "img/d3.webp",
    mobilMerkezX: 1255, // telefonda açılışta ortalanacak yatay nokta
  },

  // ---------- Konum ve çevre ("Konum" sekmesi) ----------
  // Havadan görsel (drone fotoğrafı); proje ve çevre noktaları bunun üzerine işaretlenir.
  havadan: {
    gorsel: "img/d2.webp",
    genislik: 2400, yukseklik: 1340, // görselin piksel boyutu: aşağıdaki [x, y] noktaları bu ölçüdedir
    proje: [1240, 175], // binanın görseldeki yeri (proje işareti)
    mobilMerkezX: 1240, // telefonda açılışta ortalanacak yatay nokta
    // Drone videosu (mp4). Boş bırakılırsa "Drone videosu" düğmesi görünmez.
    video: "",
    videoKapak: "", // video yüklenmeden önce görünen kare (boşsa havadan görsel)
    alt: {
      tr: "Velmora Terrace Royal havadan görünüm",
      en: "Velmora Terrace Royal aerial view",
      ru: "Velmora Terrace Royal, вид с высоты",
    },
  },

  // Adres ve "Yol tarifi" düğmesi. Yol tarifi Google Haritalar'da yeni sekmede açılır;
  // sitede harita gömülmez (ziyaretçiye üçüncü taraf çerezi yüklenmez).
  // ⚠ ÖRNEK DEĞERLER: gerçek adres ve koordinatla değiştirin.
  adres: { tr: "Konyaaltı, Antalya", en: "Konyaaltı, Antalya", ru: "Коньяалты, Анталья" },
  harita: { enlem: 36.8641, boylam: 30.6345 },

  // Çevre noktaları
  //   kategori: ulasim | sehir | sahil | alisveris | saglik | egitim | kultur
  //   km: binaya uzaklık · yuru: yürüme süresi (dk) veya araba: araçla süre (dk)
  //   nokta: havadan görseldeki yeri [x, y]. Görselin dışındaysa (havalimanı gibi) o yönde
  //          görselin dışında bir nokta verin: işaret ekran kenarında yön okuyla görünür.
  //          Yazılmazsa nokta yalnızca listede görünür.
  // ⚠ ÖRNEK DEĞERLER: gerçek konuma göre ad, mesafe ve süreleri güncelleyin.
  cevre: [
    { kategori: "sahil", ad: { tr: "Sahil yürüyüş yolu", en: "Seafront promenade", ru: "Набережная" }, km: 0.05, yuru: 1, nokta: [760, 1150] },
    { kategori: "sahil", ad: { tr: "Marina", en: "Marina", ru: "Марина" }, km: 0.3, yuru: 4, nokta: [190, 830] },
    { kategori: "egitim", ad: { tr: "İlkokul ve ortaokul", en: "Primary & secondary school", ru: "Школа" }, km: 0.9, yuru: 11, nokta: [2060, 760] },
    { kategori: "saglik", ad: { tr: "Hastane", en: "Hospital", ru: "Больница" }, km: 2.8, araba: 7, nokta: [1880, 420] },
    { kategori: "alisveris", ad: { tr: "Alışveriş merkezi", en: "Shopping mall", ru: "Торговый центр" }, km: 3.5, araba: 8, nokta: [2750, 950] },
    { kategori: "sehir", ad: { tr: "Şehir merkezi", en: "City centre", ru: "Центр города" }, km: 12, araba: 20, nokta: [-400, 260] },
    { kategori: "ulasim", ad: { tr: "Havalimanı", en: "Airport", ru: "Аэропорт" }, km: 18, araba: 22, nokta: [2900, 200] },
    { kategori: "kultur", ad: { tr: "Antik kent", en: "Ancient city", ru: "Античный город" }, km: 30, araba: 35, nokta: [-400, 760] },
  ],

  // ---------- Kat manzarası ----------
  // Daire panelinde "Bu kattan manzara": bina yerinde, farklı kat yüksekliklerinde drone ile çekilen fotoğraflar.
  //   yon: daireler.js'teki cephe değeriyle aynı yazılır (Deniz, Doğu, Batı…)
  //   kat: fotoğrafın çekildiği kat yüksekliği. Daireye, katı geçmeyen en yakın fotoğraf gösterilir.
  //   src: uzantısız yol; 3 boyutu olmalı (<ad>.webp, <ad>-m.webp, <ad>-t.webp)
  // Liste boşsa bölüm görünmez. ⚠ Şimdiki görseller demo görselinden kırpılmış yer tutuculardır.
  manzara: [
    { yon: "Deniz", kat: 1, src: "img/manzara/deniz-01" },
    { yon: "Deniz", kat: 10, src: "img/manzara/deniz-10" },
    { yon: "Deniz", kat: 18, src: "img/manzara/deniz-18" },
    { yon: "Doğu", kat: 1, src: "img/manzara/dogu-01" },
    { yon: "Doğu", kat: 14, src: "img/manzara/dogu-14" },
    { yon: "Batı", kat: 1, src: "img/manzara/bati-01" },
    { yon: "Batı", kat: 14, src: "img/manzara/bati-14" },
  ],

  // Daire panelindeki örnek iç mekân görselleri.
  // Her görselin 3 boyutu olmalı: <ad>.webp (büyük), <ad>-m.webp (1200 px), <ad>-t.webp (480 px)
  icMekan: [
    { src: "img/i1", ad: { tr: "Salon", en: "Living room", ru: "Гостиная" } },
    { src: "img/i2", ad: { tr: "Mutfak", en: "Kitchen", ru: "Кухня" } },
    { src: "img/i3", ad: { tr: "Yatak odası", en: "Bedroom", ru: "Спальня" } },
  ],

  // ---------- Proje tanıtımı ("Proje" sekmesi) ----------
  // ⚠ ÖRNEK METİNLER: gerçek proje bilgisiyle değiştirin. ikon: deniz | havuz | spa | spor | cocuk | park | guvenlik | otopark | plaj | resepsiyon | bahce | akilli | peyzaj | kafe
  tanitim: {
    baslik: { tr: "Denize bakan teraslı yaşam", en: "Sea-view terrace living", ru: "Жизнь с террасой и видом на море" },
    metin: {
      tr: "Velmora Terrace Royal, Antalya sahilinde iki blokta toplanan teraslı konutlardan oluşur. Geniş balkonlar, deniz manzarası ve tam donanımlı ortak alanlarla günlük yaşamı tatile çevirir.",
      en: "Velmora Terrace Royal brings terraced homes together in two blocks on the Antalya coast. Wide balconies, sea views and fully equipped shared areas turn everyday life into a holiday.",
      ru: "Velmora Terrace Royal — террасные резиденции в двух корпусах на побережье Антальи. Просторные балконы, вид на море и полностью оснащённая инфраструктура превращают будни в отдых.",
    },
  },
  ozellikler: [
    { ikon: "deniz", ad: { tr: "Deniz manzarası", en: "Sea views", ru: "Вид на море" }, aciklama: { tr: "Konutların çoğu denize bakar.", en: "Most homes face the sea.", ru: "Большинство квартир с видом на море." } },
    { ikon: "plaj", ad: { tr: "Sahile yürüyüş", en: "Steps from the beach", ru: "Рядом с пляжем" }, aciklama: { tr: "Sahil yürüyüş yolu 1 dakika.", en: "The seafront promenade is 1 minute away.", ru: "До набережной 1 минута." } },
    { ikon: "akilli", ad: { tr: "Akıllı ev", en: "Smart home", ru: "Умный дом" }, aciklama: { tr: "Aydınlatma, iklim ve güvenlik tek uygulamada.", en: "Lighting, climate and security in one app.", ru: "Свет, климат и безопасность в одном приложении." } },
    { ikon: "peyzaj", ad: { tr: "Teraslı cephe", en: "Terraced facade", ru: "Террасный фасад" }, aciklama: { tr: "Yeşil teraslar cepheyi bahçeye çevirir.", en: "Green terraces turn the facade into a garden.", ru: "Зелёные террасы превращают фасад в сад." } },
  ],
  ortakAlanlar: [
    { ikon: "havuz", ad: { tr: "Açık ve kapalı havuz", en: "Indoor & outdoor pools", ru: "Открытый и закрытый бассейны" } },
    { ikon: "spa", ad: { tr: "Spa ve hamam", en: "Spa & hammam", ru: "Спа и хаммам" } },
    { ikon: "spor", ad: { tr: "Spor salonu", en: "Fitness centre", ru: "Тренажёрный зал" } },
    { ikon: "cocuk", ad: { tr: "Çocuk oyun alanı", en: "Children's play area", ru: "Детская площадка" } },
    { ikon: "bahce", ad: { tr: "Peyzajlı bahçeler", en: "Landscaped gardens", ru: "Ландшафтные сады" } },
    { ikon: "kafe", ad: { tr: "Kafe ve lounge", en: "Café & lounge", ru: "Кафе и лаунж" } },
    { ikon: "guvenlik", ad: { tr: "7/24 güvenlik", en: "24/7 security", ru: "Охрана 24/7" } },
    { ikon: "otopark", ad: { tr: "Kapalı otopark", en: "Covered parking", ru: "Крытая парковка" } },
    { ikon: "resepsiyon", ad: { tr: "Resepsiyon ve concierge", en: "Reception & concierge", ru: "Ресепшен и консьерж" } },
  ],

  // ---------- 360° tur ----------
  // Kareler: tur/d/0000.webp… (masaüstü) ve tur/m/0000.webp… (telefon). Kare 0 = ön cephe.
  tur: {
    klasor: "tur/v2", // Tula düzeni (araclar/tur-iyilestir.py): 144 kare, 8 keskin durak. Ham kareler: "tur" / 748 kare
    kare: 144,
    durakAra: 18, // her 18. kare durak: pusuladaki 8 yönle eşleşir; durakta keskin kare (dh/, mh/) görünür
    // Bu kareden önce kötü karelerin çıkarıldığı bir aralık var; oynatıcı iki yanı kısa bir çapraz geçişle birleştirir.
    kesit: [78],
    pusulaEtiketi: { tr: "deniz", en: "sea", ru: "море" }, // pusulada ön cephenin baktığı yön
    duraklar: [
      { derece: 0, ad: { tr: "Ön cephe · deniz", en: "Front facade · sea", ru: "Главный фасад · море" } },
      { derece: 45, ad: { tr: "Sağ ön", en: "Front right", ru: "Справа спереди" } },
      { derece: 90, ad: { tr: "Doğu cephesi", en: "East facade", ru: "Восточный фасад" } },
      { derece: 135, ad: { tr: "Sağ arka", en: "Rear right", ru: "Справа сзади" } },
      { derece: 180, ad: { tr: "Arka · giriş", en: "Rear · entrance", ru: "Тыльная сторона · вход" } },
      { derece: 225, ad: { tr: "Sol arka", en: "Rear left", ru: "Слева сзади" } },
      { derece: 270, ad: { tr: "Batı cephesi", en: "West facade", ru: "Западный фасад" } },
      { derece: 315, ad: { tr: "Sol ön", en: "Front left", ru: "Слева спереди" } },
    ],
  },

  // ---------- Önizleme ----------
  // Gerçek görseller gelip son kontroller yapılınca false yapılır.
  onizleme: true,
  onizlemeNotu: {
    tr: "Önizleme · görseller ve daire bilgileri temsilidir",
    en: "Preview · images and apartment details are illustrative",
    ru: "Предпросмотр · изображения и данные носят иллюстративный характер",
  },
};
