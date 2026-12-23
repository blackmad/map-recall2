// The arrival card, drawn by the overlay instead of the canvas (design
// rethink 2026-12-17, UI option 2: one renderer for cards, arrival first).
// The game builds the model (game/arrivalCard.ts) and binds the keys; this
// draws it and reports taps back. One headline (the place on an enamel
// plaque), one reward (the signs earned), one copper action.
import { useState } from 'react';
import type { ArrivalActionId, ArrivalCardModel } from '../game/arrivalCard.ts';
import { useT } from '../../i18n/useT.ts';

export function EnamelSign({ name, small = false }: { name: string; small?: boolean }) {
  return (
    <span className={`enamel-sign${small ? ' small' : ''}`} title={name}>
      <span className="enamel-sign-screw" aria-hidden="true" />
      <span className="enamel-sign-name">{name}</span>
      <span className="enamel-sign-screw" aria-hidden="true" />
    </span>
  );
}

export function ArrivalCard({
  model,
  compact,
  onAction,
}: {
  model: ArrivalCardModel;
  compact: boolean;
  onAction: (id: ArrivalActionId) => void;
}) {
  const t = useT();
  const [open, setOpen] = useState(false);
  const { details } = model;
  const hasDetails = !!(details.ribbon || details.run || details.visit || details.knowledge.length || details.best || details.settings);
  return (
    <div className={`arrival-scrim${compact ? ' compact' : ''}`}>
      <section id="arrival-card" className={`arrival-card${model.variant ? ` ${model.variant}` : ''}`} aria-live="polite" aria-label={model.header}>
        <div className="arrival-kicker">{model.header}</div>
        <h2 className="arrival-place enamel-plaque enamel-framed">{model.place}</h2>
        {model.fromTo ? <div className="arrival-from-to">{model.fromTo}</div> : null}

        {model.variant === 'delivery' && !model.signs.length && !model.ink ? null : <div className="arrival-reward">
          <div className="arrival-signs">
            {model.met && !model.signs.length ? null : <div className="arrival-label">{t('arrival.signsEarned')}</div>}
            {model.signs.length ? (
              <div className="arrival-sign-strip">
                {model.signs.map(name => <EnamelSign key={name} name={name} small />)}
                {model.moreSigns > 0 ? <span className="arrival-more">+{model.moreSigns}</span> : null}
              </div>
            ) : model.met ? null : (
              <p className="arrival-none">{t(model.variant === 'delivery' ? 'delivery.noSigns' : 'arrival.noSigns')}</p>
            )}
            {model.met ? (
              <>
                <div className="arrival-label">{t('arrival.streetsMet')}</div>
                <div className="arrival-sign-strip" id="arrival-met">
                  {model.met.signs.map(name => <EnamelSign key={name} name={name} small />)}
                  {model.met.more > 0 ? <span className="arrival-more">+{model.met.more}</span> : null}
                </div>
              </>
            ) : null}
          </div>
          {model.ink ? (
            <svg
              className="arrival-ink"
              viewBox={`0 0 ${model.ink.width} ${model.ink.height}`}
              width={model.ink.width}
              height={model.ink.height}
              role="img"
              aria-label={t('arrival.inkedRoute')}
            >
              <path d={model.ink.d} className="arrival-ink-line" />
              <circle cx={model.ink.start.x} cy={model.ink.start.y} r={3.5} className="arrival-ink-start" />
              <circle cx={model.ink.end.x} cy={model.ink.end.y} r={5} className="arrival-ink-end" />
            </svg>
          ) : null}
        </div>}

        {model.story ? (
          <div className="arrival-story">
            {model.story.photoUrl ? <img src={model.story.photoUrl} alt="" className="arrival-photo" /> : null}
            <div>
              <div className="arrival-label">{model.story.kicker}</div>
              <p>{model.story.text}</p>
            </div>
          </div>
        ) : null}

        {model.stamp ? (
          <div className="arrival-stamp">
            <span className="arrival-stamp-seal" aria-hidden="true">★</span>
            <span>{t('arrival.stamp', { name: model.stamp.name })}{model.stamp.more > 0 ? ` +${model.stamp.more}` : ''}</span>
          </div>
        ) : null}

        {model.numbers ? (
          <div className="arrival-numbers">
            {model.numbers.split('  ·  ').map((part, index) => (
              <span key={index}>{index ? '  ·  ' : ''}<span className="arrival-number">{part}</span></span>
            ))}
          </div>
        ) : null}

        {hasDetails ? (
          <div className={`arrival-details${open ? ' open' : ''}`}>
            <button type="button" className="arrival-details-toggle" aria-expanded={open}
              onPointerDown={event => event.preventDefault()}
              onClick={() => setOpen(value => !value)}>
              {open ? t('arrival.hideDetails') : t('arrival.details')}
            </button>
            {open ? (
              <div className="arrival-details-body">
                {details.ribbon ? (
                  <div className="arrival-ribbon" style={{ borderColor: details.ribbon.color }}>
                    <strong style={{ color: details.ribbon.color }}>{details.ribbon.label}</strong>
                    <span> {Math.round(details.ribbon.score * 100)} %</span>
                    <span className="arrival-axes">
                      {details.ribbon.axes.map(axis => `${axis.label} ${Math.round(axis.value * 100)} %`).join('  ·  ')}
                    </span>
                  </div>
                ) : null}
                {details.run ? <p><span className="arrival-label inline">{t('ride.arrival.run')}</span> {details.run}</p> : null}
                {details.visit ? <p>{details.visit}</p> : null}
                {details.knowledge.map(line => <p key={line}>{line}</p>)}
                {details.best ? <p className="arrival-best">{details.best}</p> : null}
                {details.settings ? <p className="arrival-settings">{details.settings}</p> : null}
              </div>
            ) : null}
          </div>
        ) : null}

        <div className="arrival-actions">
          {model.actions.map(action => (
            <button
              key={action.id}
              type="button"
              data-arrival-action={action.id}
              className={action.primary ? 'arrival-action primary enamel-start' : 'arrival-action quiet'}
              // A mouse click must not leave the button focused: ENTER is the game's key for Next, and a
              // focused button would take it as a second click.
              onPointerDown={event => event.preventDefault()}
              onClick={() => onAction(action.id)}
            >
              {action.key && !compact ? <kbd>{action.key}</kbd> : null}
              <span>{action.caption}</span>
            </button>
          ))}
        </div>
      </section>
    </div>
  );
}
