/**
 * The delivery shift's one panel: the bag's paper ticket (gameplay pass 3,
 * 2026-12-22). The address on enamel, one line of directions, one quiet help
 * button (H). A help answer takes the directions' place; at the door the
 * customer speaks there and the earned sign is marked.
 */
import { useT } from '../../i18n/useT.ts';
import type { DeliveryHud } from './store.ts';

export function DeliveryTicket({ hud, onHelp }: { hud: DeliveryHud; onHelp: () => void }) {
  const t = useT();
  return (
    <aside className={`delivery-ticket${hud.compact ? ' compact' : ''}${hud.door ? ' door' : ''}${hud.needle ? ' needle' : ''}`} aria-live="polite">
      {/* A new bag drops in: the key restarts the animation. */}
      <div className="delivery-ticket-paper" key={hud.address}>
        <p className="delivery-ticket-kicker">{hud.kicker}</p>
        <p className="delivery-ticket-address" data-delivery-address>
          <span className={`delivery-ticket-sign enamel-plaque${hud.address.split(' ').some(word => word.length > 16) ? ' long' : ''}`}>{hud.address}</span>
          <span className="delivery-ticket-corner">{hud.door?.sign ? `✓ ${t('delivery.door.sign')}` : hud.corner}</span>
        </p>
        <p className="delivery-ticket-line" data-delivery-line>{hud.door ? hud.door.line : hud.answer || hud.directions}</p>
        {hud.help ? (
          <button
            type="button"
            className="delivery-ticket-help"
            data-delivery-help
            // Keep focus on the game, as the arrival card's buttons do.
            onPointerDown={event => event.preventDefault()}
            onClick={onHelp}
          >
            {hud.compact ? null : <kbd>H</kbd>}
            {hud.help}
          </button>
        ) : null}
      </div>
    </aside>
  );
}
