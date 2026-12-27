/**
 * Every page a visitor can open to look at, turn or make something the game draws, in the order What's New lists them.
 * The bar on top of each of those pages and the "Tools" section of What's New both read this list, and
 * `toolPages.test.ts` fails when a page in public/canal-drive is neither here nor in `LEFT_OUT` with a reason.
 */
export interface ToolPage {
  /** File name in public/canal-drive, without `.html`. */
  page: string;
  name: string;
  /** One sentence for the card: what you can do there. */
  does: string;
  /** A picture of the page, as a path in the screenshots repository. */
  picture?: string;
}
export interface ToolGroup { title: string; tools: ToolPage[] }

const shot = (page: string): string => `tools/${page}.jpg`;
const tool = (page: string, name: string, does: string): ToolPage => ({ page, name, does, picture: shot(page) });

export const TOOL_GROUPS: ToolGroup[] = [
  {
    title: 'Make something',
    tools: [
      tool('room-shuffler', 'Room shuffler', 'Look into made-up homes and shops, and change the couch, the lamp or the wall.'),
      tool('house-playground', 'House playground', 'Build a house or a short row: pick the year, the width, the gable and the shop.'),
      tool('shopfronts', 'Shopfronts', 'Every shop chain and every ordinary kind of shop, each on a house you can widen.'),
      tool('building-gallery', 'Building parts', 'The windows, doors, brick, roofs and shopfronts that ordinary houses are put together from.'),
      tool('bike-preview', 'Bikes', 'Turn the bikes, steer them and spin the wheels, or load a model of your own.'),
    ],
  },
  {
    title: 'Look at the models',
    tools: [
      tool('manual-landmarks', 'Landmarks', 'The famous buildings, each modelled by hand. Drag one to turn it.'),
      tool('landmark-gallery', 'Landmark kits', 'Churches, stations and towers that the game builds from their outline on the map.'),
      tool('manual-ordinary-buildings', 'Large buildings', 'Offices, warehouses and housing blocks, each modelled on its own spot.'),
      tool('designs', 'House designs', 'Houses that stand in many streets, measured once and placed on every one.'),
      tool('street-surveys', 'House rows', 'Earlier models of whole rows, beside a straightened photo of the same street.'),
      tool('street-furniture', 'Street furniture', 'Lamp posts, containers, tram shelters and bike hoops beside the photo they were measured from.'),
      tool('tree-models', 'Trees', 'The crown shapes the game picks from for each tree the city has on record.'),
      tool('artis-animals', 'ARTIS animals', 'The small animals that stand in the zoo.'),
    ],
  },
  {
    title: 'Look around the city',
    tools: [
      tool('explore', 'Buildings on the map', 'Find a building, see it on the map and take the model with you.'),
      tool('coverage', 'What is modelled where', 'A map of how each house in the city is drawn, neighbourhood by neighbourhood.'),
      tool('park-landscape', 'Parks', 'The lawns, ponds, paths and trees of the parks, from above.'),
      tool('devlog', 'Dev log', 'What was built on which day, and what is still wrong.'),
      tool('landmark-queue', 'Building queue', 'Which places have a model, and which are still waiting for one.'),
    ],
  },
];

export const TOOL_PAGES: ToolPage[] = TOOL_GROUPS.flatMap((g) => g.tools);

/** Pages that are not tools for a visitor, by file name without `.html`. They keep their address; nothing links them from What's New. */
export const LEFT_OUT: Record<string, string> = {
  // Pages of the site itself, reached from its own menus.
  index: 'the ride', landing: 'the homepage', 'landing-90s-a': 'an old homepage draft', 'landing-90s-b': 'an old homepage draft',
  'whats-new': 'the page that lists the tools', credits: 'text', privacy: 'text',
  // Needs a file that only stands on the computer that made it, so it is empty on the site.
  'facade-photo-lab': 'needs local files', 'facade-recipe-lab': 'needs local files', 'roofline-review': 'needs local files',
  'material-report': 'its pictures are not on the site', 'material-demo': 'its photos are not on the site', 'district-materials': 'its report is not on the site',
  'thousand-building-review': 'its pictures are not on the site', 'street-generator-demos': 'its pictures are not on the site',
  // Labelling and measuring work: something to do, not something to look at.
  'trivia-review': 'review work', 'router-review': 'review work', 'signage-review': 'review work', 'wall-colour-review': 'review work',
  'model-reuse-review': 'review work', 'phone-test': 'a speed test, opened from a link', 'loop-status': 'progress of the builders',
  'reconstruction-status': 'progress of the builders', scan: 'a game of its own for making scans', 'pano-anchor': 'measuring work',
  // Its camera controls belong to the map library the ride no longer uses, so it stops with an error (seen 2026-12-25).
  'allotment-houses-demo': 'broken since the ride got its own map',
  // Trials that the game has replaced or never took over.
  'building-compare': 'an old trial', 'facade-block-demo': 'an old trial', 'facade-compare': 'an old trial', 'facade-model-eval': 'an old trial',
  'facade-world-demo': 'an old trial', 'haarlemmerdijk-block': 'an old trial', 'marnixstraat-pilot': 'an old trial', 'own-ground': 'an old trial',
  'no-maplibre': 'an old trial', 'ordinary-building-pilot': 'an old trial', 'ordinary-buildings': 'an old trial',
  'pointcloud-facades': 'an old trial', 'renderer-spike': 'an old trial', 'rendering-spike': 'an old trial', 'rgb-city-demo': 'an old trial',
  'sculpture-splat-demo': 'an old trial', 'signature-landmark-demo': 'an old trial', 'street-chunks': 'an old trial',
  // Draws one model named in its address; blank without one.
  'kit-viewer': 'part of other pages', 'model-compare': 'part of other pages',
};
