// Tests the data against the rules of docs/DATA.md and docs/MODELS.md.
// usage: node tools/check.mjs [data/instruments/bowed.json data/parts/violin.json ...]
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { SPOTS } from '../src/core/figure.js';
import { handsOf, named, readOne, rowOf, signsOf, wayOf } from '../src/core/fingers.js';
import { TUBES } from '../src/core/grips.js';
import { partial } from '../src/core/music.js';
import { STEPS, guide } from '../src/core/play.js';
import { signOf } from '../src/core/printed.js';
import { REGIONS } from '../src/core/world.js';

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const FOLDER = path.join(ROOT, 'data/instruments');
export const SECTIONS = ['strings', 'keyboards', 'winds', 'brass', 'percussion', 'electronic', 'voice'];
export const PLACES = ['orchestra', 'chamber', 'early', 'opera', 'band', 'church', 'folk', 'jazz', 'rock', 'studio', 'electronic', 'solo', 'court', 'ceremony', 'dance', 'story', 'street'];
/** What kind of ensemble. The bands of the last four play to the front. */
export const KINDS = ['orchestra', 'opera', 'church', 'band', 'chamber', 'jazz', 'rock', 'electronic', 'studio'];
const UNITS = ['mm', 'cm', 'm', 'kg', 'g'];
const NOTE = /^([A-G])([#b]?)(-?\d)$/;
const STEP = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };

/** The MIDI number of a note name: C4 is 60. NaN when it is not a note. */
export function midi(name) {
  const m = NOTE.exec(name ?? '');
  return m ? STEP[m[1]] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0) + 12 * (+m[3] + 1) : NaN;
}

