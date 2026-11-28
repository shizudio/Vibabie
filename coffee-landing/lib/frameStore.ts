// Frame cache + loader for the image sequence. DOM-free: the actual fetch/decode is injected.

export type Closable = { close?: () => void };

export type FrameStoreOptions<T extends object> = {
  count: number;
  load: (index: number, signal: AbortSignal) => Promise<T>;
  concurrency: number;
  /** Max decoded frames kept. The wanted window is ±maxDecoded/2 around the target. */
  maxDecoded: number;
  onLoad?: (index: number) => void;
  /** Called once when nothing has loaded and several attempts have failed. */
  onUnavailable?: () => void;
};

export class FrameStore<T extends object> {
  readonly frames = new Map<number, T>();
  private failed = new Set<number>();
  private inflight = new Map<number, AbortController>();
  private target = 0;
  private dir: 1 | -1 = 1;
  private active = false;
  private disposed = false;
  private reportedUnavailable = false;

  private o: FrameStoreOptions<T>;

  constructor(o: FrameStoreOptions<T>) {
    this.o = o;
  }

  /** Frame indexes to load, nearest first (slight preference for the direction of travel). */
  wanted(): number[] {
    const r = Math.floor(this.o.maxDecoded / 2);
    const out: { i: number; key: number }[] = [];
    for (let i = Math.max(0, this.target - r); i <= Math.min(this.o.count - 1, this.target + r); i++) {
      if (this.frames.has(i) || this.inflight.has(i) || this.failed.has(i)) continue;
      const d = Math.abs(i - this.target);
      out.push({ i, key: d + (Math.sign(i - this.target) === -this.dir ? 0.5 : 0) });
    }
    return out.sort((a, b) => a.key - b.key).map((x) => x.i);
  }

  setTarget(i: number) {
    const t = Math.min(this.o.count - 1, Math.max(0, i));
    if (t === this.target) return;
    this.dir = t > this.target ? 1 : -1;
    this.target = t;
    this.evict();
    this.cancelFar();
    this.pump();
  }

  /** Only load while the scene is near the viewport; stop (and abort in-flight work) when it is not. */
  setActive(on: boolean) {
    if (this.active === on) return;
    this.active = on;
    if (on) this.pump();
    else for (const c of this.inflight.values()) c.abort();
  }

  /** Closest decoded frame to `i` (either direction), or null. */
  nearest(i: number): number | null {
    if (this.frames.has(i)) return i;
    let best: number | null = null;
    for (const k of this.frames.keys()) if (best === null || Math.abs(k - i) < Math.abs(best - i)) best = k;
    return best;
  }

  private pump() {
    if (!this.active || this.disposed) return;
    for (const i of this.wanted()) {
      if (this.inflight.size >= this.o.concurrency) break;
      this.start(i);
    }
  }

  private start(i: number) {
    const ctl = new AbortController();
    this.inflight.set(i, ctl);
    this.o
      .load(i, ctl.signal)
      .then((img) => {
        if (this.disposed || ctl.signal.aborted) return (img as Closable).close?.();
        this.frames.set(i, img);
        this.o.onLoad?.(i);
        this.evict();
      })
      .catch(() => {
        if (ctl.signal.aborted || this.disposed) return;
        this.failed.add(i);
        if (!this.frames.size && this.failed.size >= 3 && !this.reportedUnavailable) {
          this.reportedUnavailable = true;
          this.o.onUnavailable?.();
        }
      })
      .finally(() => {
        this.inflight.delete(i);
        this.pump();
      });
  }

  private cancelFar() {
    const r = Math.floor(this.o.maxDecoded / 2) + 2;
    for (const [i, c] of this.inflight) if (Math.abs(i - this.target) > r) c.abort();
  }

  private evict() {
    while (this.frames.size > this.o.maxDecoded) {
      let far = -1;
      let farD = -1;
      for (const k of this.frames.keys()) {
        const d = Math.abs(k - this.target);
        if (d > farD) (farD = d), (far = k);
      }
      (this.frames.get(far) as Closable | undefined)?.close?.();
      this.frames.delete(far);
    }
  }

  dispose() {
    this.disposed = true;
    for (const c of this.inflight.values()) c.abort();
    for (const f of this.frames.values()) (f as Closable).close?.();
    this.frames.clear();
  }
}
