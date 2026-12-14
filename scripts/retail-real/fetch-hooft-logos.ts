/**
 * Fetch official brand logos for the Pieter Cornelisz. Hooftstraat luxury stores (and any block-face sign logos).
 * Uses Wikidata P154 (logo image) on Wikimedia Commons, with Wikipedia pageimage fallback, following
 * scripts/retail-real/fetch-chain-logos.ts. Saves normalised PNGs to data/retail-ground/hooft-logos/<slug>.png
 * and records provenance (source URL, licence, fetch date) in data/retail-ground/hooft-logos/provenance.json.
 *
 *   node --import tsx scripts/retail-real/fetch-hooft-logos.ts [--only=chanel,dior] [--refetch]
 */
import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';

const arg = (n: string) => process.argv.find(a => a.startsWith(`--${n}=`))?.slice(n.length + 3);
const only = arg('only')?.split(',').filter(Boolean);
const refetch = process.argv.includes('--refetch');
const UA = 'MapRecall/1.0 (+https://github.com/blackmad/map-recall2)';
const OUT = 'data/retail-ground/hooft-logos';
const PROV = path.join(OUT, 'provenance.json');
fs.mkdirSync(OUT, { recursive: true });
const prov: Record<string, Record<string, unknown>> = fs.existsSync(PROV) ? JSON.parse(fs.readFileSync(PROV, 'utf8')) : {};

export interface BrandTarget {
  /** Slug matching sign text normalisation (signLogoSlug). */
  slug: string;
  /** Display / search name. */
  name: string;
  /** Exact Wikidata QID when known (avoids homonyms like Diesel fuel, Omega letter, Celine Dion). */
  wikidata?: string;
  /** Reuse an already-fetched chain logo in data/retail-ground/chain-logos/<key>.png. */
  reuseChain?: string;
  /** Optional explicit Wikimedia Commons filename (without File:). */
  commonsFile?: string;
}

