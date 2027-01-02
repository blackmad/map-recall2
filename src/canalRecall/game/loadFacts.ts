// "Did you know?" on the loading screen (2027-01-02, David: "interesting but 100% true about the city").
//
// One fact per load, up for the whole load: a phone loads in 5 to 9 s, which is one fact's reading time. David, later that
// day: facts about the city as a whole "that you *wouldn't* get from the game naturally". So nothing about one building or
// street, and nothing a ride tells: look through public/data/extracts/amsterdam/facts.json first. Each was read on the page
// it links; what sources disagree on stays out (who was the first night mayor, the year of the eel riot). To add one: link
// the page, write it in both languages so that a visitor needs nothing else, and at most MAX_FACT_CHARS long.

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
    id: 'airport',
    en: 'Amsterdam’s airport lies on the bottom of a drained lake, about four metres below sea level.',
    nl: 'Schiphol ligt op de bodem van een drooggelegd meer, ongeveer vier meter onder zeeniveau.',
    sources: ['https://www.schiphol.nl/en/blog/10-fascinating-historical-facts-about-schiphol'],
  },
  {
    id: 'amsterdamTime',
    en: 'From 1909 to 1940 the whole country ran on Amsterdam time, about 20 minutes ahead of Greenwich.',
    nl: 'Van 1909 tot 1940 gold in heel Nederland de Amsterdamse tijd, zo’n 20 minuten voor op Greenwich.',
    sources: ['https://en.wikipedia.org/wiki/UTC%2B00:20'],
  },
  {
    id: 'seaLevel',
    en: 'How high is a mountain in Europe? The official zero, where the measuring starts, was set in Amsterdam.',
    nl: 'Hoe hoog is een berg in Europa? Het officiële nulpunt waar het meten begint, komt uit Amsterdam.',
    sources: ['https://www.rijkswaterstaat.nl/zakelijk/open-data/normaal-amsterdams-peil/geschiedenis-nap', 'https://www.normaalamsterdamspeil.nl/en/?p=2128'],
  },
  {
    id: 'internet',
    en: 'Europe’s first connection to the public internet was made in Amsterdam, on 17 November 1988.',
    nl: 'De eerste Europese verbinding met het openbare internet werd in Amsterdam gelegd, op 17 november 1988.',
    sources: ['https://www.cwi.nl/en/news/the-netherlands-first-in-europe-to-connect-to-the-public-internet-35-years-ago/'],
  },
  {
    id: 'python',
    en: 'Python, the programming language, was born in Amsterdam in December 1989. It is named after Monty Python.',
    nl: 'De programmeertaal Python ontstond in december 1989 in Amsterdam. De naam komt van Monty Python.',
    sources: ['https://cwi.nl/en/news/25-years-of-python-at-cwi'],
  },
  {
    id: 'weddings',
    en: 'The world’s first legal same-sex weddings were in Amsterdam, on 1 April 2001. The mayor married four couples.',
    nl: 'De eerste wettige homohuwelijken ter wereld waren op 1 april 2001 in Amsterdam. De burgemeester trouwde vier paren.',
    sources: ['https://www.wsls.com/news/world/2026/04/01/amsterdam-celebrates-25-years-since-the-worlds-first-same-sex-weddings/'],
  },
  {
    id: 'streetLamps',
    en: 'By 1670 Amsterdam had 1,800 street lamps. The plan for them came from a painter, Jan van der Heyden.',
    nl: 'In 1670 had Amsterdam al 1.800 straatlantaarns. Het plan kwam van een schilder, Jan van der Heyden.',
    sources: ['https://daily.jstor.org/jan-van-der-heyden-and-the-dawn-of-efficient-street-lights/', 'https://worksinprogress.co/issue/how-amsterdam-invented-the-fire-department/'],
  },
  {
    id: 'fireHose',
    en: 'Around 1672 an Amsterdam painter and his brother gave firefighters a hose that bends. It was made of leather.',
    nl: 'Rond 1672 gaven een Amsterdamse schilder en zijn broer de brandweer een buigzame slang, gemaakt van leer.',
    sources: ['https://worksinprogress.co/issue/how-amsterdam-invented-the-fire-department/'],
  },
  {
    id: 'parkingSign',
    en: 'The international parking sign was first shown in Amsterdam, for the 1928 Olympic Games.',
    nl: 'Het internationale parkeerbord was voor het eerst te zien in Amsterdam, bij de Olympische Spelen van 1928.',
    sources: ['https://www.olympics.com/ioc/news/amsterdam-1928-dutch-sport-finds-its-feet-as-the-olympic-games-hit-significant-milestones'],
  },
  {
    id: 'diamond',
    en: 'In 1908 the largest diamond ever found came to Amsterdam in a coat pocket. A navy ship carried an empty box.',
    nl: 'In 1908 kwam de grootste diamant ooit in een jaszak naar Amsterdam. Een marineschip vervoerde een lege doos.',
    sources: ['https://royalasscher.com/blogs/blog/the-cullinan', 'https://en.wikipedia.org/wiki/Cullinan_Diamond'],
  },
  {
    id: 'mokum',
    en: 'Amsterdammers call their city Mokum. It is a Yiddish word that simply means “place”.',
    nl: 'Amsterdammers noemen hun stad Mokum. Dat is een Jiddisch woord en het betekent gewoon ‘plaats’.',
    sources: ['https://www.timesofisrael.com/why-amsterdams-beloved-nickname-is-a-centuries-old-yiddish-word-mokum/'],
  },
  {
    id: 'fish',
    en: 'About 65 species of fish live in the water of Amsterdam.',
    nl: 'In het water van Amsterdam leven zo’n 65 soorten vissen.',
    sources: ['https://grachten.museum/en/?p=1270'],
  },
  {
    id: 'trees',
    en: 'The city of Amsterdam has about 270,000 trees: one for every three people.',
    nl: 'Amsterdam heeft zo’n 270.000 bomen: één op elke drie inwoners.',
    sources: ['https://grachten.museum/en/?p=1270'],
  },
  {
    id: 'springSnow',
    en: 'Every spring it “snows” in Amsterdam: about 75,000 elm trees drop their seeds over the city.',
    nl: 'Elk voorjaar ‘sneeuwt’ het in Amsterdam: zo’n 75.000 iepen laten dan hun zaadjes vallen.',
    sources: ['https://www.iamexpat.nl/lifestyle/expat-events-festivals/springsnow-amsterdam', 'https://thewaterchannel.tv/thewaterblog/signature-trees-in-cities-the-amsterdam-elm/'],
  },
  {
    id: 'oldestPaper',
    en: 'The oldest document that names Amsterdam, from 1275, is about money: its people no longer had to pay toll.',
    nl: 'Het oudste document met de naam Amsterdam, uit 1275, gaat over geld: de bewoners hoefden geen tol meer te betalen.',
    sources: ['https://euronext.com/en/about/media/bell-ceremony-archive/stadsarchief-amsterdam-amsterdam-744-years'],
  },
  {
    id: 'housemaid',
    en: 'When the Dutch East India Company first sold shares, in 1602, one of the buyers was a housemaid.',
    nl: 'Toen de VOC in 1602 voor het eerst aandelen verkocht, was een van de kopers een dienstmeid.',
    sources: ['https://www.euronews.com/business/2025/04/13/how-a-dutch-trading-company-started-the-worlds-first-stock-exchange'],
  },
  {
    id: 'capital',
    en: 'Amsterdam is the capital of the Netherlands, but the government has sat in The Hague since 1588.',
    nl: 'Amsterdam is de hoofdstad van Nederland, maar de regering zit al sinds 1588 in Den Haag.',
    sources: ['https://en.wikipedia.org/wiki/Capital_of_the_Netherlands'],
  },
  {
    id: 'seaBattle',
    en: 'For the visit of Tsar Peter of Russia in 1697, Amsterdam staged a mock sea battle with 41 ships.',
    nl: 'Voor het bezoek van tsaar Peter van Rusland in 1697 speelde Amsterdam een zeeslag na, met 41 schepen.',
    sources: ['https://www.rmg.co.uk/collections/objects/rmgc-object-12196'],
  },
  {
    id: 'repairCafe',
    en: 'The world’s first Repair Café, where neighbours help fix your broken things, was in Amsterdam in 2009.',
    nl: 'Het eerste Repair Café ter wereld, waar buurtgenoten kapotte spullen helpen maken, was in 2009 in Amsterdam.',
    sources: ['https://www.repaircafe.org/en/about/'],
  },
  {
    id: 'motorway',
    en: 'A plan of 1967 would have turned a canal into a six-lane motorway and torn down a whole district, De Pijp.',
    nl: 'Een plan uit 1967 wilde van een gracht een zesbaansweg maken en een hele wijk slopen, De Pijp.',
    sources: ['https://en.wikipedia.org/wiki/Jokinen_Plan'],
  },
  {
    id: 'policeChief',
    en: 'In the 1950s Amsterdam’s chief of police wanted to fill in canals to make room for cars.',
    nl: 'In de jaren vijftig wilde de Amsterdamse hoofdcommissaris van politie grachten dempen voor het autoverkeer.',
    sources: ['https://www.amsterdam.info/nl/grachten/geschiedenis/'],
  },
  {
    id: 'tapWater',
    en: 'Much of Amsterdam’s tap water comes from the river Rhine. Sand dunes by the sea help to clean it.',
    nl: 'Veel kraanwater in Amsterdam komt uit de Rijn. Het zand van de duinen helpt het schoon te maken.',
    sources: ['https://thewaterchannel.tv/thewaterblog/the-dune-water-machine/'],
  },
  {
    id: 'bridgePuller',
    en: 'Amsterdam had “bridge pullers”, who helped pull carts over steep bridges. The last one died in 1940, aged 82.',
    nl: 'Amsterdam had ‘brugtrekkers’: zij hielpen karren over steile bruggen. De laatste stierf in 1940, 82 jaar oud.',
    sources: ['https://grachten.museum/en/bridges/'],
  },
  {
    id: 'otter',
    en: 'In 2021 an otter was filmed in Amsterdam, the first one seen in the city in more than 50 years.',
    nl: 'In 2021 werd er in Amsterdam een otter gefilmd, de eerste in de stad in meer dan 50 jaar.',
    sources: ['https://www.dutchnews.nl/news/2021/12/otter-caught-on-film-near-ijburg-first-amsterdam-sighting-in-over-50-years/'],
  },
  {
    id: 'englishNews',
    en: 'News sheets in English were already printed in Amsterdam in 1620, before any that survive from London.',
    nl: 'In 1620 werden in Amsterdam al Engelstalige nieuwsbladen gedrukt, eerder dan de oudste die uit Londen bewaard zijn.',
    sources: ['https://www.bl.uk/stories/blogs/posts/400-years-of-british-newspapers'],
  },
  {
    id: 'yiddishNews',
    en: 'The world’s first newspaper in Yiddish was printed in Amsterdam, in 1686.',
    nl: 'De eerste krant ter wereld in het Jiddisch werd in Amsterdam gedrukt, in 1686.',
    sources: ['https://www.the-low-countries.com/article/the-worlds-first-yiddish-newspaper-was-printed-in-amsterdam/'],
  },
  {
    id: 'armenianBible',
    en: 'The first printed Bible in Armenian was not made in Armenia but in Amsterdam, in 1666.',
    nl: 'De eerste gedrukte Bijbel in het Armeens werd niet in Armenië gemaakt, maar in Amsterdam, in 1666.',
    sources: ['https://www.joh.cam.ac.uk/node/2316'],
  },
  {
    id: 'naked',
    en: 'In 1535 twelve believers threw their clothes in the fire and ran naked through Amsterdam.',
    nl: 'In 1535 gooiden twaalf gelovigen hun kleren in het vuur en renden naakt door Amsterdam.',
    sources: ['https://anabaptisthistorians.org/2020/06/04/public-nudity-and-prophecy-in-early-anabaptism-the-cases-of-lienhard-jost-and-the-naaktlopers/'],
  },
  {
    id: 'iceBreaker',
    en: 'Amsterdam’s brewers once got their fresh water by boat. In winter, horses pulled an icebreaker to clear the way.',
    nl: 'Bierbrouwers in Amsterdam kregen hun water vroeger per boot. ’s Winters trokken paarden een ijsbreker voor hen.',
    sources: ['https://www.environmentandsociety.org/arcadia/winter-water-and-mobility-early-modern-amsterdam'],
  },
  {
    id: 'elephant',
    en: 'In 1637 Rembrandt drew a live elephant at a fair in Amsterdam. She could hold a sword and fire a gun.',
    nl: 'In 1637 tekende Rembrandt een levende olifant op de kermis in Amsterdam. Ze kon een zwaard vasthouden en schieten.',
    sources: ['https://www.rembrandthuis.nl/en/?p=1073', 'https://www.smithsonianmag.com/smart-news/tragic-life-hansken-rembrandts-elephant-180978186/'],
  },
  {
    id: 'newYork',
    en: 'Until 1664 New York had another name: New Amsterdam.',
    nl: 'Tot 1664 had New York een andere naam: Nieuw-Amsterdam.',
    sources: ['https://www.history.com/this-day-in-history/new-amsterdam-becomes-new-york'],
  },
  {
    id: 'newcomers',
    en: 'In the early 1600s about 40 percent of the people in Amsterdam had been born in another country.',
    nl: 'Begin zeventiende eeuw was ongeveer 40 procent van de Amsterdammers in een ander land geboren.',
    sources: ['https://pure.uva.nl/ws/files/34980396/migration.pdf'],
  },
  {
    id: 'growth',
    en: 'Amsterdam had about 30,000 people in 1570. A hundred years later there were about 200,000.',
    nl: 'In 1570 had Amsterdam zo’n 30.000 inwoners. Honderd jaar later waren het er ongeveer 200.000.',
    sources: ['https://pure.uva.nl/ws/files/34980396/migration.pdf'],
  },
  {
    id: 'poems',
    en: 'In 2002 Amsterdam poets began writing a poem for people whose funeral nobody comes to, and reading it there.',
    nl: 'In 2002 begonnen Amsterdamse dichters een gedicht te schrijven en voor te lezen bij uitvaarten waar niemand komt.',
    sources: ['https://www.the-low-countries.com/article/poems-for-lonely-funerals'],
  },
  {
    id: 'bikesAtHome',
    en: 'In 2015 the people of Amsterdam owned 847,000 bikes: about one for everyone, babies included.',
    nl: 'In 2015 hadden Amsterdammers samen 847.000 fietsen: ongeveer één per inwoner, baby’s meegerekend.',
    sources: ['https://en.wikipedia.org/wiki/Cycling_in_Amsterdam'],
  },
];

/** The ids this device has had, as a JSON list. Older versions kept a number here; that counts as nothing seen. */
export const LOAD_FACT_STORAGE_KEY = 'canal-recall-load-fact';

interface Store { getItem(key: string): string | null; setItem(key: string, value: string): void }

/** This load's fact: any one the device has not had. Once all have been up it starts over, never with the last one again. */
export function nextLoadFact(store: Store | null, random: number = Math.random()): LoadFact {
  let seen: unknown = [];
  try { seen = JSON.parse(store?.getItem(LOAD_FACT_STORAGE_KEY) ?? '[]'); } catch { /* storage unavailable, or not a list */ }
  let had: unknown[] = Array.isArray(seen) ? seen : [];
  let left = LOAD_FACTS.filter(f => !had.includes(f.id));
  if (!left.length) { had = had.slice(-1); left = LOAD_FACTS.filter(f => !had.includes(f.id)); }
  const fact = left[Math.min(left.length - 1, Math.floor(Math.max(0, random) * left.length))];
  try { store?.setItem(LOAD_FACT_STORAGE_KEY, JSON.stringify([...had, fact.id])); } catch { /* storage unavailable */ }
  return fact;
}
