import type { CSSProperties } from 'react';
import type { RideHudSign } from '../game/rideHud.ts';
import { longestWord, signLines } from '../game/rideHud.ts';

/** Blue enamel, and only for a place name. The small line is the neighbourhood, as on the real signs. */
export function StreetSign({ sign, size = 'large' }: { sign: RideHudSign; size?: 'large' | 'medium' | 'small' }) {
  if (sign.hidden) {
    return (
      <span className={`street-sign ${size} blank`} data-sign-hidden>
        <span className="street-sign-name">? ? ?</span>
        {sign.sub ? <span className="street-sign-sub">{sign.sub}</span> : null}
      </span>
    );
  }
  return (
    <span className={`street-sign ${size}${size === 'medium' && sign.reveal ? ' reveal' : ''}`} title={sign.name} style={{ '--sign-word': longestWord(sign.name) } as CSSProperties}>
      <span className="street-sign-name">
        {/* The space stays in the text, so the name reads and is found as one. */}
        {(size === 'small' ? [sign.name] : signLines(sign.name)).map((line, i) => <span className="street-sign-line" key={i}>{i ? ` ${line}` : line}</span>)}
      </span>
      {sign.sub ? <span className="street-sign-sub">{sign.sub}</span> : null}
    </span>
  );
}
