/* Yerel veritabanı: Cloudflare D1'in küçük bir taklidi (Node'un yerleşik SQLite'ı ile).
   Geliştirme sunucusu ve kullanıcı aracı bunu paylaşır. Dosya: .yerel/gelistirme.sqlite */
import { readFileSync, mkdirSync } from "node:fs";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";

export const KOK = path.resolve(import.meta.dirname, "..");
const YEREL = path.join(KOK, ".yerel");
mkdirSync(YEREL, { recursive: true });

export const db = new DatabaseSync(path.join(YEREL, "gelistirme.sqlite"));
db.exec(readFileSync(path.join(KOK, "db", "sema.sql"), "utf8"));

const duz = (r) => (r ? { ...r } : r);

// D1 arayüzü: prepare(sql).bind(...).run() / first() / all(), batch([...])
export const D1 = {
  prepare(sql) {
    const st = db.prepare(sql);
    const bagla = (args = []) => {
      const calistir = () => { const r = st.run(...args); return { success: true, meta: { last_row_id: Number(r.lastInsertRowid), changes: r.changes } }; };
      return {
        bind: (...a) => bagla(a),
        run: async () => calistir(),
        first: async (sutun) => { const row = st.get(...args); return row ? (sutun ? row[sutun] : duz(row)) : null; },
        all: async () => ({ success: true, results: st.all(...args).map(duz) }),
        _calistir: calistir,
      };
    };
    return bagla();
  },
  // D1 gibi: ya hepsi ya hiçbiri
  async batch(komutlar) {
    db.exec("BEGIN");
    try {
      const sonuc = komutlar.map((k) => k._calistir());
      db.exec("COMMIT");
      return sonuc;
    } catch (e) {
      db.exec("ROLLBACK");
      throw e;
    }
  },
};
