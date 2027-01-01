/**
 * Why the street is called that: one line under the street sign when you turn into it (David, 2026-12-26). The origins
 * were there for 9 in 10 streets, on a card after a right answer or, in Free Ride, when no building had the card.
 *
 * It reads only the name the sign prints, so a name that is still a question has no line, and it is on every ride.
 * What is worth more than a line (an article, a photo) stays on the card.
 */
import { language } from '../../i18n/index.ts';
import type { StreetKnowledgeEntry } from './extracts';
import { ledeSentences } from '../bridgeLedeRepair';

/** On the sign this long before its name is explained: a street you only cross says nothing. */
export const STORY_AFTER_SECONDS = 1.5;
/** Long enough to read twice at a glance; then the sign is only a sign again. */
export const STORY_SECONDS = 12;
/** A line that was up for less than this comes back the next time you are on the street. */
export const STORY_READ_SECONDS = 4;
/** Two lines beside the goal card, and on a phone. */
export const STORY_CHARS = 110;
/** A sentence this short ("Legume.") takes the next one along when both fit. */
const THIN_CHARS = 30;

type Origin = Pick<StreetKnowledgeEntry, 'nameOrigin' | 'nameOriginNl' | 'nameLine' | 'nameLineNl'>;

/** The register's own bookkeeping, which is not why: "(council decisions of 26 July 1922 and 27 April 1932)". */
const DECISION = /\s*\([^()]*\b(?:council|raadsbesluit|decision|besluit)[^()]*\)/gi;
const ASIDE = /\s*\([^()]*\)/g;
const tidy = (text: string) => text.replace(/\s+/g, ' ').trim();

/** Cut where the sentence pauses, else between words, and say so with an ellipsis. */
function cut(sentence: string, max: number): string {
  const room = sentence.slice(0, max - 1);
  const pause = Math.max(room.lastIndexOf('; '), room.lastIndexOf(', '), room.lastIndexOf(': '));
  const at = pause >= max / 2 ? pause : room.lastIndexOf(' ');
  return `${room.slice(0, at > 0 ? at : room.length).replace(/[\s,;:(–-]+$/, '')}…`;
}

/** An origin as one line: its first sentence, without asides when it is too long, and cut only when that is not enough. */
export function shortOrigin(origin: string, max = STORY_CHARS): string {
  const sentences = ledeSentences(tidy(origin.replace(DECISION, ''))).map(tidy).filter(Boolean);
  if (!sentences.length) return '';
  const [first, second] = sentences;
  if (first.length < THIN_CHARS && second && first.length + 1 + second.length <= max) return `${first} ${second}`;
  if (first.length <= max) return first;
  const plain = tidy(first.replace(ASIDE, '').replace(/[;,]\s*,/g, ','));
  return plain.length <= max ? plain : cut(plain, max);
}

/** The line for a street, in the interface's language; '' when nobody has written down why. */
export function streetStoryLine(entry: Origin | null | undefined): string {
  if (!entry) return '';
  if (language() === 'nl' && (entry.nameLineNl || entry.nameOriginNl)) return entry.nameLineNl || shortOrigin(entry.nameOriginNl!);
  return entry.nameLine || shortOrigin(entry.nameOrigin || '');
}

export interface StoryFrame {
  /** What the sign prints; '' while it is withheld or there is no name. */
  name: string;
  /** Seconds of riding (`raceTime`), so a pause or an open question holds the line. */
  now: number;
  /** Something else has the rider's eyes: a question, a panel, on a phone the bottom card. */
  busy: boolean;
  lineOf(name: string): string;
}

/** Which line is under the sign now. Each street is explained once per ride. */
export class StreetStoryCue {
  private name = '';
  private since = 0;
  private shownFor = 0;
  private last = 0;
  private held = false;
  /** The street on the sign has a line that has not been read yet. */
  pending = false;
  private told = new Set<string>();

  /** The line to print this frame, or ''. */
  update(frame: StoryFrame): string {
    // The clock starts again with every ride.
    if (frame.now < this.last) { this.told.clear(); this.name = ''; this.shownFor = 0; }
    this.held = false;
    const dt = Math.max(0, frame.now - this.last);
    this.last = frame.now;
    if (frame.name !== this.name) {
      this.leave();
      this.name = frame.name;
      this.since = frame.now;
    }
    this.pending = false;
    if (!this.name || this.told.has(this.name)) return '';
    // Asked every frame: a name can become a question while its line is up.
    const line = frame.lineOf(this.name);
    this.pending = !!line;
    if (!line || frame.now - this.since < STORY_AFTER_SECONDS) return '';
    this.held = frame.busy;
    if (frame.busy) return '';
    this.shownFor += dt;
    if (this.shownFor < STORY_SECONDS) return line;
    this.leave();
    this.pending = false;
    return '';
  }

  /** The street has a line, and only `busy` keeps it back. */
  waiting(name: string): boolean {
    return !!name && name === this.name && this.held;
  }

  private leave(): void {
    if (this.shownFor >= STORY_READ_SECONDS) this.told.add(this.name);
    this.shownFor = 0;
  }
}