export const HOOFT_BRANDS: BrandTarget[] = [
  { slug: 'alexander-mcqueen', name: 'Alexander McQueen', wikidata: 'Q13882231' },
  { slug: 'ba-and-sh', name: 'ba&sh', wikidata: 'Q106204008' },
  { slug: 'balenciaga', name: 'Balenciaga', wikidata: 'Q1530892' },
  { slug: 'bally', name: 'Bally', wikidata: 'Q674986', commonsFile: 'Bally Logo.svg' },
  { slug: 'boss', name: 'Hugo Boss', wikidata: 'Q491627', reuseChain: 'hugo-boss' },
  { slug: 'bottega-veneta', name: 'Bottega Veneta', wikidata: 'Q894683' },
  { slug: 'breitling', name: 'Breitling', wikidata: 'Q658742' },
  { slug: 'burberry', name: 'Burberry', wikidata: 'Q390107', reuseChain: 'burberry' },
  { slug: 'bvlgari', name: 'Bulgari', wikidata: 'Q752515' },
  { slug: 'canada-goose', name: 'Canada Goose', wikidata: 'Q5029377' },
  { slug: 'carolina-herrera', name: 'Carolina Herrera', commonsFile: 'Carolina Herrera logo.svg' },
  { slug: 'caroline-biss', name: 'Caroline Biss', wikidata: 'Q111605906' },
  { slug: 'cartier', name: 'Cartier', wikidata: 'Q538587' },
  { slug: 'cavallaro-napoli', name: 'Cavallaro Napoli' },
  { slug: 'celine', name: 'Celine', wikidata: 'Q2943984' },
  { slug: 'chanel', name: 'Chanel', wikidata: 'Q218115' },
  { slug: 'chopard', name: 'Chopard', wikidata: 'Q662381' },
  { slug: 'cybex', name: 'Cybex', commonsFile: 'CybexSignatureLogo.png' },
  { slug: 'diesel', name: 'Diesel', wikidata: 'Q158285' },
  { slug: 'dior', name: 'Christian Dior', wikidata: 'Q542767' },
  { slug: 'dita', name: 'DITA Eyewear' },
  { slug: 'dolce-and-gabbana', name: 'Dolce & Gabbana', wikidata: 'Q214480' },
  { slug: 'elisabetta-franchi', name: 'Elisabetta Franchi', wikidata: 'Q21208064' },
  { slug: 'emporio-armani', name: 'Emporio Armani', wikidata: 'Q157054' },
  { slug: 'fabiana-filippi', name: 'Fabiana Filippi' },
  { slug: 'fendi', name: 'Fendi', wikidata: 'Q508090' },
  { slug: 'gassan', name: 'Gassan Diamonds', wikidata: 'Q2104839' },
  { slug: 'gucci', name: 'Gucci', wikidata: 'Q178516' },
  { slug: 'hackett', name: 'Hackett London', wikidata: 'Q1567231' },
  { slug: 'hermes', name: 'Hermès', wikidata: 'Q843887', reuseChain: 'hermes' },
  { slug: 'iro', name: 'IRO Paris' },
  { slug: 'isabel-marant', name: 'Isabel Marant', wikidata: 'Q2601875' },
  { slug: 'iwc', name: 'IWC Schaffhausen', wikidata: 'Q673891' },
  { slug: 'jil-sander', name: 'Jil Sander', wikidata: 'Q1688996' },
  { slug: 'jimmy-choo', name: 'Jimmy Choo', wikidata: 'Q1420096', commonsFile: 'Jimmy Choo logo.svg' },
  { slug: 'la-perla', name: 'La Perla', wikidata: 'Q1625504', commonsFile: 'La Perla Logo New.svg' },
  { slug: 'loewe', name: 'Loewe', wikidata: 'Q1209052' },
  { slug: 'longchamp', name: 'Longchamp', wikidata: 'Q1869471' },
  { slug: 'louis-vuitton', name: 'Louis Vuitton', wikidata: 'Q191485' },
  { slug: 'marina-rinaldi', name: 'Marina Rinaldi', wikidata: 'Q3848051' },
  { slug: 'massimo-dutti', name: 'Massimo Dutti', wikidata: 'Q788231' },
  { slug: 'michael-kors', name: 'Michael Kors', wikidata: 'Q3141145' },
  { slug: 'moncler', name: 'Moncler', wikidata: 'Q1548951' },
  { slug: 'montblanc', name: 'Montblanc', wikidata: 'Q156091' },
  { slug: 'mulberry', name: 'Mulberry', wikidata: 'Q1952202' },
  { slug: 'oger', name: 'Oger', wikidata: 'Q2102348' },
  { slug: 'omega', name: 'Omega SA', wikidata: 'Q659224' },
  { slug: 'panerai', name: 'Panerai', wikidata: 'Q684003' },
  { slug: 'philipp-plein', name: 'Philipp Plein' },
  { slug: 'prada', name: 'Prada', wikidata: 'Q193136' },
  { slug: 'profuomo', name: 'Profuomo' },
  { slug: 'ralph-lauren', name: 'Ralph Lauren Corporation', wikidata: 'Q270640', commonsFile: 'Ralph Lauren logo.svg' },
  { slug: 'rimowa', name: 'Rimowa', wikidata: 'Q691192', commonsFile: 'RIMOWA Logo.svg' },
  { slug: 'saint-laurent', name: 'Yves Saint Laurent', wikidata: 'Q2282172' },
  { slug: 'sandro', name: 'Sandro Paris', wikidata: 'Q16675657', commonsFile: 'Sandro logo.svg' },
  { slug: 'schaap-en-citroen', name: 'Schaap en Citroen', wikidata: 'Q18002536' },
  { slug: 'stone-island', name: 'Stone Island', wikidata: 'Q1756846' },
  { slug: 'tag-heuer', name: 'TAG Heuer' },
  { slug: 'tiffany-and-co', name: 'Tiffany & Co.', wikidata: 'Q1066858' },
  { slug: 'tod-s', name: "Tod's", wikidata: 'Q1807563', commonsFile: 'Tods.svg' },
  { slug: 'tommy-hilfiger', name: 'Tommy Hilfiger', wikidata: 'Q634881' },
  { slug: 'vacheron-constantin', name: 'Vacheron Constantin', wikidata: 'Q659029' },
  { slug: 'van-cleef-and-arpels', name: 'Van Cleef & Arpels', wikidata: 'Q1543541' },
  { slug: 'versace', name: 'Versace', wikidata: 'Q696376' },
  { slug: 'weekend', name: 'Max Mara', wikidata: 'Q1151774' },
  { slug: 'woolrich', name: 'Woolrich', wikidata: 'Q3569866' },
  { slug: 'zadig-and-voltaire', name: 'Zadig & Voltaire', wikidata: 'Q3574520' },
  { slug: 'zegna', name: 'Zegna', wikidata: 'Q1355742', commonsFile: 'Zegna wordmark.svg' },
];

