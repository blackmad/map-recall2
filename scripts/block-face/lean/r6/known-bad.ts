/**
 * Lean recalibration: the known-bad early render ruysch-307-393-r1 (the auto-placed install of Ruyschstraat plots 4-5,
 * 161684 and 155674, that the round-1 judge calibration expected to hold: projecting balcony stacks drawn flush and a
 * grey palette from another street). Its strip is the full face's strip (same date, 40 px/m) cut at plot 4-5's span,
 * and its installed intent is compiled (never installed) into artifacts/lean-faces/ruysch-307-393-r1/lane for
 * recalibrate.ts to score.
 *   node --import tsx scripts/block-face/lean/r6/known-bad.ts
 */
import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';
import {faceFacts, FACES, STAGING} from '../facts.ts';
import {selfCheck} from '../selfCheck.ts';

const face = 'ruysch-307-393-r1', full = 'ruysch-307-393';
const s1 = JSON.parse(fs.readFileSync(path.join(FACES, face, 'strip.json'), 'utf8')), sF = JSON.parse(fs.readFileSync(path.join(FACES, full, 'strip.json'), 'utf8'));
const first = sF.spans.find((s: any) => s.pandId === s1.spans[0].pandId);
if (s1.date !== sF.date || s1.pixelsPerMetre !== sF.pixelsPerMetre || s1.height !== sF.height || !first) throw Error('ruysch-307-393-r1 is not a cut of the full strip');
const target = path.join(STAGING, face, 'strip.jpg');
fs.mkdirSync(path.dirname(target), {recursive: true});
await sharp(path.join(STAGING, full, 'strip.jpg')).extract({left: first.px[0], top: 0, width: s1.width, height: s1.height}).jpeg({quality: 95}).toFile(target);
const ff = await faceFacts(face);
const intent = JSON.parse(fs.readFileSync(path.join(FACES, face, 'intent.json'), 'utf8'));
const run = await selfCheck(ff, intent, new Map(), 'lane');
console.log(`${face}: ${run.checks.map(c => `${c.pass ? 'ok' : 'FAIL'} ${c.id}`).join(' | ')}\n  ${run.modelOrtho}`);