/** All faults of one file as a list of sentences. ids: the ids of all files, for the links; without it links are not tested. */
export function faults(file, ids) {
  const out = [], refs = file.refs || [], used = new Set(), seen = new Set();
  const say = (x, text) => out.push(`${x.id || '?'}: ${text}`);
  if (!file.group || !Array.isArray(file.items)) return ['the file needs "group" and "items"'];
  refs.forEach((r, i) => { if (!r.title || !r.publisher || !/^https?:\/\/\S+$/.test(r.url || '')) out.push(`refs[${i}]: needs title, publisher and url`); });
  for (const x of file.items) {
    const cite = (n, where) => { if (!Number.isInteger(n) || !refs[n]) say(x, `${where} has no source`); else { used.add(n); if (!x.refs?.includes(n)) say(x, `source ${n} of ${where} is not in its "refs"`); } };
    const text = (key, least, most, of = x, where = '') => { const v = of[key]; if (typeof v !== 'string' || v.length < least || v.length > most) say(x, `${where}"${key}" needs ${least} to ${most} letters, it has ${v?.length ?? 0}`); };
    if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(x.id || '')) say(x, 'the id may have only small letters, digits and hyphens');
    if (seen.has(x.id)) say(x, 'the id is there twice'); seen.add(x.id);
    text('name', 2, 40); text('what', 40, 320); text('how', 80, 700); text('look', 80, 900);
    if (!SECTIONS.includes(x.section)) say(x, `unknown section ${x.section}`);
    if (x.group !== file.group) say(x, `its group is ${x.group}, the file has ${file.group}`);
    if (!Number.isInteger(x.from)) say(x, '"from" needs a year');
    if (x.to != null && !(x.to > x.from)) say(x, '"to" must be later than "from"');
    if (x.back != null && !(x.to != null && x.back > x.to)) say(x, '"back" needs an earlier "to"');
    if (x.range) {
      const a = midi(x.range.low), b = midi(x.range.high);
      if (Number.isNaN(a) || Number.isNaN(b) || a > b) say(x, `range ${x.range.low} to ${x.range.high} is not right`); cite(x.range.ref, 'range');
    } else if (x.range === undefined) say(x, '"range" is missing: use null for an instrument without a definite pitch');
    if (x.written && !Number.isInteger(x.written.shift)) say(x, '"written" needs "shift" in semitones');
    for (const n of x.tuning || []) if (Number.isNaN(midi(n))) say(x, `tuning: ${n} is not a note`);
    if (!x.sizes?.length && x.section !== 'voice') say(x, 'needs one size at least');
    for (const s of x.sizes || []) { if (!s.name || !(typeof s.value === 'number' && s.value > 0) || !UNITS.includes(s.unit)) say(x, `size ${s.name}: needs a name, a number and one of ${UNITS.join(', ')}`); cite(s.ref, `size ${s.name}`); }
    if (!(x.quirks?.length >= 2 && x.quirks.length <= 4)) say(x, 'needs two to four quirks');
    for (const q of x.quirks || []) { if (!(q.text?.length >= 30 && q.text.length <= 320)) say(x, `a quirk needs 30 to 320 letters: ${q.text?.slice(0, 40)}`); cite(q.ref, 'a quirk'); if (q.more != null) cite(q.more, 'a quirk'); }
    if (!(x.hear?.length >= 1 && x.hear.length <= 3)) say(x, 'needs one to three pieces in "hear"');
    for (const h of x.hear || []) { if (!h.work || !h.by || !Number.isInteger(h.year)) say(x, `hear ${h.work}: needs work, by and year`); cite(h.ref, `hear ${h.work}`); }
    for (const k of ['earlier', 'relatives']) { if (!Array.isArray(x.links?.[k])) say(x, `links.${k} must be a list`); for (const i of x.links?.[k] || []) { if (i === x.id) say(x, 'it has a link to itself'); if (ids && !ids.has(i)) say(x, `links.${k}: there is no ${i}`); } }
    if (!x.scene?.length || x.scene.some(s => !PLACES.includes(s))) say(x, `"scene" needs one or more of ${PLACES.join(', ')}`);
    for (const [k, v] of Object.entries(x.also || {})) if (k === 'other' ? !Array.isArray(v) || v.some(n => typeof n !== 'string') : typeof v !== 'string') say(x, `also: "${k}" needs ${k === 'other' ? 'a list of names' : 'one name'}`);
    const h = x.home; if (!h) say(x, 'it has no "home"'); else {
      if (!REGIONS.some(r => r.id === h.region)) say(x, `unknown region ${h.region}`); if (!(h.place?.length >= 2 && h.place.length <= 90)) say(x, 'home: "place" needs 2 to 90 letters'); if (h.people != null && !(h.people.length >= 2 && h.people.length <= 160)) say(x, 'home: "people" needs 2 to 160 letters, or null');
      if (!(h.at?.length === 2 && Math.abs(h.at[0]) <= 180 && Math.abs(h.at[1]) <= 84)) say(x, 'home: "at" needs [longitude, latitude]'); cite(h.ref, 'home');
    }
    for (const o of x.own || []) { if (!o.text || !/^[a-z]{2,3}(-[A-Za-z0-9]{2,8})*$/.test(o.lang || '')) say(x, `own: ${o.text} needs a text and a language such as "ar"`); if (o.say != null && !(o.say.length >= 1 && o.say.length <= 80)) say(x, `own: "say" of ${o.text} needs 1 to 80 letters`); }
    if (x.tones) { const l = x.tones.notes; text('what', 20, 400, x.tones, 'tones: '); cite(x.tones.ref, 'tones'); if (!(l?.length >= 2 && l.length <= 60) || l.some(n => !(Number.isInteger(n[0]) && n[0] >= 0 && n[0] < 128 && Math.abs(n[1]) <= 50))) say(x, 'tones: "notes" needs 2 to 60 pairs of a key and its cents, -50 to 50'); else if (x.range && l.some(([n, c]) => n + c / 100 < midi(x.range.low) - 1 || n + c / 100 > midi(x.range.high) + 1)) say(x, 'tones: a note is outside of the range'); }
    if (x.respect != null) { text('text', 20, 320, x.respect, 'respect: '); cite(x.respect.ref, 'respect'); } if (x.silent != null) { text('text', 20, 320, x.silent, 'silent: '); if (x.silent.ref !== null) cite(x.silent.ref, 'silent'); }
    for (const r of x.refs || []) { if (!refs[r]) say(x, `refs: there is no source ${r}`); used.add(r); }
    for (const [k, v] of [...['what', 'how', 'look'].map(k => [k, x[k]]), ['respect', x.respect?.text], ['silent', x.silent?.text], ['tones', x.tones?.what], ['home', x.home?.place]]) if (/[\u2014\u2013]/.test(v || '')) say(x, `"${k}" has a dash: write two sentences`);
  }
  refs.forEach((r, i) => { if (!used.has(i)) out.push(`refs[${i}] ${r.url}: nobody uses it`); });
  return out;
}

/** All faults of the texts of one model, data/parts/<id>.json. */
export function partFaults(file) {
  const out = [], refs = file.refs || [], used = new Set(); refs.forEach((r, i) => { if (!r.title || !r.publisher || !/^https?:\/\/\S+$/.test(r.url || '')) out.push(`refs[${i}]: needs title, publisher and url`); });
  if (!Object.keys(file.parts || {}).length) out.push('it has no parts');
  for (const [name, p] of Object.entries(file.parts || {})) {
    const text = (v, most, where) => { if (!(v?.length >= 30 && v.length <= most)) out.push(`${name}: ${where} needs 30 to ${most} letters, it has ${v?.length ?? 0}`); if (/[\u2014\u2013]/.test(v || '')) out.push(`${name}: ${where} has a dash: write two sentences`); }, cite = (n, where) => { if (!Number.isInteger(n) || !refs[n]) out.push(`${name}: ${where} has no source`); else used.add(n); };
    text(p.why, 320, 'why'); cite(p.ref, 'why'); if (p.fact) { text(p.fact.text, 320, 'fact'); cite(p.fact.ref, 'fact'); }
  }
  if (Object.values(file.parts || {}).filter(p => p.fact).length < 3) out.push('it needs three facts at least'); refs.forEach((r, i) => { if (!used.has(i)) out.push(`refs[${i}] ${r.url}: nobody uses it`); }); return out;
}