const sleep = (ms: number) => new Promise(r => setTimeout(r, ms));
async function get(url: string): Promise<Response> {
  for (let k = 0; k < 4; k++) {
    const r = await fetch(url, { headers: { 'User-Agent': UA } });
    if (r.status !== 429 && r.status < 500) return r;
    await sleep(1500 * (k + 1));
  }
  return fetch(url, { headers: { 'User-Agent': UA } });
}

async function savePng(raw: Buffer, outPath: string): Promise<void> {
  const svg = /<svg[\s>]/i.test(raw.subarray(0, 2000).toString('utf8'));
  const meta = await sharp(raw).metadata();
  const density = svg && meta.width ? Math.min(2400, Math.max(72, 72 * 640 / meta.width)) : undefined;
  await sharp(raw, density ? { density } : {}).ensureAlpha().resize({ width: 640, withoutEnlargement: !svg }).png().toFile(outPath);
}

async function fetchCommonsFile(filename: string, outPath: string): Promise<{ renderUrl: string; source: string; licence: string } | null> {
  const api = `https://commons.wikimedia.org/w/api.php?action=query&format=json&titles=File:${encodeURIComponent(filename)}&prop=imageinfo&iiprop=url|extmetadata&iiurlwidth=640`;
  const r = await get(api);
  if (!r.ok) return null;
  const cj = await r.json() as { query?: { pages?: Record<string, { imageinfo?: Array<{ thumburl?: string; url?: string; extmetadata?: Record<string, { value: string }> }> }> } };
  const ii = Object.values(cj.query?.pages ?? {})[0]?.imageinfo?.[0];
  const imgUrl = ii?.thumburl ?? ii?.url;
  if (!imgUrl) return null;
  const img = await get(imgUrl);
  if (!img.ok) return null;
  await savePng(Buffer.from(await img.arrayBuffer()), outPath);
  const licence = ii?.extmetadata?.LicenseShortName?.value ?? 'Wikimedia Commons';
  return { renderUrl: imgUrl, source: `https://commons.wikimedia.org/wiki/File:${encodeURIComponent(filename)}`, licence };
}

const chainProvPath = 'data/retail-ground/chain-logos/provenance.json';
const chainProv: Record<string, Record<string, unknown>> = fs.existsSync(chainProvPath) ? JSON.parse(fs.readFileSync(chainProvPath, 'utf8')) : {};

const targets = HOOFT_BRANDS.filter(b => !only || only.includes(b.slug));
let got = 0, miss = 0;

