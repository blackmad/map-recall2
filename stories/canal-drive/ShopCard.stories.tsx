import { useEffect } from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import '../../public/canal-drive/css/enamel.css';
import '../../public/canal-drive/css/shop-card.css';
import { ShopCard } from '../../src/canalRecall/overlay/ShopCard.tsx';
import type { ShopCardModel } from '../../src/canalRecall/shopDirectory/card.ts';
import { setLanguage } from '../../src/i18n/index.ts';

// The card of a clicked shop (2026-12-22): every link, a held address, a bare listing, long names. Desktop and phone.

const maps = { id: 'maps', href: 'https://www.google.com/maps' } as const, osm = { id: 'osm', href: 'https://www.openstreetmap.org' } as const;
const full: ShopCardModel = {
  key: 'a', name: 'Het Koffie Cultuur Centrum', kind: 'coffee shop', address: 'Nieuwezijds Voorburgwal 133', line: 'Coffee · seats outside',
  hours: { state: 'open', today: '10:00–17:00' }, held: '', compact: false,
  links: [{ id: 'website', href: 'https://www.hetkoffiecultuurcentrum.nl', site: 'hetkoffiecultuurcentrum.nl' }, { id: 'wikipedia', href: 'https://en.wikipedia.org' }, maps, osm],
  building: { text: 'A shop building, built in 1635, in the Dutch Golden Age. About 14 m tall, some 4 storeys.', href: '' },
};
const held: ShopCardModel = { ...full, key: 'b', address: '', links: full.links.slice(0, 1), held: 'street' };
const bare: ShopCardModel = { ...full, key: 'c', name: 'Shop 30', kind: '', address: '', line: '', hours: null, links: [maps], building: null };
const long: ShopCardModel = {
  ...full, key: 'd', name: 'Internationaal Restaurant en Feestzaal De Drie Gekroonde Haringen aan de Gracht', kind: 'restaurant', address: 'Nieuwezijds Voorburgwal 1335H',
  line: 'Surinamese, Indonesian, Chinese · vegetarian options · seats outside · takeaway', hours: { state: 'closed', today: '09:00–11:00, 12:00–17:00, 18:00–23:30' },
  links: [{ id: 'website', href: 'https://x.nl', site: 'internationaalrestaurantdedriegekroondeharingen.nl', chain: true }, { id: 'wikipedia', href: 'https://en.wikipedia.org', chain: true }, maps, osm],
  building: { text: `Het Huis. ${'A listed building with a long story about the merchants who had it built. '.repeat(6)}`, href: 'https://en.wikipedia.org' },
};

function Stage({ model, phone, dutch }: { model: ShopCardModel; phone: boolean; dutch: boolean }) {
  useEffect(() => { setLanguage(dutch ? 'nl' : 'en'); return () => setLanguage('en'); }, [dutch]);
  // A transform makes this box, not the window, what the fixed card is placed in.
  return (
    <div style={{ position: 'relative', transform: 'translateZ(0)', width: phone ? 390 : 1100, height: phone ? 844 : 620, background: '#8d938b', overflow: 'hidden' }}>
      <ShopCard model={{ ...model, compact: phone }} box={phone ? { left: 12, bottom: 188, width: 366, maxHeight: 520 } : { left: 310, bottom: 44, width: 480, maxHeight: 370 }} onClose={() => {}} />
    </div>
  );
}

const meta: Meta<typeof Stage> = { title: 'Canal Drive/Shop card', component: Stage, args: { model: full, phone: false, dutch: false } };
export default meta;
type Story = StoryObj<typeof Stage>;
export const EveryLink: Story = {};
export const EveryLinkPhone: Story = { args: { phone: true } };
export const AddressHeld: Story = { args: { model: held } };
export const AddressHeldPhone: Story = { args: { model: held, phone: true } };
export const LittleKnown: Story = { args: { model: bare } };
export const LongText: Story = { args: { model: long } };
export const LongTextPhone: Story = { args: { model: long, phone: true } };
export const Dutch: Story = { args: { dutch: true } };
