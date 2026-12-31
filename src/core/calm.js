// "No flashing": one choice for the whole page, kept on this device. With it nothing of the MetroGnome changes its brightness with the beat: his lamp rests, and a line under the number shows the beat, see practice.css. His arm, the numbers and the sound go on.
import { el } from './notes.js';
const KEPT = 'takenote-no-flashing'; let on = !!globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches; /* who asks the system for less motion has it from the start */ try { const old = localStorage.getItem(KEPT); if (/^(on|off)$/.test(old)) on = old === 'on'; } catch { /* a private window can refuse it */ }
const show = () => { const { dataset } = globalThis.document?.documentElement ?? {}; if (dataset) { if (on) dataset.calm = ''; else delete dataset.calm; } }; show();
export const calm = { get on() { return on; }, set on(v) { on = !!v; show(); try { localStorage.setItem(KEPT, on ? 'on' : 'off'); } catch { /* it holds until the page closes */ } } };
/** The switch, for each room in which he beats. */
export const noFlashing = () => { const c = el('input', { type: 'checkbox', checked: calm.on }); c.onchange = () => { calm.on = c.checked; }; return el('label', { className: 'check' }, c, el('span', {}, 'No flashing')); };
