#!/usr/bin/env python3
"""Writes data/scores/<id>.abc from bars of a MusicXML file. usage: from_musicxml.py <id> [...] or --all. The recipes are in recipes.json.

An authoring tool: the page needs only the ABC text. It uses the standard library alone. All voices come out at sounding pitch.
Afterwards tools/scores/check.mjs compares each text with what Verovio reads in the same file.
A recipe can also have:
  source: lines about the notes and their license, which come into the text as comments.
  changes: places where the file is not as in print, see changed(). Each one says why.
  words: true, and "cresc." and "dim." are hairpins that go on to the next sign.
  first: the number of the first bar in print, when the file counts in another way. The changes, turns, marks and breaths then count as in print too.
  turns: [[bar, quarters after its bar line, tempo]], such as [92, 3, "1/4=72"]: a new tempo. It stands in the first voice and counts for all.
  marks: {part: [bars]}. The dots, dashes, accents and trills of the file are not in print: only in these bars they stay.
  breath: {rest: bars}, such as {"1/4": "all", "1/2": [41]}. Rests, in quarter notes, that the file writes where a player breathes. In print the note before goes on, and so it does here.
  close: [from, long] in quarter notes. An excerpt that ends where the piece goes on: in its last bar all players hold the note that they begin there, and what comes after it is left out.
A voice can also have:
  part: a list, such as ["P1", "P2"]: two players on one staff, as in a printed score. Where both play, they are a chord.
  loud: how much louder or softer this group plays than its signs say, in dB. A conductor asks for that, so that one hears the tune. A text such as "0 140:-3 164:0" changes it from a bar on, when the tune goes to another group.
  sung: true, and the words of the file come under the notes, in a line w: after the music of this voice. Or the words themselves, typed from a print: "for the Lord | God Om- ni- po- tent", with | between the bars that have notes and _ for a note that goes on.
  drum: for a part without pitches, such as a triangle: the letter of its instrument on the staff of a drummer. DRUM in src/core/score.js says which one.
The address of a file can end with "#name": the file with this name within an archive .tar.gz. It is read from the net up to that file, which can take some minutes.
"""
import json, os, re, subprocess, sys, tarfile, unicodedata, urllib.request, zipfile
import xml.etree.ElementTree as ET
from fractions import Fraction as F
from math import lcm
from pathlib import Path
from urllib.parse import quote

HERE = Path(__file__).resolve().parent
ROOT = HERE.parent.parent
CACHE = Path(os.environ.get('XDG_CACHE_HOME') or Path.home() / '.cache') / 'takenote' / 'scores'
STEPS, SEMI = 'CDEFGAB', [0, 2, 4, 5, 7, 9, 11]
KEYS = {-7: 'Cb', -6: 'Gb', -5: 'Db', -4: 'Ab', -3: 'Eb', -2: 'Bb', -1: 'F', 0: 'C', 1: 'G', 2: 'D', 3: 'A', 4: 'E', 5: 'B', 6: 'F#', 7: 'C#'}
SHARPS = [3, 0, 4, 1, 5, 2, 6]
TYPES = {F(1, 2 ** k): t for k, t in enumerate(['whole', 'half', 'quarter', 'eighth', '16th', '32nd', '64th'])}
MARKS = {'staccato': '.', 'accent': 'L', 'tenuto': 'M', 'strong-accent': 'L', 'detached-legato': 'M'}


def fetch(url):
    """The file of a recipe, from the cache or from the net."""
    f = CACHE / re.sub(r'[^\w.-]+', '_', url.split('/')[-1])
    if not f.exists() and '#' in url:
        CACHE.mkdir(parents=True, exist_ok=True); home, name = url.split('#')
        with urllib.request.urlopen(urllib.request.Request(home, headers={'User-Agent': 'score-study/1.0'}), timeout=120) as r, tarfile.open(fileobj=r, mode='r|gz') as t:
            f.write_bytes(next(t.extractfile(m).read() for m in t if m.isfile() and m.name.split('/')[-1] == name))
    elif not f.exists():
        CACHE.mkdir(parents=True, exist_ok=True)
        subprocess.run(['curl', '-sfL', '-g', '-m', '120', '-o', f'{f}.part', quote(url, safe=':/%')], check=True)
        os.replace(f'{f}.part', f)
    return f


def load(f):
    z = zipfile.ZipFile(f)
    c = ET.fromstring(z.read('META-INF/container.xml'))
    return ET.fromstring(z.read(next(r for r in c.iter() if r.tag.endswith('rootfile')).get('full-path')))


def altered(step, fifths):
    """What the key does with a letter: 1 sharp, -1 flat."""
    k = step % 7
    return 1 if k in SHARPS[:max(0, fifths)] else -1 if k in SHARPS[::-1][:max(0, -fifths)] else 0


