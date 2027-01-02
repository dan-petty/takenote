// The Stage: who played together in a year, each with the instrument of that time, each in his seat. The slider goes through four centuries.
import { eraOf } from '../core/ages.js';
import { bars } from '../core/charts.js';
import { M } from '../core/materials.js';
import { library } from '../core/library.js';
import { midi, pretty } from '../core/music.js';
import { called, entrance } from '../core/entrance.js';
import { dataFile } from '../core/files.js';
import { glow } from '../core/glow.js';
import { button, cite, cites, credits, el } from '../core/notes.js';
import { dies, during, gentle, hold, listed, stroll, told, wordsAt } from '../core/pace.js';
import { rowsOf } from '../core/rows.js';
import { perform } from '../sound/perform.js';
import { placesOf } from '../sound/places.js';
import { bandstand } from '../core/bandstand.js';
import { seating, seatOf } from '../core/seating.js';
import { modelOf } from '../instruments/index.js';
import { played, smalls } from '../instruments/small/index.js';
import { BODY, dressOf, person, stand } from '../instruments/build/player.js';

const KEYS = [24, 108]; // the keyboard of the page
const PLAIN = /^(jazz|rock|electronic|studio)$/; // bands that play to the front, without a conductor
/** What the players wear tells the families apart: the brass, who are few, have the strong first color, the woodwinds the second one, and all others the quiet third one, also a choir of hundreds. */
const BRASS = /horn$|trumpet|trombone|tuba$|cornett?$|sackbut|serpent|ophicleide|euphonium|flugelhorn/, REEDS = /flute|piccolo|recorder|oboe|clarinet|bassoon|saxophone|cor-anglais|shawm|dulcian|crumhorn|heckelphone/, clothOf = id => (REEDS.test(id) ? .44 : BRASS.test(id) ? .28 : .6);
const WIND = /saxophone|clarinet|trombone|trumpet|cornet$/; // in a small jazz band they stand, in a big band only the leader does
const DESK = /^(violin|viola|viola-da-gamba|cello|violone|double-bass)$/; // two of them read from one stand
const FREE = /^(tenor|soprano|alto|bass|baritone|choir|timpani|bass-drum|snare-drum|cymbals|triangle|tam-tam|anvil|church-bell|harp|triple-harp|harpsichord|regal|positive-organ|portative-organ|pipe-organ|grand-piano|celesta|harmonium|glockenspiel|tambourine|guiro|crotales|theorbo)$/; // no stand of their own in the picture
const ANY = /^(audio-workstation|fairlight-cmi|prophet-5|vocoder)$/; // machines without a range of their own: they play each note of the keyboard
/** One of a choir of hundreds: the figure of build/player.js without arms, and the notes, in about 170 triangles. */
const singer = k => k.group(k.revolve([[0, 0], [.2, 0], [.145, 1.06], [.145, 1.29], [.1, 1.39], [.045, 1.42], [.045, 1.51]], M.linen, M.linen, 8), k.at(k.ball(.112, { tone: .8 }, 8), 0, 1.6, .02), k.at(k.turn(k.box(.3, .2, .02, { tone: .97 }), -.5, 0, 0), 0, 1.06, .24));
/** The singer of a band: at a microphone on a stand in the time of radio, later with one in the hand. */
const popSinger = (k, list, id, dress) => { if (!dress) return played(list, k, 'beatboxing'); const y = BODY.stand.mouth[1], head = { tone: .7 }; return k.group(/soprano|alto/.test(id) ? played(list, k, id, { dress }) : person('stand', { dress, cloth: .5, hands: [[-.24, 1.1, .2], [.24, 1.1, .2]] }), k.at(k.cyl(.13, .13, .015, { tone: .12 }, 20), 0, 0, .4), k.bar([0, .01, .4], [0, y - .1, .4], .009, head, 8), k.bar([0, y - .11, .4], [0, y - .01, .34], .034, head, 12)); };
/** Which group plays each voice of a score. Two voices of one kind, such as the first and the second violins, belong to two groups. */
export const whose = (voices, groups) => { const count = new Map(); return voices.map(v => { const same = groups.filter(g => g.inst === v.id), k = count.get(v.id) || 0; count.set(v.id, k + 1); return same[Math.min(k, same.length - 1)]; }); };
export const people = e => e.players.reduce((s, p) => s + (/amplifier/.test(p.inst) ? 0 : p.n), 0);
/** A piece of a ring on the floor, from y = 0 to its height. Angles in degrees as in core/seating.js. */
function step(k, r0, r1, from, to, high, hint) {
  const n = Math.max(8, Math.round((from - to) / 4)), arc = (r, a, b) => Array.from({ length: n + 1 }, (_, i) => { const t = (a + (b - a) * i / n) * Math.PI / 180; return [r * Math.cos(t), r * Math.sin(t)]; });
  return k.at(k.turn(k.extrude([...arc(r1, from, to), ...(r0 > .01 ? arc(r0, to, from) : [[0, 0]])], high, hint), -Math.PI / 2), 0, high / 2, 0);
}
export const viewOf = band => (band ? Math.PI / 7 : Math.PI / 4); // where the viewer stands: the angle of the usual view
const HIGH = .7, WAYS = [[0, 1, 0], [0, -1, 0], ...[[8, -.6], [16, 0], [8, .6]].flatMap(([n, y]) => Array.from({ length: n }, (_, i) => [Math.sin(i * 2 * Math.PI / n), y, Math.cos(i * 2 * Math.PI / n)]))]; // a low music stand hides nothing behind it
/** The outer points of a painted model, from one corner to another: what core/seating.js needs to know of it. */
const outer = ({ attributes: { position: { array: p } } }, from = 0, to = p.length / 3) => WAYS.map(([a, b, c]) => { let far = -Infinity, at = 0; for (let i = from * 3; i < to * 3; i += 3) { const d = p[i] * a + p[i + 1] * b + p[i + 2] * c; if (d > far) { far = d; at = i; } } return [p[at], p[at + 1], p[at + 2]]; });
/** All who are on the stage of an ensemble, for the page and for tools/crowd.mjs. shapes: the models that are ready. Returns { band, seats: as in core/seating.js, radius, ground and raised: the floor and its steps, casts: one { s: the model of one player, tall, where: as in kit.many() } for each entry of the players, desks: where the music stands are, podium: the conductor and what belongs to him, or null }. */
export function company(kit, list, e, shapes = new Map()) {
  const band = PLAIN.test(e.kind), dress = dressOf(e.year, e.kind), big = people(e) > 300, many = band && e.players.reduce((n, p) => n + (WIND.test(p.inst) ? p.n : 0), 0) > 7, pose = id => { const k = e.players.findIndex(p => p.inst === id); return band && WIND.test(id) ? (many && (k || e.players[k].n > 1) ? 'sit' : 'stand') : undefined; }, once = (key, make) => shapes.get(key) || shapes.set(key, make()).get(key), desk = once('stand', () => { const g = kit.paint(stand(HIGH)); return { g, room: outer(g) }; });
  /** The painted model of one player. own: how many of its points belong to the instrument; a singer is all instrument. desk: how far his music stand is from him, beyond all that is lower than it. room: his place for core/seating.js. */
  const shape = id => {
    const how = pose(id), sings = /^(soprano|mezzo-soprano|alto|countertenor|tenor|baritone|bass|boy-soprano|choir)$/.test(id), few = big && id === 'choir', key = few ? 'few' : `${id} ${dress} ${how}`; return once(key, () => {
    const o = few ? singer(kit) : band && sings ? popSinger(kit, list, id, dress) : played(list, kit, id, { cloth: clothOf(id), dress, how }), g = kit.paint(o), p = g.attributes.position.array; let own = 0, low = .52; (sings ? o : o.children[0]).traverse(m => { if (m.isMesh) own += m.geometry.attributes.position.count * (m.isInstancedMesh ? m.count : 1); }); g.computeBoundingBox();
    for (let i = 0; i < p.length; i += 3) if (p[i + 1] < HIGH + .3 && Math.abs(p[i]) < .27) low = Math.max(low, p[i + 2]); const far = !band && !FREE.test(id) && low + .27, room = { tool: outer(g, 0, own), body: [...(own < p.length / 3 ? outer(g, own) : []), ...(far ? desk.room.map(([x, y, z]) => [-x, y, far - z]) : [])] }; return { g, own, high: g.boundingBox.max.y, desk: far, room }; });
  };
  const room = id => shape(id).room, az = viewOf(band), inRows = band && e.players.length > 1, chief = e.podium ? conductor(kit, dress) : null, plan = inRows ? bandstand(e.players, room, az) : seating(e.players, room, { look: band ? 'audience' : 'conductor', az, podium: chief && once(`conductor ${dress}`, () => ({ tool: outer(kit.paint(kit.group(...chief))), body: [] })) });
  const wood = { ...M.spruce, tone: .9, cast: false, kind: kit.KIND.ground }, R = Math.max(plan.radius, 2) + .5, slab = ({ x0, x1, z0, z1 }, y, h) => kit.at(kit.box(x1 - x0, h, z1 - z0, wood), (x0 + x1) / 2, y, (z0 + z1) / 2);
  const ground = inRows ? [slab(plan.floor, -.12, .12)] : [kit.at(step(kit, 0, R, 180, 0, .12, wood), 0, -.12, 0), slab({ x0: -R, x1: R, z0: 0, z1: 1.4 }, -.12, .12)], raised = inRows ? plan.blocks.map(b => slab(b, 0, b.y)) : plan.steps.map(s => step(kit, s.r0, s.r1 - .015, s.from, s.to, s.y, wood));
  const casts = e.players.map((p, i) => { const tall = /^children/i.test(p.as) ? .82 : 1; return { s: shape(p.inst), tall, where: plan.seats[i].map(q => [q.x, q.y, q.z, q.turn, tall]) }; });
  const desks = e.players.flatMap((p, i) => { const { desk: far } = casts[i].s; return far ? plan.seats[i].filter((_, j) => !DESK.test(p.inst) || p.n < 3 || j % 2 === 0).map(q => [q.x + Math.sin(q.turn) * far, q.y, q.z + Math.cos(q.turn) * far, q.turn + Math.PI]) : []; });
  return { band, seats: plan.seats, radius: R, ground, raised, casts, desks: desks.length ? { g: desk.g, where: desks } : null, podium: chief };
}
/** The same as one drawing, for this page and for practice/hall.js. lib: from library(). Returns all of company() and { root, groups: the players, each with { i, m: what is drawn, name, high }, chief: the conductor, his podium and his stand, or null, callouts(most): the names of the largest groups }. */
export function drawn(kit, lib, list, e, shapes) {
  const { T } = kit, c = company(kit, list, e, shapes), { seats, casts, desks } = c, chief = c.podium && kit.group(...c.podium), root = Object.assign(new T.Group(), { userData: { era: eraOf(e.year) } }), floor = new T.Group(); floor.add(...c.ground, ...c.raised); floor.userData.label = null; root.add(floor); if (chief) root.add(chief); if (desks) root.add(kit.many(desks.g, desks.where, { tone: 0 }));
  const groups = e.players.map((p, i) => { const x = lib.get(p.inst), { s, tall, where } = casts[i], m = kit.many(s.g, where, { tone: 0 }), name = p.as || x?.name || p.inst; m.userData.part = { n: i + 1, name: `${name}${p.n > 1 ? ` (${p.exact ? '' : 'about '}${p.n})` : ''}`, note: x?.what }; root.add(m); return { ...p, i, m, name, high: s.high * tall }; });
  const solo = g => !chief && g.n < 2 && seatOf(g.inst).layer === 6; // who sings alone beside the leader has a name, so that nobody takes him for the leader
  return { ...c, root, groups, chief, callouts: most => [...groups].sort((a, b) => solo(b) - solo(a) || b.n - a.n || a.i - b.i).slice(0, most).sort((a, b) => a.i - b.i).map(g => { const q = seats[g.i], s = q[q.length >> 1]; return { n: g.i + 1, text: g.name.split(/[,(:]|\. /)[0].trim(), sub: g.n > 1 ? String(g.n) : null, inline: true, node: g.m, at: () => new T.Vector3(s.x, s.y + Math.min(1.25, g.high * .8), s.z) }; }) };
}
/** The conductor on his podium, with his stand. */
const conductor = (kit, dress) => { const hands = [[-.36, 1.42, .3], [.34, 1.3, .34]], baton = kit.bar(hands[0], [-.24, 1.62, .56], .005, { tone: .97 }); return [kit.at(kit.slab(1.1, .16, 1, .08, M.walnut), 0, 0, .1), kit.at(kit.turn(kit.group(kit.many(kit.paint(person('stand', { hands, cloth: .3, dress })), [[0, 0, 0, 0]], { tone: 0 }), baton), 0, Math.PI, 0), 0, .16, .15), kit.at(stand(.85), 0, .16, -.45)]; };
export default {
  async build(app) {
    const { eng, calls, kit, data, side, rebuild, arg, setArg, open, sound, still, fold, refresh } = app, { T } = kit, [lib, list, file] = await data('ensembles').then(f => { const ids = f.items.flatMap(e => e.players.map(p => p.inst)); return Promise.all([library(data, ids), smalls(ids), f]); }), all = [...file.items].sort((a, b) => a.year - b.year), refs = file.refs, sizes = all.map(e => ({ e, n: people(e), name: e.short, foot: e.year })), shapes = new Map(), phone = eng.w <= 620, small = phone || innerHeight <= 430, asked = all.find(e => e.id === arg); if (!asked) setArg(''); // an address must name what the page shows
    const range = el('input', { type: 'range', min: 0, max: all.length - 1, step: 1, 'aria-label': 'Year' }), out = el('output'), YEARS = 'Play the years' /* it makes no music */, walk = el('button', { type: 'button', className: 'play' }, YEARS), chart = el('div'), slot = el('div', { className: 'picks years through' }, el('label', {}, range, out), walk, !small && chart) /* on a phone the text needs the room of the bars, and the slider does the same */, panel = el('div', { id: 'part-panel', className: 'parts' }); side.append(slot, panel);
    const show = e => { const c = make(e); rebuild(c); setArg(e.id); return c; }, tour = stroll({ changed: on => { walk.textContent = on ? 'Pause' : YEARS; }, step: k => { const e = all[k]; if (!slot.isConnected || !e) return 0; show(e); return hold(`${e.name}. ${e.what}`); } }), halt = tour.stop; panel.addEventListener('click', halt, true); // who chooses something here wants to stay here
    walk.onclick = () => { if (tour.on) halt(); else tour.start((+range.value + 1) % all.length); }; let ask = 0; range.oninput = () => { halt(); out.textContent = all[range.value].year; cancelAnimationFrame(ask); ask = requestAnimationFrame(() => show(all[range.value])); };

    function make(e) {
      const c_ = drawn(kit, lib, list, e, shapes), { root, band, radius: R, casts, chief } = c_, voices = new Map(); let show_ = null, boss = null; // what they play now, and the MetroGnome who beats the time in the place of the conductor
      const groups = c_.groups.map(g => { const x = lib.get(g.inst); return { ...g, x, notes: x?.range ? [midi(x.range.low), midi(x.range.high)] : ANY.test(g.inst) ? KEYS : null, layer: seatOf(g.inst).layer }; });
      /** Players who have this note. One sound for each kind of instrument, at most six, from different families first. */
      const having = n => groups.filter(g => g.notes && n >= g.notes[0] && n <= g.notes[1]), choose = gs => { const seen = new Set(), one = gs.filter(g => !seen.has(g.inst) && seen.add(g.inst)), layers = new Map(); for (const g of one) layers.set(g.layer, [...(layers.get(g.layer) || []), g]); const out = []; for (let k = 0; out.length < 6 && k < 6; k++) for (const l of layers.values()) if (l[k] && out.length < 6) out.push(l[k]); return out; };
      const ASK = 'Press a key: everybody who has this note plays it.', READY = 'The players get ready\u2026', says = el('p', { className: 'now', role: 'status' }, ASK), light = gs => { const on = gs?.length ? gs.map(g => g.m) : null; eng.sounds(on); }, hush = done => { for (const v of voices.values()) v.forEach(q => q.stop()); voices.clear(); if (show_) sheet?.run(null); show_?.stop(); show_ = null; gnome(null, done === true); says.setAttribute('aria-live', 'polite'); says.textContent = ASK; enter.textContent = 'Let them come in'; if (piece) piece.textContent = PLAY; light(null); }, away = () => { if (document.hidden) hush(); }; document.addEventListener('visibilitychange', away); // the page is silent while nobody sees it, and it does not go on in the middle
      const put = (key, g, n, o) => voices.set(key, [...(voices.get(key) || []), sound.play(g.inst, n, o)]);
      /** They come in one group after the other, from the first violins to the drums, and build a chord of C major. */
      const enter = button('Let them come in', async () => {
        if (show_) return hush(); enter.textContent = 'Stop'; says.textContent = READY; sound.wake?.(); const going = (show_ = { stop() {} }), seen = new Set(), order = [...groups].sort((a, b) => a.layer - b.layer || a.i - b.i).filter(g => !seen.has(g.inst + g.as) && seen.add(g.inst + g.as)), short = await Promise.all(order.map(g => sound.about(g.inst).then(dies, () => false))); if (show_ !== going) return;
        const { steps, events } = entrance(order.map((g, k) => ({ ...g, short: short[k], voice: k }))), on = new Set(), glow = () => light([...on].map(q => q.g)); let now = -1; await Promise.race([Promise.allSettled(steps[0].list.map(g => sound.ready(g.inst))), new Promise(r => setTimeout(r, 20000))]); if (show_ !== going) return; // the text must not name somebody who is still silent
        Object.assign(going, perform(events, gentle(sound), { place: placesOf(order.map(g => ({ id: g.inst })), e), on: q => { on.add(q); if (q.step !== now) says.textContent = steps[now = q.step].text; }, off: q => on.delete(q), change: glow, end: hush }));
      }, 'line enter');
      /** The piece on the stands, from the score: each group lights up while it plays, and the printed notes run along. */
      const PLAY = 'Play the piece', NOTES = 'Printed notes'; let score = null, sheet = null, part = null; // part: the group whose row is open
      const read = async () => { const [{ parse }, { Sheet, wanted }, L, abc] = await Promise.all([import('../core/score.js'), import('../core/sheet.js'), import('../core/leader.js'), dataFile(`scores/${e.piece.score}.abc`).then(r => r.text())]);
        const s = parse(abc, { lib }), of = whose(s.voices, groups), parts = groups.filter(g => of.includes(g)).map(g => ({ g, name: g.name, voices: s.voices.filter((_, i) => of[i] === g).map(v => v.index) }));
        sheet = new Sheet({ score: s, parts, lib, home: notes, toggle: () => (show_ ? hush() : start(sheet.place)), seek: t => start(t), changed: on => { notes.setAttribute('aria-pressed', on); if (!on) fold(false); } }); follow(); boss = Object.assign(L.leader(app, { era: eraOf(e.year), turns: true, size: L.LARGE }), { asked: L.wanted }); boss.node.visible = false; root.add(L.before(boss.node, e)); eng.index(); return { ...s, of, wanted }; };
      /** He is there while a piece plays, if the visitor wants him: on his tower, and the conductor with his podium goes away for so long. Without motion he stands there and does not beat. */
      const gnome = (play, done) => { if (!boss) return; boss.follow(play?.time ? play : null, done); const on = (!!play || boss.busy) && boss.asked.on; /* he comes while the sounds still load */ if (on !== boss.node.visible) { boss.node.visible = on; if (chief) chief.visible = !on; refresh(); /* his name comes and goes with him */ } };
      const ready = () => (score ??= read().catch(q => { score = null; says.textContent = `The score did not load: ${q.message}`; return null; })), follow = () => { const i = sheet?.parts.findIndex(p => p.g.i + 1 === part); sheet?.choose(i < 0 ? undefined : i); };
      const start = async (from = 0) => {
        const goes = !!boss?.goes; /* who only jumps is not counted in again */ hush(); piece.textContent = 'Stop'; says.textContent = READY; const going = (show_ = { stop() {} }), s = await ready(); if (show_ !== going) return; if (!s) { const why = says.textContent; hush(); says.textContent = why; return; }
        const { events, bars: beats, length, of, wanted } = s, lit = (going.lit = glow()), place = placesOf(s.voices, e), words = told(beats, length, (from, to) => listed(groups.filter(g => [...during(events, from, to)].some(v => of[v] === g)).map(g => called(g.name)), 6) || 'silence'); gnome(going); if (wanted.on) sheet.show(); if (sheet.shown) fold(true); /* on a phone the text makes room for the players */ if (eng.w <= 620 && !eng.hand) eng.fly({ zoom: eng.view.zoom || 1, target: eng.view.target.clone() }, still ? 0 : 700); /* and one sees all of them, with the MetroGnome */
        const draw = () => { if (show_ !== going) return; const text = wordsAt(words, going.time()); lit.see(light); if (text !== says.textContent) says.textContent = text; }, turn = (v, by) => lit.turn(of[v], by), count = boss.begin(s, from, 1, place, goes);
        says.setAttribute('aria-live', 'off'); /* a screen reader must not talk over the music */ if (count.says) says.textContent = count.says; const play = perform(events, sound, { bars: beats, place, free: !place.steady, ...count, on: q => turn(q.voice, 1), off: q => turn(q.voice, -1), change: draw, end: () => { hush(true); sheet.run(null, 0); }, cut: hush }); Object.assign(going, { stop: play.stop, time: play.time, look: play.look }); sheet.run(play, count.from); gnome(going); /* the same one as in the button of the MetroGnome */
      };
      const piece = e.piece?.score && button(PLAY, () => (show_ ? hush() : start()), 'line enter'), notes = e.piece?.score && button(NOTES, async () => { const s = await ready(); if (!s || !notes.isConnected) return; if (sheet.shown) return sheet.away(); s.wanted.on = true; sheet.show(); fold(true); }, 'line enter'); if (notes) notes.setAttribute('aria-pressed', false);
      const beater = e.piece?.score && button('MetroGnome', async () => { if (!await ready()) return; const counts = boss.counting; boss.asked.on = !boss.asked.on; tell(); if (counts) start(show_.time()); /* without him nobody counts */ else if (show_?.time) gnome(show_); }, 'line enter'), tell = () => beater && import('../core/leader.js').then(L => beater.setAttribute('aria-pressed', L.wanted.on)); tell();
      const rows = rowsOf({ eng, calls, panel, changed: n => { part = n; follow(); } }, groups.map(g => ({ n: g.i + 1, name: `${g.name}${g.n > 1 ? `: ${g.n}` : ''}`, nodes: () => [g.m], body: [
        el('p', {}, `${g.x?.what || ''} `, !g.exact && el('em', {}, 'The number is an estimate. '), cite(refs[g.ref])), el('p', { className: 'doors' }, button('Hear it', () => { const [a, b] = g.notes || [60, 60], n = Math.round(a + (b - a) * .45); sound.play(g.inst, n, { dur: 1.6 }); }), modelOf(g.inst)?.id === g.inst && button('Take it apart', () => open({ scene: 'workshop', arg: g.inst })), g.x && button('Read about it', () => open({ scene: 'field', arg: g.inst }))),
      ] })));
      range.value = all.indexOf(e); out.textContent = e.year; range.setAttribute('aria-valuetext', `${e.year}, ${e.short}`); chart.replaceChildren(bars({ items: sizes, now: sizes[all.indexOf(e)], root: true, say: i => `${i.n} people`, go: i => { halt(); if (i.e !== e) show(i.e); } }));
      panel.replaceChildren(el('section', { className: 'player' }, el('h2', {}, e.name), el('p', {}, e.what), e.piece && el('p', { className: 'when' }, `On the stands: ${e.piece.by}, ${e.piece.work}, ${e.piece.year}.${e.piece.score ? ` You can hear ${e.piece.part}.` : ''}`), piece, notes, beater, enter, says, e.piece?.score && el('p', { className: 'doors' }, button('See the score', () => open({ scene: 'score', arg: e.piece.score }))), /* what one can do comes first, because the panel is often too low for all of it */ e.led && el('p', {}, `${e.led} `, cite(refs[e.ledRef])), ...e.quirks.map(q => el('p', { className: 'proof' }, `${q.text} `, ...cites(refs[q.ref], refs[q.more])))), ...rows.rows, el('p', { className: 'when' }, `Where they sat: ${e.seating || 'we found no source.'} ${band ? 'The places in this drawing are our own choice.' : 'This drawing uses a usual order of today.'}`)); panel.scrollTop = 0;

      const far = casts.flatMap(({ s: { room }, where }) => where.filter((_, j, l) => l.length < 40 || j % 7 === 0).flatMap(([x, y, z, turn, tall]) => { const c = Math.cos(turn) * tall, d = Math.sin(turn) * tall; return [...room.tool, ...room.body].map(([a, b, q]) => { const at = new T.Vector3(x + a * c + q * d, y + b * tall, z + q * c - a * d); return { min: at, max: at }; }); })), az = viewOf(band), seen = under => kit.framing([...far, new T.Box3(new T.Vector3(-1, 0, -1), new T.Vector3(1, 1, 1)), ...(under ? [new T.Box3(new T.Vector3(0, -under, .6), new T.Vector3(0, 0, 1.1))] : [])], az, Math.acos(1 / Math.sqrt(3)), phone ? [.4, .3, .3] : [.1 + R * .16, .1 + R * .06, .1 + R * .05]), view = small && e.piece?.score ? seen(seen().height * .16) : seen() /* in a small window the name of the MetroGnome finds room only under his tower */; if (phone && people(e) < 12) view.height *= 1.5; // a phone comes closer by about so much: see all of a small group
      const c = {
        root, thing: 1.35, clear: true, rests: true, get entire() { return !!show_; }, tick: () => { show_?.look?.(); show_?.lit?.see(light); boss?.tick(); if (!show_ && boss?.node.visible) gnome(); /* until his arm is down or his bow is over */ }, title: e.short, caption: `${e.short}. ${people(e)} people on the stage. ${e.led || ''}`.trim(), view: { ...view, az }, radius: R * 2.4,
        callouts: () => [...(boss?.node.visible ? [boss.sign] : []), ...c_.callouts(phone ? 8 : 14)], words: () => (boss?.node.visible ? [...boss.room(), boss.spot()] : []), ...rows.ways,
        keys: { id: 'violin', many: true /* a key plays several instruments */, range: [...KEYS, 60] },
        note(n, on, force) {
          halt(); if (on) { const gs = having(n), some = choose(gs); for (const g of some) put(n, g, n, { force: force * (some.length > 3 ? .6 : .8) }); light(gs); says.textContent = gs.length ? `${pretty(n)}: ${gs.reduce((s, g) => s + g.n, 0)} of ${people(e)} have this note. You hear ${some.map(g => g.x.name.toLowerCase()).join(', ')}.` : `${pretty(n)}: nobody here has this note.`; }
          else { voices.get(n)?.forEach(v => v.stop()); voices.delete(n); if (!voices.size) light(null); }
        },
        credits: credits(e.refs.map(r => refs[r])), end() { document.removeEventListener('visibilitychange', away); hush(); sheet?.close(); },
      };
      return c;
    }
    return make(asked || all.find(e => e.id === 'leipzig-1730') || all[0]); // small enough to see each instrument, with the great organ, and its piece can be played
  },
};
