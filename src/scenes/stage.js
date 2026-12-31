// The Stage: who played together in a year, each with the instrument of that time, each in his seat. The slider goes through four centuries.
import { eraOf } from '../core/ages.js';
import { bars } from '../core/charts.js';
import { M } from '../core/materials.js';
import { library } from '../core/library.js';
import { midi, pretty } from '../core/music.js';
import { button, cite, credits, el } from '../core/notes.js';
import { rowsOf } from '../core/rows.js';
import { perform } from '../sound/perform.js';
import { bandstand } from '../core/bandstand.js';
import { seating, seatOf } from '../core/seating.js';
import { modelOf } from '../instruments/index.js';
import { played, smalls } from '../instruments/small/index.js';
import { BODY, dressOf, person, stand } from '../instruments/build/player.js';

const KEYS = [24, 108]; // the keyboard of the page
const PLAIN = /^(jazz|rock|electronic|studio)$/; // bands that play to the front, without a conductor
const WIND = /saxophone|clarinet|trombone|trumpet|cornet$/; // in a small jazz band they stand, in a big band only the leader does
const DESK = /^(violin|viola|viola-da-gamba|cello|violone|double-bass)$/; // two of them read from one stand
const FREE = /^(tenor|soprano|alto|bass|baritone|choir|timpani|bass-drum|snare-drum|cymbals|triangle|tam-tam|anvil|church-bell|harp|harpsichord|regal|portative-organ|pipe-organ|grand-piano|celesta|harmonium|glockenspiel|tambourine|guiro|crotales|theorbo)$/; // no stand of their own in the picture
const ANY = /^(audio-workstation|fairlight-cmi|prophet-5|vocoder)$/; // machines without a range of their own: they play each note of the keyboard
/** One of a choir of hundreds: a gown, a head and the notes, in about 100 triangles. */
const singer = k => k.group(k.cyl(.21, .15, 1.2, { tone: .5 }, 7), k.at(k.cyl(.17, .06, .2, { tone: .5 }, 7), 0, 1.2, 0), k.at(k.ball(.1, { tone: .8 }, 8), 0, 1.5, 0), k.at(k.turn(k.box(.3, .2, .02, { tone: .97 }), -.5, 0, 0), 0, 1.08, .24));
/** A solo singer before the time of tails: the small models of the voices wear the clothes of the 19th century. */
const oldSinger = (k, dress) => k.group(person('stand', { dress, cloth: .5, hands: [[-.13, 1.13, .3], [.13, 1.13, .3]] }), k.at(k.turn(k.box(.3, .22, .008, { tone: .97 }), -.6, 0, 0), 0, 1.08, .36));
/** A singer or a rapper with a microphone: on a stand in the time of radio, later in the hand. body: a singer who has a figure of her own. */
const popSinger = (k, dress, body) => { const y = BODY.stand.mouth[1], head = { tone: .7 }, dark = { tone: .12 }; return dress
  ? k.group(body || person('stand', { dress, cloth: .5, hands: [[-.24, 1.1, .2], [.24, 1.1, .2]] }), k.at(k.cyl(.13, .13, .015, dark, 20), 0, 0, .4), k.bar([0, .01, .4], [0, y - .1, .4], .009, head, 8), k.bar([0, y - .11, .4], [0, y - .01, .34], .034, head, 12))
  : k.group(person('stand', { cloth: .5, hands: [[-.045, y - .13, .19], [.34, 1.16, .3]], elbows: [[-1, -.7, 0], [.8, -1, -.2]] }), k.bar([-.05, y - .2, .21], [-.015, y - .05, .165], .014, dark, 8), k.at(k.ball(.03, head, 10), -.01, y - .025, .16)); };