def number(v):
    return '' if v == 1 else str(v.numerator) if v.denominator == 1 else (f'{v.numerator}' if v.numerator != 1 else '') + '/' + (str(v.denominator) if v.denominator != 2 or v.numerator != 1 else '')


def printed(d):
    """Whether one note or rest of print has this length, in quarter notes: a half, a quarter and so on, with up to two dots."""
    return any((d / k).numerator == 1 and (d / k).denominator & ((d / k).denominator - 1) == 0 or (d / k) in (2, 4, 8) for k in (F(1), F(3, 2), F(7, 4)))


def split(notes):
    """Writes a length that print does not have, such as five eighths, as two: tied notes, or two rests. The cut is at the strongest beat that both parts allow."""
    out = []
    for n in notes:
        while not n['tm'] and not printed(n['dur']):
            at = n.get('at', F(0)); ways = [F(k, 2 ** j) for j in range(6) for k in (1, 2, 3, 4, 6) if F(k, 2 ** j) < n['dur']]
            d = max((w for w in ways if printed(w)), key=lambda w: (-(at + w).denominator, (at + w) % 2 == 0, w))
            out.append(dict(n, dur=d, pitches=[(q, True) for q, _ in n['pitches']], close=0, after=None))
            n = dict(n, at=at + d, dur=n['dur'] - d, pre=[], open=0, grace=[], word=None)
        out.append(n)
    return out


def letter(step, alter, state, fifths):
    """A pitch as ABC. state: the signs of this bar. A sign counts for its own octave only, and it is written again when another octave had a different one."""
    k, usual = step % 7, altered(step, fifths)
    sign = '' if state.get(step, usual) == alter and all(v == alter for q, v in state.items() if q % 7 == k) else {2: '^^', 1: '^', 0: '=', -1: '_', -2: '__'}[alter]
    if sign:
        state[step] = alter
    o = step // 7
    return sign + (STEPS[k] + ',' * -o if o <= 0 else STEPS[k].lower() + "'" * (o - 1))


def sign_of(d):
    """How loud: of "sempre p" and "p dolce" it is the p. The other words say nothing about it."""
    return next((x.tag for x in d.findall('dynamics/*') if x.tag != 'other-dynamics'), None)


def bars_of(part, first, last):
    """The measures of an excerpt by their number, with what was in force before: divisions, key, time, dynamics."""
    now, out = {'div': 1, 'fifths': 0, 'time': None, 'dyn': {}, 'chrom': 0, 'dia': 0}, []
    for i, m in enumerate(part.findall('measure')):
        n = i + 1 if first['by'] == 'place' else int(re.sub(r'\D', '', m.get('number')) or 0)
        if n > last or (out and n < first['n']):
            break
        start = dict(now, dyn=dict(now['dyn']))
        for e in m:
            if e.tag == 'attributes':
                now['div'] = int(e.findtext('divisions') or now['div'])
                if e.find('key') is not None:
                    now['fifths'] = int(e.findtext('key/fifths'))
                if e.find('time') is not None:
                    now['time'] = (int(e.findtext('time/beats')), int(e.findtext('time/beat-type')))
                t = e.find('transpose')
                if t is not None:
                    c, o = int(t.findtext('chromatic')), int(t.findtext('octave-change') or 0)
                    d = t.findtext('diatonic')
                    d = int(d) if d is not None else -round(-c * 7 / 12) if c else 0
                    now['chrom'], now['dia'] = c + 12 * o, d + 7 * o
            if e.tag == 'direction' and e.find('direction-type/dynamics') is not None:
                now['dyn'][e.findtext('staff') or '1'] = sign_of(e.find('direction-type')) or now['dyn'].get(e.findtext('staff') or '1')
        if n >= first['n']:
            if not out:
                start.update({k: now[k] for k in ('div', 'fifths', 'time', 'chrom', 'dia')} if n == 1 else {})
                if start['time'] is None:
                    start.update({k: now[k] for k in ('div', 'fifths', 'time', 'chrom', 'dia')})
            out.append((m, dict(start, **{k: now[k] for k in ('div', 'fifths', 'time', 'chrom', 'dia')})))
    return out


def fifths_down(chrom, dia):
    """How far a transposition moves the key: a tone down is two flats more."""
    return chrom * 7 - dia * 12


def parts_of(v):
    """The parts of the file that stand on one staff here."""
    return v['part'] if isinstance(v['part'], list) else [v['part']]


def find(root, pid):
    return next(p for p in root.findall('part') if p.get('id') == pid)


def strokes(e):
    """One or two strokes through the stem of a note: it stands for repeated notes. Returns their length in quarter notes. Three or more strokes are a roll or a free tremolo, which is one long note here."""
    t = e.find('notations/ornaments/tremolo')
    if t is None or t.get('type', 'single') != 'single' or t.text not in ('1', '2'):
        return None
    return F(1, 2 ** (int(t.text) + {'eighth': 1, '16th': 2, '32nd': 3}.get(e.findtext('type'), 0)))


