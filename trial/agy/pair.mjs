// node trial/agy/pair.mjs <dir>: joins every render in <dir>/render with its photo, photo left, model right
import fs from 'node:fs';import sharp from 'sharp';
const d=process.argv[2],H=620;fs.mkdirSync(`${d}/pairs`,{recursive:true});
for(const v of JSON.parse(fs.readFileSync(`${d}/views.json`))){
  const r=`${d}/render/${v.name}.png`;if(!fs.existsSync(r))continue;
  const im=[];for(const f of [v.photo&&`${d}/${v.photo}`,r].filter(Boolean)){const b=await sharp(f).resize({height:H}).flatten({background:'#fff'}).png().toBuffer();im.push([b,(await sharp(b).metadata()).width]);}
  let x=0;const c=im.map(([input,w])=>{const o={input,left:x,top:0};x+=w+12;return o;});
  await sharp({create:{width:x-12,height:H,channels:3,background:'#fff'}}).composite(c).jpeg({quality:86}).toFile(`${d}/pairs/${v.name}.jpg`);
}
