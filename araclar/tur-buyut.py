"""Durak karelerini yapay zekâ ile (Real-ESRGAN x4, ONNX) büyütür: yeni ayrıntı üretir, yalnızca keskinleştirme değildir.
Kullanım: python araclar/tur-buyut.py --model x4.onnx --kare-klasoru <ham 720p kareler> --cikti tur/v2 --duraklar 18:<ham no>,36:<ham no>...
Her durak için 2560 px (masaüstü, dh/) ve 1280 px (telefon, mh/) yazar."""
import argparse, os, sys, time
import cv2, numpy as np, onnxruntime as ort

ap = argparse.ArgumentParser()
ap.add_argument("--model", required=True)
ap.add_argument("--girdi", required=True, help="ham kare (png/webp)")
ap.add_argument("--cikti", required=True, help="çıktı dosyası (webp)")
ap.add_argument("--genislik", type=int, default=2560)
ap.add_argument("--kalite", type=int, default=82)
a = ap.parse_args()

T, OV, S = 128, 16, 4
sess = ort.InferenceSession(a.model, providers=["CPUExecutionProvider"])
inp = sess.get_inputs()[0].name
img = cv2.imread(a.girdi, cv2.IMREAD_COLOR)
h, w = img.shape[:2]
pad = cv2.copyMakeBorder(img, OV, OV + T, OV, OV + T, cv2.BORDER_REFLECT)
out = np.zeros(((h + 2 * T) * S, (w + 2 * T) * S, 3), np.float32)
step = T - 2 * OV
t0 = time.time()
for y in range(0, h, step):
    for x in range(0, w, step):
        tile = pad[y:y + T, x:x + T, ::-1].astype(np.float32) / 255
        r = sess.run(None, {inp: tile.transpose(2, 0, 1)[None]})[0][0].transpose(1, 2, 0)
        r = r[OV * S:(T - OV) * S, OV * S:(T - OV) * S]
        out[y * S:y * S + r.shape[0], x * S:x * S + r.shape[1]] = r
out = (np.clip(out[:h * S, :w * S, ::-1], 0, 1) * 255).astype(np.uint8)
gw = a.genislik
res = cv2.resize(out, (gw, round(gw * h / w)), interpolation=cv2.INTER_AREA)
cv2.imwrite(a.cikti, res, [cv2.IMWRITE_WEBP_QUALITY, a.kalite])
print("tamam", a.cikti, res.shape[1], "x", res.shape[0], round(time.time() - t0), "sn", os.path.getsize(a.cikti) // 1024, "KB")
