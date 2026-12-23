/**
 * Lists `kind: large` houses whose installed GLB predates the current compiled mesh.
 *
 *   node --import tsx scripts/building-recipes/stale-installs.ts [--ids] [--strict]   (--strict exits 1 when any install is stale)
 *
 * The installed GLB is quantized, so its bytes cannot be compared with `large-mesh-golden.json` (a hash of the
 * compiled positions). Instead: read the golden as it stood at the commit that last touched the installed GLB (or the
 * earliest recorded hash when the golden did not exist yet) and compare with today's. A house with no installed GLB is
 * reported separately.
 */
import fs from 'node:fs';
import path from 'node:path';
import {compileLargeBuilding} from '../../src/canalRecall/buildingRecipe/largeCompile.ts';
import {validateLargeIntent} from '../../src/canalRecall/buildingRecipe/largeIntent.ts';
import {trustFactsGround} from '../../src/canalRecall/buildingRecipe/facts.ts';
import {sharedTerrain} from '../lib/terrainField.ts';
import {meshHashOf} from './mesh-hash.ts';
import {execFileSync} from 'node:child_process';

const HOUSES = 'scripts/building-recipes/houses', GOLDEN = 'scripts/building-recipes/large-mesh-golden.json', HELD = 'scripts/building-recipes/held-installs.json', MODELS = 'public/canal-drive/models/ordinary-buildings';
const git = (...a: string[]) => execFileSync('/usr/bin/git', a, {encoding: 'utf8', maxBuffer: 1 << 28}).trim();
const content = new Map<string, Record<string, string>>();
const goldenAt = (sha: string) => { if (!content.has(sha)) content.set(sha, JSON.parse(git('show', `${sha}:${GOLDEN}`))); return content.get(sha)!; };
/**
 * The hash the house had when its GLB was last installed: the newest golden
 * commit reachable from the GLB's commit that records the house. Ancestry
 * (not global log order) is what survives merges: a lane that branched
 * before a golden change and merged later sorts its stale goldens as
 * "newer" in `git log` order and reported 37 false stales on 2026-10-14.
 */
function hashAtInstall(id: string, glbSha: string) {
  for (const sha of git('log', '--format=%H', glbSha, '--', GOLDEN).split('\n').filter(Boolean)) {
    const h = goldenAt(sha)[id]; if (h) return h;
  }
  return undefined;
}

const CATALOGUE = 'public/canal-drive/ordinary-buildings-data/catalogue.json';
/** `meshHash` per installed GLB file name, from the catalogue entries that record one. */
const catalogue = new Map<string, string>(
  (JSON.parse(fs.readFileSync(CATALOGUE, 'utf8')).models as {modelUrl?: string; meshHash?: string}[])
    .filter(m => m.meshHash && m.modelUrl).map(m => [path.basename(m.modelUrl!), m.meshHash!] as const));

/** The mesh hash an install would record today. */
function installHashNow(id: string): string {
  const read = (f: string) => JSON.parse(fs.readFileSync(path.join(HOUSES, id, f), 'utf8'));
  return meshHashOf(compileLargeBuilding(validateLargeIntent(read('intent.json')), trustFactsGround(read('facts.json'), sharedTerrain()), {budget: 1e9}).group);
}

export function staleInstalls() {
  const golden: Record<string, string> = JSON.parse(fs.readFileSync(GOLDEN, 'utf8'));
  const held: Record<string, string> = JSON.parse(fs.readFileSync(HELD, 'utf8')).held ?? {};
  const stale: {id: string; installed: string | undefined; golden: string}[] = [], notInstalled: string[] = [], heldStale: string[] = [];
  for (const id of fs.readdirSync(HOUSES).sort()) {
    const f = path.join(HOUSES, id, 'intent.json');
    if (!fs.existsSync(f) || JSON.parse(fs.readFileSync(f, 'utf8')).kind !== 'large') continue;
    const glb = path.join(MODELS, `recipe-large-${id}.glb`);
    if (!fs.existsSync(glb)) { notInstalled.push(id); continue; }
    // Exact when the install recorded `meshHash` on its catalogue entry; otherwise the git heuristic.
    const recorded = catalogue.get(`recipe-large-${id}.glb`);
    const then = recorded ?? hashAtInstall(id, git('log', '-1', '--format=%H', '--', glb));
    // The golden compiles the raw facts, an install the facts on the trusted terrain (reexport-large.ts): same mesh there = current.
    if (then !== golden[id] && !(recorded && recorded === installHashNow(id))) { if (held[id]) heldStale.push(`${id} (${held[id]})`); else stale.push({id, installed: then, golden: golden[id]}); }
  }
  return {stale, notInstalled, heldStale};
}
if (process.argv[1]?.endsWith('stale-installs.ts')) {
  const {stale, notInstalled, heldStale} = staleInstalls();
  if (process.argv.includes('--ids')) console.log(stale.map(s => s.id).join(','));
  else {
    for (const s of stale) console.log(`${s.id}: golden at install ${s.installed} -> ${s.golden}`);
    for (const h of heldStale) console.log(`held: ${h}`);
    console.log(`${stale.length} stale installs${heldStale.length ? `, ${heldStale.length} held` : ''}${notInstalled.length ? `; not installed: ${notInstalled.join(', ')}` : ''}`);
  }
  if (process.argv.includes('--strict') && stale.length) process.exit(1);
}
