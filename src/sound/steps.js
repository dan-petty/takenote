// Long work in small steps, so that the page can draw and answer in between: a phone needs up to a quarter of a second to sort the notes of an opera and to copy its recordings. The work is a function* that says `yield` after each small part, and it can give a promise there that has to be waited for.

const MOST = 8; // milliseconds of work without a pause: half of a picture
/** Lets the page draw and answer. */
export const pause = () => globalThis.scheduler?.yield?.() ?? new Promise(r => { setTimeout(r, 0); });
/** Does the work in pieces of a few milliseconds, and returns what it returns. */
export async function gently(work) { for (let from = performance.now(); ;) { const { done, value } = work.next(); if (done) return value; if (value) await value; if (performance.now() - from > MOST) { await pause(); from = performance.now(); } } }
/** Does all of it now. */
export function atOnce(work) { for (;;) { const { done, value } = work.next(); if (done) return value; } }
