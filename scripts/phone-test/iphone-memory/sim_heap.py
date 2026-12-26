"""What fills the page, by WebKit itself: a heap snapshot of a ride in Safari on the booted iPhone simulator.

  python sim_heap.py <folder for the snapshots> '<address of the ride>' <seconds> [more seconds...]

For each number of seconds the ride is loaded afresh and one snapshot is taken after that long: <seconds>s.json.gz.
Safari must show any page of the same site. The same inspector protocol as record.py, over the simulator's own socket.
"""
import asyncio, gzip, json, os, subprocess, sys, time, uuid
from pymobiledevice3.service_connection import ServiceConnection
from pymobiledevice3.services.webinspector import WebinspectorService
from pymobiledevice3.services.web_protocol.inspector_session import InspectorSession
from pymobiledevice3.services.web_protocol.session_protocol import SessionProtocol


class Simulator(WebinspectorService):
    def __init__(self, path):
        super().__init__(None); self.path = path

    async def _connect_or_raise_disabled(self):
        self.service = ServiceConnection(*await asyncio.open_unix_connection(self.path, limit=1 << 26))
        await self._report_identifier()
        await self._handle_recv(await self._recv_message())


async def main():
    folder, address, waits = sys.argv[1], sys.argv[2], [float(x) for x in sys.argv[3:]]
    os.makedirs(folder, exist_ok=True)
    path = subprocess.check_output(['xcrun', 'simctl', 'getenv', 'booted', 'RWI_LISTEN_SOCKET'], text=True).strip()
    host = address.split('/')[2]
    for wait in waits:
        inspector = Simulator(path); await inspector.connect()
        for _ in range(20):
            pages = [p for p in await inspector.get_open_application_pages(timeout=1) if host in (p.page.web_url or '')]
            if pages: break
        else: raise SystemExit(f'no {host} page in the simulator')
        s = await InspectorSession.create(SessionProtocol(inspector, str(uuid.uuid4()).upper(), pages[0].application, pages[0].page, method_prefix=''))

        async def ask(method, limit=20, **params):
            return await asyncio.wait_for(s.send_and_receive({'method': method, 'params': params}), limit)

        await ask('Runtime.evaluate', expression=f'location.href={json.dumps(address)}', returnByValue=True)
        await asyncio.sleep(wait)
        await ask('Heap.enable'); t = time.time()
        r = await ask('Heap.snapshot', 180)
        if 'result' not in r: r = json.loads(r['params']['message'])
        data = r['result']['snapshotData']
        out = os.path.join(folder, f'{wait:g}s.json.gz')
        with gzip.open(out, 'wt', compresslevel=3) as f: f.write(data)
        print(out, len(data), 'characters,', round(time.time() - t, 1), 's')
        await inspector.close(); await asyncio.sleep(2)


asyncio.run(main())
