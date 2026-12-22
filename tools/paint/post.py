"""Живописная обработка рендера: мазки (обобщённый фильтр Кувахары), цвет, холст. post.py вход.png выход.jpg [радиус]"""
import sys, numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter, zoom
from scipy.signal import fftconvolve
def kuwahara(im, r, q=6, N=8):
    k = 2 * r + 1; y, x = np.mgrid[-r:r + 1, -r:r + 1]; a = np.arctan2(y, x); d = np.hypot(x, y)
    num = np.zeros_like(im); den = np.zeros(im.shape[:2] + (1,), np.float32); pad = np.pad(im, ((r, r), (r, r), (0, 0)), 'reflect')
    for i in range(N):
        da = np.abs((a - 2 * np.pi * i / N + np.pi) % (2 * np.pi) - np.pi); w = np.clip(1.25 - da / (np.pi / N) * .75, 0, 1) * np.exp(-(d / (r * .62)) ** 2); w[r, r] = .35; w = (w / w.sum()).astype(np.float32)
        m = np.stack([fftconvolve(pad[..., c], w, 'valid') for c in range(3)], -1); s = np.stack([fftconvolve(pad[..., c] ** 2, w, 'valid') for c in range(3)], -1)
        v = np.sqrt(np.clip(s - m * m, 0, None).sum(-1, keepdims=True)) * 255; g = 1 / (1 + v ** q * .02); num += m * g; den += g
    return num / den
src, out = sys.argv[1:3]; r = int(sys.argv[3]) if len(sys.argv) > 3 else 5
im = np.asarray(Image.open(src).convert('RGB'), np.float32) / 255
H, W = im.shape[:2]; rng = np.random.default_rng(3)
p = kuwahara(im, r); f = kuwahara(im, max(2, r // 2))
# крупный мазок на фоне и краях, мелкий в центре, где лицо
y, x = np.mgrid[0:H, 0:W]; foc = np.exp(-(((x / W - .5) / .26) ** 2 + ((y / H - .42) / .24) ** 2))[..., None]
p = p * (1 - foc * .8) + f * foc * .8
p = p + .55 * (p - gaussian_filter(p, (1.6, 1.6, 0)))
# виньетка, тёплый свет, рельеф краски
v = 1 - .42 * np.clip(np.hypot((x / W - .5) * 1.15, (y / H - .45)) * 1.45 - .35, 0, 1)[..., None] ** 1.3
p = p * v
L = p.mean(-1); st = gaussian_filter(rng.standard_normal((H, W)), (1.0, 3.2)); st2 = gaussian_filter(rng.standard_normal((H, W)), (3.2, 1.0)); t = np.where(gaussian_filter(rng.standard_normal((H, W)), 14) > 0, st, st2); t /= t.std()
p = p * (1 + .022 * t[..., None]) ; p = np.clip(p, 0, 1)
g = p.mean(-1, keepdims=True); p = g + (p - g) * 1.06; p = p * (1 - .06) + np.array([.055, .042, .03]) * 1.0
Image.fromarray((np.clip(p, 0, 1) * 255).astype(np.uint8)).save(out, quality=88)
