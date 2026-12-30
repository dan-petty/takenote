#!/usr/bin/env python3
"""Writes data/scores/<id>.abc from bars of a MusicXML file. usage: from_musicxml.py <id> [...] or --all. The recipes are in recipes.json.

An authoring tool: the page needs only the ABC text. It uses the standard library alone. All voices come out at sounding pitch.
Afterwards tools/scores/check.mjs compares each text with what Verovio reads in the same file.
"""
import json, os, re, subprocess, sys, unicodedata, zipfile
import xml.etree.ElementTree as ET
from fractions import Fraction as F
from pathlib import Path
from urllib.parse import quote

HERE = Path(__file__).resolve().parent
ROOT = HERE.parent.parent
CACHE = Path(os.environ.get('XDG_CACHE_HOME') or Path.home() / '.cache') / 'takenote' / 'scores'
STEPS, SEMI = 'CDEFGAB', [0, 2, 4, 5, 7, 9, 11]
KEYS = {-7: 'Cb', -6: 'Gb', -5: 'Db', -4: 'Ab', -3: 'Eb', -2: 'Bb', -1: 'F', 0: 'C', 1: 'G', 2: 'D', 3: 'A', 4: 'E', 5: 'B', 6: 'F#', 7: 'C#'}
SHARPS = [3, 0, 4, 1, 5, 2, 6]
MARKS = {'staccato': '.', 'accent': 'L', 'tenuto': 'M', 'strong-accent': 'L', 'detached-legato': 'M'}


def fetch(url):
    """The file of a recipe, from the cache or from the net."""
    f = CACHE / re.sub(r'[^\w.-]+', '_', url.split('/')[-1])
    if not f.exists():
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


def letter(step, alter, state, fifths):
    """A pitch as ABC. state: the signs of this bar. A sign counts for its own octave only, and it is written again when another octave had a different one."""
    k, usual = step % 7, altered(step, fifths)
    sign = '' if state.get(step, usual) == alter and all(v == alter for q, v in state.items() if q % 7 == k) else {2: '^^', 1: '^', 0: '=', -1: '_', -2: '__'}[alter]
    if sign:
        state[step] = alter
    o = step // 7
    return sign + (STEPS[k] + ',' * -o if o <= 0 else STEPS[k].lower() + "'" * (o - 1))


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
                now['dyn'][e.findtext('staff') or '1'] = e.find('direction-type/dynamics')[0].tag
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


def voice_text(root, v, r, unit, fifths0, time0):
    part = next(p for p in root.findall('part') if p.get('id') == v['part'])
    first = {'n': r['bars'][0], 'by': r.get('count', 'number')}
    bars, staff, only = bars_of(part, first, r['bars'][1]), v.get('staff'), v.get('voices')
    begin, stop = [F(x) for x in v.get('beats', r.get('beats', [0, 999]))]  # quarter notes: from in the first bar, to in the last one
    out, wedge, key, meter, said = [], None, fifths0, time0, False
    for i, (m, a) in enumerate(bars):
        a = dict(a, chrom=a['chrom'] + 12 * v.get('octave', 0), dia=a['dia'] + 7 * v.get('octave', 0))  # octave: the part is printed in another octave than it sounds, and the file does not say so
        toks, state, pos, last_pos, pending, hang = [], {}, F(0), F(0), [], 0
        tup, beat, shown = None, a['time'][1], None
        want = a['fifths'] + fifths_down(a['chrom'], a['dia']) if v.get('key', True) else fifths0
        if want != key and i and v.get('key', True) and r.get('keys'):
            toks.append((F(0), f'[K:{KEYS[want]}]')); key = want
        if a['time'] != meter:
            toks.append((F(0), f'[M:{a["time"][0]}/{a["time"][1]}]')); meter = a['time']
        if not said and v.get('dyn', True):
            d = v.get('dyn') if isinstance(v.get('dyn'), str) else a['dyn'].get(staff or '1')
            pending += [f'!{d}!'] if d else []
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
                        items.append((time, 'mark', f'!{d.find("dynamics")[0].tag}!'))
                    w = d.find('wedge')
                    if w is not None and v.get('wedges', True):
                        items.append((time, 'wedge', w.get('type')))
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
                    pending = [p for p in pending if not re.match(r'!(p+|f+|m[pf]|s?fz?|fp|sfz)!$', p)] + [{'!sf!': '!sfz!', '!fz!': '!sfz!'}.get(e, e)]
                continue
            if kind == 'wedge':
                if t >= lo and t < hi:
                    if e == 'stop':
                        if wedge and notes:
                            notes[-1]['after'] = f'!{wedge})!'
                        wedge = None
                    else:
                        wedge = '<' if e == 'crescendo' else '>'; pending.append(f'!{wedge}(!')
                continue
            if t < lo or t >= hi:
                continue
            p, notat = e.find('pitch'), e.find('notations')
            if e.find('grace') is not None and kind == 'note':
                grace.append([pitch(p, a)]); continue
            if e.find('grace') is not None:
                grace[-1].append(pitch(p, a)); continue
            tie = any(x.get('type') == 'start' for x in e.findall('tie'))
            if kind == 'chord' and notes:
                notes[-1]['pitches'].append((pitch(p, a), tie)); continue
            if t > at and not v.get('merge'):
                notes.append({'pitches': [], 'dur': t - at, 'pre': [], 'tm': None, 'rest': 'x'})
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
            notes.append(n); at = t + d
        if v.get('merge'):
            notes = merged(notes, lo)
            at = notes[-1]['at'] + notes[-1]['dur'] if notes else lo
        end = min(full, hi, *([max((t for t in ends), default=full)] if i == 0 or m.get('implicit') == 'yes' else []))  # an upbeat is a short bar
        if at < end and not (i == 0 and lo and not notes):
            notes.append({'pitches': [], 'dur': end - at, 'pre': [], 'tm': None, 'rest': 'z' if not notes else 'x'})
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


