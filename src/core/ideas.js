// The questions of "Ideas": their fields, their addresses and the order of their views. Without three.js, for the page, the tools and the tests.
/** The fields in the order of the page. id: the file in data/ideas/. */
export const FIELDS = [['learning', 'Learning'], ['appreciating', 'Listening'], ['culture', 'Culture'], ['science', 'Science'], ['education', 'School']].map(([id, name]) => ({ id, name }));
/** "start.3" is the question start and its third view on the page: { id, view }. */
export const readIdea = (arg = '') => { const [, id = '', view] = /^([a-z0-9-]+)(?:\.(\d+))?$/.exec(arg) || []; return { id, view: view == null ? null : +view }; };
/** The views by their year, the oldest first. Two of one year stand by the first name in `who`, and those without a year at the end. */
export const ordered = views => [...views].sort((a, b) => (a.from ?? 1e6) - (b.from ?? 1e6) || a.who.localeCompare(b.who, 'en'));
/** What each page of a question says about itself. */
export const NOTE = 'These are views of people and schools, the oldest first. This page does not say who is right.';
/** What it adds with care: about health, or where one finds help. { text, url } or null. t.care: true, or { text, ref }. */
export const careful = (t, refs) => (t.care === true ? { text: 'This is no medical advice.' } : t.care ? { text: t.care.text, url: refs[t.care.ref].url } : null);
/** How well a finding was tested: filled boxes of three, and words. */
export const TESTED = { none: [0, 'Nobody has tested it'], weak: [1, 'A first hint'], mixed: [2, 'Partly tested'], strong: [3, 'Well tested'] };
/** The sources of one view for the page: two of one publisher also get their titles, so that nobody reads "Wikipedia" twice. */
export const named = refs => refs.map(r => (refs.some(o => o !== r && o.publisher === r.publisher) ? { ...r, publisher: `${r.publisher}: ${r.title}` } : r));
