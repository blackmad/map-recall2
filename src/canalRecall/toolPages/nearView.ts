/**
 * The building galleries load a model when its card comes near the screen, and let go of the ones farthest behind.
 *
 * Why: manual-landmarks.html asked for all of its 1,700 models as it opened. The page grew past 4 GB before it had
 * loaded half of them, which ends the tab on a phone, and the first card waited its turn among them.
 *
 * A page opened for a few models (`?only=`, the review scripts) stays under KEEP and loads them all, as before.
 */

/** Cards kept loaded. A desktop screen with one screen of margin above and below shows at most about 30. */
export const KEEP = 48;

/** Which loaded cards to let go: out of view, longest unseen first, until `keep` are left. `loaded` runs from the longest unseen to the newest. */
export function toDrop<T>(loaded: Iterable<T>, inView: ReadonlySet<T>, keep = KEEP): T[] {
  const all = [...loaded], over = all.length - keep;
  return over > 0 ? all.filter(item => !inView.has(item)).slice(0, over) : [];
}

export interface NearViewCard { article: Element }

/** Calls `load` for each card as it comes within a screen of the view and `drop` for those let go. */
export function loadNearView<T extends NearViewCard>(cards: readonly T[], load: (card: T) => void, drop: (card: T) => void, keep = KEEP): void {
  if (cards.length <= keep) { for (const card of cards) load(card); return; }
  const byArticle = new Map(cards.map(card => [card.article, card] as const));
  const loaded = new Set<T>(), inView = new Set<T>();
  const watch = new IntersectionObserver(seen => {
    for (const { target, isIntersecting } of seen) {
      const card = byArticle.get(target)!;
      if (!isIntersecting) { inView.delete(card); continue; }
      inView.add(card);
      if (!loaded.delete(card)) load(card);
      loaded.add(card);
    }
    for (const card of toDrop(loaded, inView, keep)) { loaded.delete(card); drop(card); }
  }, { rootMargin: '100% 0px' });
  for (const card of cards) watch.observe(card.article);
}
