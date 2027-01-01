/** The pause card: where the ride is going, one copper action, two quiet ones (game/pauseCard.ts says the words). */
import type { PauseActionId, PauseCardModel } from '../game/pauseCard.ts';
import { GoalPlate } from './GoalPlate.tsx';

export function PauseCard({ model, onAction }: { model: PauseCardModel; onAction: (id: PauseActionId) => void }) {
  return (
    <div className={`pause-scrim${model.compact ? ' compact' : ''}`}>
      <section id="pause-card" className="ui-card pause-card" aria-label={model.title}>
        <h2 className="ui-title">{model.title}</h2>
        {model.destination ? (
          <p className="pause-goal">
            <span className="ui-label">{model.destination.label}</span>
            <GoalPlate sign={{ name: model.destination.name }} />
          </p>
        ) : null}
        {model.subtitle ? <p className="pause-goal">{model.subtitle}</p> : null}
        <div className="pause-actions">
          {model.actions.map(action => (
            <button
              key={action.id}
              type="button"
              data-pause-action={action.id}
              className={`ui-button${action.primary ? ' primary' : ''}`}
              // Keep focus on the game: P, M and C are its keys.
              onPointerDown={event => event.preventDefault()}
              onClick={() => onAction(action.id)}
            >
              <span aria-live="polite">{action.caption}</span>
              {model.compact ? null : <kbd>{action.key}</kbd>}
            </button>
          ))}
        </div>
        {model.more?.length ? (
          <div className="pause-more">
            {model.more.map(action => (
              <button key={action.id} type="button" data-pause-action={action.id} className="ui-button" onClick={() => onAction(action.id)}>
                {action.caption}
              </button>
            ))}
          </div>
        ) : null}
        <p className="ui-numbers">{model.stats}</p>
        {model.build ? <p className="pause-build">{model.build}</p> : null}
      </section>
    </div>
  );
}
