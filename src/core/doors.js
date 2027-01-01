// Where a click leads. A door is { scene, arg }, written 'scene:arg'.
export const go = door => { if (!door) return undefined; const i = door.indexOf(':'); return i < 0 ? { scene: door, arg: '' } : { scene: door.slice(0, i), arg: door.slice(i + 1) }; };
/** The point in the drawing where a door is, or undefined. The `at` of a part is a list of numbers, its place inside the instrument, and not a point of the drawing. */
export const spot3 = d => (d.at?.isVector3 ? d.at : d.item?.at?.());
/** What a click does, in words. title: the name of the page that opens, or 'it' for the thing itself. */
export const says = ({ scene, arg }, title) => {
  const it = title && title !== 'it' ? title : null;
  return {
    field: arg ? `Click to read about it${it ? `: ${it}` : ''}.` : 'Click to see all instruments.',
    workshop: it ? `Click to take apart and play: ${it}.` : 'Click to take it apart and play it.',
    play: it ? `Click to see how one plays: ${it}.` : 'Click to see how one plays it.',
    stage: 'Click to go to the stage.', world: arg ? `Click to see it on the map${it ? `: ${it}` : ''}.` : 'Click to see the map of the world.', range: 'Click to see it on the great keyboard.', sound: 'Click to see how the sound is made.', score: 'Click to open the score.', practice: 'Click to practice.',
    ideas: 'Click to read the views.', join: 'Click to see this way.',
  }[scene];
};
/** The questions on the page of an instrument: three at most, and first those that name it early in a short list, because they say the most about it. items: from data/ideas/index.json. */
export const asking = (items, id) => items.filter(q => q.instruments.includes(id)).sort((a, b) => a.instruments.indexOf(id) - b.instruments.indexOf(id) || a.instruments.length - b.instruments.length).slice(0, 3);
/** Where the guide to play an instrument leads: two of its questions about learning at most, and one way to take part that leads to it. index: data/ideas/index.json. */
export const learning = ({ items, ways }, id) => ({ asks: asking(items.filter(q => q.field === 'learning'), id).slice(0, 2), way: ways.find(w => w.plays.includes(id)) });
/** And back: two guides at most to which a question about learning leads. Its first instruments say the most about it. */
export const guided = ({ field, instruments }) => (field === 'learning' ? instruments.slice(0, 2) : []);
/** The name of a part in an address: workshop:violin-sound-post. */
export const slug = name => name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

/** What the browser does with the address of a page. A page that the visitor opens becomes a step of the Back button. All else changes the address of the present step: the first page, a page that Back or a typed address opened, a slider, a style, and a drawing on the page of another site, whose Back button is not ours. */
export const step = ({ hash, now, opened, embed }) => (hash === now ? null : opened && !embed ? 'push' : 'replace');
/** The way back out, as the browser can keep it with a step. */
export const kept = trail => trail.map(({ scene, arg, title }) => ({ scene, arg, title }));
