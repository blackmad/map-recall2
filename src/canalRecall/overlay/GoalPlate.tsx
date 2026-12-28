import type { CSSProperties } from 'react';
import type { RideHudSign } from '../game/rideHud.ts';

/** Where the ride goes: red on white with a bicycle, like the cycle signs that point the way in the Netherlands. */
export function GoalPlate({ sign }: { sign: RideHudSign }) {
  const text = sign.hidden ? '? ? ?' : sign.name;
  const word = Math.max(...text.split(/[\s-]+/).map(part => part.length));
  return (
    <span className="goal-plate" style={{ '--goal-word': word } as CSSProperties} title={sign.hidden ? undefined : sign.name} data-sign-hidden={sign.hidden || undefined}>
      <svg viewBox="0 0 26 17" aria-hidden="true">
        <circle cx="5" cy="11.6" r="4.2" /><circle cx="21" cy="11.6" r="4.2" />
        <path d="M5 11.6L9 4.5H18L21 11.6M9 4.5L12.5 11.6H5M12.5 11.6L18 4.5M7.3 3.6H10.6M17 1.8H20.2" />
      </svg>
      <span>{text}</span>
    </span>
  );
}
