/** Says when a download has stood still for `limitMs`. Ticked about once a second. */
export class StallClock {
  private mark: string | null = null;
  private since = 0;
  private last = 0;

  constructor(private readonly limitMs: number) {}

  /** `mark` changes whenever anything arrives; null when nothing is loading. */
  tick(now: number, mark: string | null): boolean {
    // a long gap between ticks means the phone put the app to sleep: that time does not count
    const slept = now - this.last > 4000;
    this.last = now;
    if (mark === null || mark !== this.mark || slept) {
      this.mark = mark;
      this.since = now;
      return false;
    }
    if (now - this.since < this.limitMs) return false;
    this.since = now;
    return true;
  }
}