/** All faults of data/ensembles.json. ids: the instruments that exist. scores: the names of the files in data/scores without their ending. */
export function ensembleFaults(file, ids, scores) {
  const out = [], refs = file.refs || [], used = new Set(), seen = new Set(); refs.forEach((r, i) => { if (!r.title || !r.publisher || !/^https?:\/\/\S+$/.test(r.url || '')) out.push(`refs[${i}]: needs title, publisher and url`); });
  for (const e of file.items || []) {
    const say = t => out.push(`${e.id || '?'}: ${t}`), cite = (n, where) => { if (!Number.isInteger(n) || !refs[n]) say(`${where} has no source`); else { used.add(n); if (!e.refs?.includes(n)) say(`source ${n} of ${where} is not in its "refs"`); } }, text = (v, least, most, where) => { if (!(v?.length >= least && v.length <= most)) say(`${where} needs ${least} to ${most} letters, it has ${v?.length ?? 0}`); if (/[\u2014\u2013]/.test(v || '')) say(`${where} has a dash: write two sentences`); };
    if (!/^[a-z-]+-\d{4}$/.test(e.id || '') || !e.id.endsWith(String(e.year))) say('the id is a place and the year, such as paris-1830'); if (seen.has(e.id)) say('the id is there twice'); seen.add(e.id); if (!KINDS.includes(e.kind)) say(`unknown kind ${e.kind}`);
    text(e.name, 4, 60, 'name'); text(e.short, 4, 40, 'short'); text(e.what, 40, 320, 'what'); text(e.led, 15, 160, 'led'); cite(e.ledRef, 'led'); if (typeof e.podium !== 'boolean') say('"podium" must be true or false');
    if (!(e.quirks?.length >= 1 && e.quirks.length <= 4)) say('needs one to four quirks'); for (const q of e.quirks || []) { text(q.text, 30, 320, 'a quirk'); cite(q.ref, 'a quirk'); if (q.more != null) cite(q.more, 'a quirk'); }
    if (!e.players?.length) say('it has no players'); for (const p of e.players || []) { if (!ids.has(p.inst)) say(`there is no ${p.inst}`); if (!(Number.isInteger(p.n) && p.n > 0)) say(`${p.inst}: how many?`); if (p.ref != null) cite(p.ref, p.as || p.inst); }
    if (e.piece && !(e.piece.work && e.piece.by && Number.isInteger(e.piece.year))) say('the piece needs work, by and year'); if (e.piece?.plays && !(e.piece.score && e.piece.plays.work && e.piece.plays.by && Number.isInteger(e.piece.plays.year))) say('plays needs work, by and year, and the piece needs its score'); if (e.piece?.score && scores && !scores.has(e.piece.score)) say(`there is no data/scores/${e.piece.score}.abc`); if (e.hear && ((scores && !scores.has(e.hear)) || e.piece?.score)) say(`hear: ${e.hear} must be a piece of data/scores, and only a stage without a score of its own has it`); for (const r of e.refs || []) { if (!refs[r]) say(`refs: there is no source ${r}`); used.add(r); }
  }
  refs.forEach((r, i) => { if (!used.has(i)) out.push(`refs[${i}] ${r.url}: nobody uses it`); }); return out;
}

/** All faults of data/regions.json: each region of the map has a short story with sources, and its sign shows pieces from there. homes: Map of instrument to region. */
export function regionFaults(file, homes) {
  const out = [], refs = file.refs || [], used = new Set(); refs.forEach((r, i) => { if (!r.title || !r.publisher || !/^https?:\/\/\S+$/.test(r.url || '')) out.push(`refs[${i}]: needs title, publisher and url`); });
  for (const r of REGIONS) { const q = (file.items || []).filter(i => i.id === r.id); if (q.length !== 1) { out.push(`${r.id}: it is there ${q.length} times`); continue; } if (![2, 3].includes(q[0].story?.length)) out.push(`${r.id}: the story needs two or three sentences`); for (const s of q[0].story || []) { if (!(s.text?.length >= 30 && s.text.length <= 220)) out.push(`${r.id}: a sentence needs 30 to 220 letters`); if (/[\u2014\u2013]/.test(s.text || '')) out.push(`${r.id}: the story has a dash: write two sentences`); if (!refs[s.ref]) out.push(`${r.id}: a sentence has no source`); used.add(s.ref); } }
  for (const r of REGIONS) for (const t of r.tell) if (homes.get(t) !== r.id) out.push(`${r.id}: its sign shows ${t}, which has its home in ${homes.get(t)}`);
  refs.forEach((r, i) => { if (!used.has(i)) out.push(`refs[${i}] ${r.url}: nobody uses it`); }); return out;
}

