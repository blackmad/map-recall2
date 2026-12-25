import type { Meta, StoryObj } from '@storybook/react-vite';
import '../../public/canal-drive/css/enamel.css';
import '../../public/canal-drive/css/ui.css';
import { PauseCard } from '../../src/canalRecall/overlay/PauseCard.tsx';
import type { PauseCardModel } from '../../src/canalRecall/game/pauseCard.ts';

const quiz: PauseCardModel = {
  title: 'Paused', destination: { label: 'Ride to', name: 'Westerkerk' }, subtitle: '', stats: '11:33  ·  16 km  ·  3 of 5 named', compact: false,
  actions: [
    { id: 'resume', key: 'P', caption: 'Resume', primary: true },
    { id: 'route', key: 'M', caption: 'Route setup' },
    { id: 'copy', key: 'C', caption: 'Share this route' },
  ],
};
const Screen = (model: PauseCardModel) => (
  <div style={{ position: 'fixed', inset: 0, background: 'linear-gradient(#7fb0e6 45%, #7d9464 45%)' }}><PauseCard model={model} onAction={() => {}} /></div>
);
const phone = { viewport: { value: 'mobile2', isRotated: false } };
const long = { label: 'Rijd naar', name: 'Stedelijk Museum Amsterdam aan het Museumplein bij de Van Baerlestraat' };

const meta = { title: 'Canal Recall/Pause card', render: Screen, args: quiz, parameters: { layout: 'fullscreen' } } satisfies Meta<typeof Screen>;
export default meta;
type Story = StoryObj<typeof meta>;

export const QuizRide: Story = {};
export const QuizRidePhone: Story = { args: { compact: true }, globals: phone };
export const FreeRide: Story = { args: { destination: null, subtitle: 'Free ride  ·  Jordaan', stats: '02:10  ·  0.8 km' } };
export const LongDestinationPhone: Story = { args: { compact: true, destination: long }, globals: phone };
export const NoShareLink: Story = { args: { actions: quiz.actions.slice(0, 2) } };
