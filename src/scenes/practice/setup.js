// The settings of the metronome: how it begins, what an address such as practice-metrognome-96-3.4 says, and what an older visit has kept on this device.
import { FASTEST, METERS, SLOWEST, betweenOf, meterOf } from '../../core/beat.js';
import { CLICKS } from '../../sound/click.js';
export const START = { bpm: 80, meter: '4/4', between: 'none', strong: true, click: 'wood', lead: 0, by: 0, every: 4, goal: 120, play: 2, rest: 0, way: true, flash: false, shake: false };
/** The id of a meter in an address, which permits no slash and no plus. */
export const slug = id => id.replace(/[/+]/g, '.'), within = v => Math.min(FASTEST, Math.max(SLOWEST, Math.round(v)));
/** A clean setup from what was kept: another version of this page can have written it. */
export function setupOf(old, arg = '') {
  const s = { ...START }; for (const k of Object.keys(START)) if (typeof old?.[k] === typeof START[k] && (typeof old[k] !== 'number' || Number.isFinite(old[k]))) s[k] = old[k];
  const [, bpm, meter] = /^(\d{1,3})(?:-(.+))?$/.exec(arg) || []; if (bpm) s.bpm = +bpm; s.meter = (METERS.find(m => slug(m.id) === meter) || meterOf(s.meter)).id;
  return { ...s, bpm: within(s.bpm), goal: within(s.goal), between: betweenOf(s.between, meterOf(s.meter)).id, click: (CLICKS.find(c => c.id === s.click) || CLICKS[0]).id };
}
