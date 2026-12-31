/**
 * A place you ride past: a yellow card on the bottom edge of the screen with the place itself standing in it. A
 * neighbourhood you ride into: a white plate with its sign (DESIGN.md, "The riding screen").
 */
import { useEffect, useRef } from 'react';
import { drawPassportStamp } from '../game/freeRideCollectionDraw.ts';
import type { NoticeCardModel } from '../game/noticeCard.ts';
import { pictureStyle } from '../game/placePictures.ts';
import { StreetSign } from './StreetSign.tsx';
import { useT } from '../../i18n/useT.ts';

const SEAL = 72;
/** This far up, in pixels, and a finger is pulling the card open. */
const PULL = 26;
/** The picture may stand this high: a tower rises above the card, but on a phone the turn button stands there. */
const PICTURE = { width: 172, height: 196 }, PICTURE_PHONE = { width: 172, height: 160 };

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
  const picture = model.picture ? pictureStyle(model.picture, maxWidth < 480 ? PICTURE_PHONE : PICTURE) : null;
  // Pulled up, the card opens as it does for More; the click that ends the pull must not open it again.
  const pull = useRef<number | null>(null);
  const canOpen = opens && !!model.more;
  // Two lines and nothing else (an address without a story): the card is only as tall as they are.
  const bare = opens && !model.more && !model.action && !model.picture && !model.photoUrl;
  return (
    <section
      id="notice-card"
      className={`ui-card notice-card ${model.kind}${model.inline ? ' inline' : ''}${canOpen ? ' opens' : ''}${model.picture ? ' pictured' : ''}${bare ? ' bare' : ''}`}
      style={{ left, bottom, ...(opens ? { width: maxWidth } : { maxWidth }), opacity: model.opacity,
        // The words get the room the picture leaves: a tower is narrower than a block.
        ...(picture ? { paddingRight: Math.max(52, parseFloat(picture.width) + 16) } : {}) }}
      aria-label={model.name}
      onClick={canOpen ? () => { if (pull.current !== Infinity) onOpen(); pull.current = null; } : undefined}
      onPointerDown={canOpen ? event => { pull.current = event.clientY; } : undefined}
      onPointerMove={canOpen ? event => {
        if (pull.current === null || pull.current - event.clientY < PULL) return;
        pull.current = Infinity;
        onOpen();
      } : undefined}
      onPointerCancel={() => { pull.current = null; }}
    >
      {model.photoUrl && !model.picture ? <img className="notice-photo" src={model.photoUrl} alt="" /> : null}
      <div className="notice-words">
        {model.label ? <p className="ui-label">{model.label}</p> : null}
        {opens ? <h2 className="notice-name">{model.name}</h2> : <StreetSign sign={{ name: model.name }} size="medium" />}
        {model.body ? <p className="notice-body" style={model.lines ? { WebkitLineClamp: model.lines } : undefined}>{model.body}</p> : null}
        {model.action || model.more ? (
          <div className="notice-foot">
            {model.action ? (
              <button type="button" className="ui-button" data-notice-action aria-pressed={model.action.done}
                onClick={event => { event.stopPropagation(); onAction(); }}>{model.action.label}</button>
            ) : null}
            {model.more ? <button type="button" className="notice-more" onClick={event => { event.stopPropagation(); onOpen(); }}>
                <span>{model.more}</span><svg viewBox="0 0 11 8" aria-hidden="true"><path d="M1 6.5L5.5 2 10 6.5" /></svg>
              </button> : null}
          </div>
        ) : null}
      </div>
      {model.stamped ? <Seal /> : null}
      {picture ? <span className="notice-picture" aria-hidden="true" style={picture} /> : null}
      {opens ? (
        <button type="button" className="notice-close" aria-label={t('help.close')} onClick={event => { event.stopPropagation(); onClose(); }}>
          <svg viewBox="0 0 12 12" aria-hidden="true"><path d="M2 2l8 8M10 2l-8 8" /></svg>
        </button>
      ) : null}
    </section>
  );
}
