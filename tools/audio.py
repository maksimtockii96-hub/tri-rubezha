"""Музыка и звуки «Трёх рубежей»: всё сочинено и синтезировано здесь, без чужих записей.
Запуск: python3 tools/audio.py (нужны numpy, scipy и ffmpeg). Пишет mp3 в src/audio."""
import numpy as np, subprocess, os, tempfile
from scipy.signal import lfilter, butter, fftconvolve
from scipy.io import wavfile
SR = 32000
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'src', 'audio')
rng = np.random.default_rng(7)
N = {'C': 0, 'D': 2, 'E': 4, 'F': 5, 'G': 7, 'A': 9, 'B': 11}
hz = lambda n: 440 * 2 ** ((N[n[0]] + 12 * int(n[-1]) - 57 + (1 if '#' in n else 0)) / 12)
tt = lambda d: np.arange(int(d * SR)) / SR
def filt(x, f, kind): b, a = butter(2, np.array(f) / (SR / 2), kind); return lfilter(b, a, x)
def env(d, a=.005, r=None):
    t = tt(d); e = np.minimum(1, t / a); r = r or d * .7
    return e * np.exp(-t / r * 4)
def noise(d): return rng.standard_normal(int(d * SR))
def pluck(f, d=1.6, bright=.5):
    p = int(round(SR / f - .5)); n = int(d * SR)
    x = np.zeros(n); b = filt(rng.uniform(-1, 1, p * 3), 900 + 5000 * bright, 'low')[p:2 * p]; x[:p] = b - b.mean()
    a = np.zeros(p + 2); a[0] = 1; g = .996 if f < 300 else .993; a[p] = -g * .5; a[p + 1] = -g * .5
    y = lfilter([1], a, x)
    body = filt(y, [180, 420], 'band') * .5
    y = (y + body) * np.minimum(1, tt(d)[::-1][:n] / .08)
    return y / (np.abs(y).max() + 1e-9)
def flute(f, d):
    d += .08; t = tt(d); vib = 1 + .005 * np.sin(2 * np.pi * 5.1 * t) * np.clip((t - .18) / .3, 0, 1)
    ph = 2 * np.pi * np.cumsum(f * vib) / SR
    y = np.sin(ph) + .28 * np.sin(2 * ph) + .1 * np.sin(3 * ph) + .03 * np.sin(4 * ph)
    br = filt(noise(d), [f * .9, min(f * 2.4, 9000)], 'band') * .22
    e = np.clip(t / .06, 0, 1) * np.clip((d - t) / .09, 0, 1)
    return (y + br) * e * .6
def fiddle(f, d):
    d += .1; t = tt(d); vib = 1 + .006 * np.sin(2 * np.pi * 5.6 * t + .5) * np.clip((t - .12) / .25, 0, 1)
    ph = 2 * np.pi * np.cumsum(f * vib) / SR
    y = sum(np.sin(k * ph) / k ** 1.15 for k in range(1, 12) if k * f < SR * .45)
    y = filt(y, [250, 3400], 'band') + filt(noise(d), [2000, 5000], 'band') * .03
    e = np.clip(t / .09, 0, 1) * np.clip((d - t) / .11, 0, 1)
    return y * e * .55
def drum(d=.5, f=82, v=1):
    t = tt(d); return v * (np.sin(2 * np.pi * (f * t + 14 * (1 - np.exp(-t * 28)) / 6)) * np.exp(-t * 11) + filt(noise(d), 1400, 'low') * np.exp(-t * 60) * .5)
def tick(d=.12): return filt(noise(d), [3000, 7000], 'band') * np.exp(-tt(d) * 55)
def ir(d, lo=3500):
    n = noise(d) * np.exp(-tt(d) * 5.5 / d); return filt(n, lo, 'low') / 14
def verb(x, d=1.4, wet=.3): r = fftconvolve(x, ir(d)); y = np.zeros(len(r)); y[:len(x)] = x; return y + wet * r
def put(buf, x, at, v=1):
    i = int(at * SR); j = min(len(buf), i + len(x)); 
    if j > i: buf[i:j] += x[:j - i] * v
def save(name, x, peak=.8, br='64k'):
    x = np.asarray(x); x = x / np.abs(x).max() * peak
    if x.ndim == 1: x[-400:] *= np.linspace(1, 0, 400)
    with tempfile.NamedTemporaryFile(suffix='.wav') as f:
        wavfile.write(f.name, SR, (x * 32767).astype(np.int16))
        subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', f.name, '-b:a', br, os.path.join(OUT, name + '.mp3')], check=True)

