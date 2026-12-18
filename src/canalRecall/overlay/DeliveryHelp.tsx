/**
 * The delivery round's help strip (design rethink 2026-12-17, "Help, so
 * nobody is ever stuck"): one button for the next help step and its cost,
 * and what the last step said. H is the same button on a keyboard.
 */
import type { DeliveryHud } from './store.ts';

export function DeliveryHelp({ hud, onHelp }: { hud: DeliveryHud; onHelp: (step: 'buurt' | 'ask' | 'show') => void }) {
  return (
    <aside className={`delivery-help${hud.compact ? ' compact' : ''}`} aria-live="polite">
      {hud.next ? (
        <button
          type="button"
          className="delivery-help-button"
          data-delivery-help={hud.next.id}
          // Keep focus on the game, as the arrival card's buttons do.
          onPointerDown={event => event.preventDefault()}
          onClick={() => onHelp(hud.next!.id)}
        >
          {hud.compact ? null : <kbd>H</kbd>}
          <span className="delivery-help-label">{hud.next.label}</span>
          <span className="delivery-help-cost">{hud.next.cost}</span>
        </button>
      ) : null}
      {hud.said ? <p className="delivery-help-said">{hud.said}</p> : null}
    </aside>
  );
}
