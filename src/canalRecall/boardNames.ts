/**
 * What a shop's sign says, from the shop's own name. The first data builder folded names to bare capitals and cut them at
 * 14 characters (retailTemplates.ts signWord), so signs read FLAVOURS OF, KAPSALON T and HUISARTSENPRAK; the full-word map
 * that came later (shopTrades.ts fullSignWord) reached buildings with one shop only, never the shops of a shared one, and
 * left out what did not fit. Here the name keeps its words, article, ampersand, apostrophe and accents: all are on the
 * lettering pages (retailTypeFaces.ts TYPE_CHARS, retailLogos.ts GLYPH_CHARS). Used by scripts/retail-ground/build-board-names.ts.
 */
import { signWord } from './retailTemplates.js';
import { fullSignWord } from './shopTrades.js';

/** The longest sign: a front too narrow for it shrinks the letters, then drops its last words (retailFront.ts fitWord). */
export const BOARD_MAX = 30;

/** Words a sign never ends on: what follows them was cut off. */
export const DANGLING = /^(VAN|VAN'T|DEN|DER|DE|HET|'T|TE|TER|TEN|EN|&|AND|OF|THE|BY|AT|IN|OP|AAN|BIJ|VOOR|FOR|MET|ZONDER|WITH|DU|DES|LA|LE|LES|EL|DI|DA|UND|ET|'N|A|MY|DRS|DR|MR)$/;
/** Kind words that give way when the whole name does not fit. */
const KIND = /^(GELATO|GELATERIA|ARTIGIANALE|IJSSALON|LUNCHROOM|SNACKBAR|CAFETARIA|EETHUIS|EETCAFE|EETCAFÉ|BISTRO|BRASSERIE|TRATTORIA|PIZZERIA|RISTORANTE|RESTAURANT|BAR|KITCHEN|STORE|STUDIO|SALON|SUPPLIES|BIKES|FIETSEN|CAFE|CAFÉ|KAPSALON|COFFEESHOP|HOTEL)$/;
/** A street, canal or square: a branch's address in its name, and an answer the rider is asked for. */
const STREET = /.(STRAAT|GRACHT|KADE|PLEIN|WEG|DIJK|LAAN|STEEG|PLANTSOEN|BURGWAL|WAL|SINGEL|DREEF|HOF|BRUG|SLUIS)$/;
const TAIL = /^(AMSTERDAM|BV|NV|VOF|NEDERLAND|NETHERLANDS|INC|LTD)$/;

const letters = (s: string): string => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toUpperCase().replace(/[^A-Z0-9]/g, '');
const wordsOf = (name: string): string[] => name.normalize('NFC').replace(/[’‘`´]/g, "'").toUpperCase()
  .replace(/\.(?=\p{L}{2})/gu, ' ').replace(/\./g, '').replace(/[^\p{L}\p{N}&' ]+/gu, ' ').split(/\s+/).filter(w => w && w !== "'");
const trimEnd = (ws: readonly string[]): string[] => { const o = [...ws]; while (o.length && DANGLING.test(o[o.length - 1])) o.pop(); return o; };
const text = (ws: readonly string[]): string => ws.join(' ');

/** The sign for a business's name, at most `max` characters of whole words, or '' when no part of it stands by itself. */
export function boardName(name: string, max = BOARD_MAX): string {
  let ws = wordsOf(name);
  // The lettering has the Latin capitals only; a name in another script keeps what it had.
  if (!ws.length || ws.some(w => /[^A-Z0-9&']/.test(w.normalize('NFD').replace(/[\u0300-\u036f]/g, '')))) return '';
  if (text(ws).length > max) { const first = wordsOf(name.split(/\s[-–—|•]\s|[,(:/|]/)[0]); if (first.length) ws = first; }
  while (ws.length > 1 && (TAIL.test(ws[ws.length - 1]) || STREET.test(ws[ws.length - 1])) && trimEnd(ws.slice(0, -1)).length && !ws.slice(0, -1).every(w => KIND.test(w) || DANGLING.test(w))) ws = trimEnd(ws.slice(0, -1));
  if (text(ws).length <= max) return text(ws);
  const own = trimEnd(KIND.test(ws[0]) ? ws.slice(1) : KIND.test(ws[ws.length - 1]) ? ws.slice(0, -1) : ws);
  if (own.length > 1 && text(own).length <= max && !DANGLING.test(own[0])) return text(own);
  for (let k = ws.length - 1; k > 0; k--) { const t = trimEnd(ws.slice(0, k)); if (t.length && text(t).length <= max) return text(t); }
  return '';
}

/** Whether `name` is the business a staged sign word was made from. */
export function isStagedFrom(name: string, staged: string): boolean {
  const want = letters(staged);
  if (!want) return false;
  const now = letters(signWord(name));
  // An older stage stopped on a joining word (FLAVOURS OF); signWord now goes on to the next word, or stops before it.
  const cut = staged.split(' '), stem = letters(trimEnd(cut).join(' '));
  return now === want || letters(fullSignWord(name)) === want || (cut.length > 1 && DANGLING.test(cut[cut.length - 1]) && !!stem && (now === stem || now.startsWith(want)));
}

/** The better sign for a staged word whose business is called `name`, or null when it has nothing to add. */
export function betterBoard(name: string, staged: string): string | null {
  const next = boardName(name);
  if (!next || next === staged) return null;
  const a = letters(next), b = letters(staged);
  // A street the sign did not name before stays out of it.
  if (next.split(' ').some(w => STREET.test(w) && !b.includes(letters(w)))) return null;
  // Never fewer letters than before; the same letters only for the marks the fold took (MAX ETEN & DRINKEN).
  return a === b ? next : a.length > b.length && a.includes(b.slice(0, 4)) ? next : null;
}
