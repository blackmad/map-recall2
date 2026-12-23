/** A place you ride past, or a neighbourhood you ride into: one paper card at the bottom of the screen (DESIGN.md). */
import { useEffect, useRef } from 'react';
import { drawPassportStamp } from '../game/freeRideCollectionDraw.ts';
import type { NoticeCardModel } from '../game/noticeCard.ts';
import { StreetSign } from './StreetSign.tsx';
import { useT } from '../../i18n/useT.ts';

const SEAL = 72;

function Seal() {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = ref.current, ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;
    const ratio = window.devicePixelRatio || 1;
    canvas.width = canvas.height = SEAL * ratio;
    ctx.scale(ratio, ratio);
    drawPassportStamp(ctx, SEAL / 2, SEAL / 2, SEAL / 2 - 4, 'Stamped', 1, getComputedStyle(canvas).fontFamily);
  }, []);
  return <canvas ref={ref} className="notice-seal" aria-hidden="true" />;
}

export function NoticeCard({ model, onOpen, onClose, onAction }: {
  model: NoticeCardModel; onOpen: () => void; onClose: () => void; onAction: () => void;
}) {
  const t = useT();
  const opens = model.kind === 'landmark';
  const { left, bottom, maxWidth } = model.place;
  return (
    <section
      id="notice-card"
      className={`ui-card notice-card ${model.kind}${model.inline ? ' inline' : ''}${opens ? ' opens' : ''}`}
      style={{ left, bottom, maxWidth, opacity: model.opacity }}
      aria-label={model.name}
      onClick={opens ? onOpen : undefined}
    >
      {model.photoUrl ? <img className="notice-photo" src={model.photoUrl} alt="" /> : null}
      <div className="notice-words">
        {model.label ? <p className="ui-label">{model.label}</p> : null}
        {opens ? <h2 className="notice-name">{model.name}</h2> : <StreetSign sign={{ name: model.name }} size="medium" />}
        {model.body ? <p className="notice-body" style={{ WebkitLineClamp: model.lines }}>{model.body}</p> : null}
        {model.action || model.more ? (
          <div className="notice-foot">
            {model.action ? (
              <button type="button" className="ui-button" data-notice-action aria-pressed={model.action.done}
                onClick={event => { event.stopPropagation(); onAction(); }}>{model.action.label}</button>
            ) : null}
            {model.more ? <button type="button" className="notice-more" onClick={event => { event.stopPropagation(); onOpen(); }}>{model.more}</button> : null}
          </div>
        ) : null}
      </div>
      {model.stamped ? <Seal /> : null}
      {opens ? (
        <button type="button" className="notice-close" aria-label={t('help.close')} onClick={event => { event.stopPropagation(); onClose(); }}>
          <svg viewBox="0 0 12 12" aria-hidden="true"><path d="M2 2l8 8M10 2l-8 8" /></svg>
        </button>
      ) : null}
    </section>
  );
}
