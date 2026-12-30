// The drawing styles, in the order of the menu: first the one that gives each part the technique of its period, then the techniques in the order of core/ages.js. A style that does not load is left out with a warning.
const ids = ['ages', 'woodcut', 'copper', 'chromo', 'poster', 'sleeve', 'panel', 'studio'];
export const styles = (await Promise.all(ids.map(i => import(`./${i}.js`).then(m => m.default, e => (console.warn(`style ${i}: ${e.message}`), null))))).filter(Boolean);
