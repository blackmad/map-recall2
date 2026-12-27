/**
 * The riding screen: the street sign you are on, and one card with where you are going. Nothing else is a card while
 * the wheels turn (David, 2026-12-22, on the delivery round's ten separate plates). The game builds the model
 * (game/rideHud.ts); the minimap stays on the canvas, because it is a picture of the world.
 */
import type { RideHudModel, RideHudSign } from '../game/rideHud.ts';
import { StreetSign } from './StreetSign.tsx';

/** Where you are going, as the red-on-white cycle signs say it. */
function GoalPlate({ sign }: { sign: RideHudSign }) {
  return (
    <span className="goal-plate" title={sign.hidden ? undefined : sign.name} data-sign-hidden={sign.hidden || undefined}>
      <svg viewBox="0 0 26 17" aria-hidden="true">
        <circle cx="5" cy="11.6" r="4.2" /><circle cx="21" cy="11.6" r="4.2" />
        <path d="M5 11.6L9 4.5H18L21 11.6M9 4.5L12.5 11.6H5M12.5 11.6L18 4.5M7.3 3.6H10.6M17 1.8H20.2" />
      </svg>
      <span>{sign.hidden ? '? ? ?' : sign.name}</span>
    </span>
  );
}

export function RideHud({ hud, onHelp }: { hud: RideHudModel; onHelp?: (id: string) => void }) {
  const { here, notes, goal } = hud;
  return (
    <div className={`ride-hud${hud.compact ? ' compact' : ''}${hud.stacked ? ' stacked' : ''}`}>
      {here || notes.length ? (
        <section className="ride-here">
          {hud.lead ? <p className="ride-here-lead ui-label">{hud.lead}</p> : null}
          {here ? (
            <span className={`ride-here-sign${here.reveal ? ' reveal' : ''}`} key={here.hidden ? '?' : here.name}>
              <StreetSign sign={here} />
            </span>
          ) : null}
          {notes.length ? (
            <div className="ride-notes" aria-live="polite">
              {notes.map(note => <p key={note.id} data-ride-note={note.id}>{note.text}</p>)}
            </div>
          ) : null}
        </section>
      ) : null}
      {goal ? (
        <section className="ride-goal" data-ride-goal={goal.kind} key={goal.kind === 'delivery' ? goal.sign.name : goal.kind}>
          <div className="ride-goal-top">
            <span className="ride-goal-label">{goal.label}</span>
            {goal.distance || goal.needleDeg != null ? (
              <span className="ride-goal-distance">
                {goal.needleDeg == null ? null : (
                  <svg className="ride-needle" viewBox="-12 -12 24 24" aria-hidden="true" style={{ transform: `rotate(${goal.needleDeg}deg)` }}>
                    <path d="M0 -11 L7 9 L0 5 L-7 9 Z" />
                  </svg>
                )}
                {goal.distance}
              </span>
            ) : null}
          </div>
          {goal.kind === 'ride' ? <GoalPlate sign={goal.sign} /> : <StreetSign sign={goal.sign} size="medium" />}
          {goal.line ? <p className="ride-goal-line" aria-live="polite">{goal.line}</p> : null}
          {goal.help ? (
            <button
              type="button"
              className="ride-goal-help"
              data-delivery-help={goal.help.id}
              // Keep focus on the game, as the arrival card's buttons do.
              onPointerDown={event => event.preventDefault()}
              onClick={() => onHelp?.(goal.help!.id)}
            >
              {goal.help.label}
              {hud.compact ? null : <kbd>H</kbd>}
            </button>
          ) : null}
        </section>
      ) : null}
    </div>
  );
}
