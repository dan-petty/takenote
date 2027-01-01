"""Makes the sounds of the tale "And the Hill Knocked Back": people at work, cut, tuned and slowed down, each with its room and its place from left to right, at the balance of one full bar. The score is in src/scenes/practice/tale.js.
  uv run --no-project --with numpy --with soundfile --with scipy python tools/sound/tale.py   writes assets/sound/tale/*.mp3. KEEP=1 keeps the originals in .local/sound-cache
Each file begins LEAD seconds before its place in the bar. tools/sound/tale.json names the files and their sources, and build.py --merge puts them into data/sounds.json.
"""
import sys
from functools import lru_cache
from math import gcd
from pathlib import Path
import numpy as np, soundfile as sf
from scipy.signal import butter, fftconvolve, hilbert, lfilter, resample_poly, sosfilt, sosfiltfilt
sys.path.insert(0, str(Path(__file__).parent)); from build import ROOT, fetch  # noqa: E402
R = 48000; Q = 60 / 96; BAR = 4 * Q; LEAD = .25; TO = ROOT / 'assets/sound/tale'; WIKI = 'https://upload.wikimedia.org/wikipedia/commons/'; FREE = 'https://cdn.freesound.org/previews/'
PEGS, WHEELS, SMITH = WIKI + 'c/c9/WWS_Shoemakerhammeringwoodennails.ogg', WIKI + '2/2d/WWS_Wheelwrightwoodsaw.ogg', WIKI + 'f/f8/WWS_Blacksmith8217sanvil.ogg'; SAW = [FREE + '138/138147_649468-hq.mp3', FREE + '140/140092_649468-hq.mp3']

