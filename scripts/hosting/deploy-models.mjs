// Publishes the building models' own Cloudflare Pages projects (src/canalRecall/modelProjects.json) from what build-pages-site.mjs
// split off, and asks each for a model as the game does. Runs before the site is published. While the stage is `publish` the live
// game does not ask there, so a failure is a warning; later it stops the release, and the site stays as it was.
//   node scripts/hosting/deploy-models.mjs [--dry]     (--dry: says what it would do)
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const { stage, projects } = JSON.parse(fs.readFileSync('src/canalRecall/modelProjects.json', 'utf8'));
const dry = process.argv.includes('--dry'), sha = process.env.GITHUB_SHA ?? '';
const wait = (s) => new Promise((done) => setTimeout(done, s * 1000));
const wrangler = (...args) => dry ? console.log('wrangler', ...args) : execFileSync('npx', ['--yes', 'wrangler@4', 'pages', ...args], { stdio: 'inherit' });
const tries = async (n, work) => { for (let i = 1; ; i++) try { return await work(); } catch (error) { if (i === n) throw error; await wait(10); } };

async function publish({ name }) {
  const dir = `dist-pages-${name}`, model = fs.readdirSync(dir, { recursive: true }).find((f) => f.endsWith('.glb'));
  if (!model) { console.log(`${name}: no models`); return; }
  // There already on every run but the first.
  try { wrangler('project', 'create', name, '--production-branch', 'main'); } catch { /* the deploy tells */ }
  await tries(3, () => wrangler('deploy', dir, '--project-name', name, '--branch', 'main', '--commit-hash', sha));
  if (dry) return;
  await tries(6, async () => {
    const live = await (await fetch(`https://${name}.pages.dev/deployment.json?sha=${sha}`)).text();
    if (!live.includes(sha)) throw new Error(`${name}.pages.dev does not hold ${sha}`);
    const res = await fetch(`https://${name}.pages.dev/${model.split(path.sep).join('/')}`, { headers: { 'Accept-Encoding': 'br' } });
    const got = [res.status, res.headers.get('access-control-allow-origin'), res.headers.get('content-type'), res.headers.get('content-encoding')];
    if (got.join() !== '200,*,application/x-protobuf,br') throw new Error(`${name}: ${model} came as ${got.join()}`);
  });
  console.log(`${name}.pages.dev holds ${sha}`);
}

try { for (const project of projects) await publish(project); } catch (error) {
  if (stage !== 'publish') throw error;
  console.log(`::warning::The models' own project was not published; the live game does not use it yet. ${String(error?.message ?? error).split('\n')[0]}`);
}
