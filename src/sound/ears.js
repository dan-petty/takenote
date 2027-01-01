// The ears of a room, from the press of the visitor until he leaves: the microphone (microphone.js), the thread that finds notes in it (hearing.js), and the one clock that joins both with the music (perform.js).
// The browser asks once, so the microphone stays open from one piece to the next, and a red sign of the room says so all the time. What comes in while nobody needs it is thrown away at once.
import { median } from '../core/marks.js';
import { earFor, openEar } from './hearing.js';
import { ask, listen } from './microphone.js';

const LATE = 1, TOO_LONG = 4 /* when the answers of the thread come so many seconds late for so many seconds, this device is too slow. After the count it is late for a moment, because it has the whole count to catch up */, NEVER = 10 /* seconds: then the microphone does not start any more */, SETTLED = .6 /* seconds: before that the clock of a sound that has just begun is not sure */, HOUR = 3600;
const over = stream => { for (const t of stream?.getTracks() ?? []) t.stop(); };

export class Ears {
  /** changed(why): the microphone is open now, and why is undefined, or it was closed: see off() in microphone.js, and 'slow' for a device that cannot follow, 'broke' for a thread that stopped. tools: a test gives its own. */
  constructor(changed = () => {}, tools = { ask, listen, openEar }) { Object.assign(this, { changed, tools, mic: null, ear: null, now: null, job: 0 }); }
  get on() { return !!this.mic; }
  /** Only after a press: now the browser asks the visitor. Promises true, or false when somebody closed it before it was open. An error has its words in words() of microphone.js. other: a phone that gives nothing but zeros is asked once more, with the other echo. */
  async open(echo = false, other = true) {
    const job = ++this.job, gone = () => job !== this.job, { tools } = this; let stream = null, mic = null, late, alive, dead; const sound = new Promise(done => { alive = () => done(true); dead = () => done(false); });
    try {
      stream = await tools.ask(echo); if (!gone()) this.ear ??= await tools.openEar(); if (gone()) { over(stream); return false; }
      const start = async () => { mic = await tools.listen(stream, { on: (block, at) => { if (block.some(v => v !== 0)) alive(); this.take(block, at); }, off: why => { alive(); this.close(why); }, silent: dead }); return mic && sound; }, never = new Promise((_, no) => { late = setTimeout(() => no(new Error('The microphone did not start.')), NEVER * 1000); }), lives = await Promise.race([start(), never]);
      if (gone() || !mic) { mic?.close(); return false; } if (!lives && other) { mic.close(); return await this.open(!echo, false); } this.mic = mic; this.behind = null; this.changed(); return true;
    } catch (e) { mic?.close(); over(stream); if (!gone()) this.close(); throw e; } finally { clearTimeout(late); }
  }
  /** Closes all of it, and forgets what it heard. */
  close(why) { this.job++; const { mic, ear, now } = this; this.mic = this.ear = this.now = null; mic?.close(); ear?.end(); if (why) { now?.off?.(why); this.changed(why); } }
  /** The next samples of the microphone. */
  take(block, at) { const s = this.now; if (!s || !this.mic) return; const end = at + block.length / this.mic.rate; this.send(s, { block, at }, [block.buffer]).then(ok => { if (ok) this.follow(end); }); }
  /** Does the thread keep up with the sound? end: the second of the sound that it has just told of. */
  follow(end) { const now = performance.now(); if (this.mic.at(now) - end < LATE) this.behind = null; else if (now - (this.behind ??= now) > 1000 * TOO_LONG) this.close('slow'); }
  /** Sends a message of a session, and gives its answer to the one who listens now. Promises true when it was heard. */
  async send(s, message, more) { try { const a = await this.ear.send(message, more); if (this.now !== s) return false; if (a.looks.some(l => l.midi !== null)) this.mic.heard(); s.hear(a); return true; } catch { if (this.now === s) this.close('broke'); return false; } }
  /** player, midis: see earFor() of hearing.js. hear(answer): each answer. off(why): the microphone was closed. */
  session({ player, midis, hear, off }) { const s = this.now = { hear, off }; this.behind = null; this.send(s, { make: { rate: this.mic.rate, ...earFor(player, midis) } }); return s; }
  /** One long note, and the seconds begin now. */
  note({ midi, ...more }) { this.send(this.session({ midis: [midi], ...more }), { begin: { zero: this.mic.at(performance.now()), clicks: [], notes: [{ t: 0, d: HOUR, midi }] } }); }
  /**
   * A piece with the band, in the seconds of the piece. notes: [{ t, d, midi }]. clicks: when the clicks of the count come. lead: seconds of sound before second 0, as perform() gets it. Returns:
   * echo: for perform(), so that the ear knows what the loudspeaker plays. look(play): once in each picture. It compares the clock of the music with the one of the microphone during the count, and the middle of all looks counts, because one look can be wrong. end(): promises that all was heard. lost(): the part of the sound that never came, because the device was too busy.
   */
  piece({ notes, clicks, lead, ...more }) {
    const s = this.session({ midis: notes.map(n => n.midi), ...more }), looks = [], last = clicks.at(-1), { mic } = this, holes = mic.holes, from = mic.at(performance.now()); let begun = false;
    return {
      lost: () => (mic.holes - holes) * 1024 / mic.rate / Math.max(1, mic.at(performance.now()) - from),
      echo: (tape, at, rate) => { if (this.now === s) this.send(s, { tape, at: at - lead, rate }, [tape.buffer]); },
      look: play => { if (begun || this.now !== s || play.waiting) return; const now = performance.now(), t = play.heard(now); if (t < SETTLED - lead) return; looks.push(this.mic.at(now) - t); if (t < last) return; begun = true; this.send(s, { begin: { zero: median(looks), clicks, notes: notes.map(({ t, d, midi }) => ({ t, d, midi })) } }); },
      end: async () => { await this.send(s, { end: true }); if (this.now === s) this.now = null; },
    };
  }
  /** Nobody needs the sound any more, and the thread forgets what it has. The microphone stays open for the next piece. */
  rest() { if (this.now) this.ear.send({ end: true }).catch(() => { /* a thread that stopped has nothing any more */ }); this.now = null; }
}
