// The work of one arriving model, spread over frames (signature-landmarks-source.js `_inTurns`).

export interface TurnBudget { yield(since?: number, step?: string): Promise<void> }

/** Small steps share a task up to this, ms: giving the frame back after each would only make the model wait. */
export const TURN_MS = 3;

/** One piece of work; it may answer with the pieces it falls apart into, which run next. */
export type Step = () => void | readonly Step[];

/**
 * Runs `steps` in order and resolves when all ran. With a budget the frame is handed back once steps took `TURN_MS`
 * together; without one (nobody is riding yet) they all run at once. A step that throws rejects, and the rest stay undone.
 */
export async function inTurns(steps: readonly Step[], budget: TurnBudget | null, now: () => number = () => performance.now()): Promise<void> {
  // The frame that brought the model already did the work of taking it in.
  if (budget && steps.length) await budget.yield(now(), 'landmark');
  let since = now();
  const left = [...steps].reverse();
  for (let step = left.pop(); step; step = left.pop()) {
    const parts = step();
    if (Array.isArray(parts)) left.push(...[...parts].reverse());
    if (!budget || now() - since < TURN_MS) continue;
    await budget.yield(since, 'landmark');
    since = now();
  }
}
