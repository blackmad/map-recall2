// Which part of a buffer goes to the graphics card. Without a range three sends the whole array again, and on the phone
// ride of 31 Dec 2026 that was 240 of 550 MB in 25 s: a chunk's 145 kB of building states for one hidden house, and
// 16 kB of tree places for a kind of tree with none in view.

interface Uploaded { updateRanges?: { start: number; count: number }[]; addUpdateRange?(start: number, count: number): void; clearUpdateRanges?(): void; needsUpdate: boolean }

/** More separate parts than this go as one, from the first to the last: every part is a call of its own. */
export const MAX_PARTS = 8;

/** The first `count` numbers changed and nothing beyond them is drawn. With none there is nothing to send. */
export function uploadFirst(attribute: Uploaded, count: number): void {
  if (count <= 0) return;
  attribute.clearUpdateRanges?.();
  attribute.addUpdateRange?.(0, count);
  attribute.needsUpdate = true;
}

/**
 * `count` numbers from `start` changed, on top of what still waits to be sent. Every change of the attribute has to come
 * through here: one that only sets `needsUpdate` would be left out as long as a part waits.
 */
export function uploadPart(attribute: Uploaded, start: number, count: number): void {
  if (count <= 0) return;
  attribute.needsUpdate = true;
  const parts = attribute.updateRanges;
  if (!parts || !attribute.addUpdateRange) return;
  const last = parts[parts.length - 1];
  if (last && start <= last.start + last.count && start + count >= last.start) {
    const end = Math.max(last.start + last.count, start + count);
    last.start = Math.min(last.start, start); last.count = end - last.start;
    return;
  }
  attribute.addUpdateRange(start, count);
  if (parts.length <= MAX_PARTS) return;
  let from = Infinity, to = 0;
  for (const p of parts) { from = Math.min(from, p.start); to = Math.max(to, p.start + p.count); }
  attribute.clearUpdateRanges?.();
  attribute.addUpdateRange(from, to - from);
}
