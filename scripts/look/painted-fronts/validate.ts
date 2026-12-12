/**
 * Painted fronts validation: the reader against hand labels. The saved crops are re-read with the gates given (so a gate
 * can move without fetching again), combined per pand, and scored:
 *  - painted vs brick: precision and recall of "painted", over the labelled pands the reader read at or over the bar;
 *  - colour family: share of the true-painted reads whose paint family matches the label;
 *  - coverage: read at or over the bar, of the labelled pands.
 * A sweep over the confidence bar prints each bar's figures; `--bar` picks one for the summary.
 *
 *   node --import tsx scripts/look/painted-fronts/validate.ts --in=<reader jsonl> --labels=<labels.json> [--bar=0.66]
 *        [--gates='{"PAINT_MAX_BRICK":0.1}'] [--json=<out>]
 * labels.json: { "<16-digit id>": { "finish": "painted" | "brick" | "unclear", "family"?: "white|cream|grey|black|other", "note"?: "..." } }
 */
import fs from 'node:fs';
import sharp from 'sharp';
import { GAME_FAMILY, PF_GATES, combinePand, isTmx, readCaptureFinish, type CaptureFinish, type PandFinish } from '../../../src/canalRecall/look/paintedFronts.ts';

const arg = (n: string) => process.argv.find(a => a.startsWith(`--${n}=`))?.slice(n.length + 3);
type Label = { finish: 'painted' | 'brick' | 'unclear'; family?: string; note?: string };

export async function rereadPand(rec: any, gates = PF_GATES): Promise<PandFinish> {
  const caps: CaptureFinish[] = [];
  for (const c of rec.captures) {
    if (!c.crop || !fs.existsSync(c.crop)) continue;
    const { data, info } = await sharp(c.crop).removeAlpha().raw().toBuffer({ resolveWithObject: true });
    caps.push(readCaptureFinish({ data, width: info.width, height: info.height, channels: info.channels }, isTmx(c.panoId), gates));
  }
  return caps.length ? combinePand(caps) : rec.result;
}

export function score(rows: Array<{ id: string; label: Label; read: PandFinish }>, bar: number) {
  const L = rows.filter(r => r.label.finish !== 'unclear');
  const over = L.filter(r => r.read.read && (r.read.confidence ?? 0) >= bar);
  const tp = over.filter(r => r.read.verdict === 'painted' && r.label.finish === 'painted').length;
  const fp = over.filter(r => r.read.verdict === 'painted' && r.label.finish === 'brick').length;
  const fn = over.filter(r => r.read.verdict === 'brick' && r.label.finish === 'painted').length;
  const tn = over.filter(r => r.read.verdict === 'brick' && r.label.finish === 'brick').length;
  const paintedLabelled = L.filter(r => r.label.finish === 'painted').length;
  const famOk = over.filter(r => r.read.verdict === 'painted' && r.label.finish === 'painted' && r.label.family && r.read.family === r.label.family).length;
  const famN = over.filter(r => r.read.verdict === 'painted' && r.label.finish === 'painted' && r.label.family).length;
  return {
    bar, labelled: L.length, readOverBar: over.length, tp, fp, fn, tn,
    precisionPainted: tp + fp ? +(tp / (tp + fp)).toFixed(3) : null,
    recallPaintedOfRead: tp + fn ? +(tp / (tp + fn)).toFixed(3) : null,
    recallPaintedOfLabelled: paintedLabelled ? +(tp / paintedLabelled).toFixed(3) : null,
    precisionBrick: tn + fn ? +(tn / (tn + fn)).toFixed(3) : null,
    familyAgreement: famN ? +(famOk / famN).toFixed(3) : null, familyN: famN,
    // What the game would draw: the game family (white and cream are both light paint), over the true-painted reads that
    // name a family (an unnamed one is not drawn: unstated).
    ...(() => {
      const named = over.filter(r => r.read.verdict === 'painted' && r.label.finish === 'painted' && r.label.family && r.read.family);
      const ok = named.filter(r => GAME_FAMILY[r.read.family as keyof typeof GAME_FAMILY] === GAME_FAMILY[r.label.family as keyof typeof GAME_FAMILY]).length;
      return { gameFamilyAgreement: named.length ? +(ok / named.length).toFixed(3) : null, gameFamilyN: named.length, unnamedPainted: over.filter(r => r.read.verdict === 'painted' && !r.read.family).length };
    })(),
  };
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const recs = fs.readFileSync(arg('in')!, 'utf8').split('\n').filter(Boolean).map(l => JSON.parse(l));
  const labels: Record<string, Label> = JSON.parse(fs.readFileSync(arg('labels')!, 'utf8'));
  const gates = { ...PF_GATES, ...(arg('gates') ? JSON.parse(arg('gates')!) : {}) };
  const rows: Array<{ id: string; label: Label; read: PandFinish }> = [];
  for (const r of recs) if (labels[r.id]) rows.push({ id: r.id, label: labels[r.id], read: await rereadPand(r, gates) });
  const sweep = [0, 0.33, 0.5, 0.66, 0.75, 1].map(b => score(rows, b));
  for (const s of sweep) console.log(JSON.stringify(s));
  const bar = Number(arg('bar') ?? 0.66);
  const miss = rows.filter(r => r.label.finish !== 'unclear' && r.read.read && (r.read.confidence ?? 0) >= bar && (r.read.verdict !== r.label.finish || (r.label.finish === 'painted' && r.label.family && r.read.family !== r.label.family)));
  console.log(`\nmisses at bar ${bar}:`);
  for (const m of miss) console.log(`  ${m.id} label ${m.label.finish}/${m.label.family ?? ''} read ${m.read.verdict}/${m.read.family ?? ''} c${m.read.confidence} ${m.label.note ?? ''}`);
  const unread = rows.filter(r => r.label.finish !== 'unclear' && !(r.read.read && (r.read.confidence ?? 0) >= bar));
  console.log(`not read or under the bar: ${unread.length} (${unread.filter(r => r.label.finish === 'painted').length} painted by label)`);
  if (arg('json')) fs.writeFileSync(arg('json')!, JSON.stringify({ gates, sweep, bar, rows }, null, 1));
}
