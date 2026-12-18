import { useEffect } from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import '../../public/canal-drive/css/enamel.css';
import '../../public/canal-drive/css/arrival-card.css';
import { ArrivalCard } from '../../src/canalRecall/overlay/ArrivalCard.tsx';
import { DeliveryHelp } from '../../src/canalRecall/overlay/DeliveryHelp.tsx';
import type { DeliveryHud } from '../../src/canalRecall/overlay/store.ts';
import { inkMap, type ArrivalCardModel } from '../../src/canalRecall/game/arrivalCard.ts';
import { setLanguage } from '../../src/i18n/index.ts';

// Design rethink 2026-12-17: the arrival card in the React overlay, and the
// delivery round's cards and help strip (?delivery=1). Desktop and phone.

const trail = [{ x: 0, y: 0 }, { x: 30, y: -12 }, { x: 52, y: -40 }, { x: 60, y: -90 }, { x: 95, y: -110 }];
const details = { ribbon: null, run: null, visit: null, knowledge: [], best: null, settings: '' };

const ride: ArrivalCardModel = {
  header: 'ARRIVED',
  place: 'Portugese Synagoge',
  fromTo: 'Co-kathedrale Basiliek van Sint Nicolaas  →  Portugese Synagoge',
  story: { kicker: 'LANDMARK  ·  W WIKIPEDIA', text: 'The Portuguese Synagogue, also known as the Esnoga, or Snoge, is a late 17th-century Sephardic synagogue in Amsterdam.', photoUrl: null },
  signs: ['Zandstraat', 'Sint Antoniesbreestraat', 'Nieuwe Herengracht'],
  moreSigns: 0,
  ink: inkMap(trail),
  numbers: '3/4 streets  ·  260 points  ·  00:13.5  ·  1.62 km',
  actions: [
    { id: 'again', key: 'Enter', caption: 'Next stop', primary: true },
    { id: 'route', key: 'M', caption: 'Route setup', primary: false },
    { id: 'copy', key: 'C', caption: 'Share this route', primary: false },
    { id: 'end', key: 'E', caption: 'End run', primary: false },
  ],
  details: { ...details, settings: 'Medium  ·  Bike  ·  Chase', best: 'New personal best' },
  stamp: null,
};

const orders = ['Houtkopersburgwal, in Uilenburg', 'Nieuwe Kerkstraat, corner Weesperstraat', 'Keizersgracht, corner Runstraat', 'Spiegelgracht, corner Tweede Weteringdwarsstraat'];
const ticket: ArrivalCardModel = {
  header: 'OLIEBOLLEN ROUND',
  place: 'Rembrandtplein',
  fromTo: '',
  story: { kicker: 'THE TICKET', text: 'Four orders from the stand on Rembrandtplein. Pick the one to ride first. There is no clock: the bag only cools if you wander.', photoUrl: null },
  signs: [], moreSigns: 0, ink: null, numbers: '',
  actions: [
    ...orders.map((caption, index) => ({ id: `delivery:ride:${index}` as const, key: String(index + 1), caption, primary: index === 0 })),
    { id: 'delivery:end', key: 'E', caption: 'End round', primary: false },
  ],
  details, stamp: null, variant: 'delivery',
};

const delivered: ArrivalCardModel = {
  header: 'DELIVERED HOT',
  place: 'Keizersgracht',
  fromTo: 'Keizersgracht, corner Runstraat',
  story: { kicker: 'HOW YOU FOUND IT', text: 'Straight there from memory.', photoUrl: null },
  signs: ['Keizersgracht'], moreSigns: 0, ink: inkMap(trail),
  numbers: '2 of 4 delivered  ·  2 hot  ·  1.1× the shortest way',
  actions: [
    ...orders.slice(1, 3).map((address, index) => ({ id: `delivery:ride:${index}` as const, key: String(index + 1), caption: `Next: ${address}`, primary: index === 0 })),
    { id: 'delivery:end', key: 'E', caption: 'End round', primary: false },
  ],
  details, stamp: null, variant: 'delivery',
};

const roundDone: ArrivalCardModel = {
  header: 'ROUND DONE',
  place: '3 of 4 delivered hot',
  fromTo: '',
  story: { kicker: 'THE ROUND', text: 'From Rembrandtplein: Houtkopersburgwal, Nieuwe Kerkstraat, Keizersgracht, Spiegelgracht.', photoUrl: null },
  signs: ['Nieuwe Kerkstraat', 'Keizersgracht', 'Spiegelgracht'], moreSigns: 0, ink: inkMap([...trail, { x: 140, y: -60 }, { x: 120, y: 10 }]),
  numbers: '4 of 4 delivered  ·  3 hot  ·  1.3× the shortest way',
  actions: [
    { id: 'delivery:again', key: 'Enter', caption: 'Another round', primary: true },
    { id: 'delivery:end', key: 'E', caption: 'End round', primary: false },
  ],
  details, stamp: null, variant: 'delivery',
};

const help: DeliveryHud = {
  title: 'HELP',
  address: { label: 'Deliver to', line: 'Amstelstraat, at Halvemaansteeg' },
  trend: { state: 'warmer', label: 'Getting warmer' },
  next: { id: 'show', label: 'Show me', cost: 'arrives cold' },
  said: 'A passer-by: “right onto Amstelstraat, then straight on into Blauwbrug”',
  compact: false,
};

function Frame({ compact, children }: { compact: boolean; children: React.ReactNode }) {
  useEffect(() => { setLanguage('en'); }, []);
  return (
    <div style={{ position: 'relative', width: compact ? 390 : 1280, height: compact ? 664 : 800, background: '#7f8a78', overflow: 'hidden', transform: 'translateZ(0)' }}>
      {children}
    </div>
  );
}

const meta: Meta = { title: 'Canal Drive/Arrival card', parameters: { layout: 'centered' } };
export default meta;
type Story = StoryObj;

const card = (model: ArrivalCardModel, compact: boolean): Story => ({
  render: () => <Frame compact={compact}><ArrivalCard model={model} compact={compact} onAction={() => undefined} /></Frame>,
});

export const RideDesktop = card(ride, false);
export const RidePhone = card(ride, true);
export const DeliveryTicketDesktop = card(ticket, false);
export const DeliveryTicketPhone = card(ticket, true);
export const DeliveredDesktop = card(delivered, false);
export const DeliveredPhone = card(delivered, true);
export const RoundDoneDesktop = card(roundDone, false);
export const RoundDonePhone = card(roundDone, true);
export const DeliveryHelpDesktop: Story = {
  render: () => <Frame compact={false}><DeliveryHelp hud={help} onHelp={() => undefined} /></Frame>,
};
export const DeliveryHelpPhone: Story = {
  render: () => <Frame compact><DeliveryHelp hud={{ ...help, compact: true }} onHelp={() => undefined} /></Frame>,
};
