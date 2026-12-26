// Who holds the memory in a WebKit heap snapshot (sim_heap.py): bytes by the path of names that leads to them.
//   node --max-old-space-size=8000 heap-owners.mjs <snapshot.json.gz> [names in a path, 7] [rows, 120]
import fs from 'node:fs'; import zlib from 'node:zlib';
const [, , file, deep = '7', rows = '120'] = process.argv;
const { nodes, nodeClassNames, edges, edgeTypes, edgeNames } = JSON.parse(zlib.gunzipSync(fs.readFileSync(file)).toString());
const n = nodes.length / 4, at = new Map(); // nodes: id, bytes, class, flags
for (let i = 0; i < n; i++) at.set(nodes[i * 4], i);
const count = new Uint32Array(n + 1), m = edges.length / 4, from = new Int32Array(m), to = new Int32Array(m); // edges: from, to, type, data
for (let e = 0; e < m; e++) { from[e] = at.get(edges[e * 4]) ?? -1; to[e] = at.get(edges[e * 4 + 1]) ?? -1; if (from[e] >= 0) count[from[e] + 1]++; }
for (let i = 0; i < n; i++) count[i + 1] += count[i];
const next = count.slice(), sorted = new Uint32Array(m);
for (let e = 0; e < m; e++) if (from[e] >= 0) sorted[next[from[e]]++] = e;
const label = new Array(n), depth = new Uint8Array(n), seen = new Uint8Array(n), queue = [at.get(0) ?? 0], own = new Map(), kinds = new Map();
seen[queue[0]] = 1; label[queue[0]] = '';
const nameOf = e => { const type = edgeTypes[edges[e * 4 + 2]]; return type === 'Property' || type === 'Variable' ? edgeNames[edges[e * 4 + 3]] : ''; };
let total = 0;
for (let k = 0; k < queue.length; k++) {
  const i = queue[k], bytes = nodes[i * 4 + 1], kind = nodeClassNames[nodes[i * 4 + 2]];
  total += bytes; own.set(label[i], (own.get(label[i]) ?? 0) + bytes); kinds.set(kind, (kinds.get(kind) ?? 0) + bytes);
  for (let p = count[i]; p < count[i + 1]; p++) {
    const e = sorted[p], j = to[e];
    if (j < 0 || seen[j]) continue;
    seen[j] = 1; const name = nameOf(e), take = name && depth[i] < Number(deep);
    label[j] = take ? `${label[i]}.${name.slice(0, 34)}` : label[i]; depth[j] = depth[i] + (take ? 1 : 0); queue.push(j);
  }
}
const mb = v => (v / 1048576).toFixed(1).padStart(7), top = (map, k) => [...map].sort((a, b) => b[1] - a[1]).slice(0, k);
let all = 0; for (let i = 0; i < n; i++) all += nodes[i * 4 + 1];
console.log(`all ${mb(all)} MB in ${n} cells, reached by a path ${mb(total)}`);
for (const [k, v] of top(kinds, 25)) console.log(mb(v), k);
console.log('---'); for (const [k, v] of top(own, Number(rows))) console.log(mb(v), k);
