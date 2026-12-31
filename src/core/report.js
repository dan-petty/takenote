// Reports of the visitors. There are two ways: a form on GitHub, which is public, and an email, which is not. Both begin with what the page knows. Nothing leaves the page before the visitor presses one of the links: GitHub reads these facts in the address of its form, and an email stays in the mail program until it is sent.
import { REPO } from './pages.js';
export const MAIL = 'contact@danielpetty.com';
/** form, field: the file in .github/ISSUE_TEMPLATE/, and its field for the facts. asks: what the email asks in place of the form. */
const KINDS = {
  sound: { title: 'Sound problem', form: 'sound-problem.yml', field: 'facts', asks: ['What is wrong? For example: crackles, the start or the end of a note, not like the instrument, wrong pitch, too loud or too soft, light and sound do not come together, no sound.', 'With headphones or without?', 'If you play this instrument: what does a real one do? A link to a free recording helps.'] },
  fact: { title: 'Wrong fact', form: 'wrong-fact.yml', field: 'page', asks: ['What is wrong?', 'What is correct?', 'Do you have a source?'] },
};
/** Sounds that a report names. A large orchestra has more, and its page names them all. */
const MOST = 8;
const cut = (text, n) => [...text].slice(0, n).join(''); // a letter of two halves stays whole, because encodeURIComponent stops at a half one

/** Where the visitor is: the address and the name of the page. Only plain names go into it: the address and the title of a score that the visitor wrote are private words, so they stay out. home: the start of the site. */
export function place(home, { scene, style, arg = '', title = '' } = {}) {
  const own = scene === 'score' && /^(own$|pako:)/.test(arg), at = [scene, style, /^[a-z0-9.-]{1,80}$/.test(arg) && arg].filter(Boolean).join('-');
  return { page: at ? `${home}#${at}` : home, name: own ? 'a score of my own' : title };
}

const BROWSERS = [['Edge', /Edg(?:A|iOS)?\/(\d+)/], ['Opera', /OPR\/(\d+)/], ['Samsung Internet', /SamsungBrowser\/(\d+)/], ['Firefox', /(?:Firefox|FxiOS)\/(\d+)/], ['Chrome', /(?:Chrome|CriOS)\/(\d+)/], ['Safari', /Version\/(\d+\.\d+).* Safari/]];
const SYSTEMS = [['iPhone', /iPhone/], ['iPad', /iPad/], ['Android', /Android(?! \d+; K\))(?: (\d+))?|Android/], ['Windows', /Windows/], ['macOS', /Macintosh/], ['ChromeOS', /CrOS/], ['Linux', /Linux/]];
/** The browser and the system in short, such as "Firefox 162, Android 17". A version that is not true stays out: Chrome says "Android 10; K" on each phone, and Windows and macOS have the same old number everywhere. touch: navigator.maxTouchPoints, because an iPad says that it is a Mac. */
export function system(agent = '', touch = 0) {
  const text = touch > 1 ? agent.replace('Macintosh', 'iPad') : agent, find = list => { for (const [name, is] of list) { const m = text.match(is); if (m) return [name, m[1]].filter(Boolean).join(' '); } return ''; };
  return [find(BROWSERS), find(SYSTEMS)].filter(Boolean).join(', ');
}

/** What the page knows, one line for each fact. sounds: [[id, 'recording' or 'calculated'], ...], the newest one last. way: how the sound goes to the loudspeaker. rate: of the sound card, known only when the page has opened it. */
export function details({ page = '', sounds = [], way, rate, system } = {}) {
  const some = sounds.slice(-MOST).reverse().map(([id, kind]) => `${cut(id, 30)} (${kind})`).join(', '), more = sounds.length - MOST;
  return [page && `Page: ${cut(page, 200)}`, some && `Sound: ${some}${more > 0 ? ` and ${more} more` : ''}`, way && `Way of the sound: ${way}${rate ? `, ${rate} Hz` : ''}`, system && `Browser: ${system}`].filter(Boolean).join('\n');
}

/** Both ways of a report. kind: 'sound' or 'fact'. facts: as for details(), and the name of the page. text: the words of the link. */
export function report(kind, { name = '', ...facts } = {}) {
  const { title, form, field, asks } = KINDS[kind], page = cut(facts.page ?? '', 200), known = details(kind === 'sound' ? facts : { page }), what = [title, cut(name, 60)].filter(Boolean).join(': ');
  const query = new URLSearchParams({ template: form, ...(known && { title: what, [field]: field === 'page' ? page : known }) }), body = [...asks.map(q => `${q}\n\n\n`), known && `The page wrote these lines. You can change or delete them.\n${known}\n`].filter(Boolean).join('\n');
  // An email needs %20 for a space and %0D%0A for a new line: a plus sign would stay a plus sign.
  return { text: `Report a ${title.toLowerCase()}`, form: `${REPO}/issues/new?${query}`, mail: `mailto:${MAIL}?${Object.entries({ subject: `TakeNote, ${title.toLowerCase()}${what.slice(title.length)}`, body }).map(([k, v]) => `${k}=${encodeURIComponent(v.replace(/\n/g, '\r\n'))}`).join('&')}` };
}
