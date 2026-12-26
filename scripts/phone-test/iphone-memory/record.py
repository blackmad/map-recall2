"""Records the memory of a Safari page on a connected iPhone, by kind, until it crashes (Web Inspector's Memory timeline).

  python record.py <out.jsonl> <seconds> '<query of the ride>' [more queries...]

The page https://rideamsterdam.nl/phone-test must be open in Safari, the phone unlocked, Web Inspector on. For each
query the page goes to /ride?<query>; every half second WebKit reports javascript, jit, images, layers, page and other
(bytes), and once a second the game says how far it is. Afterwards, or when it dies, the page goes back to /phone-test.
"""
import asyncio, json, sys, time
from pymobiledevice3.lockdown import create_using_usbmux
from pymobiledevice3.services.webinspector import WebinspectorService
from pymobiledevice3.services.web_protocol.inspector_session import InspectorSession

SITE = 'https://rideamsterdam.nl'
STATE = """(()=>{const g=window.canalRecallGame,v=g&&g.vectorMap,b=v&&v._threeBuildings,o=v&&v._ownGround,s=window.__canalRecallLoadSteps||[],c=document.querySelector('canvas'),p=window.__canalPerf;
const q=f=>{try{return f()}catch(e){return null}};
return JSON.stringify({at:location.pathname,t:Math.round(performance.now()),state:g&&g.state,step:(s[s.length-1]||[])[0],steps:s.length,ground:q(()=>o.startup.finishedGround),
chunks:q(()=>b.chunks.size),gl:q(()=>p.rendererInfo()),snap:q(()=>p.snapshot()),px:c&&c.width})})()"""


class Session(InspectorSession):
    out = None; label = ''; t0 = 0.0; dead = False

    def __init__(self, protocol, target_id=None):
        super().__init__(protocol, target_id)
        self.response_methods['Memory.trackingUpdate'] = self.on_memory
        for name in ('Memory.trackingStart', 'Memory.trackingComplete', 'Memory.memoryPressure', 'Inspector.targetCrashed', 'Inspector.detached'):
            self.response_methods[name] = lambda m, name=name: self.note(name, m.get('params'))

    def note(self, what, data=None):
        row = {'run': self.label, 's': round(time.time() - self.t0, 2), 'what': what, 'data': data}
        self.out.write(json.dumps(row) + '\n'); self.out.flush()
        if what == 'memory':
            print(f"{row['s']:6.1f} " + ' '.join(f'{k} {v}' for k, v in data.items()))
        else:
            print(f"{row['s']:6.1f} {what} {json.dumps(data)[:260]}")
        if what == 'Inspector.targetCrashed':
            self.dead = True

    def on_memory(self, m):
        kinds = {c['type']: round(c['size'] / 1048576) for c in m['params']['event']['categories']}
        self.note('memory', {**kinds, 'total': sum(kinds.values())})

    def _target_created(self, response):
        info = response['params']['targetInfo']; self.note('target', {k: info.get(k) for k in ('type', 'isProvisional')})
        # after a crash Safari opens the same address again by itself, in a new page process
        if self.dead and info.get('type') == 'page': self.set_target_id(info['targetId'])

    def _target_destroyed(self, response):
        self.note('target gone', response['params'].get('targetId') == self.target_id)
        if response['params'].get('targetId') == self.target_id: self.dead = True

    def _target_did_commit_provisional_target(self, response):
        super()._target_did_commit_provisional_target(response); self.dead = False
        asyncio.create_task(self.watch())

    async def ask(self, method, **params):
        return await asyncio.wait_for(self.send_and_receive({'method': method, 'params': params}), 5)

    async def watch(self):
        for method in ('Inspector.enable', 'Memory.enable', 'Memory.startTracking'):
            try: await self.ask(method)
            except Exception as e: self.note('no ' + method, repr(e)[:200])

    async def js(self, code):
        r = await self.ask('Runtime.evaluate', expression=code, returnByValue=True)
        return json.loads(r['params']['message'])['result']['result'].get('value') if self.target_id else r['result']['result'].get('value')


async def open_session(inspector, out, label):
    for _ in range(30):
        pages = [p for p in await inspector.get_open_application_pages(timeout=1) if 'rideamsterdam' in (p.page.web_url or '')]
        if pages: break
        await asyncio.sleep(1)
    else: raise SystemExit('no rideamsterdam.nl page in Safari: is it open, and the phone unlocked?')
    Session.out, Session.label, Session.t0 = out, label, time.time()
    from pymobiledevice3.services.web_protocol.session_protocol import SessionProtocol
    import uuid
    p = SessionProtocol(inspector, str(uuid.uuid4()).upper(), pages[0].application, pages[0].page, method_prefix='')
    s = await Session.create(p)
    await s.watch()
    return s


async def main():
    path, secs, queries = sys.argv[1], float(sys.argv[2]), sys.argv[3:]
    lockdown = await create_using_usbmux()
    with open(path, 'a') as out:
        for query in queries:
            async with WebinspectorService(lockdown) as inspector:
                s = await open_session(inspector, out, query)
                s.note('start', query)
                await asyncio.sleep(3)  # the test page alone
                await s.js(f"location.href='{SITE}/ride?{query}'")
                end = time.time() + secs
                while time.time() < end and not s.dead:
                    await asyncio.sleep(1)
                    try: s.note('game', await s.js(STATE))
                    except Exception as e: s.note('no answer', repr(e)[:120])
                s.note('died' if s.dead else 'survived')
                for _ in range(8):  # quickly, or the page that Safari opened again dies a second time
                    try: await s.js(f"location.href='{SITE}/phone-test'"); break
                    except Exception as e: s.note('could not go back', repr(e)[:120]); await asyncio.sleep(0.5)
                await asyncio.sleep(2)
            await asyncio.sleep(35)  # WebKit gives up on a tab that dies twice in a short time


asyncio.run(main())