def repeated(notes):
    """Writes out the notes with strokes. What stands at the note itself belongs to its first stroke, and what stands at its end to the last one."""
    out = []
    for n in notes:
        if not n.get('strokes'):
            out.append(n); continue
        many = int(n['dur'] / n['strokes'])
        for k in range(many):
            first, last = k == 0, k == many - 1
            out.append(dict(n, at=n['at'] + k * n['strokes'], dur=n['strokes'], pitches=[(q, tie and last) for q, tie in n['pitches']], grace=n.get('grace') if first else [], pre=n['pre'] if first else [x for x in n['pre'] if x in MARKS.values()], open=n['open'] and first, close=n['close'] and last, after=n.get('after') if last else None))
    return out


def read(root, pid, v, r):
    """The notes of one part, bar by bar: [(notes, where its voices end, what is in force)]."""
    first = {'n': r['bars'][0], 'by': r.get('count', 'number')}
    bars, staff, only, merge = bars_of(find(root, pid), first, r['bars'][1]), v.get('staff'), v.get('voices'), v.get('merge') or len(parts_of(v)) > 1
    begin, stop = [F(x) for x in v.get('beats', r.get('beats', [0, 999]))]  # quarter notes: from in the first bar, to in the last one
    out, wedge, until, sung, said, pending = [], None, False, None, False, []  # until: "cresc." goes on to the next sign, a hairpin has an end of its own. sung: the last note since it began

    def enough():
        """The end of a "cresc." or "dim.", at the last note before the next sign."""
        nonlocal wedge, until, pending
        if until and sung:
            sung['after'] = f'!{wedge})!'
        elif until:
            pending = [p for p in pending if p != f'!{wedge}(!']
        wedge, until = None, False
    for i, (m, a) in enumerate(bars):
        a = dict(a, chrom=a['chrom'] + 12 * v.get('octave', 0), dia=a['dia'] + 7 * v.get('octave', 0))  # octave: the part is printed in another octave than it sounds, and the file does not say so
        if not said and v.get('dyn', True):
            d = v.get('dyn') if isinstance(v.get('dyn'), str) else a['dyn'].get(staff or '1')
            pending = [f'!{d}!'] if d else []
        notes, grace = [], []
        div, time = a['div'], F(0)
        items, ends = [], []
        for e in m:
            if e.tag == 'backup':
                time -= F(int(e.findtext('duration')), div)
            elif e.tag == 'forward':
                time += F(int(e.findtext('duration')), div)
            elif e.tag == 'direction':
                if staff and (e.findtext('staff') or staff) != staff:
                    continue
                for d in e.findall('direction-type'):
                    if d.find('dynamics') is not None and v.get('dyn', True) is True:
                        s = sign_of(d)
                        if s:
                            items.append((time, 'mark', f'!{s}!'))
                    w = d.find('wedge')
                    if w is not None and v.get('wedges', True):
                        items.append((time, 'wedge', w.get('type')))
                    word = re.match(r'\s*(cresc|decresc|dim)', d.findtext('words') or '', re.I)
                    if word and r.get('words'):
                        items.append((time, 'word', 'crescendo' if word[1].lower() == 'cresc' else 'diminuendo'))
            elif e.tag == 'note':
                d = F(int(e.findtext('duration') or 0), div)
                here = time if e.find('chord') is None else time - prev
                mine = (not staff or e.findtext('staff') == staff) and (not only or e.findtext('voice') in only)
                if mine and e.find('cue') is None and e.get('print-object') != 'no':
                    items.append((here, 'chord' if e.find('chord') is not None else 'note', e))
                if e.find('chord') is None:
                    time += d; prev = d; ends.append(time)
        lo, hi = (begin if i == 0 else 0), (stop if i == len(bars) - 1 else F(999))
        full = F(a['time'][0] * 4, a['time'][1])
        at, group = lo, None
        for j, (t, kind, e) in enumerate(items):
            if kind == 'mark':
                if t >= lo and t < hi:
                    if until:
                        enough()
                    pending = [p for p in pending if not re.match(r'!(p+|f+|m[pf]|s?fz?|fp|sfz)!$', p)] + [{'!sf!': '!sfz!', '!fz!': '!sfz!'}.get(e, e)]
                continue
            if kind in ('wedge', 'word'):
                if t >= lo and t < hi:
                    if until:
                        enough()
                    if e == 'stop':
                        if wedge and notes:
                            notes[-1]['after'] = f'!{wedge})!'
                        wedge = None
                    else:
                        wedge = '<' if e == 'crescendo' else '>'; pending.append(f'!{wedge}(!'); until, sung = kind == 'word', None
                continue
            if t < lo or t >= hi:
                continue
            p, notat = e.find('pitch') if e.find('unpitched') is None else v.get('drum'), e.find('notations')
            if e.find('unpitched') is not None and not p:
                raise ValueError(f'{pid}: this part has no pitches. The recipe says with "drum" which letter it gets.')
            if e.find('grace') is not None and kind == 'note':
                grace.append([pitch(p, a)]); continue
            if e.find('grace') is not None:
                grace[-1].append(pitch(p, a)); continue
            tie = any(x.get('type') == 'start' for x in e.findall('tie'))
            if kind == 'chord' and notes:
                notes[-1]['pitches'].append((pitch(p, a), tie)); continue
            if t > at and not merge:
                notes.append({'pitches': [], 'dur': t - at, 'pre': [], 'tm': None, 'at': at, 'rest': 'x'})
            d, tm = F(int(e.findtext('duration')), div), e.find('time-modification')
            if t + d > hi:
                d, tie = hi - t, False  # the excerpt ends here
            tm = (int(tm.findtext('actual-notes')), int(tm.findtext('normal-notes'))) if tm is not None and e.find('notations/ornaments/tremolo') is None else None  # a roll is one long note here
            n = {'pitches': [] if e.find('rest') is not None else [(pitch(p, a), tie)], 'dur': d, 'pre': [], 'tm': tm, 'at': t, 'open': 0, 'close': 0}
            if notat is not None:
                n['open'] = any(s.get('type') == 'start' for s in notat.findall('slur')); n['close'] = any(s.get('type') == 'stop' for s in notat.findall('slur'))
                n['tstart'] = any(x.get('type') == 'start' for x in notat.findall('tuplet'))
                for x in notat.findall('articulations/*'):
                    if x.tag in MARKS and MARKS[x.tag] not in n['pre']:
                        n['pre'].append(MARKS[x.tag])
                if notat.find('fermata') is not None:
                    n['pre'].append('!fermata!')
                if notat.find('ornaments/trill-mark') is not None:
                    n['pre'].append('!trill!')
            if n['pitches']:
                n['grace'] = grace; grace = []; n['pre'] = pending + n['pre']; pending = []; said = True
                n['word'] = next(((x.findtext('text') or '', x.findtext('syllabic') or 'single') for x in e.findall('lyric')), None)
                n['strokes'] = strokes(e); sung = n
            notes.append(n); at = t + d
        if i == len(bars) - 1 and r.get('close'):
            a0, long = [F(x) for x in r['close']]; notes = [n for n in notes if n['at'] <= a0]
            if notes and notes[-1]['at'] == a0 and notes[-1]['pitches']:
                notes[-1].update(dur=long, tm=None, open=0, pitches=[(q, False) for q, _ in notes[-1]['pitches']]); notes[-1]['pre'].append('!fermata!')
        out.append((notes, ends, a, m))
    enough()
    return [(repeated(notes), *rest) for notes, *rest in out]


