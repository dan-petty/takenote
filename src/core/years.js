// The field through the years: what exists in a year, and the floor plan of a period. No dependency, so the tests can use it.
/** All years in which something begins, ends or comes back, from the first to the last. */
export const turns = all => [...new Set(all.flatMap(x => [x.from, x.to, x.back]).filter(y => y != null))].sort((a, b) => a - b);
/** What an instrument is in a year: it comes 'later', it is in 'use', or it is 'gone'. Some come back: players took them up again. */
export const stage = (x, year) => (x.from > year ? 'later' : x.to == null || year <= x.to || (x.back && year >= x.back) ? 'use' : 'gone');
/** Is it played today? */
export const alive = x => x.to == null || !!x.back;
/** The last stop that is not after a year. */
export const near = (stops, year) => stops.filter(y => y <= year).at(-1) ?? stops[0];
/** How many are new in each half century. Everything before 1400 is one bar. */
export function spans(all, first = 1400, step = 50) {
  const last = Math.max(...all.map(x => x.from)), out = [{ from: -Infinity, to: first - 1, n: 0, name: `before ${first}` }]; for (let y = first; y <= last; y += step) out.push({ from: y, to: y + step - 1, n: 0, name: `${y} to ${y + step - 1}` });
  for (const x of all) out.find(s => x.from >= s.from && x.from <= s.to).n++; return out;
}
/** The address of a year: year-1830, or year-500bce. */
export const yearArg = y => `year-${y < 0 ? `${-y}bce` : y}`;
export const readYear = arg => { const m = /^year-(\d{1,5})(bce)?$/.exec(arg || ''); return m ? (m[2] ? -m[1] : +m[1]) : null; };

/** Width of one place on the floor, free space between two sections, and rows in a period. */
export const PX = 1.8, GAP = .5, ROWS = 4;
/** The floor plan of one period: each section gets as many columns as its instruments need in `rows` rows. counts: how many instruments each section has. An empty section takes no space. lanes: [{ n columns, x left edge, w }]. */
export function plan(counts, rows = ROWS) {
  const cols = counts.map(c => Math.ceil(c / rows)), W = cols.reduce((a, n) => a + (n ? n * PX + GAP : 0), 0), deep = Math.max(1, ...counts.map((c, l) => (c ? Math.ceil(c / cols[l]) : 0))); let x = -W / 2;
  return { W, rows: deep, lanes: cols.map(n => { const lane = { n, x, w: n ? n * PX + GAP : 0 }; x += lane.w; return lane; }) };
}
