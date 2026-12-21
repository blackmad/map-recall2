import json,glob,collections
R='/home/user/map-recall2'
rows=[json.loads(l) for f in glob.glob('/tmp/proto/city/s*.jsonl') for l in open(f) if l.strip()]
err=[r for r in rows if 'error' in r]; ok=[r for r in rows if 'st' in r]
print('cells',len(rows),'errors',len(err),[ (e['key'],e['error'][:80]) for e in err][:5])
ring=json.load(open(R+'/public/data/extracts/amsterdam/coverage-v1/a10-ring.json'))
def find(o):
    if isinstance(o,list) and o and isinstance(o[0],list) and o[0] and isinstance(o[0][0],(int,float)): return o
    if isinstance(o,dict):
        for v in o.values():
            x=find(v)
            if x: return x
    if isinstance(o,list):
        for v in o:
            x=find(v)
            if x: return x
rg=find(ring)
def pip(x,y,r):
    c=False;j=len(r)-1
    for i in range(len(r)):
        a,b=r[i],r[j]
        if (a[1]>y)!=(b[1]>y) and x<(b[0]-a[0])*(y-a[1])/(b[1]-a[1])+a[0]: c=not c
        j=i
    return c
tot=collections.Counter()
for r in ok: tot.update(r['st'])
for k in ['raised','raisedOnGround','raisedOnGroundStack','pavedSteep','pavedSteep20','greenUnder']: print(k,tot[k])
print('pavedSteep by class',{k[11:]:v for k,v in tot.items() if k.startswith('pavedSteep:')})
print('greenUnder by top',{k[11:]:v for k,v in sorted(tot.items(),key=lambda x:-x[1]) if k.startswith('greenUnder:')})
grey=sum(v for k,v in tot.items() if k.startswith('greenUnder:') and k[11:] in('paving','klinker','square','asphalt','gravel','brick','cycle','land','parking'))
print('green bed under paved/land',grey)
ways={}
for r in ok:
    for w in r['ways']:
        o=ways.setdefault(w['id'],dict(w,cells=[]))
        if o is not w and 'cells' in o and o['cells']:
            o['stack']+=w['stack']; o['bad']+=w['bad']; o['at']=o['at'] or w['at']; o['rec']=list(set(o['rec']+w['rec']))
        o['cells'].append(r['key'])
W=list(ways.values()); bad=[w for w in W if w['bad']>=4]
print('bridge ways over a street (stack>=3m):',len(W),'m',round(sum(w['stack'] for w in W)),'| not decked >=4m:',len(bad),'m',round(sum(w['bad'] for w in bad)))
inr=[w for w in bad if w['at'] and pip(w['at'][1],w['at'][0],rg)]
print('  inside ring',len(inr),'outside',len(bad)-len(inr),'| with record',sum(1 for w in bad if w['rec']),'no record',sum(1 for w in bad if not w['rec']))
print('  by highway',collections.Counter(w['hw'] for w in bad).most_common(12))
print('  motor roads',sum(1 for w in bad if w['hw'] in('motorway','motorway_link','trunk','trunk_link','primary','primary_link','secondary','secondary_link','tertiary','tertiary_link','unclassified','residential','service','busway')))
bad.sort(key=lambda w:-w['bad'])
for w in bad[:25]: print('  ',w['id'],w['hw'],w.get('name'),round(w['bad']),'m of',round(w['stack']),w['at'],w['rec'])
json.dump(bad,open('/tmp/proto/city/undecked-ways.json','w'),indent=0)
cells=sorted(ok,key=lambda r:-(r['st'].get('pavedSteep',0)))[:8]; print('worst pavedSteep cells',[(r['key'],r['st'].get('pavedSteep')) for r in cells])
cells=sorted(ok,key=lambda r:-(r['st'].get('raisedOnGroundStack',0)))[:8]; print('worst raisedOnGroundStack cells',[(r['key'],r['st'].get('raisedOnGroundStack')) for r in cells])
