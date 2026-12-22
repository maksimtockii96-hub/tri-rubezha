"""Рисунки карт: фрагменты старинных картин из открытой коллекции музея Метрополитен (CC0) и свои 3D-модели.
python3 cards.py папка_картин папка_моделей папка_выхода [ключ...]
Картины: https://storage.googleapis.com/gcs-public-data--met/<номер>/0.jpg, уменьшенные до 1600 точек."""
import sys, os, numpy as np, cv2
from PIL import Image
SRC, REN, OUT = sys.argv[1:4]; ONLY = sys.argv[4:]
W, H = 600, 840
# ключ: номер картины, центр x, центр y, ширина кадра (доли картины), настройки
P = {
 'veleslava': (437389, .52, .30, .48, dict(mid=.30)), 'torvin': (437416, .555, .33, .50, dict(mid=.27)), 'agneya': (435649, .50, .235, .56, dict(tint='fire')),
 'sinitsa': (437757, .58, .42, .74), 'jester': (436616, .47, .42, .62), 'prince': (436258, .47, .24, .60),
 'clerk': (459088, .52, .44, .82), 'healer': (436867, .50, .42, .80), 'militia': (436118, .24, .55, .38), 'lynx': (435722, .44, .37, .40),
 'archers': (437183, .56, .36, .60), 'crows': (436590, .60, .47, .46, dict(crows=1)), 'drummer': (436546, .40, .42, .76),
 'engineer': (436659, .52, .40, .72), 'ola': (436642, .47, .33, .62), 'firebird': (436671, .62, .40, .52, dict(tint='phoenix')),
 'skiers': (12811, .355, .33, .34), 'bannerman': (437395, .50, .33, .60, dict(mid=.30)), 'shifter': (437418, .52, .36, .58, dict(tint='moon')),
 'smith': (13132, .44, .33, .52), 'knight': (435778, .47, .36, .70), 'falconer': (437861, .44, .40, .76),
 'icemage': (436260, .50, .40, .78, dict(tint='ice')), 'decoy': (12131, .625, .62, .28), 'burn': (438950, .60, .40, .46, dict(tint='fire')),
 'brew': (10499, .62, .42, .80, dict(tint='moon')), 'frost': (438373, .24, .50, .40, dict(tint='ice')), 'fog': (10158, .35, .62, .70, dict(fog=1)),
 'rain': (439333, .62, .50, .52, dict(rain=1)), 'clear': (436455, .55, .36, .78), 'spirit': (437395, .50, .33, .60, dict(tint='ghost')),
 'beast': (437536, .33, .62, .19), 'bear': (10158, .50, .42, .85, dict(bear=1)),
 'thrower': (437269, .40, .50, .46, dict(model='thrower')), 'tower': (437975, .55, .5, .48, dict(model='tower')),
 'ballista': (439333, .35, .5, .50, dict(model='ballista')), 'horn': (437975, .45, .5, .48, dict(model='horn')),
 'l-seer': (435984, .47, .28, .66), 'l-dawn': (438691, .53, .19, .72, dict(tint='gold')), 'l-founder': (435804, .50, .27, .74),
 'l-breaker': (436309, .52, .36, .62), 'l-judge': (435896, .50, .44, .62), 'l-owl': (436628, .42, .42, .74, dict(mid=.32)),
 'l-digger': (437508, .50, .52, .76, dict(mid=.30)), 'l-steward': (435597, .50, .38, .62),
}
sm = lambda a, s: cv2.GaussianBlur(a, (0, 0), s)
def load(n): return np.asarray(Image.open(f'{SRC}/{n}.jpg').convert('RGB'), np.float32) / 255
def crop(n, cx, cy, w):
    im = load(n); h0, w0 = im.shape[:2]; m = int(.02 * w0); cw = int(w * w0); ch = int(cw * H / W)
    if ch > h0 - 2 * m: ch = h0 - 2 * m; cw = int(ch * W / H)
    x = int(np.clip(cx * w0 - cw / 2, m, w0 - cw - m)); y = int(np.clip(cy * h0 - ch / 2, m, h0 - ch - m))
    return cv2.resize(im[y:y + ch, x:x + cw], (W, H), interpolation=cv2.INTER_AREA if cw > W else cv2.INTER_CUBIC)