# ---------- Музыка: «Зимний тракт», ре дорийский, 6/8 ----------
A = '''D5:3 A4:2 B4:1|C5:2 B4:1 A4:3|F4:2 G4:1 A4:2 F4:1|G4:3 E4:3|D5:3 A4:2 B4:1|C5:2 D5:1 E5:3|F5:2 E5:1 C5:2 B4:1|D5:6'''
B = '''F5:2 F5:1 E5:2 D5:1|C5:3 A4:3|G4:2 A4:1 B4:2 C5:1|A4:6|F5:2 G5:1 A5:2 G5:1|E5:3 C5:3|D5:2 C5:1 B4:2 G4:1|A4:4 C5:2'''
CA = ['Dm', 'Am', 'Dm', 'C', 'Dm', 'Am', 'F', 'Dm']; CB = ['Dm', 'F', 'G', 'Am', 'Dm', 'C', 'G', 'Am']
CH = {'Dm': ['D3', 'A3', 'D4', 'F4'], 'Am': ['A2', 'E3', 'A3', 'C4'], 'C': ['C3', 'G3', 'C4', 'E4'], 'F': ['F2', 'C3', 'A3', 'C4'], 'G': ['G2', 'D3', 'G3', 'B3']}
E8 = .225; BAR = 6 * E8
def music():
    plan = [('I', None, ''), ('A', 'lute', 's'), ('A', 'flute', 's'), ('B', 'flute', 'm'), ('A', 'fiddle', 'm'), ('B', 'both', 'd'), ('A', 'both', 'd'), ('I', None, 'o')]
    bars = sum(4 if p[0] == 'I' else 8 for p in plan); L = int((bars * BAR + 3.5) * SR)
    ch = {k: np.zeros(L) for k in ('lute', 'mel', 'fid', 'drone', 'perc')}
    pos = 0
    for sec, who, dens in plan:
        chords = ['Dm', 'Dm', 'Am', 'Dm'] if sec == 'I' else CA if sec == 'A' else CB
        for i, c in enumerate(chords):
            t0 = pos + i * BAR; h = CH[c]
            pat = [0, 2, 3, 1, 3, 2] if i % 2 == 0 else [0, 2, 1, 3, 2, 3]
            for k, q in enumerate(pat):
                if dens == 'o' and i == 3 and k > 0: break
                put(ch['lute'], pluck(hz(h[q]), 1.5, .35), t0 + k * E8 + rng.uniform(0, .012), (.55 if k in (0, 3) else .34) * rng.uniform(.88, 1.06))
            if dens in ('m', 'd'):
                put(ch['perc'], drum(), t0, .75); put(ch['perc'], drum(.35, 105), t0 + 3 * E8, .42)
                if dens == 'd':
                    put(ch['perc'], drum(.3, 105), t0 + 5 * E8, .3)
                    for k in (0, 2, 3, 5): put(ch['perc'], tick(), t0 + k * E8, .2)
        if who:
            t = pos
            for tok in (A if sec == 'A' else B).replace('|', ' ').split():
                n, l = tok.split(':'); d = int(l) * E8; f = hz(n)
                if who == 'lute': put(ch['lute'], pluck(f, 1.8, .75), t, .75)
                if who in ('flute', 'both'): put(ch['mel'], flute(f, d), t, .5)
                if who in ('fiddle', 'both'): put(ch['fid'], fiddle(f / (2 if who == 'both' else 1), d), t, .5 if who == 'fiddle' else .3)
                t += d
        pos += len(chords) * BAR
    t = np.arange(L) / SR
    for f, v in ((hz('D2'), .5), (hz('A2'), .35), (hz('D3'), .2)):
        ch['drone'] += v * sum(np.sin(2 * np.pi * f * k * (1 + .0007 * (k % 3 - 1)) * t + k) / k ** 1.3 for k in range(1, 7))
    ch['drone'] = filt(ch['drone'], 700, 'low') * (.75 + .25 * np.sin(2 * np.pi * t / 7.3)) * np.clip(t / 4, 0, 1) * np.clip((bars * BAR - t) / 4, 0, 1)
    g = {'lute': .9, 'mel': .42, 'fid': .36, 'drone': .1, 'perc': .5}; pan = {'lute': -.3, 'mel': .25, 'fid': -.05, 'drone': 0, 'perc': .1}
    mix = np.zeros((L, 2)); send = np.zeros(L)
    for k, x in ch.items():
        mix[:, 0] += x * g[k] * np.sqrt((1 - pan[k]) / 2); mix[:, 1] += x * g[k] * np.sqrt((1 + pan[k]) / 2); send += x * g[k] * (.15 if k in ('drone', 'perc') else 1)
    for c in (0, 1): mix[:, c] += .3 * fftconvolve(send, ir(2.2, 2800))[:L]
    mix = np.tanh(mix / np.abs(mix).max() * 1.5); fade = np.clip((L - np.arange(L)) / (2.5 * SR), 0, 1)
    save('music', mix * fade[:, None], .85, '112k')