const LEVELS = new Set(STEPS.map(([id]) => id)), WHEN = new Set([...LEVELS, 'after a break']), FORMS = new Set(['sit', 'stand', 'floor', 'walk', 'machine']);
/** All faults of one file of data/play/: the exercises for every player (body.json), or the guides of a family. ids: the instruments. exercises: the ids of all exercises. */
export function playFaults(file, ids, exercises) {
  const out = [], refs = file.refs || [], used = new Set(), one = v => ['string', 'number'].includes(typeof v); refs.forEach((r, i) => { if (!r.title || !r.publisher || !/^https?:\/\/\S+$/.test(r.url || '')) out.push(`refs[${i}]: needs title, publisher and url`); });
  const walk = (v, where) => { if (typeof v === 'string') { if (/[\u2014\u2013]/.test(v) && !/\.abc$/.test(where)) out.push(`${where} has a dash: write two sentences`); } else if (v && typeof v === 'object') for (const [k, w] of Object.entries(v)) { const here = `${where}.${k}`; if (k === 'ref' || (k === 'also' && Array.isArray(w) && w.every(one))) { for (const n of [w].flat()) if (!Number.isInteger(n) || !refs[n]) out.push(`${here}: there is no source ${n}`); else used.add(n); } else { if (k === 'exercise' && !exercises.has(w)) out.push(`${here}: there is no exercise ${w}`); if (k === 'when' && /\.grow\./.test(here) && !WHEN.has(w)) out.push(`${here}: the page has no step "${w}"`); walk(w, here); } } };
  const { refs: _, studies = [], items = {}, ...rest } = file; walk(rest, 'file'); studies.forEach((s, i) => { walk(s, `studies.${s.id || i}`); if (!LEVELS.has(s.level)) out.push(`studies.${s.id}: the page has no step "${s.level}"`); for (const id of s.for || []) if (!ids.has(id)) out.push(`studies.${s.id}: there is no instrument ${id}`); });
  for (const [id, g] of Object.entries(items)) { walk(g, id); if (!ids.has(id)) out.push(`${id}: there is no such instrument`); if (g.as && !items[g.as]) out.push(`${id}: it is played like ${g.as}, which is not in this file`); if (!FORMS.has(guide(id, file).form.how)) out.push(`${id}: how does one play it? ${[...FORMS].join(', ')}`); for (const p of g.form?.points || []) if (p.at !== 'instrument' && !SPOTS[p.at]) out.push(`${id}: the figure has no place "${p.at}"`); }
  refs.forEach((r, i) => { if (!used.has(i)) out.push(`refs[${i}] ${r.url}: nobody uses it`); }); return out;
}