lum = lambda a: a @ np.array([.3, .59, .11], np.float32)
yy, xx = np.mgrid[0:H, 0:W].astype(np.float32); xx /= W; yy /= H
def level(a, mid=.40):
    L = lum(a)[int(.12 * H):int(.75 * H), int(.15 * W):int(.85 * W)]; lo, hi = np.percentile(L, [1.5, 99.2]); a = np.clip((a - lo * .8) / max(hi - lo * .8, .05) * .95, 0, 1.05)
    L = lum(a)[int(.12 * H):int(.75 * H), int(.15 * W):int(.85 * W)]; md = np.clip(np.percentile(L, 58), .05, .8); g = np.clip(np.log(mid) / np.log(md), .5, 1.25)
    L = np.clip(lum(a), 1e-3, 1)[..., None]; return np.clip(a * (L ** g / L) ** .92, 0, 1.1)
def duo(a, stops, k):
    L = np.clip(lum(a), 0, 1); xs = [s[0] for s in stops]; c = np.stack([np.interp(L, xs, [s[1][i] for s in stops]) for i in range(3)], -1); return a * (1 - k) + c.astype(np.float32) * k
TINT = {
 'fire': ([(0, (.05, .01, .02)), (.35, (.50, .08, .03)), (.7, (.98, .50, .12)), (1, (1, .93, .62))], .42), 'phoenix': ([(0, (.04, .01, .03)), (.22, (.42, .04, .03)), (.5, (.95, .34, .05)), (.8, (1, .78, .25)), (1, (1, .97, .75))], .82),
 'ice': ([(0, (.02, .05, .10)), (.4, (.20, .38, .52)), (.75, (.66, .82, .90)), (1, (.97, 1, 1))], .55), 'moon': ([(0, (.02, .03, .08)), (.4, (.16, .28, .42)), (.75, (.60, .74, .78)), (1, (.95, 1, .95))], .48),
 'ghost': ([(0, (.01, .04, .07)), (.3, (.08, .34, .42)), (.65, (.45, .88, .88)), (1, (.95, 1, 1))], .88), 'gold': ([(0, (.06, .03, .02)), (.4, (.55, .34, .10)), (.8, (1, .85, .45)), (1, (1, .98, .85))], .25),
}
def model(a, name, blur=2.):
    m = Image.open(f'{REN}/{name}.png').resize((W, H), Image.LANCZOS); m = np.asarray(m, np.float32) / 255; al = sm(m[..., 3:], .5)[..., None]; return sm(a, blur) * (1 - al) + m[..., :3] * al
def cut(n, box, rect):
    f = f'{OUT}/_{n}.npy'
    im = load(n); h, w = im.shape[:2]; im = im[int(box[1] * h):int(box[3] * h), int(box[0] * w):int(box[2] * w)]; k = 700 / im.shape[1]; im = cv2.resize(im, None, fx=k, fy=k); u = (im * 255).astype(np.uint8)
    mk = np.zeros(u.shape[:2], np.uint8); hh, ww = mk.shape; cv2.grabCut(cv2.GaussianBlur(u, (0, 0), 2), mk, (int(rect[0] * ww), int(rect[1] * hh), int(rect[2] * ww), int(rect[3] * hh)), np.zeros((1, 65)), np.zeros((1, 65)), 6, cv2.GC_INIT_WITH_RECT)
    al = ((mk == 1) | (mk == 3)).astype(np.float32); al = cv2.erode(al, np.ones((3, 3))); return im, sm(al, 1.)