# ---------- Звуки ----------
def ring(freqs, d, dec): t = tt(d); return sum(np.sin(2 * np.pi * f * t + i) * np.exp(-t * dec * (1 + i * .25)) / (i + 1) ** .6 for i, f in enumerate(freqs))
def seq(d, *parts):
    b = np.zeros(int(d * SR))
    for at, x, v in parts: put(b, x, at, v)
    return b
def sweep(f0, f1, d, q=.5):
    """Шум с плывущей полосой."""
    n = noise(d); y = np.zeros(len(n)); k = 24; ln = len(n) // k + 1; w = np.hanning(2 * ln)
    for i in range(k + 1):
        f = f0 * (f1 / f0) ** (i / k); s = max(0, (i - 1) * ln); seg = filt(n, [f * (1 - q * .6), min(f * (1 + q), SR * .48)], 'band')
        e = min(len(n), (i + 1) * ln); 
        if e > s: y[s:e] += seg[s:e] * w[ln * 2 - (e - (i - 1) * ln) if False else (s - (i - 1) * ln):(e - (i - 1) * ln)]
    return y
def horn(notes, d=.5):
    out = np.zeros(int((sum(x[1] for x in notes) + .6) * SR)); at = 0
    for n, l in notes:
        t = tt(l + .12); f = hz(n) * (1 - .03 * np.exp(-t * 18)); ph = 2 * np.pi * np.cumsum(f) / SR
        y = sum(np.sin(k * ph) / k ** .9 for k in range(1, 14)); br = np.clip(t / .12, 0, 1)
        y = filt(y, 500, 'low') * (1 - br * .4) + filt(y, 2200, 'low') * br * .5
        put(out, y * np.clip(t / .05, 0, 1) * np.clip((l + .12 - t) / .12, 0, 1), at); at += l
    return out