const WINDS = /^(flute|oboe|clarinet|.*saxophone|trumpet|french-horn|trombone|euphonium|tuba)$/, BREATH = 9.5, NEAR = 3, FAR = 7; // who breathes, for how many seconds one breath of a beginner lasts, and how many half steps a recording can be moved. FAR: in a part that moves for the visitor, which sounds only when he listens first. So it is with the parts of the Stage
/** A piece with `lead` is one small score with any players, and its level says for whom it is. Each bar is full in all voices, the tune has air, and every instrument that takes the tune has sounds for it. */
function scoreFaults(p, abc, lib, sounds, easy, { parse, printed, BAND, OTHERS, homeOf, playerOf, lineOf, offered, placesOf, voiceName }) {
  const out = [], say = text => out.push(`${p.id}: ${text}`), score = parse(abc, { lib }), rows = printed(score.tune), names = score.voices.map((_, n) => voiceName(score, n)), n = names.indexOf(p.lead), tempo = +/^Q:\d\/\d=(\d+)/m.exec(abc)?.[1]; for (const w of score.warnings) say(w);
  if (!/^% .*license/m.test(abc)) say('its text needs the license'); if (!/^% Print: .*https?:\/\/|^% .*written for this page/m.test(abc)) say('its text needs the print that the notes come from, or that they were written for this page'); if (!(p.tempo?.calm < tempo && p.tempo.usual === tempo)) say(`the usual tempo is ${tempo}, and the calm one is slower`);
  const long = b => { let by = 1; return b.els.reduce((a, e) => { if (e.startTriplet) by = e.tripletMultiplier; const d = (e.duration || 0) * by; if (e.endTriplet) by = 1; return a + d; }, 0); }, full = [...abc.matchAll(/M:\s*(\d+)\/(\d+)/g)].map(m => m[1] / m[2]), last = rows[0].bars.length - 1; rows.forEach((r, i) => { if (r.bars.length !== rows[0].bars.length) say(`the ${score.voices[i].name} has ${r.bars.length} bars, and the first voice ${rows[0].bars.length}`); else r.bars.forEach((b, k) => { const sum = long(b); if (Math.abs(sum - long(rows[0].bars[k])) > .01 || (k && k < last && !full.some(f => Math.abs(f - sum) < .01))) say(`bar ${score.bars[k].n} of the ${score.voices[i].name} has ${+sum.toFixed(3)} of a whole note`); }); });
  if (n < 0) return [...out, `${p.id}: it has no voice "${p.lead}"`]; for (const [k, v] of score.voices.entries()) if (!lib.has(v.id)) say(`voice ${k + 1} has no instrument`); for (const q of p.places ?? []) { if (!q.name || !q.listen) say(`the place at bar ${q.bar} needs a name and a sentence`); if (!score.bars.some(b => b.n === q.bar)) say(`it has no bar ${q.bar}`); for (const v of Object.keys(q.you ?? {})) if (!names.includes(v)) say(`the place at bar ${q.bar}: there is no voice "${v}"`); }
  const { notes } = lineOf(score, rows, n), slow = p.tempo.usual / p.tempo.calm; let from = notes[0]?.start; notes.forEach((e, i) => { const q = notes[i + 1], end = e.start + e.long, rest = q && q.start - end > .05, t = ((rest || !q ? end : q.start) - from) * slow, comma = e.comma || e.breath || rows[score.voices[n].row].bars.some(b => b.els.some(x => x.startChar === e.sign && x.decoration?.includes('breath'))); if (!rest && !comma && q) return; if (t > BREATH) say(`${t.toFixed(1)} seconds of the tune without a place to breathe, before ${q ? `second ${q.start.toFixed(1)}` : 'the end'}`); if (q) from = q.start; });
  const places = placesOf(p, score); for (const id of [...BAND, ...OTHERS]) { const x = playerOf(lib, id), have = Object.keys(sounds.items[x.like ?? id]?.files || {}).map(Number), its = offered(x, score, rows, { easy: easy[id], lead: p.lead, places, tune: true, home: p.level < 3 ? homeOf(id) : null }).find(o => o.n === n); if (!its || !have.length || /drum/.test(id)) continue; for (const part of [its.whole ?? its.some].flat().filter(Boolean)) for (const m of new Set(notes.filter(e => !part.place || (e.start >= part.place.from && e.start < part.place.to)).map(e => e.note + part.move))) if (!have.some(k => Math.abs(k - m) <= FAR)) say(`${id}: no sound near the note ${m}`); }
  return out;
}
/** All faults of data/band/: the texts of its pieces, and their music for each instrument that can play them. lib: a Map of the instruments. sounds: data/sounds.json. */
export async function bandFaults(lib, sounds) {
  await import('./scores/cdn.mjs'); const { parse } = await import('../src/core/score.js'), { printed } = await import('../src/core/printed.js'), { BAND, OTHERS, hasPart, homeOf, pageOf, partOf, playerOf } = await import('../src/core/band.js'), { lineOf, offered, placesOf, voiceName } = await import('../src/core/voices.js'), dir = path.join(ROOT, 'data/band'), easy = JSON.parse(fs.readFileSync(path.join(dir, 'easy.json'), 'utf8')).players, out = [], ids = new Set(), read = f => fs.readFileSync(path.join(dir, f), 'utf8'), { license, pieces } = JSON.parse(read('pieces.json'));
  const files = new Set(fs.readdirSync(dir).filter(f => f.endsWith('.abc'))), walk = (v, where) => { if (typeof v === 'string') { if (/[\u2014\u2013]/.test(v)) out.push(`${where} has a dash: write two sentences`); } else if (v && typeof v === 'object') for (const [k, w] of Object.entries(v)) walk(w, `${where}.${k}`); }; if (!license) out.push('the arrangements need a license');
  for (const p of pieces) {
    walk(p, p.id); if (ids.has(p.id) || !/^band(-[a-z]+)+$/.test(p.id)) out.push(`${p.id}: an id begins with "band-", and each piece has its own`); ids.add(p.id); for (const k of ['name', 'by', 'year', 'need', 'tip', 'listen', 'history', 'free']) if (!p[k]) out.push(`${p.id}: needs ${k}`); if (!p.sources?.length) out.push(`${p.id}: needs a source`); for (const r of p.sources || []) if (!r.title || !r.publisher || !/^https?:\/\/\S+$/.test(r.url || '')) out.push(`${p.id}: a source needs title, publisher and url`);
    if (![1, 2, 3, 4].includes(p.level)) out.push(`${p.id}: needs its level, 1 to 4`); if ('draft' in p && p.draft !== true) out.push(`${p.id}: a piece that everybody may see has no "draft"`);
    if (p.lead) { if (!files.delete(`${p.id}.abc`)) out.push(`${p.id}.abc is missing`); else out.push(...scoreFaults(p, read(`${p.id}.abc`), lib, sounds, easy, { parse, printed, BAND, OTHERS, homeOf, playerOf, lineOf, offered, placesOf, voiceName })); continue; }
    const both = [p.id, `${p.id}-tune`].map(name => { if (!files.delete(`${name}.abc`)) return void out.push(`${name}.abc is missing`); const abc = read(`${name}.abc`), score = parse(abc, { lib }), rows = printed(score.tune), [beats, tempo] = [/^M:(\d)/m, /^Q:1\/4=(\d+)/m].map(r => +r.exec(abc)?.[1]); for (const w of score.warnings) out.push(`${name}: ${w}`); if (!/^% .*license/m.test(abc)) out.push(`${name}: its text needs the license`); if (score.voices.map(v => v.id).join() !== BAND.join()) out.push(`${name}: needs the players ${BAND.join(', ')}`);
      if (!(p.tempo?.calm < tempo && p.tempo.usual === tempo)) out.push(`${name}: the usual tempo is ${tempo}, and the calm one is slower`); rows.forEach((r, i) => r.bars.forEach((b, k) => { const sum = b.els.reduce((n, e) => n + (e.duration || 0), 0) * 4; if (Math.abs(sum - beats) > .01) out.push(`${name}: bar ${k + 1} of the ${score.voices[i]?.name} has ${sum} beats`); })); return { score, rows }; });
    if (both.includes(undefined)) continue; if (both[0].rows[0].bars.length !== both[1].rows[0].bars.length) out.push(`${p.id}: its two files need the same bars`);
    for (const id of [...BAND, ...OTHERS]) for (const own of hasPart(id) ? [false, true] : [false]) {
      const x = playerOf(lib, id), part = partOf(x, p.id, own), { score, rows } = both[own ? 0 : 1], { notes, row } = pageOf(score, rows, part, x), have = Object.keys(sounds.items[x.like ?? id]?.files || {}).map(Number), why = `${p.id}: ${id}${own ? ', own part' : ''}`; if (have.length) for (const n of new Set(notes.map(e => e.note + part.move))) if (!have.some(k => Math.abs(k - n) <= (/drum/.test(id) ? 0 : NEAR))) out.push(`${why}: no sound near the note ${n}`);
      if (!WINDS.test(id)) continue; let since = 0; for (const e of row.bars.flatMap(b => b.els).filter(e => e.duration)) { since = e.rest ? 0 : since + e.duration * 240 / p.tempo.calm; if (since > BREATH) { out.push(`${why}: ${since.toFixed(1)} seconds without a place to breathe`); break; } if (e.decoration?.includes('breath')) since = 0; }
    }
  }
  for (const f of files) out.push(`${f}: pieces.json does not know it`); return out;
}

