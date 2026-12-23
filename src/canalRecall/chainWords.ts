/**
 * A chain's branch that shares its building with other shops came out of the data builder under its bare name (STARBUCKS,
 * DOMINO S) where a branch with a building of its own carries the chain ('@starbucks'), so some hundred branches were
 * lettered in plain type though their chain's board, colours and logo are here (notes 742b1c63, 8f3de6a5). Read once,
 * when the shop templates are installed: a name that is a chain's, on a shop of the chain's own family, becomes the chain.
 */
import { RETAIL_CHAINS } from './retailChains.js';
import type { RetailTemplate } from './retailTemplates.js';
import { TEMPLATE_FAMILY } from './shopCategoryTable.js';

const letters = (s: string): string => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/&/g, 'and').replace(/[^a-z0-9]/g, '');
/** Names the shops' rows have that the chain's own list does not. */
const ALSO: Readonly<Record<string, readonly string[]>> = { 'joe-and-the-juice': ['Joe Juice'], burgerbar: ['Burger Bar', 'Burger Bar Express'], 'we-are-labels': ['We Are Labels Women'], shurgard: ['Shurgard Self Storage'], bouwmaat: ['Bouwmaat XL'], 'de-japanner': ['De Japanner West'], 'abn-amro': ['ABN AMRO MeesPierson'] };
const byLetters = new Map<string, string>();
/** Chains whose name is also an ordinary one: a florist called Bloem, an eatery called Coco. */
const COMMON_NAMES: ReadonlySet<string> = new Set(['bloem', 'coco']);
/** Two words or a coined one: long enough that no other shop has it by chance. */
const LONG_NAME = /^.{8,}$/;
// The builder drops an ampersand ('BAGELS BEANS'), so a name is known with and without it.
for (const [key, c] of Object.entries(RETAIL_CHAINS)) if (!COMMON_NAMES.has(key)) for (const n of [key, c.word, ...c.names, ...(ALSO[key] ?? [])]) for (const v of [n, n.replace(/&/g, '')]) { const l = letters(v); if (l.length > 1 && !byLetters.has(l)) byLetters.set(l, key); }

/** The chain a shop's lettered name is, or null: a bar called Hermes is not the fashion house. */
export function chainOfName(name: string, template: string): string | null {
  const key = name.startsWith('@') ? undefined : byLetters.get(letters(name)); if (!key) return null;
  const own = TEMPLATE_FAMILY[RETAIL_CHAINS[key].template], here = TEMPLATE_FAMILY[template as RetailTemplate];
  // A front of no known trade, or a name nobody else has: Geldmaat is Geldmaat whatever its row was filed under.
  return own === here || here === 'generic' || LONG_NAME.test(letters(name)) ? key : null;
}

type Extract = { templates: string[]; buildings: Record<string, unknown[]>; units?: Record<string, unknown[][]>; names?: Record<string, string> };
/** The extract with every such name turned into its chain; the input is left as it is. */
export function withChainWords<T extends Extract>(x: T): T {
  const buildings = { ...x.buildings } as Record<string, unknown[]>, units = { ...x.units } as Record<string, unknown[][]>, names = { ...x.names };
  for (const [id, row] of Object.entries(buildings)) {
    const word = names[id] ?? row[3], key = typeof word === 'string' ? chainOfName(word, x.templates[row[0] as number]) : null; if (!key) continue;
    const next = row.slice(); next[3] = `@${key}`; buildings[id] = next; delete names[id];
  }
  for (const [id, list] of Object.entries(units)) {
    if (!list.some(u => typeof u[5] === 'string' && chainOfName(u[5], x.templates[u[0] as number]))) continue;
    units[id] = list.map(u => { const key = typeof u[5] === 'string' ? chainOfName(u[5], x.templates[u[0] as number]) : null; if (!key) return u; const next = u.slice(); next[5] = `@${key}`; return next; });
  }
  return { ...x, buildings, ...(x.units ? { units } : {}), ...(x.names ? { names } : {}) };
}
