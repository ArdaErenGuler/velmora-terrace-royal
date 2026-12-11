/* ffmpeg yardımcıları (görsel ve 360° hazırlık betikleri kullanır).
   ffmpeg kurulu olmalıdır:  winget install Gyan.FFmpeg */
import { spawn, spawnSync } from "node:child_process";
import { readdirSync, statSync } from "node:fs";
import path from "node:path";

export const GORSEL_UZANTI = /\.(png|jpe?g|tiff?|webp|bmp|exr)$/i;
export const VIDEO_UZANTI = /\.(mp4|mov|m4v|mkv|webm|avi)$/i;

export function ffmpegVarMi() {
  const r = spawnSync("ffmpeg", ["-hide_banner", "-encoders"], { encoding: "utf8" });
  if (r.error) return "ffmpeg bulunamadı. Kurmak için: winget install Gyan.FFmpeg (sonra terminali yeniden açın)";
  if (!/libwebp/.test(r.stdout)) return "Kurulu ffmpeg WebP desteklemiyor (libwebp yok). 'full' sürümü kurun: winget install Gyan.FFmpeg";
  return null;
}

export function calistir(arglar, { sessiz = true } = {}) {
  return new Promise((ok, hata) => {
    const p = spawn("ffmpeg", ["-hide_banner", "-v", sessiz ? "error" : "info", "-y", ...arglar], { stdio: ["ignore", "pipe", "pipe"] });
    let err = "";
    p.stderr.on("data", (d) => { err += d; });
    p.on("error", hata);
    p.on("close", (kod) => (kod === 0 ? ok(err) : hata(new Error(err.trim() || `ffmpeg çıkış kodu ${kod}`))));
  });
}

export function boyut(dosya) {
  const r = spawnSync("ffprobe", ["-v", "error", "-select_streams", "v:0", "-show_entries", "stream=width,height", "-of", "csv=p=0", dosya], { encoding: "utf8" });
  const [w, h] = (r.stdout || "").trim().split(",").map(Number);
  if (!w || !h) throw new Error(`Görsel okunamadı: ${dosya}`);
  return { w, h };
}

export function sure(dosya) {
  const r = spawnSync("ffprobe", ["-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", dosya], { encoding: "utf8" });
  return Number((r.stdout || "").trim());
}

// İki görselin benzerliği (SSIM, 1 = aynı). 360° döngü dikişi kontrolü için.
export async function benzerlik(a, b, genislik = 640) {
  const cikti = await calistir(["-i", a, "-i", b, "-lavfi", `[0]scale=${genislik}:-2[x];[1]scale=${genislik}:-2[y];[x][y]ssim`, "-f", "null", "-"], { sessiz: false });
  const m = cikti.match(/All:([\d.]+)/);
  return m ? Number(m[1]) : NaN;
}

// "kare 10.png" < "kare 9.png" sorununu önleyen doğal sıralama
export const dogalSirala = (a, b) => a.localeCompare(b, "tr", { numeric: true, sensitivity: "base" });

export function gorselleriListele(klasor) {
  return readdirSync(klasor).filter((f) => GORSEL_UZANTI.test(f) && statSync(path.join(klasor, f)).isFile()).sort(dogalSirala).map((f) => path.join(klasor, f));
}

export const kb = (dosya) => `${Math.round(statSync(dosya).size / 1024)} KB`;