def words_of(bars, typed=True):
    """The line w: of a voice: a syllable for each note, "_" where one goes on, and | at each bar line. bars: [[(text, syllabic) or None]], an entry for each written note. typed: the words of the recipe, which then count."""
    out = []
    if typed is not True:
        cells = [[None if t == '_' else (t.rstrip('-').replace('~', ' '), 'begin' if t[-1] == '-' else 'end') for t in cell.split()] for cell in typed.split('|')]
        real = [k for k, bar in enumerate(bars) if bar]
        for k, cell in zip(real, cells):
            if len(cell) != len(bars[k]):
                raise ValueError(f'bar {k + 1} of the excerpt has {len(bars[k])} notes and {len(cell)} syllables: {cell}')
        if len(real) != len(cells):
            raise ValueError(f'{len(real)} bars have notes, and {len(cells)} have words')
        bars = [dict(zip(real, cells)).get(k, []) for k in range(len(bars))]
    for bar in bars:
        s = ''
        for w in bar:
            if not w:
                s += '_' if out or s else '*'
                continue
            text = w[0].strip().replace('-', '\\-').replace(' ', '~').replace('_', '')
            s += ('' if not s or s[-1] in '- ' else ' ') + text + ('-' if w[1] in ('begin', 'middle') else '')
        out.append(s)
    return 'w:' + ' | '.join(out)


