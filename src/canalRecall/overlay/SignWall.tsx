// The sign wall (design rethink 2026-12-17): the names you know as the blue
// enamel signs you own, grouped by buurt, beside greyed gaps for the streets
// of that buurt you have not earned yet. signWall.ts shapes it.
import { useEffect, useMemo, useState } from 'react';
import type { KnowledgeItem } from '../knowledgeReview.ts';
import { loadSignWallStreets, signWall, ELSEWHERE, type SignWallStreets } from '../signWall.ts';
import { useKnowledgeMapGeometry } from './KnowledgeMap.tsx';
import { EnamelSign } from './ArrivalCard.tsx';
import { useT } from '../../i18n/useT.ts';

/** Groups shown before "Show all buurten". */
const FIRST_GROUPS = 6;

export function SignWall({ items }: { items: readonly KnowledgeItem[] }) {
  const t = useT();
  const geometry = useKnowledgeMapGeometry();
  const [streets, setStreets] = useState<SignWallStreets | null>(null);
  const [all, setAll] = useState(false);
  useEffect(() => {
    let live = true;
    loadSignWallStreets().then(data => { if (live) setStreets(data); });
    return () => { live = false; };
  }, []);
  const groups = useMemo(() => signWall(items, geometry, streets), [items, geometry, streets]);
  if (!groups.length) return null;
  const owned = groups.reduce((sum, group) => sum + group.owned.length, 0);
  const shown = all ? groups : groups.slice(0, FIRST_GROUPS);
  return (
    <section className="sign-wall" aria-labelledby="sign-wall-title">
      <header className="sign-wall-head">
        <h2 id="sign-wall-title">{t('signWall.title')}</h2>
        <p>{owned === 1 ? t('signWall.count.one', { count: owned }) : t('signWall.count.other', { count: owned })}</p>
      </header>
      <div className="sign-wall-groups">
        {shown.map(group => (
          <div className="sign-wall-group" key={group.buurt || '-'}>
            <h3>
              {group.buurt === ELSEWHERE ? t('signWall.elsewhere') : group.buurt}
              {group.total > group.owned.length ? <span> {group.owned.length} / {group.total}</span> : null}
            </h3>
            <div className="sign-wall-signs">
              {group.owned.map(sign => <EnamelSign key={sign.key} name={sign.name} small />)}
              {group.gaps.map(name => (
                <span className="enamel-sign small gap" key={`gap-${name}`} title={t('signWall.gap')} aria-label={t('signWall.gap')}>
                  <span className="enamel-sign-screw" aria-hidden="true" />
                  <span className="enamel-sign-name">{name}</span>
                  <span className="enamel-sign-screw" aria-hidden="true" />
                </span>
              ))}
              {group.moreGaps > 0 ? <span className="sign-wall-more">{t('signWall.more', { count: group.moreGaps })}</span> : null}
            </div>
          </div>
        ))}
      </div>
      {groups.length > FIRST_GROUPS ? (
        <button type="button" className="sign-wall-all" onClick={() => setAll(value => !value)}>
          {all ? t('signWall.fewer') : t('signWall.all', { count: groups.length })}
        </button>
      ) : null}
    </section>
  );
}