for (const b of targets) {
  const file = path.join(OUT, `${b.slug}.png`);
  if (fs.existsSync(file) && prov[b.slug] && !refetch) { got++; continue; }

  if (b.reuseChain) {
    const src = path.join('data/retail-ground/chain-logos', `${b.reuseChain}.png`);
    if (fs.existsSync(src)) {
      fs.copyFileSync(src, file);
      prov[b.slug] = { ...(chainProv[b.reuseChain] ?? {}), name: b.name, reusedFrom: b.reuseChain };
      got++;
      console.log(`REUSE ${b.slug} <- ${b.reuseChain}`);
      continue;
    }
  }

  try {
    if (b.commonsFile) {
      const res = await fetchCommonsFile(b.commonsFile, file);
      if (res) {
        prov[b.slug] = { name: b.name, wikidata: b.wikidata, file: `File:${b.commonsFile}`, ...res, fetched: new Date().toISOString().slice(0, 10) };
        got++; console.log(`OK (commons) ${b.slug}: ${b.commonsFile}`);
        continue;
      }
    }

    if (!b.wikidata) {
      // No Wikidata QID: try Wikimedia Commons search directly.
      const q = `"${b.name}" logo`;
      const sr = await get(`https://commons.wikimedia.org/w/api.php?action=query&format=json&list=search&srnamespace=6&srlimit=8&srsearch=${encodeURIComponent(q)}`);
      if (sr.ok) {
        const sj = await sr.json() as { query?: { search?: Array<{ title: string }> } };
        const toks = b.name.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim().split(' ').filter(t => t.length >= 2);
        const cand = (sj.query?.search ?? []).map(x => x.title.replace(/^File:/, '')).find(t => {
          const lo = t.toLowerCase();
          return /\.(svg|png)$/i.test(lo) && /logo|wordmark/i.test(lo) && !/store|shop|boutique|flag|map|building|sign|bag|watch|shoe|perfume|bottle|car/i.test(lo) && toks.every(tok => lo.includes(tok));
        });
        if (cand) {
          const res = await fetchCommonsFile(cand, file);
          if (res) {
            prov[b.slug] = { name: b.name, file: `File:${cand}`, ...res, fetched: new Date().toISOString().slice(0, 10) };
            got++; console.log(`OK (search) ${b.slug}: ${cand}`);
            await sleep(200);
            continue;
          }
        }
      }
      miss++; console.log(`MISS (no-wd) ${b.slug}`);
      continue;
    }

    const wdResp = await get(`https://www.wikidata.org/wiki/Special:EntityData/${b.wikidata}.json`);
    if (!wdResp.ok) throw new Error(`wikidata ${wdResp.status}`);
    const wd = await wdResp.json() as { entities: Record<string, { claims?: Record<string, Array<{ mainsnak: { datavalue?: { value: string } } }>>; sitelinks?: Record<string, { title: string }> }> };
    const ent = Object.values(wd.entities)[0];
    const p154 = ent?.claims?.P154?.[0]?.mainsnak.datavalue?.value;
    if (p154) {
      const res = await fetchCommonsFile(p154, file);
      if (res) {
        prov[b.slug] = { name: b.name, wikidata: b.wikidata, file: `File:${p154}`, ...res, fetched: new Date().toISOString().slice(0, 10) };
        got++; console.log(`OK (P154) ${b.slug}: ${p154}`);
        await sleep(200);
        continue;
      }
    }

    // Fallback: enwiki / nlwiki pageimage if filename contains logo
    let done = false;
    for (const wiki of ['enwiki', 'nlwiki']) {
      const title = ent?.sitelinks?.[wiki]?.title;
      if (!title) continue;
      const host = `https://${wiki.slice(0, 2)}.wikipedia.org`;
      const pj = await (await get(`${host}/w/api.php?action=query&format=json&prop=pageimages&piprop=thumbnail|name&pithumbsize=640&titles=${encodeURIComponent(title)}`)).json() as { query?: { pages?: Record<string, { pageimage?: string; thumbnail?: { source: string } }> } };
      const pg = Object.values(pj.query?.pages ?? {})[0];
      if (!pg?.pageimage || !pg.thumbnail || !/logo|wordmark|beeldmerk/i.test(pg.pageimage)) continue;
      const img = await get(pg.thumbnail.source);
      if (!img.ok) continue;
      await savePng(Buffer.from(await img.arrayBuffer()), file);
      prov[b.slug] = { name: b.name, wikidata: b.wikidata, file: `File:${pg.pageimage}`, source: `${host}/wiki/File:${encodeURIComponent(pg.pageimage)}`, renderUrl: pg.thumbnail.source, licence: 'trademark logo (Wikipedia)', fetched: new Date().toISOString().slice(0, 10) };
      got++; done = true; console.log(`OK (${wiki}) ${b.slug}: ${pg.pageimage}`);
      break;
    }
    if (!done) {
      // Fallback 2: Wikimedia Commons File-namespace search for "<name> logo" (.svg or .png).
      const q = `"${b.name}" logo`;
      const sr = await get(`https://commons.wikimedia.org/w/api.php?action=query&format=json&list=search&srnamespace=6&srlimit=8&srsearch=${encodeURIComponent(q)}`);
      if (sr.ok) {
        const sj = await sr.json() as { query?: { search?: Array<{ title: string }> } };
        const toks = b.name.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim().split(' ').filter(t => t.length >= 2);
        const cand = (sj.query?.search ?? []).map(x => x.title.replace(/^File:/, '')).find(t => {
          const lo = t.toLowerCase();
          return /\.(svg|png)$/i.test(lo) && /logo|wordmark/i.test(lo) && !/store|shop|boutique|flag|map|building|sign|bag|watch|shoe|perfume|bottle|car/i.test(lo) && toks.every(tok => lo.includes(tok));
        });
        if (cand) {
          const res = await fetchCommonsFile(cand, file);
          if (res) {
            prov[b.slug] = { name: b.name, ...(b.wikidata ? { wikidata: b.wikidata } : {}), file: `File:${cand}`, ...res, fetched: new Date().toISOString().slice(0, 10) };
            got++; done = true; console.log(`OK (search) ${b.slug}: ${cand}`);
          }
        }
      }
    }
    if (!done) { miss++; console.log(`MISS ${b.slug} (${b.wikidata ?? 'no-wd'})`); }
    await sleep(200);
  } catch (e) {
    miss++; console.log(`ERR ${b.slug}: ${(e as Error).message}`);
  }
}

fs.writeFileSync(PROV, JSON.stringify(prov, null, 2) + '\n');
console.log(`Done: ${got} logos ready, ${miss} missing.`);
