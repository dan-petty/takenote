// The keyboard below the drawing: play with the pointer, a finger, the letters of the computer or a MIDI keyboard.
import { isBlack, keyboard, name, octaves, pretty, shifted } from './core/music.js';
import { el } from './core/notes.js';
/** The letters that play notes, as on many music programs: A is a C, W is the C sharp above it. */
const LETTERS = ['a', 'w', 's', 'e', 'd', 'f', 't', 'g', 'y', 'h', 'u', 'j', 'k', 'o', 'l', 'p', ';', "'"];
const PADS = ['a', 's', 'd', 'f', 'g', 'h', 'j', 'k', 'l', ';', 'w', 'e', 'r', 't', 'y', 'u'];
/** Which key of the computer it is. Its letter can change while it is down: with Shift, ; becomes : and the note would never end. */
const place = e => e.code || e.key?.toLowerCase();

/** Speech input and a slip of the hand can start a command by mistake, so a visitor can switch these keys off. The arrow keys and Esc stay. */
const KEPT = 'takenote-keys'; let keys_ = true; try { keys_ = localStorage.getItem(KEPT) !== 'off'; } catch { /* a private window can refuse it */ }
export const letters = { get on() { return keys_; }, set on(v) { keys_ = !!v; try { localStorage.setItem(KEPT, v ? 'on' : 'off'); } catch { /* it holds until the page closes */ } } };
export class Keys {
  /** down(note, force), up(note): what the page does with them. sound: the player, for its loudness. moved(): other keys are in reach now, see `notes`. */
  constructor(box, { down, up, sound, moved = () => {} }) {
    this.box = box; this.moved = moved; this.on = new Map(); this.down = down; this.up = up; this.range = null;
    this.row = el('div', { className: 'keyrow', role: 'group' }); this.less = el('button', { type: 'button', className: 'move', title: 'One octave lower (key Z)', onclick: () => this.shift(-12) }, '\u2039'); this.more = el('button', { type: 'button', className: 'move', title: 'One octave higher (key X)', onclick: () => this.shift(12) }, '\u203a');
    this.less.setAttribute('aria-label', 'One octave lower'); this.more.setAttribute('aria-label', 'One octave higher'); box.replaceChildren(this.less, this.row, this.more, this.knobs(sound));
    const at = e => { const k = document.elementFromPoint(e.clientX, e.clientY)?.closest?.('[data-note]'); return k && this.row.contains(k) && !k.disabled ? +k.dataset.note : null; };
    const hold = new Map(); // one note for each finger; a finger that slides plays the next key
    this.row.addEventListener('pointerdown', e => { const n = at(e); hold.set(e.pointerId, n); /* also on a key without a note: from there a finger can slide to the others */ if (n == null) return; e.preventDefault(); this.row.releasePointerCapture?.(e.pointerId); const r = e.target.getBoundingClientRect(); this.start(n, `p${e.pointerId}`, .45 + .5 * Math.min(1, (e.clientY - r.top) / r.height)); });
    addEventListener('pointermove', e => { if (!hold.has(e.pointerId)) return; const n = at(e), was = hold.get(e.pointerId); if (n === was) return; if (was != null) this.stop(was, `p${e.pointerId}`); hold.set(e.pointerId, n); if (n != null) this.start(n, `p${e.pointerId}`, .75); });
    for (const t of ['pointerup', 'pointercancel']) addEventListener(t, e => { const n = hold.get(e.pointerId); hold.delete(e.pointerId); if (n != null) this.stop(n, `p${e.pointerId}`); });
    this.row.addEventListener('keydown', e => { const to = { ArrowLeft: -1, ArrowRight: 1 }[e.key], all = to && [...this.row.querySelectorAll('button:enabled')]; if (to) { e.preventDefault(); e.stopPropagation(); /* the drawing does not turn */ return all[all.indexOf(e.target) + to]?.focus(); } if (e.key !== 'Enter' && e.key !== ' ') return; e.preventDefault(); const n = +e.target.dataset.note; if (!e.repeat && n) this.start(n, 'enter', .8); }); this.row.addEventListener('keyup', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); this.stop(+e.target.dataset.note, 'enter'); } });
    this.row.addEventListener('click', e => { const n = e.detail ? 0 : +e.target.closest('[data-note]')?.dataset.note; if (n) { this.start(n, 'click'); setTimeout(() => this.stop(n, 'click'), 600); } }); // a click without a pointer, as a screen reader or a voice sends it
    new ResizeObserver(() => { if (this.range && !this.pads && this.row.clientWidth && octaves(this.row.clientWidth) !== this.room) { this.set(this.range, null, this.tone); this.moved(); } }).observe(this.row); // a phone that turns
    addEventListener('keyup', e => { const k = place(e), n = this.typed?.get(k); if (n != null) { this.typed.delete(k); this.stop(n, `k${k}`); } }); addEventListener('blur', () => this.release());
  }
  /** The buttons at the end of the keyboard: sound on or off, its loudness, and MIDI. */
  knobs(sound) {
    const icon = d => `<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M2 6v4h3l4 3.500v-11L5 6z"/>${d}</svg>`, kept = { get: () => { try { return localStorage.getItem('takenote-volume'); } catch { return null; } }, set: v => { try { localStorage.setItem('takenote-volume', v); } catch { /* a private window can refuse it */ } } };
    const mute = el('button', { type: 'button', className: 'mute' }), loud = el('input', { type: 'range', min: 0, max: 100, value: Math.round(100 * (kept.get() ?? sound.loudness)) }), midi = el('button', { type: 'button', className: 'midi', title: 'Play with a MIDI keyboard' }, 'MIDI'), said = el('small', { role: 'status' }); loud.setAttribute('aria-label', 'Loudness');
    const show = () => { mute.innerHTML = icon(sound.muted ? '<path d="m11 6 4 4m0-4-4 4"/>' : '<path d="M11.500 5.500a4 4 0 0 1 0 5M13 3.500a7 7 0 0 1 0 9"/>'); mute.title = sound.muted ? 'Sound on (key M)' : 'Sound off (key M)'; mute.setAttribute('aria-label', 'Sound'); mute.setAttribute('aria-pressed', !sound.muted); };
    this.mute = () => { sound.mute(!sound.muted); show(); }; mute.onclick = this.mute; loud.oninput = () => { sound.volume = loud.value / 100; if (sound.muted) this.mute(); kept.set(loud.value / 100); }; sound.volume = loud.value / 100; show();
    midi.onclick = async () => { said.textContent = await this.midi(); setTimeout(() => { said.textContent = ''; }, 6000); }; return el('div', { className: 'knobs' }, mute, loud, midi, said);
  }
  /** Shows the keyboard for an instrument with this range, or hides it with null. pads: [{ note, name }] for an instrument without a scale, such as a drum kit: each sound gets a field with its name. */
  /** tone: for an instrument with a scale of its own, how it plays a key: { note, bend }, see tuning.js. The keys that it does not have are pale, and the nearest one sounds for them. The keyboard goes from its first to its last note, and it opens where most of them are. */
  set(range, pads = null, tone = null) {
    this.release(); this.tone = tone; const own = range && tone && Array.from({ length: range[1] - range[0] + 3 }, (_, i) => range[0] - 1 + i).filter(n => this.near(n) === n); if (own) range = [own[0], own.at(-1), range[2]]; this.range = range; this.pads = pads; this.box.hidden = !range; this.box.classList.toggle('pads', !!pads); this.less.hidden = this.more.hidden = !!pads; if (!range) return; if (pads) return this.draw(); this.room = octaves(this.row.clientWidth); this.at = keyboard(range, this.room, own); this.draw();
  }
  near(n) { return this.tone?.(n).note ?? n; }
  shift(by) { const to = shifted(this.at, this.range, by); if (to.first === this.at.first && to.home === this.at.home) return; this.release(); this.at = to; this.draw(); this.moved(); }
  /** The notes that a hand can reach now: first those with a letter, from their middle to the ends. */
  get notes() { if (!this.range) return []; if (this.pads) return this.pads.map(p => p.note); const [a, b] = this.range, { first, keys, home } = this.at, mid = home + LETTERS.length / 2; return Array.from({ length: keys }, (_, i) => first + i).filter(n => n >= a && n <= b && this.near(n) === n).sort((p, q) => Math.abs(p - mid) - Math.abs(q - mid)); }
  draw() {
    const had = this.row.contains(document.activeElement), n = this.pads?.length; this.row.setAttribute('aria-label', n ? 'Sounds. The letters on the fields play them.' : 'Keyboard. The letters A to K play notes, Z and X move by an octave.'); this.row.style.setProperty('--row', n > 7 ? Math.ceil(n / 2) : n || 1); /* two full rows and not one and a rest */ if (n) return void this.row.replaceChildren(...this.pads.map(({ note, name: text }, i) => { const k = el('button', { type: 'button', className: 'pad', title: text }, el('span', {}, text)); k.dataset.note = note; if (PADS[i]) k.append(el('i', { 'aria-hidden': 'true' }, PADS[i].toUpperCase())); return k; }));
    const [a, b] = this.range, { first, keys, home } = this.at, all = Array.from({ length: keys }, (_, i) => first + i), whites = all.filter(n => !isBlack(n)); let w = 0;
    this.row.replaceChildren(...all.map(n => { const black = isBlack(n), out = n < a || n > b, k = el('button', { type: 'button', className: `${black ? 'black' : 'white'}${!out && this.near(n) !== n ? ' none' : ''}`, disabled: out, tabIndex: n === first || (n === Math.ceil(a) && a > first) ? 0 : -1, title: pretty(n) }), hint = LETTERS[n - home]; k.dataset.note = n; k.setAttribute('aria-label', pretty(n)); k.style.left = `${(black ? w - .32 : w) / whites.length * 100}%`; k.style.width = `${(black ? .64 : 1) / whites.length * 100}%`; if (!black) { w++; if (n % 12 === 0) k.append(el('b', {}, name(n))); } if (hint) k.append(el('i', { 'aria-hidden': 'true' }, hint.toUpperCase())); return k; }));
    this.less.disabled = first <= a; this.more.disabled = first + keys > b; for (const n of this.on.keys()) this.key(n)?.classList.add('on'); if (had) this.row.querySelector('button:enabled[tabindex="0"]')?.focus({ preventScroll: true });
  }
  key(n) { return this.row.querySelector(`[data-note="${n}"]`); }
  start(n, by, force = .8) { n = this.near(n); if (!this.range || n < this.range[0] || n > this.range[1] || (this.pads && !this.pads.some(p => p.note === n))) return; const s = this.on.get(n) || new Set(), first = !s.size; s.add(by); this.on.set(n, s); if (first) { this.key(n)?.classList.add('on'); this.down(n, force); } }
  stop(n, by) { n = this.near(n); const s = this.on.get(n); if (!s) return; s.delete(by); if (s.size) return; this.on.delete(n); this.key(n)?.classList.remove('on'); this.up(n); }
  release() { for (const n of [...this.on.keys()]) { this.on.delete(n); this.key(n)?.classList.remove('on'); this.up(n); } this.typed?.clear(); }
  /** A key of the computer. Returns true when it played or moved the keyboard. */
  type(e) {
    if (!this.range || e.shiftKey) return false; const k = e.key.toLowerCase(), i = (this.pads ? PADS.slice(0, this.pads.length) : LETTERS).indexOf(k); if (!this.pads && (k === 'z' || k === 'x')) { if (!e.repeat) this.shift(k === 'z' ? -12 : 12); return true; } if (i < 0) return false;
    this.typed ??= new Map(); const at = place(e); if (!e.repeat && !this.typed.has(at)) { const n = this.pads ? this.pads[i].note : this.at.home + i; this.typed.set(at, n); this.start(n, `k${at}`, .8); } return true;
  }
  /** Listens to MIDI keyboards. The browser asks the visitor for permission first. */
  async midi() {
    if (!navigator.requestMIDIAccess) return 'This browser cannot read a MIDI keyboard.';
    let a; try { a = await navigator.requestMIDIAccess(); } catch { return 'The browser did not allow it.'; }
    const hear = () => { for (const p of a.inputs.values()) p.onmidimessage = ({ data: [s, n, v] }) => { const kind = s & 240; if (kind === 144 && v) this.start(n, 'midi', .25 + .75 * v / 127); else if (kind === 128 || (kind === 144 && !v)) this.stop(n, 'midi'); }; }; a.onstatechange = hear; hear();
    return a.inputs.size ? `Connected: ${[...a.inputs.values()].map(p => p.name).join(', ')}.` : 'No MIDI keyboard found. Plug one in: the page will notice it.';
  }
}
