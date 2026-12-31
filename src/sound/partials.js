// A tone out of its partials, which can change while it sounds. Plain arithmetic, so that node can test it.

export class Partials {
  /** list: [{ hz, a }]. rise: seconds from silence. */
  constructor(rate, list, rise = .07) { this.rate = rate; this.at = 0; this.all = list.map(({ hz, a }) => ({ hz: Math.min(hz, 18000), to: Math.min(hz, 18000), a: 0, want: Math.abs(a), tau: rise / 3, after: 0, p: 0 })); }
  /** Other pitches or strengths. after: seconds until it begins. tau: seconds until two thirds of the way are done; a partial can have its own. */
  change(list, { after = 0, tau = .02 } = {}) { list.forEach((q, i) => { const o = this.all[i]; if (o) Object.assign(o, { to: Math.min(q.hz ?? o.to, 18000), want: Math.abs(q.a), tau: q.tau ?? tau, after: this.at + after * this.rate }); }); }
  /** All of it has died away, and nothing more will come. */
  get quiet() { return this.all.every(o => o.a < 1e-4 && !o.want && this.at >= o.after); }
  /** The next n samples. Pitch and strength go in straight lines from block to block, and the waves go on without a step. */
  next(n) {
    const x = new Float32Array(n), TAU = 2 * Math.PI; for (const o of this.all) {
      const on = this.at >= o.after, a = o.a + (on ? (o.want - o.a) * (1 - Math.exp(-n / this.rate / o.tau)) : 0), hz = o.hz + (o.to - o.hz) * (1 - Math.exp(-n / this.rate / .012)), w = TAU * o.hz / this.rate, dw = TAU * (hz - o.hz) / this.rate / n, da = (a - o.a) / n;
      if (o.a > 1e-6 || a > 1e-6) for (let i = 0; i < n; i++) x[i] += (o.a + da * i) * Math.sin(o.p + i * (w + dw * i / 2)); o.p = (o.p + n * (w + dw * n / 2)) % TAU; o.a = a; o.hz = hz;
    } this.at += n; return x;
  }
}