def voice_text(root, v, r, unit, fifths0, time0, sung=None):
    turns = [(b - r.get('first', r['bars'][0]), F(q), t) for b, q, t in r.get('turns', [])] if v is r['voices'][0] else []
    begin, stop = [F(x) for x in v.get('beats', r.get('beats', [0, 999]))]
    out, key, meter, merge = [], fifths0, time0, v.get('merge') or len(parts_of(v)) > 1
    bars = list(zip(*(read(root, pid, v, r) for pid in parts_of(v))))
    for i, players in enumerate(bars):
        notes, ends, a, m = players[0]; toks, state = [], {}
        want = a['fifths'] + fifths_down(a['chrom'], a['dia']) if v.get('key', True) else fifths0
        if want != key and i and v.get('key', True) and r.get('keys'):
            toks.append((F(0), f'[K:{KEYS[want]}]')); key = want
        if a['time'] != meter:
            toks.append((F(0), f'[M:{a["time"][0]}/{a["time"][1]}]')); meter = a['time']
        lo, hi, full = (begin if i == 0 else 0), (stop if i == len(bars) - 1 else F(999)), F(a['time'][0] * 4, a['time'][1])
        at = notes[-1]['at'] + notes[-1]['dur'] if notes else lo
        if merge:
            notes = merged([n for own, *_ in players for n in own], lo, len(players) > 1)
            at = notes[-1]['at'] + notes[-1]['dur'] if notes else lo
        end = min(full, hi, *([max((t for t in ends), default=full)] if i == 0 or m.get('implicit') == 'yes' else []))  # an upbeat is a short bar
        if at < end and not (i == 0 and lo and not notes):
            notes.append({'pitches': [], 'dur': end - at, 'pre': [], 'tm': None, 'at': at, 'rest': 'z' if not notes else 'x'})
        notes = split(notes)
        if sung is not None:
            sung.append([n.get('word') for n in notes if n['pitches']])
        # the text of the bar
        s, left, pos, group = ' '.join(t for _, t in toks), 0, lo, None
        per = F(a['time'][0] * 4, a['time'][1]) if a['time'][0] in (2, 3) and a['time'][1] == 4 and v.get('beam') == 'bar' else F(3, 2) if a['time'][1] == 8 else F(1)
        for j, n in enumerate(notes):
            tm = n['tm']
            if tm and left == 0:
                run = []; total = F(0)
                for q in notes[j:]:
                    if q['tm'] != tm or (run and total % (F(tm[1]) * min(x['dur'] for x in run) * F(tm[0], tm[1])) == 0 and len(run) >= tm[0]):
                        break
                    run.append(q); total += q['dur']
                left = len(run); s += f' ({tm[0]}' if left == tm[0] and tm in ((3, 2), (2, 3), (4, 3), (6, 4)) and (tm != (6, 4) or True) and tm in ((3, 2),) else f' ({tm[0]}:{tm[1]}:{left}'
            elif pos % per == 0 or n['dur'] >= 1:
                s += ' ' if s else ''
            s += ''.join(f'[Q:{t}]' for b, q, t in turns if b == i and q == pos)
            val = n['dur'] * (F(tm[0], tm[1]) if tm else 1) / 4 / unit
            loud = [q for q in n['pre'] if re.match(r'!([pfm]|s?fz|[<>])', q) and q != '!fermata!']
            s += ''.join(loud) + '(' * n.get('open', 0) + ''.join('{' + ''.join(chord([(q, False) for q in g], state, key, '') for g in n['grace']) + '}' if n.get('grace') else '' for _ in [0])
            s += ''.join(q for q in n['pre'] if q not in loud)
            s += chord(n['pitches'], state, key, number(val)) if n['pitches'] else (n.get('rest') or 'z') + number(val)
            s += ')' * n.get('close', 0) + (n.get('after') or '')
            pos += n['dur']; left = max(0, left - 1)
        out.append(re.sub(r'\s+', ' ', s).strip())
    # a slur that begins or ends outside the excerpt is only half here
    return trim_slurs(out)


def merged(notes, lo, slurs):
    """Several voices or players on one staff as one row of chords. A note that goes on under a new one is cut there and tied, so its sound stays whole. What two players have at the same place stands there once. slurs: false for a keyboard, whose voices bind their notes each in its own way."""
    real, held = [n for n in notes if n['pitches']], {n['at'] for n in notes if 'at' in n and '!fermata!' in n['pre']}
    cuts = sorted({n['at'] for n in notes if 'at' in n} | {n['at'] + n['dur'] for n in notes if 'at' in n} | {lo})
    out = []
    for a, b in zip(cuts, cuts[1:]):
        here = [n for n in real if n['at'] <= a and n['at'] + n['dur'] >= b]
        new = [n for n in here if n['at'] == a]
        pitches = {}
        for n in here:
            for q, tie in n['pitches']:
                pitches[q] = pitches.get(q, False) or tie or n['at'] + n['dur'] > b
        pre = list(dict.fromkeys([x for n in new for x in n['pre']] + ['!fermata!'] * (a in held)))
        whole = new and all(n['at'] == a and n['at'] + n['dur'] == b and n['tm'] == new[0]['tm'] for n in here)  # all players have this note as it is
        one = {'pitches': sorted(pitches.items()), 'dur': b - a, 'pre': pre, 'tm': new[0]['tm'] if whole else None, 'at': a, 'grace': [g for n in new for g in n.get('grace', [])],
               'open': slurs and any(n['open'] for n in new), 'close': slurs and any(n['close'] for n in new), 'after': next((n['after'] for n in here if n.get('after') and n['at'] + n['dur'] == b), None)}
        if out and not here and not out[-1]['pitches'] and not pre:
            out[-1]['dur'] += b - a
        else:
            out.append(one)
    return out


