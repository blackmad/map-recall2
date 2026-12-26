import type { Meta, StoryObj } from '@storybook/react-vite';
import '../../public/canal-drive/css/enamel.css';
import '../../public/canal-drive/css/ride-hud.css';
import '../../public/canal-drive/css/ui.css';
import { RideHud } from '../../src/canalRecall/overlay/RideHud.tsx';
import type { RideHudGoal, RideHudModel } from '../../src/canalRecall/game/rideHud.ts';

// The riding screen (2026-12-22): one sign, one card. Desktop and phone, with the longest names in the city.

const ride: RideHudGoal = { kind: 'ride', label: 'Ride to', sign: { name: 'Apollobuurt' }, distance: '1.7 km', needleDeg: 56 };
const base: RideHudModel = { compact: false, stacked: false, here: { name: 'Overtoom', sub: 'Vondelparkbuurt' }, notes: [], goal: ride };
const order: RideHudGoal = {
  kind: 'delivery', label: 'Bag 1 of 4', sign: { name: 'Eerste Weteringdwarsstraat', sub: 'corner Spiegelgracht' },
  line: 'Along Korte Leidsedwarsstraat, then along Lijnbaansgracht. It is off Spiegelgracht.', help: { id: 'ask', label: 'Ask the way' },
};
const atDoor: RideHudGoal = {
  ...order, label: 'Delivered, still warm', sign: { name: order.sign.name, sub: '✓ On your sign wall', reveal: true },
  line: '“You found us! Here, keep the change.”', help: null,
};

const Screen = (hud: RideHudModel) => (
  <div style={{ position: 'fixed', inset: 0, background: 'linear-gradient(#7fb0e6 45%, #7d9464 45%)' }}><RideHud hud={hud} /></div>
);
const phone = { viewport: { defaultViewport: 'mobile1' } };

const meta: Meta<typeof Screen> = { title: 'Canal Drive/Riding screen', render: Screen, args: base };
export default meta;
type Story = StoryObj<typeof Screen>;

export const Ride: Story = {};
export const AfterAnAnswer: Story = { args: { notes: [{ id: 'feedback', text: 'Correct: Overtoom (+120 pts)' }, { id: 'score', text: '1 / 1 named · 120 pts' }] } };
export const NameWithheld: Story = { args: { here: { name: '', hidden: true, sub: 'Vondelparkbuurt' } } };
const turn = { lead: 'Your next turn', here: { name: 'Prinsengracht' }, notes: [{ id: 'feedback' as const, text: 'Which way to Prinsengracht?' }] };
export const TurnToFind: Story = { args: turn };
export const PhoneTurnToFind: Story = { args: { ...turn, compact: true, stacked: true }, parameters: phone };
export const DueStreet: Story = {
  args: { goal: { kind: 'ride', label: 'Ride to a street you have met', sign: { name: '', hidden: true }, distance: '6.8 km', needleDeg: 300, line: 'You will be asked its name when you get there.' } },
};
export const Delivery: Story = { args: { goal: order } };
export const DeliveryWithNeedle: Story = { args: { goal: { ...order, line: 'Follow the needle.', needleDeg: 20 } } };
export const DeliveryAtTheDoor: Story = { args: { goal: atDoor } };
export const PhoneDeliveryAtTheDoor: Story = { args: { compact: true, stacked: true, goal: atDoor }, parameters: phone };
export const FreeRide: Story = { args: { goal: null } };
const story = { id: 'story' as const, text: 'The cloth frames (lakenramen), on which dyed cloth was hung to dry, had to stand outside the city.' };
/** Why the street is called that, in the moments after turning into it. */
export const StreetStory: Story = { args: { here: { name: 'Raamgracht', sub: 'Nieuwmarkt/Lastage' }, notes: [story] } };
export const PhoneStreetStoryLongName: Story = {
  args: { compact: true, stacked: true, here: { name: 'Eerste Weteringdwarsstraat', sub: 'De Weteringschans' }, notes: [story, { id: 'rule', text: 'No cycling here: walk the bike' }] },
  parameters: phone,
};
/** A narrow window that is not a phone: the sign has under 200 px beside the card. */
export const NarrowLongName: Story = {
  args: { here: { name: 'Utrechtsestraat', sub: 'De Weteringschans' } }, parameters: { viewport: { options: { narrow: { name: 'Narrow', styles: { width: '540px', height: '700px' } } } } }, globals: { viewport: { value: 'narrow' } },
};
export const Phone: Story = { args: { compact: true, stacked: true }, parameters: phone };
export const PhoneDeliveryLongNames: Story = {
  args: { compact: true, stacked: true, here: { name: 'Eerste Weteringdwarsstraat', sub: 'De Weteringschans' }, notes: [{ id: 'rule', text: 'No cycling here: walk the bike' }], goal: order },
  parameters: phone,
};
