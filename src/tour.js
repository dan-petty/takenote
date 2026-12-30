// Guided tours: a row of drawings with a short text for each stop. The list is a dialog, and the stop is a box under the title of the drawing.
// A tour takes nothing away: the visitor can go into each drawing and come back. The address keeps the stop: ?tour=how-strings-sing.3
// A stop is [door, text] or [door, text, notes]: the notes can be heard with the button "Listen". notes: [[midi, start, seconds]] in beats of one second.
const el = (t, text, o, ...kids) => { const e = Object.assign(document.createElement(t), text != null && { textContent: text }, o); e.append(...kids); return e; };
/** data: reads a file of data/. box: the place for the stop. go: opens a scene. replan: the labels look for new places. note(n, on): plays on the instrument of the page. */
export function guide({ data, box, go, replan, note }) {
  let tour = null, at = 0, dialog = null; const all = () => data('tours').then(d => d.tours);
  const step = el('small'), text = el('p'), back = el('button', 'Back', { type: 'button', onclick: () => to(at - 1) }), next = el('button', '', { type: 'button', className: 'next', onclick: () => (away() ? to(at) : at === tour.stops.length - 1 ? list() : to(at + 1)) }), end = el('button', 'End tour', { type: 'button', className: 'end', onclick: () => { hush(); tour = null; show(); document.getElementById('tours').focus({ preventScroll: true }); } });
  let timers = []; const hush = () => { timers.forEach(clearTimeout); timers = []; for (const n of hush.on || []) note(n, false); hush.on = new Set(); };
  const listen = el('button', 'Listen', { type: 'button', className: 'listen', onclick: () => { hush(); for (const [n, at0, long] of tour.stops[at][2]) timers.push(setTimeout(() => { hush.on.add(n); note(n, true); }, at0 * 1000), setTimeout(() => { hush.on.delete(n); note(n, false); }, (at0 + long) * 1000)); } });
  box.append(step, text, el('div', null, {}, listen, back, next, end)); text.setAttribute('aria-live', 'polite');
  let here = ''; /* the page on the screen, as a door */ const away = (i = at) => { const door = tour.stops[i][0]; return here !== door && !(door.startsWith('workshop:') && here.startsWith(`${door}-`)) /* a part of the instrument is still this stop */; };
  const to = i => { hush(); at = i; return go(...tour.stops[i][0].split(':')); };
  const show = () => {
    const off = tour && away(), url = new URL(location.href), last = tour && at === tour.stops.length - 1; box.hidden = !tour; box.classList.toggle('at', !!tour && !off);
    if (tour && !off) url.searchParams.set('tour', `${tour.id}.${at + 1}`); else url.searchParams.delete('tour'); if (url.href !== location.href) try { history.replaceState(history.state, '', url); } catch { /* a sandbox can refuse it */ }
    if (tour) { step.textContent = `${tour.name}: ${at + 1} of ${tour.stops.length}`; text.textContent = off ? '' : tour.stops[at][1]; text.hidden = off; back.hidden = off || !at; listen.hidden = off || !tour.stops[at][2]; next.textContent = off ? 'Back to the tour' : last ? 'More tours' : 'Next'; } replan();
  };
  const list = async () => {
    const tours = await all(); if (!dialog) { // after the wait: two quick clicks make one dialog
      const rows = tours.map(t => el('li', null, {}, el('button', null, { type: 'button', onclick: () => { dialog.close(); start(t.id); } }, el('b', t.name), el('small', `${t.what} ${t.stops.length}\u00a0stops.`))));
      dialog = el('dialog', null, { id: 'routes', onclick: e => { if (e.target === dialog) dialog.close(); } }, el('div', null, {}, el('h2', 'Guided tours'), el('button', 'Close', { type: 'button', onclick: () => dialog.close() })), el('ul', null, {}, ...rows)); dialog.setAttribute('aria-label', 'Guided tours'); dialog.addEventListener('keydown', e => e.stopPropagation()); /* the keys of the drawing rest */ document.body.append(dialog);
    }
    if (!dialog.open) dialog.showModal();
  };
  /** Starts a tour at a stop, counted from 1. Answers false when there is no such tour. */
  const start = async (id, stop = 1) => { const t = (await all()).find(x => x.id === id); if (!t) return false; tour = t; await to(Math.min(t.stops.length, Math.max(1, Math.trunc(+stop) || 1)) - 1); return true; };
  /** Another page is on the screen. The Back button of the browser goes from stop to stop. Answers true when the page is the stop. */
  const moved = (scene, arg) => { hush(); /* the notes of a stop belong to its page */ here = `${scene}:${arg}`; if (tour) { if (away()) at = [at - 1, at + 1].find(i => tour.stops[i] && !away(i)) ?? at; show(); } return !!tour && !away(); };
  /** The page itself shows something else now: another year, or another instrument of its menu. A part of the instrument is still the stop, and its notes go on. */
  const turned = (scene, arg) => { const off = tour && away(); here = `${scene}:${arg}`; if (tour && (off || away())) moved(scene, arg); };
  return { list, start, moved, turned };
}
