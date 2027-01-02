// "Did you know?" on the loading screen (2027-01-02, David: "interesting but 100% true about the city").
//
// One fact per load, up for the whole load: a phone loads in 5 to 9 s, which is one fact's reading time. Each was read on
// the page it links, the owner's own (the museum, the palace, the airport) or a named public body's; what sources
// disagree on stays out (the year the cat boat began). To add one: read it on such a page, link that page here, write it
// in both languages so that a visitor needs nothing else, and at most MAX_FACT_CHARS long.

/** Short enough to read in a quick load, in either language. */
export const MAX_FACT_CHARS = 125;

export interface LoadFact { id: string; en: string; nl: string; /** The pages it was read on. */ sources: readonly string[] }

/** The words stand here and not in src/i18n/messages, which every bundle of the page carries a copy of. */
export const LOAD_FACTS: readonly LoadFact[] = [
  {
    id: 'bikes',
    en: 'At least 10,000 bikes are pulled out of Amsterdam’s canals every year.',
    nl: 'Elk jaar worden er minstens 10.000 fietsen uit de Amsterdamse grachten gehaald.',
    sources: ['https://guinnessworldrecords.com/world-records/637317-most-bicycles-recovered-from-waterways-city', 'https://www.nhnieuws.nl/nieuws/321686/fietsvissers-halen-amsterdamse-grachten-leeg-10-tot-15-duizend-fietsen-per-jaar-komen-eruit/'],
  },
  {
    id: 'palacePoles',
    en: 'The Royal Palace on Dam Square stands on 13,659 wooden poles.',
    nl: 'Het Koninklijk Paleis op de Dam staat op 13.659 houten palen.',
    sources: ['https://www.paleisamsterdam.nl/en/discover-palace/new-town-hall-amsterdam'],
  },
  {
    id: 'stationIslands',
    en: 'Central Station stands on three islands that were made for it in the water.',
    nl: 'Het Centraal Station staat op drie eilanden die er speciaal voor in het water zijn gemaakt.',
    sources: ['https://www.iamsterdam.com/en/whats-on/calendar/attractions-and-sights/sights/amsterdam-central-station'],
  },
  {
    id: 'nightWatch',
    en: 'In 1715 pieces were cut off Rembrandt’s Night Watch to fit it between two doors. They were never found.',
    nl: 'In 1715 werden er stukken van de Nachtwacht gesneden, zodat hij tussen twee deuren paste. Ze zijn nooit gevonden.',
    sources: ['https://www.rijksmuseum.nl/en/stories/10-things/story/10-things-about-rembrandt-s-night-watch', 'https://www.rijksmuseum.nl/en/stories/operation-night-watch/story/missing-pieces'],
  },
  {
    id: 'catBoat',
    en: 'One boat on the Singel canal is a home for stray cats.',
    nl: 'Op het Singel ligt een boot waar zwerfkatten worden opgevangen.',
    sources: ['https://www.iamsterdam.com/en/see-and-do/things-to-do/attractions-and-sights/overview-of-attractions/de-poezenboot'],
  },
  {
    id: 'airport',
    en: 'Amsterdam’s airport lies on the bottom of a drained lake, about four metres below sea level.',
    nl: 'Schiphol ligt op de bodem van een drooggelegd meer, ongeveer vier meter onder zeeniveau.',
    sources: ['https://www.schiphol.nl/en/blog/10-fascinating-historical-facts-about-schiphol'],
  },
  {
    id: 'bikeGarage',
    en: 'In front of Central Station, 7,000 bikes can be parked under the water.',
    nl: 'Voor het Centraal Station kun je 7.000 fietsen onder water parkeren.',
    sources: ['https://bicyclenetwork.com.au/newsroom/2023/01/31/amsterdams-underwater-bike-garage-opens-with-7000-spaces/', 'https://www.iamexpat.nl/lifestyle/lifestyle-news/end-era-underwater-bike-parking-replaces-fietsflat-amsterdam-centraal'],
  },
  {
    id: 'oldChurch',
    en: 'The city’s oldest building is a church, the Oude Kerk. Around 60,000 people were buried in it.',
    nl: 'Het oudste gebouw van de stad is een kerk, de Oude Kerk. Er zijn zo’n 60.000 mensen begraven.',
    sources: ['https://www.oudekerk.nl/en/about-the-oude-kerk'],
  },
  {
    id: 'cycad',
    en: 'One of the plants in the Hortus, the city’s botanical garden, is 300 years old.',
    nl: 'Een van de planten in de Hortus, de botanische tuin van de stad, is 300 jaar oud.',
    sources: ['https://www.dehortus.nl/en/garden-and-greenhouses/cycads/'],
  },
  {
    id: 'nemo',
    en: 'NEMO, the green science museum, stands on top of a road tunnel. Its curve follows the tunnel’s.',
    nl: 'NEMO, het groene wetenschapsmuseum, staat boven op een verkeerstunnel en volgt de bocht ervan.',
    sources: ['https://www.nemosciencemuseum.nl/en/about-nemo/organization/nemosciencemuseum/building/'],
  },
  {
    id: 'forest',
    en: 'The Amsterdamse Bos is a planted forest. It gave work to more than 20,000 unemployed men in the 1930s.',
    nl: 'Het Amsterdamse Bos is aangeplant. Meer dan 20.000 werklozen vonden er in de jaren dertig werk.',
    sources: ['https://www.amsterdamsebos.nl/english/history'],
  },
  {
    id: 'arena',
    en: 'Ajax’s football stadium stores electricity in 148 batteries made for electric cars.',
    nl: 'Het stadion van Ajax bewaart stroom in 148 accu’s voor elektrische auto’s.',
    sources: ['https://johancruijffarena.nl/en/news/duurzaam/mega-batterij'],
  },
  {
    id: 'townHall',
    en: 'The Royal Palace was built as Amsterdam’s city hall. A king took it over in 1808.',
    nl: 'Het Koninklijk Paleis is gebouwd als stadhuis van Amsterdam. In 1808 nam een koning het over.',
    sources: ['https://royal-house.nl/topics/royal-palace-amsterdam/history'],
  },
  {
    id: 'smallHouse',
    en: 'The house at Oude Hoogstraat 22 is only 2.02 metres wide and 6 metres deep.',
    nl: 'Het huis op Oude Hoogstraat 22 is maar 2,02 meter breed en 6 meter diep.',
    sources: ['https://www.iamsterdam.com/en/see-and-do/things-to-do/attractions-and-sights/architecture/weird-wonderful-houses'],
  },
  {
    id: 'microbes',
    en: 'Amsterdam has a museum about microbes, Micropia. It was the first in the world.',
    nl: 'Amsterdam heeft een museum over microben, Micropia. Het was het eerste ter wereld.',
    sources: ['https://www.artis.nl/en/over-artis/history-of-artis'],
  },
];

export const LOAD_FACT_STORAGE_KEY = 'canal-recall-load-fact';

interface Store { getItem(key: string): string | null; setItem(key: string, value: string): void }

/** This load's fact: the one after the last load's, so none returns until all have been up; a new player starts anywhere. */
export function nextLoadFact(store: Store | null, random: number = Math.random()): LoadFact {
  const n = LOAD_FACTS.length;
  let last = Number.NaN;
  try { last = Number.parseInt(store?.getItem(LOAD_FACT_STORAGE_KEY) ?? '', 10); } catch { /* storage unavailable */ }
  const i = last >= 0 && last < n ? (last + 1) % n : Math.min(n - 1, Math.floor(Math.max(0, random) * n));
  try { store?.setItem(LOAD_FACT_STORAGE_KEY, String(i)); } catch { /* storage unavailable */ }
  return LOAD_FACTS[i];
}