def put(a, im, al, x, y, w, rot=0, flip=False, k=1.):
    if flip: im, al = im[:, ::-1], al[:, ::-1]
    s = w / im.shape[1]; M = cv2.getRotationMatrix2D((im.shape[1] / 2, im.shape[0] / 2), rot, s); M[0, 2] += x - im.shape[1] / 2; M[1, 2] += y - im.shape[0] / 2
    i = cv2.warpAffine(im.copy(), M, (W, H), flags=cv2.INTER_AREA); m = cv2.warpAffine(al.copy(), M, (W, H), flags=cv2.INTER_AREA)[..., None] * k; return a * (1 - m) + i * m
def make(key):
    n, cx, cy, w, *o = P[key]; o = o[0] if o else {}; a = level(crop(n, cx, cy, w), o.get('mid', .37))
    if 'crows' in o:
        im = load(54640); hh, ww = im.shape[:2]; im = im[int(.1 * hh):int(.80 * hh), int(.05 * ww):int(.95 * ww)]; al = np.clip((.42 - lum(im)) / .16, 0, 1); al[:3] = al[-3:] = 0; al[:, :3] = al[:, -3:] = 0; im = im * .35
        for x, y, s, r, f in [(110, 330, 260, 5, False), (500, 170, 200, -20, True), (150, 90, 120, 10, False)]: a = put(a, im, al, x, y, s, r, f)
    if 'bear' in o:
        a = sm(a, 1.5) * .85; im, al = cut(409140, (.20, .06, .80, .80), (.06, .06, .90, .90)); im = cv2.bilateralFilter(im.astype(np.float32), 9, .12, 7); im = np.clip((im - .12) * 1.15, 0, 1) * np.array([.95, .72, .55], np.float32)
        a = put(a, im, al, 335, 500, 640)
    if 'model' in o: a = model(a, o['model'])
    if 'fog' in o:
        rng = np.random.default_rng(4); f = sum(cv2.resize(rng.random((3 * 2 ** i, 2 * 2 ** i)).astype(np.float32), (W, H), interpolation=cv2.INTER_CUBIC) / 2 ** i for i in range(5)); f = (f - f.min()) / np.ptp(f)
        d = np.clip(.25 + .75 * f + .55 * (yy - .45), 0, .93)[..., None]; a = (a * .5 + lum(a)[..., None] * .5) * (1 - d) + np.array([.80, .86, .88], np.float32) * d
    if 'tint' in o: a = duo(a, *TINT[o['tint']])
    if 'rain' in o:
        a = duo(a, TINT['moon'][0], .35) * .92; rng = np.random.default_rng(2); r = np.zeros((H, W), np.float32)
        for _ in range(420): x, y, l = rng.integers(-60, W), rng.integers(-60, H), rng.integers(25, 80); cv2.line(r, (int(x), int(y)), (int(x + l * .28), int(y + l)), float(rng.uniform(.15, .55)), 1, cv2.LINE_AA)
        a = a + sm(r, .6)[..., None] * np.array([.75, .88, .95], np.float32)
    # Общая гамма: холодные тени, тёплый свет, чёткость, мягкая виньетка
    L = np.clip(lum(a), 0, 1)[..., None]; a = a * (1 + (np.array([1.07, 1.0, .90], np.float32) - 1) * L) + np.array([-.006, .008, .024], np.float32) * (1 - L) ** 2
    g = lum(a)[..., None]; a = g + (a - g) * .98; a = a + .22 * (a - sm(a, 1.6)) + .15 * (a - sm(a, 24))
    a = np.clip(a, 0, 1); a = a * a * (3 - 2 * a) * .35 + a * .65
    a = a * (1 - .55 * np.clip(np.hypot((xx - .5) * 1.1, yy - .45) * 1.5 - .42, 0, 1)[..., None] ** 1.4)
    Image.fromarray((np.clip(a, 0, 1) * 255).astype(np.uint8)).resize((400, 560), Image.LANCZOS).save(f'{OUT}/{key}.webp', quality=80, method=6)
if __name__ == '__main__':
    os.makedirs(OUT, exist_ok=True)
    for k in ONLY or P: make(k)
