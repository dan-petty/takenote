// One instrument: take it apart, play it, and see what swings.
import { catalogue, modelOf } from '../instruments/index.js';
import { slug } from '../core/doors.js';
import { library } from '../core/library.js';
import { button, cite, credits, el, origin, tag, tellUs } from '../core/notes.js';
import { rowsOf } from '../core/rows.js';
import { around, bodies, strings } from '../core/bodies.js';
import { waveLines } from '../core/waves.js';
import { hz, pretty } from '../core/music.js';

/** Draws the waves of the notes that sound. */
class Swings {
  constructor(kit, model) { this.model = model; this.of = new Map(model.parts.map(p => [p.name, p])); const { Links, group } = kit; this.moving = new Links([], 'sound'); this.rest = new Links([], 'swing'); this.node = group(this.moving, this.rest); }
  set(pieces) { this.pieces = pieces; if (!pieces) { this.moving.set([]); this.rest.set([]); } }
  draw(phase) {
    if (!this.pieces) return; const lengths = this.pieces.map(p => p.pts.reduce((s, q, i) => (i ? s + Math.hypot(...q.map((v, k) => v - p.pts[i - 1][k])) : 0), 0));
    const at = this.pieces.map(p => ({ ...p, pts: this.placed(p) })), { moving, rest } = waveLines(at, phase, lengths);
    this.moving.set(moving); this.rest.set(rest);
  }
  /** Where a wave lies now: it goes with its part when the instrument is taken apart. */
  placed(p) { const h = this.of.get(p.on), o = h ? h.holder.position : { x: 0, y: 0, z: 0 }, own = h?.at || [0, 0, 0]; return p.pts.map(q => [q[0] + o.x - own[0], q[1] + o.y - own[1], q[2] + o.z - own[2]]); }
  /** What sounds. Of all strings only the one with the wave, and of many pipes, bars or reeds the one with a piece `one`. Else the whole part, as with the tube of a trumpet. */
  sounding() {
    return this.model.parts.flatMap(({ name, node }) => { const own = (this.pieces || []).filter(p => p.on === name); if (!own.length) return []; return (own.every(p => p.kind === 'string' && p.pts.length < 5 /* more points are the rim of a bell or a pan */) ? strings(bodies(node, this.model), own.map(p => this.placed(p))) : own[0].one ? around(bodies(node, this.model), this.placed(own[0])) : null) || [node]; });
  }
}

