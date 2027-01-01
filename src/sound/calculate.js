// The worker behind early.js. { key, name, o } asks for a note: name is a voice of the world, and o has its values. The answer is { key, note }, and note is null when the voice has a fault.
import { calculate } from './acoustic.js';
import './world.js';
if (globalThis.WorkerGlobalScope && globalThis instanceof WorkerGlobalScope) {
  onmessage = ({ data: { key, name, o } }) => { let note = null; try { note = calculate(name, o); } catch (e) { console.warn(e.message); } postMessage({ key, note }, note ? [note.p.buffer] : []); }; postMessage('here');
}