def trim_slurs(bars):
    text = ' | '.join(bars); depth, keep, opens = 0, [], []
    for i, c in enumerate(text):
        if c == '(' and not re.match(r'\(\d', text[i:]) and not re.match(r'[<>]\(!', text[i - 1:]):
            opens.append(len(keep)); keep.append(c)
        elif c == ')' and not (i and text[i - 1] in '<>'):
            if opens:
                opens.pop(); keep.append(c)
        else:
            keep.append(c)
    for i in opens:
        keep[i] = ''
    return ''.join(keep).split(' | ')


def pitch(p, a):
    """(step, alter) of the sounding note: step 0 is the middle C. The letter of a drum is a place on its staff."""
    if isinstance(p, str):
        return STEPS.index(p[0].upper()) + 7 * (p[0].islower() + p.count("'") - p.count(',')), 0
    step = STEPS.index(p.findtext('step')) + 7 * (int(p.findtext('octave')) - 4)
    real = 12 * (step // 7) + SEMI[step % 7] + int(float(p.findtext('alter') or 0)) + a['chrom']
    step += a['dia']
    return step, real - 12 * (step // 7) - SEMI[step % 7]


def chord(pitches, state, key, length):
    ps = sorted(pitches, key=lambda q: (q[0][0], q[0][1])); one = [letter(*q, state, key) for q, _ in ps]; ties = [t for _, t in ps]
    if len(one) == 1:
        return one[0] + length + ('-' if ties[0] else '')
    return '[' + ''.join(o + ('-' if t and not all(ties) else '') for o, t in zip(one, ties)) + ']' + length + ('-' if all(ties) else '')


def xml_notes(line, div, unit, voice):
    """A line such as "r:1 (G4:1 G3+D4:2~ G4:2^)" as notes of MusicXML: the pitch as the player reads it, and the length in units of the recipe. ~: tied to the next one, and G5~+C6 ties only the G. ^: with a fermata. A dot and > are the signs at the note, and ( ) is a slur."""
    out = []
    for word in line.split():
        opens, names, long, tie, hold, dot, accent, closes = re.fullmatch(r'(\(?)([^:()]+):([\d/]+)(~?)(\^?)(\.?)(>?)(\)?)', word).groups()
        for k, name in enumerate(names.split('+')):
            n = ET.Element('note')
            if k:
                ET.SubElement(n, 'chord')
            if name == 'r':
                ET.SubElement(n, 'rest')
            else:
                step, sign, octave, own = re.fullmatch(r'([A-G])([#b]*)(\d)(~?)', name).groups(); p = ET.SubElement(n, 'pitch')
                ET.SubElement(p, 'step').text = step; ET.SubElement(p, 'alter').text = str(sign.count('#') - sign.count('b')); ET.SubElement(p, 'octave').text = octave
            ET.SubElement(n, 'duration').text = str(int(F(long) * unit * 4 * div))
            if name != 'r' and (tie or own):
                ET.SubElement(n, 'tie', type='start')
            ET.SubElement(n, 'voice').text = str(voice)
            whole = F(long) * unit; dots, plain = next(((d, whole / k) for d, k in ((0, F(1)), (1, F(3, 2)), (2, F(7, 4))) if whole / k in TYPES), (0, None))
            if plain:
                ET.SubElement(n, 'type').text = TYPES[plain]
            for _ in range(dots):
                ET.SubElement(n, 'dot')
            if not k and (hold or dot or accent or opens or closes):
                own = ET.SubElement(n, 'notations'); at = ET.SubElement(own, 'articulations')
                for on, to, tag, more in ((hold, own, 'fermata', {}), (dot, at, 'staccato', {}), (accent, at, 'accent', {}), (closes, own, 'slur', {'type': 'stop'}), (opens, own, 'slur', {'type': 'start'})):
                    if on:
                        ET.SubElement(to, tag, more)
            out.append(n)
    return out


def tied(part):
    """Says at both ends of each tie that they belong together: other programs want to read it there."""
    begun = set()
    for n in part.iter('note'):
        p = n.find('pitch')
        if p is None:
            continue
        key, own = (p.findtext('step'), p.findtext('alter') or '0', p.findtext('octave')), n.find('notations')
        for kind, on in (('stop', key in begun), ('start', any(t.get('type') == 'start' for t in n.findall('tie')))):
            if on and not any(t.get('type') == kind for t in n.findall('notations/tied')):
                own = ET.SubElement(n, 'notations') if own is None else own; ET.SubElement(own, 'tied', type=kind)
            (begun.add if on and kind == 'start' else begun.discard)(key)


def breathing(part, short, shift):
    """Gives a short rest to the note before it, see breath above. When that note was written as two tied ones only for the rest, it is one note again."""
    div = 1
    for m in part.findall('measure'):
        div, rows, here = int(m.findtext('attributes/divisions') or div), {}, None  # rows: the chords of each voice, up to now
        rests = [F(k) for k, bars in short.items() if bars == 'all' or int(re.sub(r'\D', '', m.get('number')) or 0) - shift in bars]
        for e in list(m):
            if e.tag == 'backup':
                here = None
            if e.tag not in ('note', 'forward') or e.find('grace') is not None or (e.tag == 'forward' and here is None):
                continue
            here = (e.findtext('voice'), e.findtext('staff')) if e.tag == 'note' else here; row, long = rows.setdefault(here, []), F(int(e.findtext('duration')), div)
            if e.find('chord') is not None:
                row[-1].append(e)
            elif (e.tag == 'note' and e.find('rest') is None) or long not in rests or not row or row[-1][0].find('pitch') is None:
                row.append([e])
            else:
                m.remove(e); last = row[-1]; whole = F(int(last[0].findtext('duration')), div) + long; row.append([e])
                one = row[-3] if len(row) > 2 and all(n.find("tie[@type='start']") is not None for n in row[-3]) else []
                if one and printed(whole + F(int(one[0].findtext('duration')), div)):
                    whole += F(int(one[0].findtext('duration')), div)
                    for n in last:
                        m.remove(n)
                    last = one
                    for n in last:
                        n.remove(n.find("tie[@type='start']"))
                        for own in n.findall('notations'):
                            for x in own.findall("tied[@type='start']"):
                                own.remove(x)
                for n in last:
                    lasts(n, whole, div)


def lasts(n, whole, div):
    """Gives a note another length, in quarter notes."""
    n.find('duration').text = str(int(whole * div)); dots, plain = next(((d, whole / k / 4) for d, k in ((0, F(1)), (1, F(3, 2)), (2, F(7, 4))) if whole / k / 4 in TYPES), (0, None))
    for x in n.findall('dot') + n.findall('type'):
        n.remove(x)
    at = list(n).index(n.find('voice')) + 1
    for _ in range(dots):
        n.insert(at, ET.Element('dot'))
    if plain:
        t = ET.Element('type'); t.text = TYPES[plain]; n.insert(at, t)


def changed(root, r):
    """Corrects the file where it is not as in print. Each change of a recipe has parts, bar and why, and then one or more of these:
    notes: the bar anew, a line for each voice, see xml_notes(). A sign | goes on to the next bar.
    staves: the staff of each of these lines, for two hands: ["1", "2"].
    signs: what stands at the start of the bar: "p", "ff", "sf", "cresc.".
    without: signs of this bar that are not in print.
    reads: [sharps, steps, half steps]: from here on the player reads in another key, as a clarinet in A does: [-1, -2, -3].
    """
    unit, shift = F(r.get('unit', '1/8')), r['bars'][0] - r.get('first', r['bars'][0])
    for part in root.findall('part'):
        for m in part.findall('measure') if 'marks' in r else []:
            for own in m.iter('notations') if int(re.sub(r'\D', '', m.get('number')) or 0) - shift not in r['marks'].get(part.get('id'), []) else []:
                for x in own.findall('articulations') + [x for x in own.findall('ornaments') if x.find('tremolo') is None]:
                    own.remove(x)
        if r.get('breath'):
            breathing(part, r['breath'], shift)
    for c in [dict(c if not k else {'parts': c['parts']}, bar=c['bar'] + k, notes=list(lines)) if lines else c for c in r.get('changes', []) for k, lines in enumerate(zip(*(line.split('|') for line in c['notes'])) if c.get('notes') else [None])]:
        for pid in c['parts']:
            ms = find(root, pid).findall('measure'); i = next(i for i, m in enumerate(ms) if (i + 1 if r.get('count') == 'place' else int(re.sub(r'\D', '', m.get('number')) or 0)) == c['bar'] + shift); m = ms[i]
            for e in [e for e in m if e.tag == 'direction' and any(x.tag in c.get('without', []) or x.text in c.get('without', []) for x in e.iter())]:
                m.remove(e)
            if c.get('reads'):
                a = ET.Element('attributes'); ET.SubElement(ET.SubElement(a, 'key'), 'fifths').text = str(c['reads'][0]); t = ET.SubElement(a, 'transpose'); m.insert(next((k + 1 for k, e in enumerate(m) if e.tag == 'attributes'), 0), a)
                ET.SubElement(t, 'diatonic').text, ET.SubElement(t, 'chromatic').text = map(str, c['reads'][1:])
            div = next(int(x.text) for q in ms[i::-1] for x in q.findall('attributes/divisions'))
            finer = lcm(*((F(x) * unit * 4 * div).denominator for line in c.get('notes', []) for x in re.findall(r':([\d/]+)', line)))
            if finer > 1:  # the file counts in steps that are too long for these notes
                div *= finer
                for x in [x for tag in ('divisions', 'duration') for x in find(root, pid).iter(tag)]:
                    x.text = str(int(x.text) * finer)
            if c.get('notes'):
                here = 0
                for e in list(m):
                    if e.tag == 'direction' and here:
                        raise ValueError(f'{pid}, bar {c["bar"]}: a sign stands within the bar')
                    if e.tag in ('note', 'backup', 'forward'):
                        here += 1; m.remove(e)
                last = [e for e in m if e.tag == 'barline']
                for e in last:
                    m.remove(e)
                for k, line in enumerate(c['notes']):
                    new = xml_notes(line, div, unit, k + 1)
                    for n in new if c.get('staves') else []:
                        ET.SubElement(n, 'staff').text = c['staves'][k]
                    if k:
                        ET.SubElement(ET.SubElement(m, 'backup'), 'duration').text = str(long)
                    long = sum(int(n.findtext('duration')) for n in new if n.find('chord') is None); m.extend(new)
                m.extend(last)
            at = next((k for k, e in enumerate(m) if e.tag in ('note', 'backup', 'forward')), len(m))
            for sign in reversed(c.get('signs', [])):
                d = ET.Element('direction'); t = ET.SubElement(d, 'direction-type')
                if re.fullmatch(r'p+|f+|m[pf]|sf', sign):
                    ET.SubElement(ET.SubElement(t, 'dynamics'), sign)
                else:
                    ET.SubElement(t, 'words').text = sign
                m.insert(at, d)
    for pid in {p for c in r.get('changes', []) if c.get('notes') for p in c['parts']}:
        tied(find(root, pid))
    return root


def build(pid, r):
    root, unit = changed(load(fetch(r['url'])), r), F(r.get('unit', '1/8'))
    v0 = next(v for v in r['voices'] if v.get('lead')) if any(v.get('lead') for v in r['voices']) else r['voices'][0]
    a = bars_of(find(root, parts_of(v0)[0]), {'n': r['bars'][0], 'by': r.get('count', 'number')}, r['bars'][1])[0][1]
    fifths, time, per = a['fifths'] + fifths_down(a['chrom'], a['dia']), a['time'], r.get('row', 4)
    head = ['X:1', f'T:{r["title"]}', f'C:{r["composer"]}', *(f'% {s}' for s in r.get('source', [])), *([f'%%setbarnb {r.get("first", r["bars"][0])}'] if r.get('count') != 'place' and r['bars'][0] > 1 else []), f'M:{r.get("meter") or "%d/%d" % time}', f'L:{r.get("unit", "1/8")}', f'Q:{r["tempo"]}']
    head += [f'V:{v["id"]} name="{v["name"]}" clef={v["clef"]}' + ((f' loud="{v["loud"]}"' if isinstance(v['loud'], str) else f' loud={v["loud"]}') if v.get('loud') else '') for v in r['voices']] + [f'K:{r.get("key") or KEYS[fifths]}']
    for v in r['voices']:
        sung = [] if v.get('sung') else None; b = voice_text(root, v, r, unit, fifths, time, sung)
        rows = [' | '.join(b[i:i + per]) + ' |' for i in range(0, len(b), per)]; rows[-1] += ']'
        head += [f'V:{v["id"]}', *rows, *([words_of(sung, v['sung'])] if sung else [])]
    f = ROOT / 'data' / 'scores' / f'{pid}.abc'; f.parent.mkdir(parents=True, exist_ok=True); f.write_text(unicodedata.normalize('NFC', '\n'.join(head)) + '\n')
    print(f'{f.relative_to(ROOT)}: {len(r["voices"])} voices, {r["bars"][1] - r["bars"][0] + 1} bars')


if __name__ == '__main__':
    recipes = json.loads((HERE / 'recipes.json').read_text())
    if sys.argv[1:2] == ['--xml']:  # the file with the changes of the recipe, for check.mjs
        r = recipes[sys.argv[2]]; sys.stdout.buffer.write(ET.tostring(changed(load(fetch(r['url'])), r))); sys.exit()
    for pid in sys.argv[1:] if sys.argv[1:] != ['--all'] else [k for k, r in recipes.items() if r.get('by') != 'hand']:
        build(pid, recipes[pid])
