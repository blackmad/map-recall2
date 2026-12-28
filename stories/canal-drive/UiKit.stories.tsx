import type { Meta, StoryObj } from '@storybook/react-vite';
import '../../public/canal-drive/css/enamel.css';
import '../../public/canal-drive/css/ride-hud.css';
import '../../public/canal-drive/css/ui.css';
import { GoalPlate } from '../../src/canalRecall/overlay/GoalPlate.tsx';
import { NoticeCard } from '../../src/canalRecall/overlay/NoticeCard.tsx';
import { StreetSign } from '../../src/canalRecall/overlay/StreetSign.tsx';
import type { NoticeCardModel } from '../../src/canalRecall/game/noticeCard.ts';

// Every shared piece on one page, and the cards of a ride (DESIGN.md, "One language" and "The riding screen").
const meta = { title: 'Canal Recall/UI kit', parameters: { layout: 'fullscreen' } } satisfies Meta;
export default meta;
type Story = StoryObj;

const street = { position: 'fixed' as const, inset: 0, background: 'linear-gradient(#7fb0e6 45%, #7d9464 45%)' };
const phone = { viewport: { value: 'mobile2', isRotated: false } };
const landmark: NoticeCardModel = {
  kind: 'landmark', label: '', name: 'Concertgebouw', lines: 0, photoUrl: '', more: 'More',
  body: 'At the opening night in 1888, 120 musicians and 500 singers stood on the stage at once.',
  action: { label: 'Noticed', done: false }, inline: false, stamped: false, opacity: 1, place: { left: 0, bottom: 0, maxWidth: 480 },
};
const notice = (change: Partial<NoticeCardModel>, globals?: Story['globals']): Story => ({
  globals, render: () => <div style={street}><NoticeCard model={{ ...landmark, ...change }} onOpen={() => {}} onClose={() => {}} onAction={() => {}} /></div>,
});

export const Pieces: Story = {
  render: () => (
    <div style={{ ...street, display: 'grid', placeItems: 'center' }}>
      <section className="ui-card" style={{ width: 360, padding: 24, display: 'grid', gap: 14 }}>
        <h2 className="ui-title" style={{ margin: 0 }}>A card title</h2>
        <span className="ui-label">A label</span>
        <StreetSign sign={{ name: 'Westermarkt', sub: 'corner Prinsengracht' }} size="large" />
        <StreetSign sign={{ name: 'Spui' }} size="medium" />
        <StreetSign sign={{ name: 'Overtoom' }} size="small" />
        <GoalPlate sign={{ name: 'Amsterdam Tulip Museum' }} />
        <button type="button" className="ui-button primary">The next step <kbd>P</kbd></button>
        <button type="button" className="ui-button">Another way <kbd>M</kbd></button>
        <span className="ui-numbers">11:33  ·  16 km  ·  3 of 5 named</span>
      </section>
    </div>
  ),
};
export const PlaceCard: Story = notice({});
export const PlaceCardPhone: Story = notice({ place: { left: 0, bottom: 0, maxWidth: 414 } }, phone);
/** The longest a story may be: the card grows, nothing is cut. */
export const PlaceCardLongStoryPhone: Story = notice({
  place: { left: 0, bottom: 0, maxWidth: 414 }, name: 'Museum Ons\' Lieve Heer op Solder',
  body: 'Behind the front door of this canal house lies a whole Catholic church, spread over the attics of three houses. From 1663 people came here to pray in secret, because the city had forbidden Catholics to hold services where anyone in the street could see.',
}, phone);
export const PlaceCardShortPhone: Story = notice({ inline: true, name: 'Museum Ons\' Lieve Heer op Solder', place: { left: 0, bottom: 0, maxWidth: 414 } }, phone);
export const Neighbourhood: Story = notice({ kind: 'neighbourhood', label: 'Entering neighbourhood', name: 'Prinses Irenebuurt e.o.', body: '', action: null, more: '' });
export const NeighbourhoodStamped: Story = notice({ kind: 'neighbourhood', label: 'Passport stamp', name: 'Oostelijk Havengebied', body: '3 of 9 places', action: null, more: '', stamped: true, place: { left: 12, bottom: 200, maxWidth: 390 } }, phone);
