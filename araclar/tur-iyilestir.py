"""360° kare dizisini Tula düzenine çevirir: az kare, hafif ara kareler, keskin duraklar.

Tula'nın turu 135 kare: ara kareler küçük (~90 KB), her 15. kare "durak" ve büyük. Hareket sırasında küçük kare
göze batmaz, durunca keskin kare görünür. Toplam ~18 MB, hepsi açılışta iner. Bu betik aynısını yapar:

  1. --at ile verilen kare aralıklarını çıkarır (bozuk/hayalet kareler; başlangıç-bitiş, ikisi de dahil)
  2. Kalanlardan her --her. kareyi alır (örn. 4 → 583 yerine ~146 kare), yeniden numaralar
  3. Ara kareler (d/, m/): düşük boyut ve kalite, hafif netleştirme
  4. Her --durak. kare (durak) ayrıca büyük ve keskin yazılır (dh/, mh/)
  5. bilgi.json: kare sayısı, kesit noktaları, durak numaraları (proje.js'e yazılacak)

Kullanım:
  python araclar/tur-iyilestir.py --kaynak tur --cikti tur/v2 --at 314-478 --kare 144 --durak 18
  (144 kare / 18 = 8 durak: pusuladaki 8 yönle eşleşir)

Kaynak 720p olduğu için büyütme yeni ayrıntı üretmez; durak karelerinin keskin görünmesi netleştirmeden gelir.
Gerçek render gelince (3840 px) aynı betik, --dh 2560 gibi değerlerle yine çalışır.
"""
import argparse, os, sys, json
from multiprocessing import Pool
import cv2

ap = argparse.ArgumentParser()
ap.add_argument("--kaynak", default="tur")
ap.add_argument("--cikti", required=True)
ap.add_argument("--at", default="")
ap.add_argument("--her", type=int, default=4)
ap.add_argument("--kare", type=int, default=0, help="hedef kare sayısı; verilirse kalanlardan eşit aralıkla seçilir (--her yerine)")
ap.add_argument("--durak", type=int, default=16)
ap.add_argument("--d", type=int, default=1280, help="masaüstü ara kare genişliği")
ap.add_argument("--m", type=int, default=960, help="telefon ara kare genişliği")
ap.add_argument("--dh", type=int, default=1920, help="masaüstü durak kare genişliği")
ap.add_argument("--mh", type=int, default=1280, help="telefon durak kare genişliği")
ap.add_argument("--kalite", type=int, default=50)
ap.add_argument("--dkalite", type=int, default=80)
ap.add_argument("--guc", type=float, default=0.15)
ap.add_argument("--dguc", type=float, default=0.6)
a = ap.parse_args()


def aralik(s):
    r = []
    for p in filter(None, s.split(",")):
        x, y = p.split("-")
        r.append((int(x), int(y)))
    return r


N = len([f for f in os.listdir(os.path.join(a.kaynak, "d")) if f.endswith(".webp")])
atilan = set()
for x, y in aralik(a.at):
    atilan.update(range(x, y + 1))
kalan = [i for i in range(N) if i not in atilan]
secili = [kalan[round(i * len(kalan) / a.kare)] for i in range(a.kare)] if a.kare else kalan[:: max(1, a.her)]


def isle(args):
    yeni, eski, klasor, genislik, kalite, guc = args
    im = cv2.imread(os.path.join(a.kaynak, "d", "%04d.webp" % eski), cv2.IMREAD_COLOR)
    h, w = im.shape[:2]
    if genislik != w:
        im = cv2.resize(im, (genislik, round(h * genislik / w)),
                        interpolation=cv2.INTER_LANCZOS4 if genislik > w else cv2.INTER_AREA)
    if guc:
        im = cv2.addWeighted(im, 1 + guc, cv2.GaussianBlur(im, (0, 0), 1.1), -guc, 0)
    cikti = os.path.join(a.cikti, klasor)
    os.makedirs(cikti, exist_ok=True)
    cv2.imwrite(os.path.join(cikti, "%04d.webp" % yeni), im, [cv2.IMWRITE_WEBP_QUALITY, kalite])
    return yeni


def main():
    if os.path.isdir(a.cikti) and os.listdir(a.cikti):
        sys.exit("Çıktı klasörü dolu: " + a.cikti)
    duraklar = [k for k in range(len(secili)) if k % a.durak == 0]
    isler = []
    for k, eski in enumerate(secili):
        isler.append((k, eski, "d", a.d, a.kalite, a.guc))
        isler.append((k, eski, "m", a.m, a.kalite, a.guc))
        if k in duraklar:
            isler.append((k, eski, "dh", a.dh, a.dkalite, a.dguc))
            isler.append((k, eski, "mh", a.mh, a.dkalite, a.dguc))
    with Pool(max(1, (os.cpu_count() or 4) - 1)) as p:
        for k, _ in enumerate(p.imap_unordered(isle, isler, chunksize=6)):
            if k % 100 == 0:
                print(f"{k}/{len(isler)}", flush=True)
    # Çıkarılan aralıkların yeni numaralarda nereye denk geldiği: bu kareden ÖNCE atlama var
    kesit = [sum(1 for e in secili if e < x) for x, _ in aralik(a.at)]
    json.dump({"kare": len(secili), "kesit": kesit, "duraklar": duraklar, "her": a.her, "atilan": a.at},
              open(os.path.join(a.cikti, "bilgi.json"), "w"))
    print("Bitti. kare:", len(secili), "kesit:", kesit, "duraklar:", duraklar)


if __name__ == "__main__":
    main()