/** What each player reads in each piece of data/band/ that has a file with the tune for all: [{ who, piece, own, part, page }], as the room "Play along" has it. lib: a Map of the instruments. */
export async function bandParts(lib) {
  await import('./scores/cdn.mjs'); const { parse } = await import('../src/core/score.js'), { printed } = await import('../src/core/printed.js'), { BAND, OTHERS, hasPart, pageOf, partOf, playerOf } = await import('../src/core/band.js'), dir = path.join(ROOT, 'data/band'), { pieces } = JSON.parse(fs.readFileSync(path.join(dir, 'pieces.json'), 'utf8')), files = new Map();
  const file = name => { if (!files.has(name)) { const score = parse(fs.readFileSync(path.join(dir, `${name}.abc`), 'utf8'), { lib }); files.set(name, { score, rows: printed(score.tune) }); } return files.get(name); };
  return pieces.filter(p => !p.lead).flatMap(({ id }) => [...BAND, ...OTHERS].flatMap(i => (hasPart(i) ? [false, true] : [false]).map(own => { const who = playerOf(lib, i), part = partOf(who, id, own), { score, rows } = file(part.file); return { who, piece: id, own, part, page: pageOf(score, rows, part, who) }; })));
}
const VALVES = [0, 2, 1, 3, 5] /* so many half steps lower goes a tube with each valve */, TRIGGER = 5 /* and with the valve of a bass trombone */;
const CROSSED = 4 /* half steps: so far the left beater can be above the right one from one note to the next. Hands that play in turn cross a little on neighbor bars, and farther the arms are in the way */;
/** How many half steps a tube of brass is longer than at rest. */
const longer = (kind, f) => (kind === 'valves' ? f.down.reduce((n, v) => n + VALVES[v], 0) : f.at - 1 + (f.valve ? TRIGGER : 0));
/** Is there one tube whose own tones are all of these? They are its first twelve, without the seventh one and the eleventh one, which are too far off for a fingering. */
const oneTube = notes => Array.from({ length: 48 }, (_, i) => i + 12).some(base => notes.every(n => { const k = partial(n, base); return n > base && k <= 12 && Math.abs(base + 12 * Math.log2(k) - n) < .2; }));
/**
 * The faults of data/fingers.json, and who has no line of his own there: { faults, family }. Each player needs a fingering for each note of each piece in data/band/, or a word why there is none.
 * parts: from bandParts(). facts: data/fingers.json.
 */
