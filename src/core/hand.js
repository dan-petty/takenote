// Finds the beats in the movement of a hand that conducts. The beat is the lowest point, where the movement turns up again: Gehrkens, Essentials in Conducting (1919). No imports, so that node can test it.
/** Parts of the height of the place where the hand moves. RISE: so far it must come up again before the turn counts, and no trembling does that. FALL: so far it must have come down before. EDGE: the turn is timed between two points so far above the lowest one. */
const RISE = .016, FALL = .035, EDGE = .008;
/** A turn after less than this part of the usual time is the rebound of the beat before it. */
const SOON = .45;
/** A turn that comes sooner than DUE of the usual time must be a good part of the usual movement, or it is a rebound or a loop. Later each turn is a beat, because a soft place can begin at once. FIRST: the same in seconds, while there is no usual time. */
const DUE = .75, FIRST = .4, PART = .3;
/** Seconds: a hand that has come down and stands still for so long has beaten, also when it does not come up. */
const STILL = .1;

export class Hand {
  /** high: the height of the place in pixels. */
  constructor(high) { this.high = high; this.usual = 0; this.beaten = this.was = -Infinity; this.clear(); }
  /** The next point begins a new movement: a finger has left the glass. */
  clear() { this.path = []; this.down = false; this.top = this.low = null; }
  /** The hand is at x, y (pixels, y down) at t (seconds). period: the seconds between two beats that the players expect, or 0. Returns the beat that this point shows, { t, size, x, y }, or null. size: how large the movement since the last beat was, as a part of the height. */
  move(t, x, y, period = 0) {
    const p = { t, x, y }, { high, path } = this, was = path.at(-1); if (was && t <= was.t) return null; path.push(p); while (t - path[0].t > 3) path.shift(); this.top ??= p; this.low ??= p;
    if (!this.down) { if (y < this.top.y) this.top = p; if (y - this.top.y > RISE * high) { this.down = true; this.low = p; } return null; }
    if (y > this.low.y + .3) this.low = p; const fall = this.low.y - this.top.y, enough = fall > Math.max(FALL * high, this.low.t - this.beaten < (period ? DUE * period : FIRST) ? PART * this.usual : 0), up = this.low.y - Math.max(y, was.y) /* two points: one alone can be a tremble */, rests = enough && t - this.low.t > STILL && up < EDGE * high;
    if (!rests && up < Math.max(RISE * high, Math.min(.06 * fall, .03 * high))) return null;
    const low = this.low, at = rests ? low.t : this.turn(low); this.down = false; this.top = p; if (!enough || at - this.beaten < SOON * period) return null;
    const since = path.filter(q => q.t >= this.beaten && q.t <= low.t), wide = k => Math.max(...since.map(q => q[k])) - Math.min(...since.map(q => q[k])); this.usual += (fall - this.usual) * (this.beaten < 0 ? 1 : .4); this.was = this.beaten; this.beaten = at; return { t: at, size: Math.hypot(wide('x'), wide('y')) / high, x: low.x, y: low.y };
  }
  /** The middle between the moments just above the lowest point: the point itself can lie between two looks at the hand. */
  turn(low) {
    const y = low.y - EDGE * this.high, i = this.path.indexOf(low), cross = by => { for (let k = i; this.path[k + by]; k += by) { const a = this.path[k], b = this.path[k + by]; if (b.y <= y) return a.t + (b.t - a.t) * (a.y - y) / (a.y - b.y || 1); } return low.t; };
    return (cross(-1) + cross(1)) / 2;
  }
  /** The visitor taps in place of a movement. Returns false for a finger that bounces. */
  tap(t) { if (t - this.beaten < .12) return false; this.was = this.beaten; this.beaten = t; return true; }
  /** The players did not take the last beat: the next one follows the beat before it. */
  slip() { this.beaten = this.was; }
}