export default {
  async build({ eng, calls, kit, data, side, rebuild, refresh, arg = '', setArg, open, sound, still }) {
    const lib = await library(data, []), first = modelOf(arg) || catalogue[0]; let want = arg.slice(first.id.length + 1); if (!modelOf(arg)) setArg(''); // an address must name what the page shows
    const panel = el('div', { id: 'part-panel', className: 'parts' }), sel = el('select', { id: 'part' }), tiers = [...new Set(catalogue.map(c => c.tier))];
    sel.append(...tiers.map(t => { const g = el('optgroup', { label: t }); g.append(...catalogue.filter(c => c.tier === t).map(c => el('option', { value: c.id }, c.name))); return g; })); sel.value = first.id;
    sel.onchange = async () => { const c = await make(sel.value); if (c) { rebuild(c); setArg(sel.value); } }; side.append(tag('part', 'Instrument'), sel, panel);

    async function make(id) {
      const [mod, notes] = await Promise.all([import(`../instruments/${id}.js`), data(`parts/${id}`).catch(() => ({ parts: {}, refs: [] }))]); if (sel.value !== id) return null;
      const a = mod.default(kit), m = mod.meta, x = lib.get(id), play = a.play, voices = new Map(); let now = null, since = 0;
      const shown = a.parts.filter(p => p.call !== false), says = p => { const n = notes.parts[p.name]; return [el('p', {}, p.note), n && el('p', {}, `${n.why} `, cite(notes.refs[n.ref])), n?.fact && el('ul', { className: 'quirks' }, el('li', {}, `${n.fact.text} `, cite(notes.refs[n.fact.ref])))].filter(Boolean); };
      const rows = rowsOf({ eng, calls, panel, changed: n => { if (sel.value === id && panel.contains(rows.rows[0])) setArg([id, n != null && slug(shown.find(p => p.n === n).name)].filter(Boolean).join('-')); } }, shown.map(p => ({ n: p.n, name: p.name, body: says(p), nodes: () => a.parts.filter(q => q.n === p.n).map(q => q.node) })));
      const one = shown.findIndex(p => slug(p.name) === want); if (one > -1) rows.rows[one].open = true; else if (want) setArg(id); /* the page says that it has no such part */ want = '';
      const line = el('p', { className: 'now', role: 'status' }, play ? play.pads ? 'Play: press a field below, or its letter.' : 'Play a note: press a key below, or the letters A to K.' : ''), source = el('p', { className: 'when' }), swings = play && new Swings(kit, a), root = kit.group(a, swings?.node); root.userData.era = modelOf(id)?.era;
      const hard = play?.say && !play.pads && Array.from({ length: play.high - play.low + 1 }, (_, i) => play.say(play.low + i)).some(t => /partial/.test(t)); // a word that one page of Sound explains
      if (play) sound.about(id).then(s => source.replaceChildren(...origin(s)), () => {});
      panel.replaceChildren(...(play ? [el('section', { className: 'player' }, line, ...(hard ? [button('What is a partial?', () => open({ scene: 'sound', arg: 'string' }))] : []), source, el('p', { className: 'when' }, ...tellUs('sound')))] : []), ...rows.rows, ...(x ? [button(`Read about it: ${x.name}`, () => open({ scene: 'field', arg: id })), button('How to play it', () => open({ scene: 'play', arg: id }))] : [])); panel.scrollTop = 0;

      const view = { target: [0, 0, 0], height: 1, aspect: 1.35, ...m.view }, pol = view.pol ?? Math.acos(1 / Math.sqrt(3)), az0 = view.az ?? Math.PI / 4;
      const boxes = t => { a.explode(t); a.updateMatrixWorld(true); return a.parts.map(p => new kit.T.Box3().setFromObject(p.node)).filter(b => !b.isEmpty()); }, usual = boxes(.7), widest = boxes(1);
      const aim = az => kit.framing(usual, az, pol).target; const f = kit.framing(widest, az0, pol, [0, 0, 0]); Object.assign(view, { target: aim(az0), height: f.height * 1.12, aspect: Math.max(f.aspect, .8) });
      const c = {
        root, title: m.name, caption: m.caption, view, aim, radius: Math.max(f.height, f.height * f.aspect) * 1.2, explode: t => { a.explode(t); swings?.draw(.0); }, keys: play && { id, range: [play.low, play.high, play.middle], pads: play.pads }, credits: [...credits(notes.refs), ...(x ? credits(x.refs) : [])],
        callouts: () => shown.map(p => ({ n: p.n, text: p.name, node: p.aim || p.node, at: () => kit.centre(p.node) })), ...rows.ways,
        /** A key went down or up. */
        note(n, on, force) {
          if (on) { voices.set(n, sound.play(id, n, { force })); now = n; since = performance.now(); } else { voices.get(n)?.stop(); voices.delete(n); if (now === n) now = [...voices.keys()].at(-1) ?? null; if (now != null) since = performance.now(); }
          const waves = now == null ? null : play.wave?.(now); play.act?.(now, 0); swings.set(waves); swings.draw(0); const lit = now != null && play.rings?.(now); eng.sounds?.(lit ? a.parts.filter(p => lit.includes(p.name)).map(p => p.node) : waves ? swings.sounding() : null); if (now != null) line.textContent = `${play.pads ? `${play.pads.find(p => p.note === now)?.name}.` : `${pretty(now)}, ${hz(now).toFixed(1)} Hz.`} ${play.say?.(now) || ''}`; eng.touch();
        },
        tick() { if (now == null || still) return; const t = (performance.now() - since) / 1000; if (play.act) { play.act(now, t); eng.touch(); } swings.draw(t * 1.6 % 1); },
        end() { for (const v of voices.values()) v.stop(); eng.sounds?.(null); },
      };
      return c;
    }
    return make(sel.value);
  },
};
