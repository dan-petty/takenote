"""Makes the sound files of the page from free recordings. It needs only numpy and soundfile. Only the sound of a video (.webm) needs ffmpeg too:
  uv venv .local/venv && uv pip install --python .local/venv/bin/python numpy soundfile
usage: python tools/sound/build.py GROUP [instrument or instrument:note ...]   reads tools/sound/GROUP.json, writes assets/sound/<instrument>/<note>.mp3 and tools/sound/built/GROUP.json
       python tools/sound/build.py --merge                  writes data/sounds.json from all groups
A manifest: { "sources": { "vsco": { "title", "publisher", "url", "license" } }, "items": { "violin": { "source": "vsco", "what": "Solo violin with vibrato", "kind": "hold", "base": "https://.../", "notes": { "55": "file.wav" } } } }
notes: the MIDI number that SOUNDS (the A of 440 Hz is 69) and the file. The tool measures each note and stops when the file has another pitch: names of files are often one octave off. A piece of a longer recording: "file.wav#t=12.3,15.8" (seconds). After it can follow "&loop=.41,.98" (this loop in the piece, for a voice with vibrato: the tool only finds the best end within 12 ms) and "&cents=-12" (the mean pitch, measured by hand). "&db=-1.5" makes one note softer than the tool would, when it is louder than its neighbors; it cannot make a note louder, because the peaks have no room. "&after=.02": so many seconds of silence after the end, when one hears the encoder there. "&up=5": the file is a note of a larger instrument of the same family, five keys lower, and the tool plays it that much faster (t counts in the file, loop in the result). Several pieces of one note, for a note that is short: "file.ogg#t=.47,.8;13.6,14.2;1.3,1.5" (see grown; it needs the key clean). A file in a zip on a server that sends pieces: "https://.../archive.zip!/folder/file.wav". A list of notes that are built already, ["bass 60", "tenor 60"], gives these voices together: a choir.
kind: hold (a loop goes on while the key is down), ring (it dies away by itself), hit (no pitch). More keys: sec, fade (the longest cross-fade at the end of the loop in seconds, normally .25; the tool takes a shorter one when the pitch moves a little and a long one makes a hole in the loudness), least (the shortest loop, normally 1.2 s; for short notes with a steady tone), even (0 to 1: how much of a slow swell the tool takes away, as a hand on the loudness knob would), rise (seconds until a piece is at full loudness, normally .003), pack (0 to 1, how hard the encoder packs, normally .6; less for low notes with many close partials, where .6 leaves noise between them), clean (for notes out of a piece of music: the share that stays of what lies between the partials, see tuned), fade (seconds at the end; for a gong that rings longer than its file), woven (with clean, for a held note: several bows of the same note become one long note that goes round, see woven; the first piece has the start, "a,b,k" is a piece that was played on the key k near by. With it keep: the share of the player's own movement of the pitch that stays, normally 1; calm: the share of the swells that goes away, normally .6; joint: seconds from one bow to the next, normally .2), gain, release, damped (a ring that stops with the key), checked (a reason why the pitch cannot be measured, for bells), waves (for a held sound with a tone below its note: after so many waves of the note it is the same again; 2 for an organ with a stop one octave lower), pads (for hit: [[36, "Long kick"], [46, "Open hi-hat"]], the recordings that a visitor can play, each with its name; the first one is the usual stroke).
as: { "voice": { "as": "tenor", "what": "A tenor sings ..." } } gives a model that shows only one part of an instrument the sound of the whole one. Its text must say so.
"""
import os
for k in ('OPENBLAS_NUM_THREADS', 'OMP_NUM_THREADS'): os.environ[k] = '1'  # many threads only wait for each other here
import hashlib, io, json, re, subprocess, sys, tempfile, urllib.parse, urllib.request, zipfile
from concurrent.futures import ThreadPoolExecutor, as_completed
from pathlib import Path
import numpy as np, soundfile as sf
ROOT = Path(__file__).resolve().parents[2]; HERE = Path(__file__).resolve().parent; RATE = 44100

def biquad(x, b, a):
    y = np.empty(len(x)); z1 = z2 = 0.0; b0, b1, b2 = b; a1, a2 = a
    for i, v in enumerate(x.tolist()): o = b0 * v + z1; z1 = b1 * v - a1 * o + z2; z2 = b2 * v - a2 * o; y[i] = o
    return y