/** Which group plays each voice of a score. Two voices of one kind, such as the first and the second violins, belong to two groups. */
export const whose = (voices, groups) => { const count = new Map(); return voices.map(v => { const same = groups.filter(g => g.inst === v.id), k = count.get(v.id) || 0; count.set(v.id, k + 1); return same[Math.min(k, same.length - 1)]; }); };
const people = e => e.players.reduce((s, p) => s + (/amplifier/.test(p.inst) ? 0 : p.n), 0);
/** A piece of a ring on the floor, from y = 0 to its height. Angles in degrees as in core/seating.js. */
function step(k, r0, r1, from, to, high, hint) {
  const n = Math.max(8, Math.round((from - to) / 4)), arc = (r, a, b) => Array.from({ length: n + 1 }, (_, i) => { const t = (a + (b - a) * i / n) * Math.PI / 180; return [r * Math.cos(t), r * Math.sin(t)]; });
  return k.at(k.turn(k.extrude([...arc(r1, from, to), ...(r0 > .01 ? arc(r0, to, from) : [[0, 0]])], high, hint), -Math.PI / 2), 0, high / 2, 0);
}
export default {
  async build(app) {
    const { eng, calls, kit, data, side, rebuild, arg, setArg, open, sound, still, fold } = app, { T } = kit, [lib, list, file] = await Promise.all([library(data), smalls(), data('ensembles')]), all = [...file.items].sort((a, b) => a.year - b.year), refs = file.refs, sizes = all.map(e => ({ e, n: people(e), name: e.short, foot: e.year })), shapes = new Map(), phone = eng.w <= 620, small = phone || innerHeight <= 430, asked = all.find(e => e.id === arg); if (!asked) setArg(''); // an address must name what the page shows
    /** The painted model of one player and the room that he needs. */
    const shape = (id, few, dress, band, how) => { const man = /^(countertenor|tenor|baritone|bass)$/.test(id), old = man && /^(coat|doublet)$/.test(dress), pop = band && (man || /^(soprano|mezzo-soprano|alto)$/.test(id)), key = few ? 'few' : `${id} ${dress} ${how}`; if (!shapes.has(key)) { const g = kit.paint(few ? singer(kit) : old ? oldSinger(kit, dress) : pop ? popSinger(kit, dress, !man && played(list, kit, id)) : played(list, kit, id, { cloth: .5, dress, how })); g.computeBoundingBox(); const { min: a, max: b } = g.boundingBox; shapes.set(key, { g, high: b.y, wide: Math.max(.5, b.x - a.x), front: Math.max(.2, b.z), back: Math.max(.2, -a.z) }); } return shapes.get(key); };
    const range = el('input', { type: 'range', min: 0, max: all.length - 1, step: 1, 'aria-label': 'Year' }), out = el('output'), YEARS = 'Play the years' /* it makes no music */, walk = el('button', { type: 'button', className: 'play' }, YEARS), chart = el('div'), slot = el('div', { className: 'picks years through' }, el('label', {}, range, out), walk, !small && chart) /* on a phone the text needs the room of the bars, and the slider does the same */, panel = el('div', { id: 'part-panel', className: 'parts' }); side.append(slot, panel);
    let timer = 0; const halt = () => { clearTimeout(timer); timer = 0; walk.textContent = YEARS; }, show = e => { const c = make(e); rebuild(c); setArg(e.id); return c; }, next = () => { timer = 0; if (!slot.isConnected) return; const i = +range.value + 1; if (i >= all.length) return halt(); show(all[i]); timer = setTimeout(next, 3200); };
    walk.onclick = () => { if (timer) return halt(); if (+range.value === all.length - 1) range.value = -1; walk.textContent = 'Pause'; next(); }; let ask = 0; range.oninput = () => { halt(); out.textContent = all[range.value].year; cancelAnimationFrame(ask); ask = requestAnimationFrame(() => show(all[range.value])); };

    function make(e) {
      const band = PLAIN.test(e.kind), dress = dressOf(e.year, e.kind), big = people(e) > 300, many = band && e.players.reduce((n, p) => n + (WIND.test(p.inst) ? p.n : 0), 0) > 7, pose = id => { const k = e.players.findIndex(p => p.inst === id); return band && WIND.test(id) ? (many && (k || e.players[k].n > 1) ? 'sit' : 'stand') : undefined; }, size = id => { const s = shape(id, false, dress, band, pose(id)); return { wide: s.wide, front: Math.min(s.front, 2.4), back: s.back }; }, inRows = band && e.players.length > 1, plan = inRows ? bandstand(e.players, size) : seating(e.players, size, { look: band ? 'audience' : 'conductor' }), root = Object.assign(new T.Group(), { userData: { era: eraOf(e.year) } }), floor = new T.Group(), marks = [], voices = new Map(); let show_ = null; /* what they play now */ let chief = null, boss = null; // the conductor, and the MetroGnome who beats the time in his place while a piece plays
      const wood = { ...M.spruce, tone: .9, cast: false, kind: kit.KIND.ground }, R = Math.max(plan.radius, 4) + .5; if (inRows) { const slab = ({ x0, x1, z0, z1 }, y, h) => kit.at(kit.box(x1 - x0, h, z1 - z0, wood), (x0 + x1) / 2, y, (z0 + z1) / 2); floor.add(slab(plan.floor, -.12, .12), ...plan.blocks.map(b => slab(b, 0, b.y))); } else floor.add(kit.at(step(kit, 0, R, 180, 0, .12, wood), 0, -.12, 0), kit.at(kit.box(2 * R, .12, 1.4, wood), 0, -.12, .7)); for (const s of plan.steps) floor.add(step(kit, s.r0, s.r1 - .015, s.from, s.to, s.y, wood)); floor.userData.label = null; root.add(floor);
      const groups = e.players.map((p, i) => {
        const x = lib.get(p.inst), s = shape(p.inst, big && /^(choir|boy-soprano)$/.test(p.inst) && p.n > 60, dress, band, pose(p.inst)), tall = /^children/i.test(p.as) ? .82 : 1, m = kit.many(s.g, plan.seats[i].map(q => [q.x, q.y, q.z, q.turn, tall]), { tone: 0 }), name = p.as || x?.name || p.inst; m.userData.part = { n: i + 1, name: `${name}${p.n > 1 ? ` (${p.exact ? '' : 'about '}${p.n})` : ''}`, note: x?.what }; root.add(m);
        return { ...p, i, x, m, name, high: s.high * tall, notes: x?.range ? [midi(x.range.low), midi(x.range.high)] : ANY.test(p.inst) ? KEYS : null, layer: seatOf(p.inst).layer };
      });
      // The conductor, for the ensembles that had one, and the stands with the music.
      if (e.podium) { const c = person('stand', { hands: [[-.36, 1.42, .3], [.34, 1.3, .34]], cloth: .3, dress }), baton = kit.bar([-.36, 1.42, .3], [-.24, 1.62, .56], .005, { tone: .97 }); chief = kit.at(kit.turn(kit.group(kit.many(kit.paint(c), [[0, 0, 0, 0]], { tone: 0 }), baton), 0, Math.PI, 0), 0, .16, .15); root.add(kit.at(kit.slab(1.1, .16, 1, .08, M.walnut), 0, 0, .1), chief, kit.at(stand(.85), 0, .16, -.45)); }
      if (!band) { const desks = groups.filter(g => !FREE.test(g.inst)).flatMap(g => plan.seats[g.i].filter((_, j) => !DESK.test(g.inst) || g.n < 3 || j % 2 === 0)).map(q => [q.x + Math.sin(q.turn) * .78, q.y, q.z + Math.cos(q.turn) * .78, q.turn + Math.PI]); if (desks.length) root.add(kit.many(kit.paint(stand(.92)), desks, { tone: 0 })); }
      /** Players who have this note. One sound for each kind of instrument, at most six, from different families first. */
      const having = n => groups.filter(g => g.notes && n >= g.notes[0] && n <= g.notes[1]), choose = gs => { const seen = new Set(), one = gs.filter(g => !seen.has(g.inst) && seen.add(g.inst)), layers = new Map(); for (const g of one) layers.set(g.layer, [...(layers.get(g.layer) || []), g]); const out = []; for (let k = 0; out.length < 6 && k < 6; k++) for (const l of layers.values()) if (l[k] && out.length < 6) out.push(l[k]); return out; };
      const ASK = 'Press a key: everybody who has this note plays it.', READY = 'The players get ready\u2026', says = el('p', { className: 'now', role: 'status' }, ASK), light = gs => { const on = gs?.length ? gs.map(g => g.m) : null; eng.sounds(on); }, hush = () => { for (const v of voices.values()) v.forEach(q => q.stop()); voices.clear(); if (show_) sheet?.run(null); show_?.stop(); show_ = null; gnome(); says.setAttribute('aria-live', 'polite'); says.textContent = ASK; enter.textContent = 'Let them come in'; if (piece) piece.textContent = PLAY; light(null); }, away = () => { if (document.hidden) hush(); }; document.addEventListener('visibilitychange', away); // the page is silent while nobody sees it, and it does not go on in the middle
      const put = (key, g, n, o) => voices.set(key, [...(voices.get(key) || []), sound.play(g.inst, n, o)]);
      /** They come in one after the other, from the first violins to the drums, and build a chord of C major. */
      const enter = button('Let them come in', () => {
        if (show_) return hush(); enter.textContent = 'Stop'; says.textContent = READY; const seen = new Set(), order = [...groups].sort((a, b) => a.layer - b.layer || a.i - b.i).filter(g => !seen.has(g.inst + g.as) && seen.add(g.inst + g.as)), on = [], gap = Math.min(1.5, 22 / order.length), chord = [0, 7, 4, 0, 7];
        const list = order.map((g, k) => { let n = 60; if (g.notes) { const mid = g.notes[0] + (g.notes[1] - g.notes[0]) * .45, want = chord[k % 5]; n = Math.round((mid - want) / 12) * 12 + want; while (n < g.notes[0]) n += 12; while (n > g.notes[1]) n -= 12; } return { g, id: g.inst, note: n, start: k * gap, dur: (order.length - k) * gap + 3, force: g.notes ? .55 : .5 }; });
        show_ = perform(list, sound, { on: ({ g }) => { on.push(g); light(on); says.textContent = `${g.name}, ${g.n}.`; }, end: hush });
      }, 'line enter');
      /** The piece on the stands, from the score: each group lights up while it plays, and the printed notes run along. */
      const PLAY = 'Play the piece', NOTES = 'Printed notes'; let score = null, sheet = null, part = null; // part: the group whose row is open
      const read = async () => { const [{ parse }, { Sheet, wanted }, L, abc] = await Promise.all([import('../core/score.js'), import('../core/sheet.js'), import('../core/leader.js'), fetch(`data/scores/${e.piece.score}.abc`).then(r => { if (!r.ok) throw new Error(`${r.status}`); return r.text(); })]);
        const s = parse(abc, { lib }), of = whose(s.voices, groups), parts = groups.filter(g => of.includes(g)).map(g => ({ g, name: g.name, voices: s.voices.filter((_, i) => of[i] === g).map(v => v.index) }));
        sheet = new Sheet({ score: s, parts, lib, home: notes, toggle: () => (show_ ? hush() : start(sheet.place)), seek: t => start(t), changed: on => { notes.setAttribute('aria-pressed', on); if (!on) fold(false); } }); follow(); boss = Object.assign(L.leader(app, chief ? { box: false, size: 1.5 } : { size: .8 }), { asked: L.wanted }); boss.node.visible = false; if (chief) { boss.node.position.copy(chief.position); boss.node.rotation.y = Math.PI; } else boss.node.position.set(0, 0, .2); root.add(boss.node); eng.index(); return { ...s, of, wanted }; };
      /** He is there while a piece plays, if the visitor wants him: on the podium, or without one as a small gnome in front, where nobody sits. */
      const gnome = play => { if (!boss) return; const on = !!play && boss.asked.on && !still; boss.follow(play?.time ? play : null); /* he comes while the sounds still load */ if (on !== boss.node.visible) { boss.node.visible = on; if (chief) chief.visible = !on; eng.touch(); } };
      const ready = () => (score ??= read().catch(q => { score = null; says.textContent = `The score did not load: ${q.message}`; return null; })), follow = () => { const i = sheet?.parts.findIndex(p => p.g.i + 1 === part); sheet?.choose(i < 0 ? undefined : i); };
      const start = async (from = 0) => {
        hush(); piece.textContent = 'Stop'; says.textContent = READY; const going = (show_ = { stop() {} }), s = await ready(); if (show_ !== going) return; if (!s) { const why = says.textContent; hush(); says.textContent = why; return; }
        const { events, bars: beats, of, wanted } = s, on = new Map(); let ask = 0; gnome(going); if (wanted.on) sheet.show(); if (sheet.shown) fold(true); /* on a phone the text makes room for the players */
        const draw = () => { cancelAnimationFrame(ask); ask = 0; if (show_ !== going) return; const gs = [...on.keys()], bar = beats.findLast(b => b.at <= going.time() + .02); light(gs); if (gs.length) says.textContent = `${bar?.n === 0 ? 'Upbeat' : `Bar ${bar?.n ?? 1}`}: ${gs.sort((a, b) => a.i - b.i).map(g => g.name.split(/[,(:]|\. /)[0].trim().toLowerCase()).join(', ')}.`; }, change = (v, by) => { const g = of[v]; if (!g) return; const n = (on.get(g) || 0) + by; if (n > 0) on.set(g, n); else on.delete(g); ask ||= requestAnimationFrame(draw); };
        says.setAttribute('aria-live', 'off'); /* a screen reader must not talk over the music */ const play = perform(events, sound, { from, lead: boss.lead(s, from), on: q => change(q.voice, 1), off: q => change(q.voice, -1), end: () => { hush(); sheet.run(null, 0); } }); Object.assign(going, { stop: play.stop, time: play.time, look: () => { play.look(); if (ask) draw(); } }); sheet.run(play, from); gnome(play);
      };
      const piece = e.piece?.score && button(PLAY, () => (show_ ? hush() : start()), 'line enter'), notes = e.piece?.score && button(NOTES, async () => { const s = await ready(); if (!s || !notes.isConnected) return; if (sheet.shown) return sheet.away(); s.wanted.on = true; sheet.show(); fold(true); }, 'line enter'); if (notes) notes.setAttribute('aria-pressed', false);
      const beater = !still && e.piece?.score && button('MetroGnome', async () => { if (!await ready()) return; boss.asked.on = !boss.asked.on; tell(); if (show_?.time) gnome(show_); }, 'line enter'), tell = () => beater && import('../core/leader.js').then(L => beater.setAttribute('aria-pressed', L.wanted.on)); tell();
      const rows = rowsOf({ eng, calls, panel, changed: n => { part = n; follow(); } }, groups.map(g => ({ n: g.i + 1, name: `${g.name}${g.n > 1 ? `: ${g.n}` : ''}`, nodes: () => [g.m], body: [
        el('p', {}, `${g.x?.what || ''} `, !g.exact && el('em', {}, 'The number is an estimate. '), cite(refs[g.ref])), el('p', { className: 'doors' }, button('Hear it', () => { const [a, b] = g.notes || [60, 60], n = Math.round(a + (b - a) * .45); sound.play(g.inst, n, { dur: 1.6 }); }), modelOf(g.inst) && button('Take it apart', () => open({ scene: 'workshop', arg: g.inst })), g.x && button('Read about it', () => open({ scene: 'field', arg: g.inst }))),
      ] })));
      range.value = all.indexOf(e); out.textContent = e.year; range.setAttribute('aria-valuetext', `${e.year}, ${e.short}`); chart.replaceChildren(bars({ items: sizes, now: sizes[all.indexOf(e)], root: true, say: i => `${i.n} people`, go: i => { halt(); if (i.e !== e) show(i.e); } }));
      panel.replaceChildren(el('section', { className: 'player' }, el('h2', {}, e.name), el('p', {}, e.what), e.piece && el('p', { className: 'when' }, `On the stands: ${e.piece.by}, ${e.piece.work}, ${e.piece.year}.${e.piece.score ? ` You can hear ${e.piece.part}.` : ''}`), piece, notes, beater, enter, says, e.piece?.score && el('p', { className: 'doors' }, button('See the score', () => open({ scene: 'score', arg: e.piece.score }))), /* what one can do comes first, because the panel is often too low for all of it */ e.led && el('p', {}, `${e.led} `, cite(refs[e.ledRef])), ...e.quirks.map(q => el('p', { className: 'proof' }, `${q.text} `, cite(refs[q.ref])))), ...rows.rows, el('p', { className: 'when' }, `Where they sat: ${e.seating || 'we found no source.'} ${band ? 'The places in this drawing are our own choice.' : 'This drawing uses a usual order of today.'}`)); panel.scrollTop = 0;

      const boxes = groups.flatMap(g => plan.seats[g.i].filter((_, j, l) => l.length < 40 || j % 7 === 0).map(s => new T.Box3(new T.Vector3(s.x - .4, s.y, s.z - .4), new T.Vector3(s.x + .4, s.y + g.high, s.z + .4)))), az = band ? Math.PI / 7 : Math.PI / 4, view = kit.framing([...boxes, new T.Box3(new T.Vector3(-1, 0, -1), new T.Vector3(1, 1, 1))], az, Math.acos(1 / Math.sqrt(3)), phone ? [.4, .3, .3] : [R * .16, R * .06, R * .05]), named = new Set([...groups].sort((a, b) => b.n - a.n || a.i - b.i).slice(0, phone ? 8 : 14));
      const c = {
        root, thing: 1.35, clear: true, rests: true, tick: () => { show_?.look?.(); boss?.tick(); }, band: { groups, seats: plan.seats, chief }, /* for the one who conducts, see practice/conduct.js */ title: e.short, caption: `${e.short}. ${people(e)} people on the stage. ${e.led || ''}`.trim(), view: { ...view, az }, radius: R * 2.4,
        callouts: () => groups.filter(g => named.has(g)).map(g => { const q = plan.seats[g.i], s = q[q.length >> 1]; return { n: g.i + 1, text: g.name.split(/[,(:]|\. /)[0].trim(), sub: g.n > 1 ? String(g.n) : null, inline: true, node: g.m, at: () => new T.Vector3(s.x, s.y + Math.min(1.25, g.high * .8), s.z) }; }), ...rows.ways,
        keys: { id: 'violin', range: [...KEYS, 60] },
        note(n, on, force) {
          if (on) { const gs = having(n), some = choose(gs); for (const g of some) put(n, g, n, { force: force * (some.length > 3 ? .6 : .8) }); light(gs); says.textContent = gs.length ? `${pretty(n)}: ${gs.reduce((s, g) => s + g.n, 0)} of ${people(e)} have this note. You hear ${some.map(g => g.x.name.toLowerCase()).join(', ')}.` : `${pretty(n)}: nobody here has this note.`; }
          else { voices.get(n)?.forEach(v => v.stop()); voices.delete(n); if (!voices.size) light(null); }
        },
        credits: credits(e.refs.map(r => refs[r])), end() { document.removeEventListener('visibilitychange', away); hush(); sheet?.close(); },
      };
      return c;
    }
    return make(asked || all.find(e => e.id === 'leipzig-1730') || all[0]); // small enough to see each instrument, with the great organ, and its piece can be played
  },
};
