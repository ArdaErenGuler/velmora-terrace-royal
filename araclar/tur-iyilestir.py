"""360° kare dizisini iyileştirir: kötü kareleri çıkarır, büyütür ve netleştirir.

Kaynak kare dizisi düşük çözünürlüklü (1280x720) ve bazı karelerde yapay zekâ kaynaklı sorunlar var
(klipler arası çapraz geçiş hayaletleri, bozulan cephe deseni). Bu betik:
  1. --at ile verilen kare aralıklarını çıkarır (başlangıç-bitiş, ikisi de dahil)
  2. Kalan kareleri yeniden numaralar (0000, 0001, ...)
  3. Lanczos ile büyütür, ardından hafif netleştirme (unsharp) uygular
  4. WebP olarak yeni bir klasöre yazar; eski klasöre dokunmaz

Kullanım:
  python araclar/tur-iyilestir.py --kaynak tur --cikti tur/20261215 --at 314-478
  Seçenekler: --d 1920 (masaüstü genişliği)  --m 1024 (telefon)  --kalite 76  --guc 0.7 (netleştirme)

Not: Büyütme yeni ayrıntı üretmez; yalnızca ekrana gerilen karenin yumuşak görünmesini azaltır.
Gerçek netlik için render firmasından yüksek çözünürlüklü kare dizisi istenmelidir.
"""
import argparse, os, sys, json
from multiprocessing import Pool
import cv2
import numpy as np

ap = argparse.ArgumentParser()
ap.add_argument("--kaynak", default="tur")
ap.add_argument("--cikti", required=True)
ap.add_argument("--at", default="", help="çıkarılacak aralıklar, örn. 314-478,600-610")
ap.add_argument("--d", type=int, default=1920)
ap.add_argument("--m", type=int, default=1024)
ap.add_argument("--kalite", type=int, default=76)
ap.add_argument("--guc", type=float, default=0.7)
ap.add_argument("--sadece", default="", help="yalnızca d veya m klasörünü yeniden üret (çıktı klasörü dolu olabilir)")
ap.add_argument("--deneme", type=int, default=-1, help="yalnızca bu kareyi işle (karşılaştırma için)")
a = ap.parse_args()


def aralik(s):
    r = []
    for p in filter(None, s.split(",")):
        x, y = p.split("-")
        r.append((int(x), int(y)))
    return r


def say(klasor):
    return len([f for f in os.listdir(klasor) if f.endswith(".webp")])


N = say(os.path.join(a.kaynak, "d"))
atilan = set()
for x, y in aralik(a.at):
    atilan.update(range(x, y + 1))
kalan = [i for i in range(N) if i not in atilan]


def isle(args):
    yeni, eski, tur, genislik = args
    src = os.path.join(a.kaynak, tur, "%04d.webp" % eski)
    im = cv2.imread(src, cv2.IMREAD_COLOR)
    h, w = im.shape[:2]
    if genislik > w:
        im = cv2.resize(im, (genislik, round(h * genislik / w)), interpolation=cv2.INTER_LANCZOS4)
    # Unsharp: ince ayrıntıyı belirginleştirir, parlak kenarlarda halo yapmasın diye düşük yarıçap
    bulanik = cv2.GaussianBlur(im, (0, 0), 1.1)
    im = cv2.addWeighted(im, 1 + a.guc, bulanik, -a.guc, 0)
    cikti = os.path.join(a.cikti, tur)
    os.makedirs(cikti, exist_ok=True)
    cv2.imwrite(os.path.join(cikti, "%04d.webp" % yeni), im, [cv2.IMWRITE_WEBP_QUALITY, a.kalite])
    return yeni


def main():
    if a.deneme >= 0:
        for tur, g in (("d", a.d),):
            isle((0, a.deneme, tur, g))
        print("deneme kare yazıldı:", os.path.join(a.cikti, "d", "0000.webp"))
        return

    if not a.sadece and os.path.isdir(a.cikti) and os.listdir(a.cikti):
        sys.exit("Çıktı klasörü dolu: " + a.cikti)

    isler = []
    for tur, g in (("d", a.d), ("m", a.m)):
        if a.sadece and tur != a.sadece:
            continue
        isler += [(yeni, eski, tur, g) for yeni, eski in enumerate(kalan)]
    with Pool(max(1, (os.cpu_count() or 4) - 1)) as p:
        for k, _ in enumerate(p.imap_unordered(isle, isler, chunksize=8)):
            if k % 200 == 0:
                print(f"{k}/{len(isler)}", flush=True)

    # Çıkarılan aralıkların yeni numaralarda nereye denk geldiği (kesit noktaları)
    kesit = []
    for x, y in aralik(a.at):
        kesit.append(sum(1 for i in kalan if i < x))
    json.dump({"kare": len(kalan), "kesit": kesit, "atilan": a.at}, open(os.path.join(a.cikti, "bilgi.json"), "w"))
    print("Bitti. kare:", len(kalan), "kesit:", kesit)


if __name__ == "__main__":
    main()