def weigh(x, sr):
    """The two filters of ITU-R BS.1770, with coefficients for this sample rate."""
    K = np.tan(np.pi * 1681.974450955533 / sr); Q = .7071752369554196; h = 10 ** (3.999843853973347 / 20); m = h ** .4996667741545416; d = 1 + K / Q + K * K
    x = biquad(x, [(h + m * K / Q + K * K) / d, 2 * (K * K - h) / d, (h - m * K / Q + K * K) / d], [2 * (K * K - 1) / d, (1 - K / Q + K * K) / d])
    K = np.tan(np.pi * 38.13547087602444 / sr); Q = .5003270373238773; d = 1 + K / Q + K * K; return biquad(x, [1, -2, 1], [2 * (K * K - 1) / d, (1 - K / Q + K * K) / d])
def loudness(x, sr):
    """Integrated loudness in LUFS, with the two gates."""
    w, h = int(.4 * sr), int(.1 * sr); x = np.pad(x, (0, max(0, w - len(x)))); c = np.r_[0, np.cumsum(weigh(x, sr) ** 2)]; e = np.array([(c[i + w] - c[i]) / w for i in range(0, len(x) - w + 1, h)]); L = lambda v: -.691 + 10 * np.log10(v + 1e-12)
    g = e[L(e) > -70]; return float(L(g[L(g) > L(g.mean()) - 10].mean())) if len(g) else -70.0

def alike(x, lag):
    """How much the sound repeats after this many samples: 1 is the same. The lag can lie between two samples."""
    i = int(lag); f = lag - i; a = x[:-i - 1]; b = x[i:-1] * (1 - f) + x[i + 1:] * f; return float(a @ b / np.sqrt((a @ a) * (b @ b) + 1e-20))
def pitch(x, sr, note):
    """The distance from the note in cents, and faults: { cents, sure, fault }."""
    T = sr / (440 * 2 ** ((note - 69) / 12)); at = int(.25 * sr) if len(x) > .9 * sr else int(.03 * sr); y = x[at:at + int(max(.35 * sr, 12 * T))]; y = y - y.mean()
    if len(y) < 4 * T: return dict(cents=0, sure=0, fault='too short')
    cents = np.arange(-160, 161, 4); r = [alike(y, T * 2 ** (-c / 1200)) for c in cents]; k = int(np.argmax(r)); best = cents[k]; n = max(1, min(int(len(y) / T / 3), 12)) # over n turns the measure is finer
    fine = np.arange(best - 14, best + 15, 1); q = [alike(y, n * T * 2 ** (-c / 1200)) for c in fine]; c = int(fine[int(np.argmax(q))]); sure = max(r); t = T * 2 ** (-c / 1200)
    up = {m: alike(y, t / m) for m in (2, 3)}; fault = None
    if sure < .8: fault = f'it does not repeat with this pitch ({sure:.2f}): perhaps it sounds lower'
    elif abs(c) > 70: fault = f'{c} cents away'
    elif max(up.values()) > .985 * sure: fault = f'it repeats also {max(up, key=up.get)} times faster: it sounds higher'
    return dict(cents=c, sure=round(sure, 3), fault=fault)

