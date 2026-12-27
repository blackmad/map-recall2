import { useEffect, useMemo } from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import '../../public/canal-drive/css/enamel.css';
import landingPage from '../../public/canal-drive/landing.html?raw';
import { buildLandingModel, type LandingModel } from '../../src/canalRecall/landing/landingModel.ts';
import { mountWhatsNewToast, RETURNING_KEY } from '../../src/canalRecall/whatsNewToast.ts';
import { returningHeroHtml } from '../../src/canalRecall/landing/landingView.ts';
import {
  LANDING_FIXTURE_NOW,
  landingFixtureStorage,
  type LandingScenario,
} from '../../src/canalRecall/landing/landingFixtures.ts';

// The homepage's first screen: the page's own words for a newcomer, a returning rider's words over the same picture.
// Style and markup are lifted from landing.html, so the story cannot drift from the page.
const pageStyle = (/<style>([\s\S]*?)<\/style>/.exec(landingPage)?.[1] ?? '');
const pageHero = (/<header class="wrap top">[\s\S]*?<div id="whats-new-slot"><\/div>/.exec(landingPage)?.[0] ?? '')
  .replace(/assets\/landing\//g, 'canal-drive/assets/landing/').replace(' id="try" hidden', ' id="try"');

type Variant = LandingScenario | 'long-run';

function modelFor(variant: Variant): LandingModel {
  const model = buildLandingModel(landingFixtureStorage(variant === 'long-run' ? 'returning' : variant), LANDING_FIXTURE_NOW);
  return variant === 'long-run' ? { ...model, streakDays: 112, stamps: 89, namesDue: 222 } : model;
}

/** The real What's New line, mounted against a stub window so it reads a fixed note and a returning flag. */
function useNews(on: boolean) {
  useEffect(() => {
    if (!on) return undefined;
    const store: Record<string, string> = { [RETURNING_KEY]: '1' };
    const fakeWin = {
      localStorage: { getItem: (k: string) => store[k] ?? null, setItem: (k: string, v: string) => { store[k] = v; } },
      fetch: async (url: URL) => ({ ok: /notes/.test(String(url)), json: async () => ({ notes: [{ date: '2026-11-09', title: "Today's ride runs buurt to buurt; Continue names the streets you are due" }] }) }),
      location: window.location,
    } as unknown as Window;
    let toast: HTMLElement | null = null;
    void mountWhatsNewToast(document, fakeWin).then(el => { toast = el; });
    return () => { toast?.remove(); };
  }, [on]);
}

function LandingHero({ variant, news = false }: { variant: Variant; news?: boolean }) {
  const html = useMemo(() => {
    const words = returningHeroHtml(modelFor(variant), { ride: '/ride', progress: '/progress' });
    return words ? pageHero.replace(/(<div class="hero-words">)[\s\S]*?(<\/div>\s*<!-- One question)/, (_, open, close) => `${open}${words}${close}`) : pageHero;
  }, [variant]);
  useNews(news);
  useEffect(() => {
    document.documentElement.classList.toggle('landing-returning', modelFor(variant).returning);
    return () => document.documentElement.classList.remove('landing-returning');
  }, [variant]);
  return (
    <div className="landing-story">
      <link href="https://fonts.googleapis.com/css2?family=Barlow+Condensed:wght@600;700;800&display=swap" rel="stylesheet" />
      <style>{pageStyle}</style>
      <div dangerouslySetInnerHTML={{ __html: html }} />
    </div>
  );
}

const meta: Meta<typeof LandingHero> = {
  title: 'Canal Drive/Homepage first screen',
  component: LandingHero,
  args: { variant: 'returning' },
  argTypes: { variant: { control: 'select', options: ['first-time', 'opened-once', 'returning', 'nothing-due', 'long-run'] } },
};
export default meta;
type Story = StoryObj<typeof LandingHero>;

const phone = { viewport: { defaultViewport: 'mobile2' } };

export const FirstTime: Story = { args: { variant: 'first-time' } };
export const FirstTimePhone: Story = { args: { variant: 'first-time' }, parameters: phone };
export const OpenedOnce: Story = { args: { variant: 'opened-once' } };
export const Returning: Story = { args: { variant: 'returning' } };
export const ReturningPhone: Story = { args: { variant: 'returning' }, parameters: phone };
export const NothingDue: Story = { args: { variant: 'nothing-due' } };
export const LongRun: Story = { args: { variant: 'long-run' } };
export const LongRunPhone: Story = { args: { variant: 'long-run' }, parameters: phone };
export const ReturningNews: Story = { args: { variant: 'returning', news: true } };
export const ReturningNewsPhone: Story = { args: { variant: 'returning', news: true }, parameters: phone };
