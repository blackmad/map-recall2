// A versioned log of changed boxes (lane hitch-bases-baked 2026-11-30, ownGround/baseStamp.ts `?basesIdleSkip`): the
// tunnel cuts, the decks and the resident water each say what they changed and where, so a reader that took the version
// can ask whether anything over its own box changed since, instead of treating every change as global.

/** Kept entries; a reader older than the oldest kept one is told "changed". */
export const CHANGE_LOG_MAX = 4096;

export class ChangeLog {
  /** Bumped by every `note`. */
  version = 0;
  private readonly entries: { v: number; x0: number; y0: number; x1: number; y1: number }[] = [];
  constructor(private readonly max = CHANGE_LOG_MAX) {}

  /** Something over [x0, x1] × [y0, y1] changed; returns the new version. */
  note(x0: number, y0: number, x1: number, y1: number): number {
    this.entries.push({ v: ++this.version, x0, y0, x1, y1 });
    if (this.entries.length > this.max) this.entries.splice(0, this.entries.length - this.max);
    return this.version;
  }

  /** Whether a change over the box was noted after `version`. */
  changedSince(version: number, x0: number, y0: number, x1: number, y1: number): boolean {
    if (version >= this.version) return false;
    const e = this.entries;
    if (!e.length || e[0].v > version + 1) return true;
    for (let i = e.length - 1; i >= 0 && e[i].v > version; i--) {
      const b = e[i];
      if (b.x0 <= x1 && b.x1 >= x0 && b.y0 <= y1 && b.y1 >= y0) return true;
    }
    return false;
  }
}