def mean(path, at, note, waves=1):
    """The pitch of a held note in cents beside the note. pitch() sees only a third of a second, and players move after that. This is the mean over the loop, for that is what one hears of a long note. It goes up to 3 cents toward the mean of the first second, for a short note has only that.
    The sound is compared with itself about 4 ms later, in windows of 20 ms or more: that is short enough for a vibrato. waves: after so many waves of the note the sound is the same again."""
    x, sr = sf.read(path); s, e = (int(round(t * sr)) for t in at); T = sr / (440 * 2 ** ((note - 69) / 12)); n = waves * max(1, round(.004 * sr / T / waves)); far = min(200, 400 // n // 8 * 8); cents = np.arange(-far, far + 1, 8); w = int(max(.02 * sr, 3 * T) + 1.13 * n * T) + 2; y = np.r_[x[:e], np.resize(x[s:e], w)]
    def over(a, b):
        out = []; sure = []
        for i in range(a, b, sr // 200): r = [alike(y[i:i + w], n * T * 2 ** (-c / 1200)) for c in cents]; k = min(max(int(np.argmax(r)), 1), len(r) - 2); a, b, c = r[k - 1:k + 2]; sure.append(b); out.append(cents[k] + 8 * np.clip(.5 * (a - c) / (a - 2 * b + c - 1e-12), -1, 1))
        if np.mean(sure) < .5: raise ValueError(f'it does not repeat with this pitch ({np.mean(sure):.2f}): perhaps it needs the key waves')
        return float(np.mean(out))
    long = over(s, e); return long + float(np.clip((over(sr // 10, min(e, int(1.1 * sr))) - long) / 2, -3, 3))

def loop(x, sr, xf=.25, least=1.2, near=None):
    """The best loop: its start lies between .8 and 1.4 s and its end as late as possible. The last part fades into the sound before the start."""
    n, w = int(xf * sr), 2048; best = (-2, 0, 0)
    for s in ([int(near[0] * sr)] if near else np.linspace(max(.8, xf + .05) * sr, 1.4 * sr, 7).astype(int)):
        a = x[s:s + w]; lo, hi = (int((near[1] - .012) * sr), int((near[1] + .012) * sr)) if near else (s + int(least * sr), len(x) - w - int(.03 * sr))
        if hi - lo < (1 if near else w): continue
        seg = x[lo:hi + w]; c = np.r_[0, np.cumsum(seg ** 2)]; size = 1 << int(np.ceil(np.log2(len(seg) + w))); r = np.fft.irfft(np.fft.rfft(seg, size) * np.conj(np.fft.rfft(a, size)), size)[:len(seg) - w + 1] / np.sqrt((a @ a) * (c[w:] - c[:-w]) + 1e-20); k = int(r.argmax())
        if r[k] > best[0]: best = (float(r[k]), int(s), lo + k)
    r, s, e = best
    if not e: raise ValueError('too short for a loop')
    y = x[:e + int(.03 * sr)].copy(); h = np.ones(int(.03 * sr)) / int(.03 * sr); L = lambda v: 10 * np.log10(np.convolve(v * v, h, 'valid') + 1e-9)
    for n in [q for q in (n, n // 2, n // 4, n // 8) if q >= .03 * sr]: # when the pitch moves, the two waves cancel each other in a long fade: take the longest one without a hole in the loudness
        t = np.linspace(0, 1, n); out, inn = (1 - t, t) if r > .9 else (np.sqrt(1 - t), np.sqrt(t)); y[:e] = x[:e]; y[e - n:e] = x[e - n:e] * out + x[s - n:s] * inn; a, b = x[max(0, e - n - len(h)):e], x[max(0, s - n - len(h)):s]; k = min(len(a), len(b))
        if (np.minimum(L(a[-k:]), L(b[-k:])) - L(y[e - k:e])).max() < 1.5: break
    y[e:] = x[s:s + len(y) - e]; return y, [round(s / sr, 6), round(e / sr, 6)], round(r, 3)

def seam(path, at):
    """The file after the encoder is not exactly the sound before it, and a small step where the loop goes back is a tick. The 30 ms after the loop are the same as those after its start: both points move there to the place where the step is smallest."""
    x, sr = sf.read(path); s, e = (int(round(t * sr)) for t in at); m = min(int(.022 * sr), len(x) - e - 2); d = np.abs(x[e - 1:e + m] - x[s - 1:s + m]); k = int(np.argmin(d[:-2] + 2 * d[1:-1] + d[2:])); return [round((s + k) / sr, 6), round((e + k) / sr, 6)]

class Pieces(io.RawIOBase):
    """A file on a server, read in pieces: for one file out of a large zip."""
    def __init__(self, url): self.url, self.at = url, 0; self.size = int(self.ask(0, 0).headers['Content-Range'].split('/')[1])
    def ask(self, a, b): return urllib.request.urlopen(urllib.request.Request(self.url, headers={'User-Agent': 'sample-build/1.0', 'Range': f'bytes={a}-{b}'}), timeout=50)
    def seekable(self): return True
    def readable(self): return True
    def tell(self): return self.at
    def seek(self, to, how=0): self.at = to + (0, self.at, self.size)[how]; return self.at
    def readinto(self, b):
        if self.at >= self.size: return 0
        d = self.ask(self.at, min(self.size, self.at + len(b)) - 1).read(); b[:len(d)] = d; self.at += len(d); return len(d)

def fetch(url):
    """One file, kept in .local/sound-cache only when KEEP=1."""
    url = url.split('#')[0]; keep = ROOT / '.local/sound-cache' / (hashlib.sha1(url.encode()).hexdigest() + Path(url).suffix)
    if keep.exists(): return keep, False
    req = urllib.request.Request(url, headers={'User-Agent': 'sample-build/1.0'})
    if '.zip!/' in url: archive, name = url.split('!/'); data = zipfile.ZipFile(io.BufferedReader(Pieces(archive), 1 << 18)).read(urllib.parse.unquote(name))
    else:
        with urllib.request.urlopen(req, timeout=50) as r: data = r.read(90_000_000)
    if os.environ.get('KEEP'): keep.parent.mkdir(parents=True, exist_ok=True); keep.write_bytes(data); return keep, False
    f = tempfile.NamedTemporaryFile(suffix=Path(url).suffix, delete=False); f.write(data); f.close(); return Path(f.name), True

def some(path, cuts):
    """Only these pieces of a long file, with silence around them: a concert of 15 minutes as a whole would take 1.4 GB."""
    with sf.SoundFile(path) as f:
        x = np.zeros(f.frames); sr = f.samplerate
        for a, b, *_ in cuts: i = max(0, int((a - .2) * sr)); f.seek(i); y = f.read(int((b - a + .4) * sr), always_2d=True).mean(1); x[i:i + len(y)] = y
    return x, sr

def film(path):
    """The sound of a video, which soundfile cannot read."""
    return np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', str(path), '-vn', '-ac', '1', '-ar', '48000', '-f', 'f32le', '-'], stdout=subprocess.PIPE, check=True).stdout, '<f4').astype(float)[:, None], 48000

def blend(parts, key, sec=8):
    """Notes that are already built, together: a choir out of single voices. Each goes round in its own loop, a little apart from the others in time and in pitch."""
    built = {k: v for f in (HERE / 'built').glob('*.json') for k, v in json.loads(f.read_text()).items()}; out = np.zeros(int(sec * RATE))
    for i, p in enumerate(parts):
        inst, n = p.split(); v = built[inst][n]; x, _ = sf.read(ROOT / 'assets/sound' / v['file']); s, e = (t * RATE for t in v['loop']); step = 2 ** ((key - int(n) - v.get('cents', 0) / 100 + (i * 5 % 7 - 3) * .02) / 12)
        at = (np.arange(len(out)) - i * 3 % 5 * .012 * RATE) * step; at = np.where(at < e, at, s + (at - s) % (e - s)); out += np.where(at < 0, 0, np.interp(at, np.arange(len(x)), x))
    return out

def to_rate(x, sr):
    n = int(len(x) * RATE / sr); return x if sr == RATE else np.fft.irfft(np.fft.rfft(x)[:n // 2 + 1] if n <= len(x) else np.pad(np.fft.rfft(x), (0, n // 2 + 1 - len(x) // 2 - 1)), n) * n / len(x)

def drift(x, sr, hz):
    """How many cents a tone is away from hz at each moment: the phases of its first four partials tell it."""
    n = int(max(.05, 3 / hz) * sr); w = np.hanning(n); w /= w.sum(); t = np.arange(len(x)) / sr; up = 0; down = 1e-20
    for h in range(1, 1 + min(4, int(.4 * sr / hz))): z = np.convolve(x * np.exp(-2j * np.pi * h * hz * t), w, 'same'); p = np.abs(z) ** 2 * h * h; d = np.angle(z[1:] * np.conj(z[:-1])) * sr / (2 * np.pi * h); up = up + np.convolve(np.r_[d, d[-1]] * p, w, 'same'); down = down + np.convolve(p, w, 'same')
    return 1200 * np.log2(np.maximum(.5, 1 + up / down / hz))
def tuned(x, sr, hz, clean, keep=.3):
    """A piece of music with one note in it, as a tone of exactly this pitch. clean: the share that stays of what lies between the partials: other strings that ring, the room, breath. keep: the share of its drift in pitch that stays."""
    m = len(x) // 4; at = hz * 2 ** (np.median(drift(x, sr, hz)[m:-m]) / 1200); N = 8192 if at < 140 else 4096; w = np.hanning(N); f = np.fft.rfftfreq(N, 1 / sr); k = np.round(f / at); far = np.abs(f - k * at) - np.maximum(2.2 * sr / N, .006 * f)
    M = 1 - (1 - clean) * np.where(k == 0, 1, .5 - .5 * np.cos(np.pi * np.clip(far / (1.2 * sr / N), 0, 1))); X = np.pad(x, (N, N)); y = np.zeros(len(X)); g = np.full(len(X), 1e-6)
    for i in range(0, len(X) - N, N // 8): y[i:i + N] += np.fft.irfft(np.fft.rfft(X[i:i + N] * w) * M) * w; g[i:i + N] += w * w
    y = (y / g)[N:-N]; d = drift(y, sr, hz); c = np.median(d[m:-m])
    if abs(c) > 70: raise ValueError(f'{c:.0f} cents away')
    go = np.cumsum(2 ** ((keep * np.clip(d - c, -35, 35) - np.clip(d, c - 35, c + 35)) / 1200)); go = go[go < len(y) - 1]; i = go.astype(int); z = np.zeros(len(go)); Y = np.pad(y, 16)
    for j in range(-11, 13): u = go - i - j; z += Y[i + 16 + j] * np.sinc(u) * (.5 + .5 * np.cos(np.pi * u / 13)) # reads between the samples
    return z
def grown(takes, sr, hz, sec):
    """A long tone out of short pieces of one note. The first one has the start of the note. The others are steady parts: they follow again and again, each time from another place, where the wave agrees best with the end of what is there. Returns the tone and the match of its worst joint."""
    n = int(min(.05, .3 * min(map(len, takes)) / sr) * sr); T = int(sr / hz) + 2; t = np.linspace(0, 1, n); last = []; fit = []; power = lambda v: v @ v + 1e-20; out = takes[0]; w = np.hanning(int(.1 * sr)); m = len(w) // 2; loud = np.sqrt(np.mean(out[-n:] ** 2)); pool = [q * loud / np.sqrt(np.convolve(np.pad(q * q, m, mode='reflect'), w / w.sum(), 'same')[m:-m]) for q in takes[1:]] # equally loud all the time: what goes round would beat
    while len(out) < sec * sr:
        a = out[-n:]; best = (-9,)
        for p, q in enumerate(pool):
            for at in np.linspace(0, max(0, .55 * len(q) - n - T), 24).astype(int):
                s = q[at:at + T + n]; c = np.r_[0, np.cumsum(s * s)]; r = np.correlate(s, a, 'valid') / np.sqrt(power(a) * (c[n:] - c[:-n]) + 1e-20); k = int(r.argmax()); same = sum(1 if v == p and abs(u - at) < .1 * len(q) else .3 if v == p else 0 for v, u in last[-3:]); score = min(r[k], .985) - .04 * same - .01 * abs(10 * np.log10(power(s[k:k + n]) / power(a)))
                if score > best[0]: best = (score, p, at, at + k, float(r[k]))
        _, p, at, i, r = best; last.append((p, at)); fit.append(r); s = pool[p][i:]; out = np.r_[out[:-n], (a * (1 - t) + s[:n] * t) / np.sqrt((1 - t) ** 2 + t * t + 2 * max(r, 0) * t * (1 - t)), s[n:]]
    return out, round(min(fit), 3)

def between(y, at):
    """The sound between its samples."""
    i = np.floor(at).astype(int); z = np.zeros(len(at)); Y = np.pad(y, 16); f = at - i
    for j in range(-11, 13): u = f - j; z += Y[np.clip(i + 16 + j, 0, len(Y) - 1)] * np.sinc(u) * (.5 + .5 * np.cos(np.pi * u / 13))
    return z
def straight(x, sr, hz, clean):
    """One bow of a piece of music: at exactly this pitch all the time, and how its pitch moved, in cents. Other strings that ring are narrow peaks between the partials: only the share `clean` of them stays, and the even noise of the bow stays as it is. What lies below the note goes away."""
    m = len(x) // 5; at = hz * 2 ** (np.median(drift(x, sr, hz)[m:-m]) / 1200); N = 8192 if at < 300 else 4096; w = np.hanning(N); f = np.fft.rfftfreq(N, 1 / sr); k = np.round(f / at); other = np.flatnonzero((np.abs(f - k * at) >= np.maximum(2.6 * sr / N, .008 * f)) | (k == 0)); near = np.clip(np.arange(len(other))[:, None] + np.arange(-12, 13), 0, len(other) - 1)
    G = .5 - .5 * np.cos(np.pi * np.clip((f / at - .45) / .3, 0, 1)); X = np.pad(x, (N, N)); y = np.zeros(len(X)); g = np.full(len(X), 1e-6)
    for i in range(0, len(X) - N, N // 4): S = np.fft.rfft(X[i:i + N] * w); a = np.abs(S[other]); M = G.copy(); M[other] *= np.maximum(clean, np.minimum(1, 1.5 * np.median(a[near], 1) / (a + 1e-12))); y[i:i + N] += np.fft.irfft(S * M) * w; g[i:i + N] += w * w
    y = (y / g)[N:-N]; d = drift(y, sr, hz); c = np.median(d[m:-m]); d = np.clip(d, c - 45, c + 45)
    if abs(c) > 70: raise ValueError(f'{c:.0f} cents away')
    go = np.r_[0, np.cumsum(2 ** (-d / 1200))]; go = go[go < len(y) - 1]; return between(y, go), np.interp(go, np.arange(len(d)), d - c)
def joined(A, B, sr, hz):
    """A tone A that becomes the tone B of the same pitch. Two bows never have the same wave, and in a usual cross-fade some partials would cancel. So each partial goes from its strength and phase there to those here, and only the noise fades over."""
    n = len(A); p = max(3, int(np.ceil(.024 * hz))); L = int(round(p * sr / hz)); w = np.hanning(L + 2)[1:-1]; w *= 2 / w.sum(); at = np.arange(0, n + 200, 200); k = np.arange(1, int(min(9000, .45 * sr) / hz) + 1); E = np.exp(-2j * np.pi * k[:, None] * hz * (np.arange(L) - L // 2) / sr) * w
    parts = lambda Y: np.array([E @ np.pad(Y, L, mode='reflect')[c + L // 2 + L % 2:c + L // 2 + L % 2 + L] for c in np.minimum(at, n - 1)]).T; turn = np.exp(-2j * np.pi * k[:, None] * hz * at / sr)
    def sing(z): z = z * turn; t = np.arange(n); return sum(((np.interp(t, at, q.real) + 1j * np.interp(t, at, q.imag)) * np.exp(2j * np.pi * h * hz * t / sr)).real for h, q in zip(k, z))
    a, b = parts(A), parts(B); ease = lambda u: u * u * (3 - 2 * u); u = ease(np.clip(at / n, 0, 1)); t = ease(np.arange(n) / n); way = b * np.conj(a); mid = np.angle((way * np.sqrt(u * (1 - u) + 1e-3)).sum(1))[:, None]
    z = np.abs(a) ** (1 - u) * (np.abs(b) + 1e-9) ** u * np.exp(1j * (np.angle(a) + u * (mid + np.angle(way * np.exp(-1j * mid))))); return sing(z) + (A - sing(a)) * np.cos(np.pi / 2 * t) + (B - sing(b)) * np.sin(np.pi / 2 * t)
def bows(url, key):
    """The pieces of a note for woven(), each with .1 s more on both sides. "a,b,k": this piece was played on the key k, and it is moved to this one."""
    out = []; f, once = fetch(url); cuts = [[float(v) for v in t.split(',')] for t in re.search('t=([^&]+)', url.partition('#')[2])[1].split(';')]
    try: x, sr = some(f, cuts)
    finally:
        if once: os.unlink(f)
    for a, b, *k in cuts: up = 2 ** ((key - (k or [key])[0]) / 12); i, j = (int(v * sr) for v in (a - .1 * up, b + .1 * up)); out.append(to_rate(np.pad(x[max(0, i):j], (max(0, -i), max(0, j - len(x)))), sr * up)) # a piece can begin where the file begins
    return out
def woven(takes, sr, hz, item, sec=1.6):
    """One long note out of several bows of the same note in a piece of music. takes: each with .1 s more on both sides. The first has the start of the note, and the others go round after it. Each keeps the movement of its pitch (keep: which share) and a part of its swell (calm: which share goes away). joint: seconds in which one bow becomes the next one.
    Returns the sound with `sec` seconds of the second round, where a round begins, and how long it is, in samples."""
    keep, calm, joint = (item.get(k, v) for k, v in (('keep', 1), ('calm', .6), ('joint', .2))); m = int(.1 * sr); n = int(joint * sr); w = np.hanning(int(.16 * sr)); w /= w.sum(); h = len(w) // 2; P = []; T = int(sr / hz) + 2; t = np.arange(n) / n
    takes = [straight(x, sr, hz, item['clean']) for x in takes]; thirds = 100 * 2 ** (np.arange(21) / 3); own = []
    for y, _ in takes: z = np.abs(np.fft.rfft(y[m:-m])) ** 2; f = np.fft.rfftfreq(len(y) - 2 * m, 1 / sr); v = 10 * np.log10(np.array([z[(f >= q * .794) & (f < q * 1.26)].mean() for q in thirds]) + 1e-12); own.append(v - v.max())
    for i, (y, d) in enumerate(takes): # one bow is brighter than the next: the share `calm` of that goes away too
        y = np.fft.irfft(np.fft.rfft(y) * 10 ** (calm * np.interp(np.log(np.fft.rfftfreq(len(y), 1 / sr) + 1), np.log(thirds + 1), np.clip(np.mean(own[1:], 0) - own[i], -10, 10)) / 20), len(y)); y, d = y[m:-m], d[m:-m]; e = np.sqrt(np.convolve(np.pad(y * y, h, mode='reflect'), w, 'same')[h:-h]); c = np.median(e[len(e) // 4:]); g = (c / np.maximum(e, .2 * c)) ** calm / c
        if not i: g[:int(.2 * sr)] = g[int(.2 * sr)] # the start of the note stays as it is
        P.append((y * g, d))
    (out, mov), begin = P[0], []
    for y, d in P[1:] + P[1:2]:
        A = out[-n:]; s = y[:n + T]; c = np.r_[0, np.cumsum(s * s)]; b = int((np.correlate(s, A, 'valid') / np.sqrt(c[n:] - c[:-n] + 1e-20)).argmax()); begin.append(len(out) - n - b)
        out = np.r_[out[:-n], joined(A, y[b:b + n], sr, hz), y[b + n:]]; mov = np.r_[mov[:-n], mov[-n:] * (1 - t) + d[b:b + n] * t, d[b + n:]]
    L = begin[-1] - begin[0]; s = begin[0] + n + T; e = s + L; again = lambda v: np.r_[v[:e], np.resize(v[s:e], int(sec * sr))]; w = np.hanning(int(.03 * sr)); mov = np.convolve(np.pad(again(mov), len(w), mode='edge'), w / w.sum(), 'same')[len(w):-len(w)]; step = 2 ** (keep * (mov - mov[s:e].mean()) / 1200); step[s:] /= step[s:e].mean(); go = np.r_[0, np.cumsum(step)]; out = again(out); return between(out, go[go < len(out) - 1]), int(round(go[s])), L

def note(inst, item, key, name):
    if item.get('woven'): url = item.get('base', '') + name; x, start, long = woven(bows(url, int(key)), RATE, 440 * 2 ** ((int(key) - 69) / 12), item); x, sr = x[:, None], RATE
    elif isinstance(name, list): url, x, sr = '', blend(name, int(key))[:, None], RATE
    else:
        url = name if '://' in name else item.get('base', '') + name; f, once = fetch(url)
        try: x, sr = film(f) if f.suffix == '.webm' else sf.read(f, always_2d=True)
        finally:
            if once: os.unlink(f)
    x = x.mean(1); kind = item['kind']
    part = dict(p.split('=') for p in url.partition('#')[2].split('&') if p)
    sec = item.get('sec', {'hold': 3.5, 'ring': 5, 'hit': 3}[kind]); cuts = [[float(v) for v in t.split(',')] for t in part.get('t', '').split(';') if t]; joints = None
    if item.get('woven'): sec = len(x) / sr
    elif 'clean' in item: # each piece has .1 s more on both sides while the tool works on it
        hz = 440 * 2 ** ((int(key) - 69) / 12); m = int(.1 * RATE); takes = [tuned(to_rate(x[int((a - .1) * sr):int((b + .1) * sr)], sr), RATE, hz, item['clean'])[m:-m] for a, b in cuts]; x, sr = takes[0], RATE
        if len(takes) > 1: x, joints = grown(takes, sr, hz, sec + .1)
    elif cuts: a, b = cuts[0]; x = x[int(a * sr):int(b * sr)]
    if 'up' in part: sr = round(sr * 2 ** (float(part['up']) / 12)) # so many keys higher, as a smaller instrument of the same form sounds: all of it is faster, also the start and the breath
    e = np.convolve(x[:20 * sr] ** 2, np.ones(256) / 256, 'same'); first = max(0, int(np.argmax(e > 1e-3 * e.max())) - int(.05 * sr)); x = x[first:first + int((sec + .3) * sr)]
    x, sr = to_rate(x, sr), RATE; lost = first / sr
    e = np.convolve(x * x, np.ones(256) / 256, 'same'); on = max(0, int(np.argmax(e > 1e-3 * e.max())) - int(.005 * sr)); x = x[on:on + int(sec * sr)].copy(); lost += on / sr; n = int(item.get('rise', .003) * sr); x[:n] *= np.linspace(0, 1, n); out = {}
    if kind != 'hit':
        m = pitch(x, sr, int(key))
        if m['fault'] and not item.get('checked'): raise ValueError(m['fault'])
        if not item.get('checked') and m['cents']: out['cents'] = m['cents']
        if 'cents' in part: out['cents'] = int(part['cents'])
    if 'even' in item: w = np.hanning(int(.24 * sr)); g = np.sqrt(np.convolve(x * x, w / w.sum(), 'same')) + 1e-5; x *= np.minimum(8, (g / np.median(g)) ** -item['even'])
    x *= 10 ** (min(item.get('lufs', -20) - loudness(x, sr), -2 - 20 * np.log10(np.abs(x).max() + 1e-9)) / 20 + min(0, float(part.get('db', 0))) / 20)
    if kind == 'hold': x, out['loop'], out['match'] = loop(x, sr, item.get('fade', .25), item.get('least', 1.2), [start / sr - lost, (start + long) / sr - lost] if item.get('woven') else [float(v) for v in part['loop'].split(',')] if 'loop' in part else None)
    else: n = min(len(x) // 2, int(item.get('fade', .6 if kind == 'ring' else .15) * sr)); x[-n:] *= np.cos(np.linspace(0, np.pi / 2, n)) ** 2; x = np.r_[x, np.zeros(int(float(part.get('after', 0)) * sr))] # the encoder leaves some noise in its last block
    to = ROOT / 'assets/sound' / inst / f'{key}.mp3'; to.parent.mkdir(parents=True, exist_ok=True); sf.write(to, x, sr, format='MP3', subtype='MPEG_LAYER_III', bitrate_mode='VARIABLE', compression_level=item.get('pack', .6))
    if joints: out['joints'] = joints
    if 'loop' in out: out['loop'] = seam(to, out['loop']); c = out.get('cents', 0); out['cents'] = c + round(mean(to, out['loop'], int(key) + c / 100, item.get('waves', 1)))
    return dict(out, file=f'{inst}/{key}.mp3', bytes=to.stat().st_size, url=url)

def build(group, only):
    man = json.loads((HERE / f'{group}.json').read_text()); to = HERE / 'built' / f'{group}.json'; done = json.loads(to.read_text()) if to.exists() else {}; bad = 0; jobs = {}
    with ThreadPoolExecutor(4) as pool:
        for inst, item in man['items'].items():
            if 'notes' not in item or (only and not any(o.split(':')[0] == inst for o in only)): continue
            some = [o.split(':')[1] for o in only if o.startswith(inst + ':')]; done[inst] = {k: v for k, v in done.get(inst, {}).items() if some and k in item['notes'] and k not in some}
            for key, name in ((k, v) for k, v in item['notes'].items() if not some or k in some): jobs[pool.submit(note, inst, item, key, name)] = (inst, key, name)
        for j in as_completed(jobs):
            inst, key, name = jobs[j]
            try: done[inst][key] = r = j.result(); print(f"{inst} {key}: {r['bytes'] // 1000} KB" + (f", {r['cents']:+d} cents" if 'cents' in r else '') + (f", loop {r['match']}" if 'match' in r else '') + (f", joints {r['joints']}" if 'joints' in r else '') + ('  WEAK LOOP' if r.get('match', 1) < .95 else ''))
            except Exception as e: bad += 1; print(f'{inst} {key}: FAULT {name}: {e}')
    to.parent.mkdir(exist_ok=True); to.write_text(json.dumps({i: dict(sorted(v.items(), key=lambda q: int(q[0]))) for i, v in sorted(done.items())}, indent=1) + '\n'); print(f"{len(jobs) - bad} notes, {bad} faults"); return bad

def merge():
    sources, items, same = {}, {}, {}
    for f in sorted(HERE.glob('*.json')):
        man = json.loads(f.read_text()); sources.update(man.get('sources', {})); b = HERE / 'built' / f.name; built = json.loads(b.read_text()) if b.exists() else {}
        for inst, item in man['items'].items():
            if 'as' in item: same[inst] = item; continue
            keep = {k: item[k] for k in ('source', 'what', 'gain', 'release', 'recipe', 'with', 'why', 'basis', 'pads') if k in item}
            if item.get('kind') == 'ring' and not item.get('damped'): keep['rings'] = True
            if item.get('kind') == 'hit': keep['unpitched'] = True; keep['rings'] = True
            if 'notes' in item:
                notes = built.get(inst, {})
                if not notes: print(f'{inst}: not built'); continue
                keep['files'] = {k: v['file'] for k, v in notes.items()}
                for name in ('loop', 'cents'):
                    if any(name in v for v in notes.values()): keep[f'{name}s' if name == 'loop' else name] = {k: v[name] for k, v in notes.items() if name in v}
            items[inst] = keep
    for inst, item in same.items(): items[inst] = {**items[item['as']], 'what': item['what']}  # one key, one valve or one pipe has the sound of its whole instrument
    out = ROOT / 'data/sounds.json'; out.write_text(json.dumps(dict(sources=sources, items=dict(sorted(items.items()))), ensure_ascii=False, separators=(',', ':')).replace('},"', '},\n"') + '\n'); size = sum(p.stat().st_size for p in (ROOT / 'assets/sound').rglob('*.mp3')); print(f"{len(items)} instruments, {sum('files' in i for i in items.values())} with recordings, {size / 1e6:.1f} MB of sound")

if __name__ == '__main__':
    if sys.argv[1:] == ['--merge']: merge()
    elif len(sys.argv) > 1: sys.exit(1 if build(sys.argv[1], sys.argv[2:]) else 0)
    else: print(__doc__)
