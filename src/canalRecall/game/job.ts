/** A ride with a job (the delivery shift, the stolen-bike chase) asks nothing and has its own goal card. */
export function onJob(game: unknown): boolean {
  const g = game as { _delivery?: unknown; _chase?: unknown };
  return !!(g._delivery || g._chase);
}
