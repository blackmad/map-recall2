// What each boat is drawn as, for collect.py: node --import tsx scripts/houseboat-kinds/looks/forms.ts
import fs from 'node:fs'; import { houseboatReceipt } from '../../../src/canalRecall/houseboats.ts';
const {boats}=JSON.parse(fs.readFileSync('public/data/extracts/amsterdam/houseboats.json','utf8')); const o:any={},n:any={};
for(const b of boats){const d=houseboatReceipt(b).draw;o[b.id]=d;n[d]=(n[d]??0)+1;} fs.writeFileSync('.cache/houseboat-looks/forms.json',JSON.stringify(o)); console.log(n);