def merged(notes, lo):
    """Several voices of one staff as one row of chords. A note that goes on under a new one is cut there and tied, so its sound stays whole."""
    real = [n for n in notes if n['pitches']]
    cuts = sorted({n['at'] for n in notes if 'at' in n} | {n['at'] + n['dur'] for n in notes if 'at' in n} | {lo})
    out = []
    for a, b in zip(cuts, cuts[1:]):
        here = [n for n in real if n['at'] <= a and n['at'] + n['dur'] >= b]
        new = [n for n in here if n['at'] == a]
        pitches = {}
        for n in here:
            for q, tie in n['pitches']:
                pitches[q] = pitches.get(q, False) or tie or n['at'] + n['dur'] > b
        one = {'pitches': sorted(pitches.items()), 'dur': b - a, 'pre': [x for n in new for x in n['pre']], 'tm': None, 'at': a, 'grace': [g for n in new for g in n.get('grace', [])]}
        if out and not here and not out[-1]['pitches']:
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
    """(step, alter) of the sounding note: step 0 is the middle C."""
    step = STEPS.index(p.findtext('step')) + 7 * (int(p.findtext('octave')) - 4)
    real = 12 * (step // 7) + SEMI[step % 7] + int(float(p.findtext('alter') or 0)) + a['chrom']
    step += a['dia']
    return step, real - 12 * (step // 7) - SEMI[step % 7]


def chord(pitches, state, key, length):
    ps = sorted(pitches, key=lambda q: (q[0][0], q[0][1])); one = [letter(*q, state, key) for q, _ in ps]; ties = [t for _, t in ps]
    if len(one) == 1:
        return one[0] + length + ('-' if ties[0] else '')
    return '[' + ''.join(o + ('-' if t and not all(ties) else '') for o, t in zip(one, ties)) + ']' + length + ('-' if all(ties) else '')


def build(pid, r):
    root, unit = load(fetch(r['url'])), F(r.get('unit', '1/8'))
    v0 = next(v for v in r['voices'] if v.get('lead')) if any(v.get('lead') for v in r['voices']) else r['voices'][0]
    part = next(p for p in root.findall('part') if p.get('id') == v0['part'])
    a = bars_of(part, {'n': r['bars'][0], 'by': r.get('count', 'number')}, r['bars'][1])[0][1]
    fifths, time, per = a['fifths'] + fifths_down(a['chrom'], a['dia']), a['time'], r.get('row', 4)
    head = ['X:1', f'T:{r["title"]}', f'C:{r["composer"]}', *([f'%%setbarnb {r["bars"][0]}'] if r.get('count') != 'place' and r['bars'][0] > 1 else []), f'M:{r.get("meter") or "%d/%d" % time}', f'L:{r.get("unit", "1/8")}', f'Q:{r["tempo"]}']
    head += [f'V:{v["id"]} name="{v["name"]}" clef={v["clef"]}' for v in r['voices']] + [f'K:{r.get("key") or KEYS[fifths]}']
    for v in r['voices']:
        b = voice_text(root, v, r, unit, fifths, time)
        rows = [' | '.join(b[i:i + per]) + ' |' for i in range(0, len(b), per)]; rows[-1] += ']'
        head += [f'V:{v["id"]}', *rows]
    f = ROOT / 'data' / 'scores' / f'{pid}.abc'; f.parent.mkdir(parents=True, exist_ok=True); f.write_text(unicodedata.normalize('NFC', '\n'.join(head)) + '\n')
    print(f'{f.relative_to(ROOT)}: {len(r["voices"])} voices, {r["bars"][1] - r["bars"][0] + 1} bars')


if __name__ == '__main__':
    recipes = json.loads((HERE / 'recipes.json').read_text())
    for pid in sys.argv[1:] if sys.argv[1:] != ['--all'] else [k for k, r in recipes.items() if r.get('by') != 'hand']:
        build(pid, recipes[pid])