def sounds():
    thump = seq(.4, (0, drum(.35, 95), .7), (0, filt(noise(.05), [800, 4000], 'band') * env(.05), .5))
    save('card', seq(.3, (0, sweep(1200, 3500, .09) , .5), (.06, thump, .9)), .6)
    metal = ring([1870, 2790, 3610, 5230, 6890], .9, 7)
    save('melee', verb(seq(1.1, (0, sweep(900, 5000, .16), .5), (.13, metal, .35), (.13, filt(noise(.03), 3000, 'high') * env(.03), .8), (.12, thump, .7)), .7, .2), .6)
    save('ranged', verb(seq(.9, (0, pluck(150, .3, .9), .7), (.05, sweep(5000, 1500, .3, .3), .55), (.36, thump, .9), (.36, ring([310, 470], .25, 22), .4)), .6, .2), .6)
    creak = ring([140, 213, 395], .35, 6) * (.5 + .5 * np.sign(np.sin(2 * np.pi * 31 * tt(.35))))
    save('siege', verb(seq(1.4, (0, filt(creak, 1800, 'low'), .4), (.34, drum(.8, 52), 1.3), (.34, filt(noise(.6), 700, 'low') * env(.6, .004, .5), 1.2)), 1, .35), .75)
    save('hero', verb(seq(2, (0, drum(.8, 60), 1), (.02, ring([hz('D4'), hz('A4'), hz('D5'), hz('F5'), 1391], 1.8, 2.4), .4), (.02, horn([('D3', .5)]), .3)), 1.8, .45), .7)
    save('horn', verb(horn([('D3', .28), ('A3', .85)]), 2.2, .5), .7)
    save('spy', verb(seq(1, (0, sweep(400, 3000, .35), .5), (.3, pluck(hz('E4'), .5, .4), .5), (.42, pluck(hz('F4'), .5, .4), .5), (.54, pluck(hz('B3'), .6, .4), .6)), .9, .35), .6)
    save('medic', verb(seq(1.6, *[(i * .11, ring([hz(n), hz(n) * 2.76], 1.1, 3.6), .4) for i, n in enumerate(['A4', 'D5', 'F5', 'A5'])]), 1.6, .4), .55)
    fire = filt(noise(1.7), [150, 2400], 'band') * np.clip(tt(1.7) / .12, 0, 1) * np.exp(-tt(1.7) * 1.9); cr = (rng.random(int(1.7 * SR)) > .9994) * rng.uniform(.5, 1, int(1.7 * SR))
    save('burn', verb(seq(1.9, (0, sweep(300, 2500, .5), .7), (.18, drum(.8, 48), 1.2), (.1, fire, .9), (.1, filt(cr, 1500, 'high'), 5)), 1, .25), .8)
    wind = sweep(500, 1700, 1.1, .25); wind2 = sweep(1700, 420, 1.2, .25)
    save('frost', verb(seq(2.3, (0, wind, .8), (.95, wind2, .8), *[(.3 + i * .14, ring([3100 + 420 * (i * 5 % 7), 5200 + 300 * i], .4, 11), .12) for i in range(8)]), 1.3, .3), .6)
    save('fog', verb(seq(2.4, (0, sweep(260, 520, 1.2, .5), .7), (1, sweep(520, 230, 1.3, .5), .7), (.2, ring([hz('D3'), hz('E3')], 2, 1.6), .25)), 1.8, .5), .5)
    r = filt(noise(2.3), 1800, 'high') * np.clip(tt(2.3) / .5, 0, 1) * np.clip((2.3 - tt(2.3)) / .9, 0, 1); th = filt(noise(1.6), 170, 'low') * env(1.6, .03, 1.4)
    save('rain', seq(2.4, (0, r, .28), (.35, th, 3)), .6)
    save('clear', verb(seq(1.8, *[(i * .09, pluck(hz(n), 1.2, .7), .5) for i, n in enumerate(['D4', 'F4', 'A4', 'C5', 'D5', 'E5'])], (.55, ring([hz('A5'), hz('D6')], 1.1, 3), .2)), 1.6, .4), .55)
    save('decoy', seq(.6, *[(i * .06, filt(noise(.08), [1500, 6000], 'band') * env(.08), .5) for i in range(4)], (.27, thump, .9)), .5)
    t = tt(1.3); f = 95 + 60 * np.sin(np.pi * t / 1.3); ph = 2 * np.pi * np.cumsum(f * (1 + .04 * np.sin(2 * np.pi * 27 * t))) / SR
    grow = filt(sum(np.sin(k * ph) / k ** .6 for k in range(1, 20)) + noise(1.3) * .7, [120, 1100], 'band') * np.clip(t / .15, 0, 1) * np.clip((1.3 - t) / .5, 0, 1) * (.6 + .4 * np.sin(2 * np.pi * 27 * t))
    save('beast', verb(grow, 1, .3), .7)
    save('muster', verb(seq(1.2, *[(i * .13, thump, .8) for i in range(3)], *[(.05 + i * .2, filt(ring([620 - 40 * i, 980], .16, 9) * np.sign(np.sin(2 * np.pi * 85 * tt(.16))), [500, 2600], 'band'), .5) for i in range(3)]), .8, .25), .6)
    save('leader', verb(seq(1.8, (0, drum(.6, 70), .9), (.22, drum(.6, 70), .9), (.44, horn([('A3', .22), ('D4', .6)]), .35)), 1.8, .45), .7)
    save('pass', verb(seq(.9, (0, drum(.5, 75), .8), (.2, drum(.5, 62), .7)), .9, .3), .55)
    save('turn', verb(seq(.9, (0, pluck(hz('A4'), .7, .6), .5), (.12, pluck(hz('D5'), .8, .6), .5)), 1, .3), .4)
    save('start', verb(seq(2.4, (0, horn([('D3', .3), ('D3', .2), ('A3', .3), ('D4', .8)]), .5), (0, drum(.7, 60), .9), (.5, drum(.7, 60), .9), (.8, drum(.7, 60), 1.1)), 2, .45), .75)
    save('win', verb(seq(1.9, *[(a, pluck(hz(n), 1.2, .8), .6) for a, n in ((0, 'D4'), (.13, 'A4'), (.26, 'D5'), (.45, 'E5'), (.6, 'F5'))], (.6, ring([hz('A4'), hz('D5')], 1.2, 2.5), .25), (.6, drum(.6, 75), .7)), 1.6, .4), .65)
    save('lose', verb(seq(2, *[(a, fiddle(hz(n), l), .5) for a, n, l in ((0, 'F4', .4), (.4, 'E4', .4), (.8, 'D4', 1))], (.8, drum(.8, 50), .7)), 1.6, .4), .55)
    save('victory', verb(seq(3.4, (0, horn([('D3', .3), ('A3', .3), ('D4', .3), ('F4', .45), ('E4', .25), ('A4', 1.1)]), .4), *[(x, drum(.7, 62), .9) for x in (0, .3, .6, .9, 1.35, 1.6)], (1.6, ring([hz('A4'), hz('D5'), hz('A5')], 1.7, 1.8), .3)), 2.2, .45), .8)
    save('defeat', verb(seq(3.4, (0, horn([('A3', .6), ('F3', .6), ('E3', .4), ('D3', 1.2)]), .35), (0, drum(.9, 48), .8), (1.2, drum(.9, 45), .8), (1.6, drum(.9, 42), .9)), 2.4, .5), .7)
if __name__ == '__main__':
    os.makedirs(OUT, exist_ok=True); sounds(); music()