@lru_cache
def whole(name): return sf.read(fetch(name)[0] if '://' in name else ROOT / 'assets/sound' / f'{name}.mp3', always_2d=True)
def load(name, s=0, e=None): x, r = whole(name); x = x.astype('float32').mean(1).astype(float)[int(s * r):int(e * r) if e else None]; g = gcd(R, r); return resample_poly(x, R // g, r // g)
def filt(x, lo, hi, n=2, both=False): return (sosfiltfilt if both else sosfilt)(butter(n, [lo, hi] if lo and hi else lo or hi, 'bp' if lo and hi else 'hp' if lo else 'lp', fs=R, output='sos'), x)
def band(x, lo=None, hi=None, n=2): x = filt(x, lo, None, n) if lo else x; return filt(x, None, hi, n) if hi else x
def speed(x, f): return np.interp(np.arange(0, len(x) - 1, f), np.arange(len(x)), sosfiltfilt(butter(6, min(.98, .92 / f), output='sos'), x) if f > 1 else x)  # above 1 it is higher and shorter
def ends(x, a=.002, b=.06): x = x.copy(); n, m = int(a * R), int(b * R); x[:n] *= np.sin(np.linspace(0, np.pi / 2, n)) ** 2; x[-m:] *= np.cos(np.linspace(0, np.pi / 2, m)) ** 2; return x
def attack(x): return int(np.argmax(np.abs(x) >= np.abs(x).max() / 4))  # the same as attack() of src/sound/click.js
def start(name, s, e): y = np.abs(band(load(name, s, e), 300)); w = int(.0008 * R); m = np.convolve(y, np.ones(w) / w, 'same'); return s + int(np.argmax(m >= m.max() * .2)) / R - .003  # a little before a stroke between two times
def loud(x):
    """The loudest 400 ms in LUFS, with the filters of ITU-R BS.1770 at 48 kHz."""
    x = np.r_[x, np.zeros(int(.4 * R))]; x = lfilter([1.53512485958697, -2.69169618940638, 1.19839281085285], [1, -1.69065929318241, .73248077421585], x); c = np.r_[0, np.cumsum(lfilter([1, -2, 1], [1, -1.99004745483398, .99007225036621], x) ** 2)]; w = int(.4 * R); return -.691 + 10 * np.log10((c[w:] - c[:-w]).max() / w + 1e-12)
def to(x, lufs): return x * 10 ** ((lufs - loud(x)) / 20)
def mix(*parts): y = np.zeros(max(map(len, parts))); [np.add(y[:len(x)], x, out=y[:len(x)]) for x in parts]; return y

def strokes():
    """Each sound of the work, without a room. The saw of the wheelwright goes slower here, so it is a longer one. The hill is the hammer itself, dark and nine half steps lower. Under the falling plank lie a box and the lowest bar of a marimba."""
    a = start(PEGS, 7, 7.2); peg = load(PEGS, a, a + .62); pull = lambda a: ends(speed(band(load(WHEELS, a, a + .335), 180, 6500, 1), .66), .09, .12); t = [start(SMITH, *q) for q in ((9.8, 9.99), (14.3, 14.42), (14.53, 14.65), (14.7, 14.82))]; iron = lambda a, b, out: ends(speed(band(load(SMITH, a, b), 180), .987), .001, out)
    f = start(WHEELS, 37.1, 37.25); cut = lambda x: x[max(0, attack(x) - int(.002 * R)):]; crack = cut(ends(speed(load(WHEELS, f, f + .3), .8), .001, .1)); box = cut(load('cajon/36'))
    plank = lambda m, b: ends(mix(to(speed(cut(load(f'marimba/{b}', 0, 1.6)), 2 ** ((m - b) / 12)), -21), to(box, -26), to(crack, -34)), .001, .4)
    return {'knock': ends(speed(band(peg, 150), .896), .001, .12), 'hill': ends(band(speed(band(peg, 90), .6), None, 1000), .003, .2), 'hish': [pull(a) for a in (26.36, 27, 27.655, 28.31)], 'hush': [pull(a) for a in (26.66, 27.32, 27.97, 28.625)], 'TING': iron(t[0], t[0] + .68, .25), 'ting': iron(t[1], t[2] - .004, .04), 'ting2': iron(t[2], t[3] - .004, .04),
        'boom': ends(mix(to(crack, -24), to(box, -19), to(cut(load('marimba/41', 0, 1.4)), -23)), .001, .3), **{m: plank(m, b) for m, b in ((41, 41), (43, 41), (46, 48), (48, 48), (50, 48))}}

# ---- the old saw sings: a real musical saw. Its slow drift goes out and our notes go in, and its vibrato and its bow stay ----
TUNE = [[(65, 1), (67, 1), (65, 1), (72, 1), (74, 2), (69, 2)], [(67, 1), (69, 1), (67, 1), (74, 1), (72, 4)], [(65, 1), (67, 1), (65, 1), (74, 1), (72, 2), (69, 2)], [(67, 1), (69, 1), (67, 1), (72, 1), (65, 4)]]; FROM = [(SAW[1], 9.36, 14.4), (SAW[1], 18.42, 23), (SAW[0], .12, 5), (SAW[1], 9.62, 14.6)]
hz = lambda m: 440 * 2 ** ((m - 69) / 12)
def track(x, lo=250, hi=900): a = hilbert(filt(x, lo, hi, 4, True)); f = np.diff(np.unwrap(np.angle(a))) * R / 2 / np.pi; return np.abs(a), np.append(f, f[-1])
def sing(notes, src, fix):
    x = load(*src); a, f = track(x); low = lambda v, h: filt(v, None, h, 2, True); fs = np.exp(low(np.log(np.clip(f, 300, 900)), 1.6)); am = np.maximum(low(a, 3), a.max() * .03); T = sum(d for _, d in notes) * Q; N = int((T - .02) * R); t = np.arange(N) / R; line = np.zeros(N); env = np.ones(N); at = 0; notes = [(m - q, d) for (m, d), q in zip(notes, fix)]
    for i, (m, d) in enumerate(notes):
        g = .085 if i else .16; was = notes[i - 1][0] if i else m - 1.2; k = np.clip((t - (at - (g * .75 if i else 0))) / g, 0, 1); line = np.where(t >= at - g, was + (m - was) * k * k * (3 - 2 * k), line); u = np.clip((t - at) / (d * Q), 0, 1); env *= (1 - .22 * np.exp(-((t - at) / .05) ** 2) * (i > 0)) * (1 + .13 * u * (t < at + d * Q) * np.sin(np.pi * u)); at += d * Q
    want = hz(line); pos = np.zeros(N); p = 0.
    for i in range(0, N, 64): r = want[i] / fs[min(int(p), len(fs) - 1)]; m = min(64, N - i); pos[i:i + m] = p + r * np.arange(m); p += r * 64
    env *= np.clip(t / .14, 0, 1) ** 1.3 * np.clip((T - .02 - t) / .35, 0, 1) ** 1.2; return np.interp(np.clip(pos, 0, len(x) - 2), np.arange(len(x)), band(x, 170, 6000) / am) * env
def off(x, notes):
    """How far each note is from its place, in half steps."""
    a, f = track(x, 200); t = 0; out = []
    for m, d in notes: i, j = int((t + .16) * R), int((t + d * Q - .1) * R); out.append(12 * np.log2(np.average(f[i:j], weights=a[i:j] ** 2) / hz(m))); t += d * Q
    return out
def sung(notes, src):
    fix = [0] * len(notes)
    for _ in range(3): fix = [a + b for a, b in zip(fix, off(sing(notes, src, fix), notes))]
    return sing(notes, src, fix)

# ---- the room, and where each one stands in it ----
def air(rt, hi, pre, seed): n = int(rt * 1.3 * R); x = np.random.default_rng(seed).standard_normal((n, 2)) * (10 ** (-3 * np.arange(n) / R / rt))[:, None]; x = sosfilt(butter(2, [160, hi], 'bp', fs=R, output='sos'), x, axis=0); H = np.abs(np.fft.rfft(x, 2 ** 17, axis=0)) ** 2; f = np.fft.rfftfreq(2 ** 17, 1 / R); return np.r_[np.zeros((int(pre * R), 2)), x / np.sqrt(H[(f > 300) & (f < min(hi, 2500) * .8)].mean(0))]
class Desk:
    def __init__(s, bars): s.n = int((bars * BAR + 4) * R); s.dry = np.zeros((s.n, 2)); s.hall = np.zeros(s.n); s.hill = np.zeros(s.n)
    def put(s, x, t, lufs, pan=0, wet=-15, far=None, swung=False):
        """A stroke comes at its time t. A saw that is swung has the middle of its strength there, and goes from one side to the other."""
        x = to(x, lufs); c = np.cumsum(x ** 2); i = int(round((t + LEAD) * R)) - (int(np.searchsorted(c, c[-1] / 2)) if swung else attack(x)); a = (np.linspace(*pan, len(x)) if swung else np.full(len(x), pan)) * np.pi / 4 + np.pi / 4; j = i + len(x); s.dry[i:j] += np.stack([np.cos(a), np.sin(a)], 1) * x[:, None] * 1.2; (s.hill if far else s.hall)[i:j] += x * 10 ** ((far or wet) / 20)
    def save(s, name, lead=0):
        y = s.dry + sum(np.stack([fftconvolve(b, h[:, k])[:s.n] for k in (0, 1)], 1) for b, h in ((s.hall, air(1, 5000, .012, 1)), (s.hill, air(1.9, 1300, .05, 2)))); y *= 10 ** (-2 / 20); k = np.flatnonzero(np.abs(y).max(1) > 10 ** (-62 / 20)); a = int(lead * R); y = y[a:k[-1] + 1].copy(); m = min(int(.05 * R), len(y) // 4); y[-m:] *= np.linspace(1, 0, m)[:, None]; y *= min(1, .89 / np.abs(y).max())
        TO.mkdir(parents=True, exist_ok=True); f = TO / f'{name}.mp3'; sf.write(f, y, R, format='MP3', subtype='MPEG_LAYER_III', bitrate_mode='VARIABLE', compression_level=.6); print(f'{name}: {len(y) / R:.2f} s, {f.stat().st_size / 1000:.0f} KB, {loud(y.mean(1)):.1f} LUFS, peak {20 * np.log10(np.abs(y).max()):.1f} dB')

if __name__ == '__main__':
    K = strokes(); WHERE = {'knock': (0, -19, dict(pan=-.08)), 'hill': (2, -26, dict(far=-5)), 'hish': (.5, -26, dict(pan=(-.45, .6), wet=-18, swung=True)), 'TING': (1, -23, dict(pan=.45, wet=-17)), 'hush': (1.5, -27, dict(pan=(.6, -.45), wet=-18, swung=True)), 'boom': (2.5, -17, dict(wet=-20)), 'ting': (3, -27, dict(pan=.45)), 'ting2': (3.5, -29, dict(pan=.45))}
    def work(d, bar, who, db=0, n=0): q, lufs, how = WHERE[who]; x = K[who]; d.put(x[(bar + n) % 4] if isinstance(x, list) else x, bar * BAR + q * Q, lufs + db, **how)
    for name, who, at in (('knock', 'knock', 0), ('hill', 'hill', 2), ('ting-1', 'TING', 1), ('ting-2', 'ting', 3), ('ting-3', 'ting2', 3.5), ('boom', 'boom', 2.5)): d = Desk(1); work(d, 0, who); d.save(name, at * Q)
    for bar in (0, 1):
        for who, at in (('hish', 0), ('hush', 1)): d = Desk(2); work(d, bar, who, n=at); d.save(f'{who}-{bar + 1}', bar * BAR + at * Q)
    # the tune, with the whole crew in it: on 1 and in the place of the plank sounds the root of the bar
    LOW = [(41, 41), (50, 50), (43, 43), (48, 48), (46, 46), (41, 41), (48, 48), (41, None)]
    for name, phrases in (('line-1', (0, 1)), ('line-2', (2, 3))):
        d = Desk(4)
        for i, p in enumerate(phrases):
            n = int(round((2 * i * BAR + LEAD) * R)); y = to(sung(TUNE[p], FROM[p]), -19); d.dry[n:n + len(y)] += y[:, None] * .85; d.hall[n:n + len(y)] += y * 10 ** (-9 / 20)
            for k in (0, 1):
                bar = 2 * i + k; one, two = LOW[2 * p + k]; d.put(K[one], bar * BAR, -20, wet=-20)
                if two: d.put(K[two], (bar * 4 + 2.5) * Q, -22, wet=-20)
                for who in ('hish', 'TING', 'hush', 'hill') + (('ting', 'ting2') if two else ()): work(d, bar, who, -5, n=int(who == 'hush'))
        d.save(name)
