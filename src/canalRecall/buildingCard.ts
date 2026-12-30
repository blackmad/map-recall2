// What a clicked building can say for itself.
//
// Every building has a construction year in the register, and for a while the
// card said it ("Built 1887. Built in 1887, in the late nineteenth century.
// About 13 m tall"). David, 2026-12-30: those "are so bad". A bare year teaches
// nothing, and in the old town it is often a guess. So a card gives the address,
// what the building is when that is worth saying, its listing and its architect
// (with the monument register's own years), and otherwise "No story here yet."

import { t } from '../i18n/index.ts';
import { BUILDING_TYPES, MONUMENT_FUNCTIONS, plausibleYear, type BuildingFactRow, type BuildingType, type HeritageLevel, type MonumentFact } from './buildingFacts';
import { withArticle } from './placeKind';

const TYPE_LABELS: Record<BuildingType, string> = {
  warehouse: 'warehouse', church: 'church', chapel: 'chapel', cathedral: 'cathedral', mosque: 'mosque',
  synagogue: 'synagogue', temple: 'temple', school: 'school', university: 'university building',
  hospital: 'hospital', train_station: 'station building', industrial: 'industrial building', office: 'office building',
  retail: 'shop building', commercial: 'commercial building', hotel: 'hotel', windmill: 'windmill',
  houseboat: 'houseboat', civic: 'civic building', government: 'government building', public: 'public building',
  kindergarten: 'nursery school', college: 'college', museum: 'museum building', theatre: 'theatre',
};

const HERITAGE_LABELS: Record<HeritageLevel, string> = {
  0: '', 1: 'Part of a World Heritage site.', 2: 'A national monument (rijksmonument).', 3: 'A municipal monument.',
};

/** The body of a card for a building with nothing to tell: said once, never dressed up with a year or a height. */
export const noStory = () => t('building.noStory');
/** True for a body that only says there is nothing to tell (not worth a line under an article). */
export const saysNothingKnown = (detail: string) => detail === noStory();

/** A mapped place (a click-POI row) standing in or on the clicked building. */
export interface PlaceOnBuilding {
  /** The place's own name, as mapped ("Shri Guru Nanak Gurdwara Sahib"). */
  name: string;
  /** What it is, in plain English with its article ("a Sikh gurdwara"); empty when unmapped. */
  kind?: string;
  /** Street and number, when mapped ("Schakelstraat 21"). */
  address?: string;
}

const sameName = (a: string, b: string) => !!a && a.normalize('NFC').toLocaleLowerCase('nl').trim() === b.normalize('NFC').toLocaleLowerCase('nl').trim();

/** What the place on the building is, said once: the title already names it
 *  when the names agree, so the body starts with the kind. */
function placeSentence(place: PlaceOnBuilding | null | undefined, title: string): string {
  if (!place?.name) return '';
  const kind = (place.kind || '').trim(), at = place.address ? ` at ${place.address}` : '';
  if (sameName(place.name, title)) return kind ? `${capitalise(kind)}${at}.` : at ? `A mapped place${at}.` : '';
  return `${place.name} is ${kind || 'a mapped place'}${at}.`;
}

/** Kinds that only repeat what the front shows, or say nothing at all. */
const PLAIN_TYPES: ReadonlySet<BuildingType> = new Set(['retail', 'commercial', 'public']);

/** The card for a clicked building that is no landmark. `place` is the mapped
 *  place the click resolved (a POI label, or a POI inside the footprint): its
 *  name may title the card, and its kind and address then say what it is.
 *  `address` titles a building without a name ("Prinsengracht 263"). */
export function describeBuilding(
  row: BuildingFactRow | null | undefined,
  name = '',
  place: PlaceOnBuilding | null = null,
  address = '',
): { name: string; detail: string } {
  const kind = row && row[1] >= 0 ? BUILDING_TYPES[row[1]] : null;
  const type = kind && !PLAIN_TYPES.has(kind) ? TYPE_LABELS[kind] : '';
  const monument = row && row.length > 3 ? row[3] as MonumentFact : null;
  const shownName = name || monument?.n || place?.name || '';
  const title = shownName || address || t('building.unnamed');
  const parts: string[] = [];
  const placeText = placeSentence(place, title);
  if (placeText) parts.push(placeText);
  if (type && !placeText) parts.push(`${capitalise(withArticle(type))}.`);
  if (monument?.a) parts.push(`Designed by ${monument.a}${monument.y && plausibleYear(Number(monument.y.slice(0, 4))) ? `, ${monument.y}` : ''}.`);
  const heritage = row ? HERITAGE_LABELS[row[2]] : '';
  if (heritage) parts.push(heritage);
  if (monument?.f && MONUMENT_FUNCTIONS[monument.f]) parts.push(`Originally built for ${MONUMENT_FUNCTIONS[monument.f][1]}.`);
  return { name: title, detail: parts.join(' ') || noStory() };
}

const capitalise = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);
