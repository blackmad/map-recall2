/**
 * Where the building models come from. The site's host takes 20,000 files a project and the models are what grows, so they have
 * projects of their own (modelProjects.json; split off by scripts/hosting/build-pages-site.mjs; David, 2026-12-30). Everywhere
 * but on the live site, and for every file that is not a model, an address stays as it is. `?modelHost=0|1` overrides the stage.
 */
import settings from './modelProjects.json';

export interface ModelProject { name: string; folder: string }
export type ModelStage = 'publish' | 'use' | 'only';
const SITES = new Set(['rideamsterdam.nl', 'www.rideamsterdam.nl', 'rideamsterdam.pages.dev']);

/** The project that holds a file of the site (`models/x.glb`, from the root); null: the site itself does. */
export const projectOf = (path: string, projects: readonly ModelProject[] = settings.projects): ModelProject | null =>
  path.endsWith('.glb') ? projects.find(p => path.startsWith(p.folder)) ?? null : null;

/** The address in the models' own project, or null when the page's own is the one to ask. */
export function modelAddress(href: string, page: { hostname: string; search: string } = location, stage = settings.stage as ModelStage): string | null {
  if (!SITES.has(page.hostname)) return null;
  const asked = /[?&]modelHost=([01])\b/.exec(page.search)?.[1];
  if (asked === '0' || asked === undefined && stage === 'publish') return null;
  const url = new URL(href, `https://${page.hostname}/`);
  if (url.hostname !== page.hostname) return null;
  const project = projectOf(url.pathname.slice(1));
  return project && `https://${project.name}.pages.dev${url.pathname}${url.search}`;
}

type Load = (url: string, onLoad: (data: any) => void, onProgress?: (event: any) => void, onError?: (error: unknown) => void) => void;
/** Makes a GLTFLoader ask the models' project first; when that fails, the page's own address as before. */
export function fromModelHost<T extends { load: Load }>(loader: T, address: (url: string) => string | null = modelAddress): T {
  const load = loader.load.bind(loader) as Load;
  loader.load = ((url, onLoad, onProgress, onError) => {
    const there = address(url);
    if (there) load(there, onLoad, onProgress, () => load(url, onLoad, onProgress, onError));
    else load(url, onLoad, onProgress, onError);
  }) as Load as T['load'];
  return loader;
}
