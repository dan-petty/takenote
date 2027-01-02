// Text beside a drawing: elements, lines with their sources, and the sources as credits.
import { unheard } from './library.js'; import { MAIL, report } from './report.js';
export const el = (t, o, ...kids) => { const e = Object.assign(document.createElement(t), o); for (const [k, v] of Object.entries(o || {})) if (/^(aria-|data-|role$)/.test(k)) e.setAttribute(k, v); e.append(...kids.flat().filter(x => x != null && x !== false)); return e; };
/** The small label above a list in the side panel. */
export const tag = (id, text) => el('label', { className: 'tag', htmlFor: id }, text);
/** A link to a source, by its publisher. */
export const cite = r => (r ? el('a', { href: r.url, title: r.title, target: '_blank', rel: 'noopener' }, r.publisher) : '');
/** The sources of one fact. A fact that people dispute has two. */
export const cites = (a, b) => (b ? [cite(a), ' and ', cite(b)] : [cite(a)]);
export const button = (text, onclick, className = 'line') => el('button', { type: 'button', className, onclick }, text);
/** Texts that take turns in the bar of the folded text: { box, say(text) }. All of them lie in one place, so the bar is always as high as the longest one needs. say() shows one of them, or another text, which has room for two small lines. Without texts the bar is as low as with a name. */
export function turns(texts) {
  const free = el('span', { className: 'free' }), all = texts.map(t => el('span', {}, t)), box = el('span', { className: all.length ? 'turns' : 'turns low' }, all, free);
  const say = text => { const now = all.find(e => e.textContent === text) ?? free; if (now === free && free.textContent !== text) free.textContent = text; for (const e of box.children) e.classList.toggle('on', e === now); }; say(texts[0] ?? ''); return { box, say };
}
export const credits = refs => refs.map(r => ({ what: r.publisher, text: r.title, url: r.url, ...(r.licence && { licence: r.licence, licenceUrl: r.licenceUrl }) }));
/** Why an instrument (x) has no sound here, and where one can hear its players. */
export const silence = x => { const { text, ref } = unheard(x); return ref ? [`${text} `, cite(ref)] : [text]; };
/** Where a sound comes from, in words. s: the answer of sound.about(). A recording names its license, and a calculated sound says so first. */
export function origin(s) {
  if (!s) return ['There is no sound for it yet.']; const text = (s.what || '').replace(/^Calculated: /, ''), whole = `${text.charAt(0).toUpperCase()}${text.slice(1)}${/[.!?]$/.test(text) || !text ? '' : '.'}`;
  if (s.files) return [`A recording. ${whole} `, cite(s.from), ...(s.from?.also ? [' and ', cite({ ...s.from, url: s.from.also, publisher: 'its second file' })] : []), s.from?.license ? `, ${s.from.license}, cut into notes for this page` : ''];
  return [`Calculated by this page, not a recording. ${whole} ${s.basis || ''} `, cite(s.from)];
}
/** Both ways to report something, 'sound' or 'fact', for the end of a text. app.js writes into these links what the page knows, just before they open. */
export function tellUs(kind) {
  const { text, form, mail } = report(kind), to = (by, href, text, more) => el('a', { href, 'data-report': kind, 'data-by': by, ...more }, text);
  return [to('form', form, text, { target: '_blank', rel: 'noopener' }), ' (public, on GitHub) or write an email to ', to('mail', mail, MAIL), '.'];
}
