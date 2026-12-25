/**
 * The card of a clicked shop: what the business is, whether it is open, and links to it; the building it stands in
 * comes second. Drawn by the overlay, not the canvas, because its links must be links. The game builds the model
 * (game/shopRuntime.ts); nothing here is guessed: a line the data does not have is not there.
 */
import { useState } from 'react';
import type { ShopCardModel, ShopLink } from '../shopDirectory/card.ts';
import { useT } from '../../i18n/useT.ts';

export interface ShopCardBox { left: number; bottom: number; width: number; maxHeight: number }

export function ShopCard({ model, box, onClose }: { model: ShopCardModel; box?: ShopCardBox; onClose: () => void }) {
  const t = useT();
  // The key travels with the choice, so a next shop starts folded.
  const [openFor, setOpenFor] = useState('');
  const open = openFor === model.key;
  const label = (link: ShopLink): string => link.id === 'website' ? (link.chain ? t('shop.chainSite', { site: link.site ?? '' }) : link.site ?? '')
    : link.id === 'wikipedia' ? (link.chain ? t('shop.wikipediaChain') : 'Wikipedia') : link.id === 'maps' ? 'Google Maps' : 'OpenStreetMap';
  const { hours } = model;
  return (
    <section id="shop-card" className={`shop-card${model.compact ? ' compact' : ''}`} aria-label={model.name}
      style={box ? { left: box.left, bottom: box.bottom, width: box.width, maxHeight: box.maxHeight } : undefined}>
      <button type="button" className="shop-card-close" aria-label={t('shop.close')} onPointerDown={event => event.preventDefault()} onClick={onClose}>×</button>
      {model.kind ? <div className="shop-card-kind">{model.kind}</div> : null}
      <h2 className="shop-card-name">{model.name}</h2>
      {model.address ? <p className="shop-card-address">{model.address}</p> : null}
      {model.line ? <p className="shop-card-line">{model.line}</p> : null}
      {hours ? (
        <p className="shop-card-hours">
          <strong className={hours.state}>{t(hours.state === 'open' ? 'shop.open' : 'shop.closed')}</strong>
          {hours.today ? <span>{t('shop.today', { hours: hours.today })}</span> : hours.state === 'closed' ? <span>{t('shop.closedToday')}</span> : null}
        </p>
      ) : null}
      {model.links.length ? (
        <nav className="shop-card-links" aria-label={t('shop.links')}>
          {model.links.map((link, index) => (
            <a key={link.id} className={index === 0 && link.id === 'website' ? 'primary' : undefined} data-shop-link={link.id}
              href={link.href} target="_blank" rel="noopener noreferrer">{label(link)}</a>
          ))}
        </nav>
      ) : null}
      {model.held ? <p className="shop-card-held">{t(model.held === 'delivery' ? 'shop.heldDelivery' : 'shop.heldStreet')}</p> : null}
      {model.building ? (
        <div className={`shop-card-building${open ? ' open' : ''}`}>
          <button type="button" aria-expanded={open} onPointerDown={event => event.preventDefault()} onClick={() => setOpenFor(open ? '' : model.key)}>
            <span className="shop-card-building-label">{t('shop.building')}</span>
            <span className="shop-card-building-text">{model.building.text}</span>
          </button>
          {open && model.building.href ? <a href={model.building.href} target="_blank" rel="noopener noreferrer">{t('shop.buildingArticle')}</a> : null}
        </div>
      ) : null}
    </section>
  );
}