export function fingerFaults(parts, facts) {
  const { players, families, sources } = facts, out = new Set(), say = (who, text) => out.add(`${who}: ${text}`), everybody = new Map(parts.map(p => [p.who.id, p.who])), ways = new Set(parts.map(p => wayOf(p.piece, p.own))), rows = [...Object.entries(players), ...Object.entries(families)], used = new Set(rows.flatMap(([, r]) => r.sources ?? []));
  const walk = (v, where) => { if (typeof v === 'string') { if (/[\u2014\u2013]/.test(v)) say(where, 'there is a dash: write two sentences'); } else if (v && typeof v === 'object') for (const [k, w] of Object.entries(v)) walk(w, `${where}.${k}`); };
  for (const [id, r] of Object.entries(sources)) { if (!r.title || !r.publisher || !/^https?:\/\/\S+$/.test(r.url || '')) say(`sources.${id}`, 'needs title, publisher and url'); if (!used.has(id)) say(`sources.${id}`, 'nobody uses it'); }
  for (const [id, r] of rows) {
    walk(r, id); for (const s of r.sources ?? []) if (!sources[s]) say(id, `there is no source ${s}`); if (r.as && !players[r.as]) { say(id, `it has the fingers of ${r.as}, which is not there`); continue; } const full = rowOf({ players: { ...players, [id]: r }, families }, { id }), { kind, words, usual } = full;
    if (!full.sources?.length) say(id, 'needs a source'); if (!kind && !words) say(id, 'needs "words", because it has no fingers to show'); if (usual && !(usual.family && usual.words)) say(id, '"usual" needs the family and the words'); for (const way of [...Object.keys(r.lines ?? {}), ...Object.keys(r.in ?? {}), ...(r.usual?.except ?? [])]) if (!ways.has(way)) say(id, `there is no piece for "${way}"`); for (const place of Object.values(r.in ?? {})) if (!full.positions?.[place]) say(id, `there is no position "${place}"`);
    const all = [r, ...Object.values(r.positions ?? {})].flatMap(({ notes = {}, other = {} }) => [...Object.entries(notes), ...Object.entries(other).flatMap(([name, more]) => more.map(([v]) => [name, v]))]).map(([name, v]) => ({ name, note: midi(name), f: readOne(kind, v) })); for (const { name, note } of all) if (Number.isNaN(note)) say(id, `${name} is no name of a note`);
    if (kind === 'tube') for (const { name, f } of all) for (const k of [...f.down, ...f.half]) if (!TUBES[full.tube]?.parts[k]) say(id, `${name}: this tube has no hole and no key "${k}"`);
    if (kind === 'strings') for (const { name, note, f } of all) { const sounds = midi(full.open[f.on]) + f.at; if (sounds !== note) say(id, `${name}: place ${f.at} on string ${f.on + 1} is another note`); }
    if (/^(valves|slide)$/.test(kind) && all.length && !oneTube(all.map(({ note, f }) => note + longer(kind, f)))) say(id, 'not all its notes are in one tube: look at the valves or at the places of the slide');
  }
  for (const { who, piece, own, page, part } of parts) {
    const h = handsOf(facts, { who, page, part }, piece, own), { lines, kind, usual } = h.row, why = `${piece}: ${who.id}${own ? ', own part' : ''}`; if (!players[who.id] && kind && !usual) say(who.id, 'it has only the fingers of its family, and no word says so');
    if (/^(piano|bars|drum)$/.test(kind)) { const line = lines?.[wayOf(piece, own)]; if (!line) { say(why, `needs a line "${wayOf(piece, own)}" in data/fingers.json`); continue; } const bars = line.split(' '), played = [...h.each], signs = new Set(page.notes.map(n => String(n.sign))); page.row.bars.forEach((b, i) => { const n = b.els.filter(e => e.pitches && signs.has(signOf(e.startChar))).length, m = signsOf(bars[i] ?? '').length; if (n !== m) say(why, `bar ${i + 1} has ${n} notes, and ${m} signs in data/fingers.json`); else if (kind === 'bars') played.splice(0, n).forEach((r, k, all) => { const q = all[k - 1]; if (q && q.f.hand !== r.f.hand && (q.f.hand === 'L' ? q.note - r.note : r.note - q.note) > CROSSED) say(why, `bar ${i + 1}: the left beater plays ${named(q.f.hand === 'L' ? q : r)}, far above the right one, so the arms cross`); }); }); }
    else for (const n of h.notes) if (!n.f && !n.why) say(why, `no fingering for the written note ${named(n)} in data/fingers.json, and no word why`);
  }
  return { faults: [...out], family: [...everybody.keys()].filter(id => !players[id]) };
}

