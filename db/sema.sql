-- Velmora / daire seçici veritabanı (Cloudflare D1 = SQLite)
-- Yerelde araclar/gelistirme-sunucusu.mjs bu dosyayı otomatik uygular.
-- Yayında: npx wrangler d1 execute <veritabani-adi> --remote --file=db/sema.sql

-- İletişim formu başvuruları. Birden fazla proje aynı veritabanını paylaşabilir (proje sütunu).
CREATE TABLE IF NOT EXISTS basvurular (
  id              INTEGER PRIMARY KEY AUTOINCREMENT,
  zaman           TEXT    NOT NULL,              -- ISO 8601, UTC
  proje           TEXT    NOT NULL,              -- proje.js → kod
  ad              TEXT    NOT NULL,
  telefon         TEXT    NOT NULL,
  eposta          TEXT,
  tercih          TEXT    NOT NULL,              -- whatsapp | telefon | eposta
  daireler        TEXT,                          -- virgülle ayrılmış daire numaraları
  mesaj           TEXT,
  dil             TEXT    NOT NULL,              -- tr | en | ru
  kaynak          TEXT,                          -- genel | daire | karsilastirma
  kvkk_onay       INTEGER NOT NULL,              -- 1: aydınlatma metni onaylandı
  aydinlatma_surum TEXT,                         -- onaylanan metnin sürümü (ispat için)
  pazarlama_onay  INTEGER NOT NULL DEFAULT 0,    -- 1: ticari ileti izni verildi
  sayfa           TEXT,
  ip_ozet         TEXT,                          -- IP adresinin tuzlu SHA-256 özeti (IP'nin kendisi saklanmaz)
  durum           TEXT    NOT NULL DEFAULT 'yeni', -- yeni | arandi | kapandi (yönetim panelinde güncellenir)
  yonetim_notu    TEXT,                          -- satış ekibinin notu (yalnızca panelde görünür)
  guncelleme      TEXT,
  guncelleyen     INTEGER                        -- kullanicilar.id
);
CREATE INDEX IF NOT EXISTS ix_basvurular_ip    ON basvurular (ip_ozet, zaman);
CREATE INDEX IF NOT EXISTS ix_basvurular_proje ON basvurular (proje, zaman);

-- ---------- Yönetim paneli (Faz 3) ----------

-- Panel kullanıcıları. Şifreler PBKDF2-SHA256 ile özetlenir; şifrenin kendisi saklanmaz.
-- Kullanıcı eklemek için: node araclar/kullanici.mjs ekle <eposta> "<Ad Soyad>"
CREATE TABLE IF NOT EXISTS kullanicilar (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  eposta      TEXT    NOT NULL UNIQUE COLLATE NOCASE,
  ad          TEXT    NOT NULL,
  sifre_ozet  TEXT    NOT NULL,                  -- pbkdf2$<tekrar>$<tuz>$<özet>
  aktif       INTEGER NOT NULL DEFAULT 1,
  olusturma   TEXT    NOT NULL,
  son_giris   TEXT
);

-- Açık oturumlar. Tarayıcıdaki çerezin yalnızca SHA-256 özeti saklanır.
CREATE TABLE IF NOT EXISTS oturumlar (
  belirtec_ozet TEXT    PRIMARY KEY,
  kullanici_id  INTEGER NOT NULL,
  olusturma     TEXT    NOT NULL,
  bitis         TEXT    NOT NULL
);

-- Giriş denemeleri: kaba kuvvet saldırısına karşı sınır ve denetim kaydı.
CREATE TABLE IF NOT EXISTS giris_denemeleri (
  id        INTEGER PRIMARY KEY AUTOINCREMENT,
  zaman     TEXT    NOT NULL,
  ip_ozet   TEXT    NOT NULL,
  eposta    TEXT,
  basarili  INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS ix_giris_ip     ON giris_denemeleri (ip_ozet, zaman);
CREATE INDEX IF NOT EXISTS ix_giris_eposta ON giris_denemeleri (eposta, zaman);

-- Panelden değiştirilen daire durumları. Burada kaydı olmayan daire,
-- proje/daireler.js içindeki ilk durumunu korur.
CREATE TABLE IF NOT EXISTS daire_durumlari (
  proje       TEXT    NOT NULL,
  daire       TEXT    NOT NULL,
  durum       TEXT    NOT NULL,                  -- satilik | opsiyon | satildi
  aciklama    TEXT,                              -- iç not, ör. "Opsiyon: A. Yılmaz, 20 Ara'ya kadar" (sitede görünmez)
  guncelleme  TEXT    NOT NULL,
  guncelleyen INTEGER,
  PRIMARY KEY (proje, daire)
);

-- Her durum değişikliğinin kaydı: kim, ne zaman, neyi neye çevirdi.
CREATE TABLE IF NOT EXISTS durum_gecmisi (
  id           INTEGER PRIMARY KEY AUTOINCREMENT,
  zaman        TEXT    NOT NULL,
  proje        TEXT    NOT NULL,
  daire        TEXT    NOT NULL,
  eski         TEXT,
  yeni         TEXT    NOT NULL,
  aciklama     TEXT,
  kullanici_id INTEGER
);
CREATE INDEX IF NOT EXISTS ix_gecmis_proje ON durum_gecmisi (proje, zaman);