/** All files of the folder: [{ name, file }]. */
export const load = (names = fs.existsSync(FOLDER) ? fs.readdirSync(FOLDER).filter(f => f.endsWith('.json')).map(f => path.join(FOLDER, f)) : []) => names.map(n => ({ name: path.basename(n), file: JSON.parse(fs.readFileSync(n, 'utf8')) }));

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const PARTS = path.join(ROOT, 'data/parts'), named = process.argv.slice(2), isPart = f => path.basename(path.dirname(path.resolve(f))) === 'parts', texts = named.length ? named.filter(isPart) : fs.existsSync(PARTS) ? fs.readdirSync(PARTS).filter(f => f.endsWith('.json')).map(f => path.join(PARTS, f)) : [];
  let m = 0; for (const f of texts) for (const x of partFaults(JSON.parse(fs.readFileSync(f, 'utf8')))) { console.log(`parts/${path.basename(f)}: ${x}`); m++; } if (texts.length) console.log(m ? `${m} faults in the texts of the parts` : `${texts.length} texts of parts, no faults`);
  const BANDS = path.join(ROOT, 'data/ensembles.json'), isBands = f => path.resolve(f) === BANDS; if (fs.existsSync(BANDS) && (!named.length || named.some(isBands))) { const all = new Set(load().flatMap(f => f.file.items.map(i => i.id))), notes = path.join(ROOT, 'data/scores'), bad = ensembleFaults(JSON.parse(fs.readFileSync(BANDS, 'utf8')), all, new Set(fs.existsSync(notes) ? fs.readdirSync(notes).filter(f => f.endsWith('.abc')).map(f => f.slice(0, -4)) : [])); for (const x of bad) console.log(`ensembles: ${x}`); m += bad.length; if (!bad.length) console.log('ensembles, no faults'); }
  const PLAY = path.join(ROOT, 'data/play'), isPlay = f => path.dirname(path.resolve(f)) === PLAY, guides = named.length ? named.filter(isPlay) : fs.existsSync(PLAY) ? fs.readdirSync(PLAY).map(f => path.join(PLAY, f)) : [];
  if (guides.length) { const all = new Set(load().flatMap(f => f.file.items.map(i => i.id))), moves = new Set(JSON.parse(fs.readFileSync(path.join(PLAY, 'body.json'), 'utf8')).exercises.map(e => e.id)); let k = 0; for (const f of guides) for (const x of playFaults(JSON.parse(fs.readFileSync(f, 'utf8')), all, moves)) { console.log(`play/${path.basename(f)}: ${x}`); k++; } console.log(k ? `${k} faults in the guides` : `${guides.length} files of guides, no faults`); m += k; }
  const BAND = path.join(ROOT, 'data/band'), FINGERS = path.join(ROOT, 'data/fingers.json'), isBand = f => path.dirname(path.resolve(f)) === BAND || path.resolve(f) === FINGERS; if (!named.length || named.some(isBand)) { const all = new Map(load().flatMap(f => f.file.items.map(i => [i.id, i]))), bad = await bandFaults(all, JSON.parse(fs.readFileSync(path.join(ROOT, 'data/sounds.json'), 'utf8'))); for (const x of bad) console.log(`band: ${x}`); m += bad.length; if (!bad.length) console.log('the pieces for a band, no faults');
    const { faults: wrong, family } = fingerFaults(await bandParts(all), JSON.parse(fs.readFileSync(FINGERS, 'utf8'))); for (const x of wrong) console.log(`fingers: ${x}`); for (const id of family) console.log(`fingers: ${id} has no line of its own, so the page shows the usual way of its family`); m += wrong.length; if (!wrong.length) console.log('the fingers of all players in all pieces, no faults'); }
  const other = f => !isPart(f) && !isBands(f) && !isPlay(f) && !isBand(f); if (named.length && !named.some(other)) process.exit(m ? 1 : 0);
  const LANDS = path.join(ROOT, 'data/regions.json'); if (!named.length) { const bad = regionFaults(JSON.parse(fs.readFileSync(LANDS, 'utf8')), new Map(load().flatMap(f => f.file.items.map(i => [i.id, i.home?.region])))); for (const x of bad) console.log(`regions: ${x}`); m += bad.length; if (!bad.length) console.log('regions, no faults'); }
  const own = named.filter(other), files = load(own.length ? own : undefined), ids = new Set([...files, ...(own.length ? load() : [])].flatMap(f => f.file.items.map(i => i.id)));
  let n = 0; for (const { name, file } of files) for (const f of faults(file, ids)) { console.log(`${name}: ${f}`); n++; }
  console.log(n ? `${n} faults` : `${files.reduce((k, f) => k + f.file.items.length, 0)} instruments, no faults`); process.exit(n || m ? 1 : 0);
}
