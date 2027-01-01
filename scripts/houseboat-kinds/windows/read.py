"""Reads the windows, roof plants and wall colour of every houseboat with a clear photo, through the Claude API.

    uv run --with anthropic --with pillow scripts/houseboat-kinds/windows/read.py [--check-key | --dry-run | --pilot-only] [--limit-usd 10]

1. pilot   Haiku reads the 50 boats of labels.json; the run stops there if it finds or gets right too few windows.
2. haiku   Haiku reads all other boats, two photos a sheet.
3. sonnet  Sonnet rereads the odd ones (see `odd`).

It uses the Message Batches API (half price) and never sends a batch whose worst case could pass --limit-usd. Photos,
batch ids and answers are kept in .cache/houseboat-windows/, so a stopped run goes on where it was. The result is
.cache/houseboat-windows/windows.json. Sign in first with `ant auth login`, or set ANTHROPIC_API_KEY.
"""
import argparse, base64, concurrent.futures, json, sys, time, urllib.request
from io import BytesIO
from pathlib import Path

import anthropic
from PIL import Image, ImageDraw, ImageFont

HERE = Path(__file__).parent
CACHE = Path('.cache/houseboat-windows')
HAIKU, SONNET = 'claude-haiku-5-5', 'claude-sonnet-5-6'
# Dollars per million tokens in a batch, half the list price of 2026-12-25: input, output.
PRICE = {HAIKU: (0.05, 0.25), SONNET: (1.0, 5.0)}
MAX_TOKENS = 8000
MAX_INPUT = 6000  # one sheet is about 2,500 tokens, the brief and the schema under 1,500
BATCH_BYTES = 180_000_000  # the API takes 256 MB
BATCH_SHEETS = 100  # small, so that the worst case of one batch leaves room under the limit
WIDTH, HEIGHT = 1500, 600
WALLS = ['white', 'cream', 'lightgrey', 'grey', 'darkgrey', 'black', 'brown', 'lightwood', 'red', 'green', 'blue',
         'yellow', 'orange', 'pink', 'purple', 'none']


def record(**properties):
    return {'type': 'object', 'properties': properties, 'required': list(properties), 'additionalProperties': False}


SCHEMA = record(boats={'type': 'array', 'items': record(
    number={'type': 'integer'},
    openings={'type': 'array', 'items': record(
        left={'type': 'number'}, right={'type': 'number'},
        kind={'type': 'string', 'enum': ['window', 'door', 'porthole']},
        row={'type': 'string', 'enum': ['lower', 'upper']})},
    roofPlants={'type': 'boolean'},
    wall={'type': 'string', 'enum': WALLS},
    sure={'type': 'boolean'})})


def load(path, default):
    return json.loads(path.read_text()) if path.exists() else default


def save(path, value):
    part = path.with_suffix('.part')
    part.write_text(json.dumps(value, indent=1))
    part.replace(path)


# Photos and sheets

def fetch(boat, view):
    path = CACHE / 'photos' / f'{boat}.jpg'
    if path.exists():
        return
    pano, heading, fov = view
    url = f'https://api.data.amsterdam.nl/panorama/thumbnail/{pano}/?heading={heading}&width=1600&aspect=1.7&fov={fov}'
    for attempt in range(5):
        try:
            data = urllib.request.urlopen(url, timeout=90).read()
            Image.open(BytesIO(data)).load()
            path.write_bytes(data)
            return
        except OSError as error:
            if attempt == 4:
                print(f'no photo for {boat}: {error}')
            time.sleep(2 ** attempt)


def crop(boat):
    """The band of the photo that holds the boat: the full width, 40 % of it high, a little below the horizon."""
    photo = Image.open(CACHE / 'photos' / f'{boat}.jpg').convert('RGB')
    width, height = photo.size
    band = int(width * .4)
    top = int(height * .57 - band / 2)
    return photo.crop((0, top, width, top + band)).resize((WIDTH, HEIGHT), Image.LANCZOS)


def sheet(boats):
    image = Image.new('RGB', (WIDTH, len(boats) * (HEIGHT + 44)), 'white')
    draw = ImageDraw.Draw(image)
    for n, boat in enumerate(boats):
        y = n * (HEIGHT + 44)
        draw.text((3, y), str(n + 1), fill='red', font=ImageFont.load_default(17))
        image.paste(crop(boat), (0, y + 22))
        for tick in range(11):
            x = int(tick * (WIDTH - 1) / 10)
            draw.line((x, y + 22 + HEIGHT, x, y + 27 + HEIGHT), fill='black')
            draw.text((x - (20 if tick == 10 else 4 if tick else 0), y + 25 + HEIGHT), str(tick * 10), fill='black',
                      font=ImageFont.load_default(13))
    out = BytesIO()
    image.save(out, 'JPEG', quality=92)
    return out.getvalue()


# Batches

def request(name, model, boats):
    picture = base64.b64encode(sheet(boats)).decode()
    return {'custom_id': name, 'params': {
        'model': model, 'max_tokens': MAX_TOKENS,
        'output_config': {'effort': 'medium', 'format': {'type': 'json_schema', 'schema': SCHEMA}},
        'messages': [{'role': 'user', 'content': [
            {'type': 'image', 'source': {'type': 'base64', 'media_type': 'image/jpeg', 'data': picture}},
            {'type': 'text', 'text': (HERE / 'brief.md').read_text()}]}]}}


def worst_case(model, sheets):
    price_in, price_out = PRICE[model]
    return sheets * (MAX_INPUT * price_in + MAX_TOKENS * price_out) / 1e6


def usable(message, boats):
    """The answers of one sheet by boat, or None when any part of it can't be trusted."""
    if message.stop_reason != 'end_turn':
        return None
    try:
        rows = json.loads(next(block.text for block in message.content if block.type == 'text'))['boats']
    except (StopIteration, ValueError, KeyError):
        return None
    if sorted(row['number'] for row in rows) != list(range(1, len(boats) + 1)):
        return None
    if any(not 0 <= o['left'] < o['right'] <= 100 for row in rows for o in row['openings']):
        return None
    return {boats[row.pop('number') - 1]: row for row in rows}


class Reader:
    def __init__(self, client, limit):
        self.client, self.limit = client, limit
        self.state = load(CACHE / 'state.json', {'spent': 0.0, 'open': [], 'answers': {HAIKU: {}, SONNET: {}}})

    def store(self):
        save(CACHE / 'state.json', self.state)

    def send(self, model, groups):
        """Sends the sheets in small batches."""
        waiting, size = [], 0
        for n, boats in enumerate(groups):
            item = request(f's{n}', model, boats)
            length = len(item['params']['messages'][0]['content'][0]['source']['data'])
            if waiting and (size + length > BATCH_BYTES or len(waiting) == BATCH_SHEETS):
                self.submit(model, waiting)
                waiting, size = [], 0
            waiting.append((item, boats))
            size += length
        if waiting:
            self.submit(model, waiting)

    def submit(self, model, waiting):
        reserved = sum(worst_case(b['model'], len(b['sheets'])) for b in self.state['open'])
        worst = worst_case(model, len(waiting))
        if self.state['spent'] + reserved + worst > self.limit:
            self.collect()
            if self.state['spent'] + worst > self.limit:
                sys.exit(f"Stopped before sending: ${self.state['spent']:.2f} spent, and this batch could cost up to "
                         f"${worst:.2f}, past the limit of ${self.limit:.2f}. Raise --limit-usd to go on.")
        batch = self.client.messages.batches.create(requests=[item for item, _ in waiting])
        self.state['open'].append({'id': batch.id, 'model': model, 'sheets': {i['custom_id']: b for i, b in waiting}})
        self.store()
        print(f'{model}: sent {len(waiting)} sheets as {batch.id}, at most ${worst:.2f}')

    def collect(self):
        while self.state['open']:
            job = self.state['open'][0]
            while (batch := self.client.messages.batches.retrieve(job['id'])).processing_status != 'ended':
                print(f'  {job["id"]}: {batch.request_counts.processing} sheets to go')
                time.sleep(30)
            price_in, price_out = PRICE[job['model']]
            failed, cost, answers = 0, 0.0, {}
            for line in self.client.messages.batches.results(job['id']):
                found = None
                if line.result.type == 'succeeded':
                    usage = line.result.message.usage
                    cost += (usage.input_tokens * price_in + usage.output_tokens * price_out) / 1e6
                    found = usable(line.result.message, job['sheets'][line.custom_id])
                if found is None:
                    failed += 1
                else:
                    answers.update(found)
            self.state['answers'][job['model']].update(answers)
            self.state['spent'] += cost
            self.state['open'].pop(0)
            self.store()
            print(f'{job["model"]}: {len(answers)} boats read, {failed} sheets without a usable answer, ${cost:.3f}')

    def read(self, model, boats):
        """Two photos a sheet; what fails is tried once more, one photo a sheet."""
        self.collect()
        done = self.state['answers'][model]
        for per in (2, 1):
            left = [b for b in boats if b not in done]
            if left:
                self.send(model, [left[i:i + per] for i in range(0, len(left), per)])
                self.collect()
        return [b for b in boats if b not in done]


# Judging

def match(true, read):
    """Pairs of the same window: half of their joint width shared, or the same place and width within 1.5 and 2."""
    pairs = []
    for a, t in enumerate(true):
        for b, r in enumerate(read):
            shared = max(0, min(t[1], r[1]) - max(t[0], r[0])) / (max(t[1], r[1]) - min(t[0], r[0]))
            near = abs(sum(t) - sum(r)) / 2 <= 1.5 and abs((t[1] - t[0]) - (r[1] - r[0])) <= 2
            if shared >= .5 or near:
                pairs.append((shared, a, b))
    of_true, of_read = {}, {}
    for _, a, b in sorted(pairs, reverse=True):
        if a not in of_true and b not in of_read:
            of_true[a], of_read[b] = b, a
    return of_true, of_read


def score(answers, labels):
    found = missed = wrong = walls = walls_right = 0
    for label in labels:
        answer = answers.get(label['boat'])
        if 'skip' in label or answer is None:
            continue
        if label['walls']:
            walls += 1
            walls_right += answer['wall'] in label['walls']
        true = label['openings']
        if not true:
            continue
        read = [(o['left'], o['right']) for o in answer['openings']]
        of_true, of_read = match(true, read)
        found += len(of_true)
        missed += len(true) - len(of_true)
        wrong += sum(b not in of_read and not any(m[0] <= (r[0] + r[1]) / 2 <= m[1] for m in label['maybe'])
                     for b, r in enumerate(read))
    return {'found': found / max(1, found + missed), 'right': found / max(1, found + wrong),
            'walls': f'{walls_right} of {walls}'}


def odd(answer):
    """Why a boat deserves a second reading, or None."""
    openings = answer['openings']
    if not answer['sure']:
        return 'not sure'
    if not openings:
        return 'no windows'
    if len(openings) > 14:
        return 'very many windows'
    if any(o['right'] - o['left'] > 40 for o in openings):
        return 'very wide window'
    for row in ('lower', 'upper'):
        places = sorted((o['left'], o['right']) for o in openings if o['row'] == row)
        if any(b[0] < a[1] - 1 for a, b in zip(places, places[1:])):
            return 'windows overlap'
    return None


def check_key(boat, view):
    """One boat through the ordinary API: well under a cent. Says what is wrong with the key without showing it."""
    fetch(boat, view)
    try:
        message = anthropic.Anthropic().messages.create(**request('check', HAIKU, [boat])['params'])
    except anthropic.AuthenticationError:
        sys.exit('The key was refused: it is not a working Claude API key.')
    except anthropic.PermissionDeniedError as error:
        sys.exit(f'The key works but may not do this: {error.message}')
    except anthropic.APIStatusError as error:
        # An organization without credits answers 400 "credit balance is too low".
        sys.exit(f'The API answered {error.status_code}: {error.message}')
    except anthropic.APIConnectionError as error:
        sys.exit(f'The API could not be reached: {error}')
    except (anthropic.AnthropicError, TypeError) as error:
        sys.exit(f'No Claude API key or sign-in found: {error}')
    print(f'the key works: {message.usage.input_tokens} tokens in, {message.usage.output_tokens} out')
    print(usable(message, [boat]) or f'but the answer was not usable ({message.stop_reason})')


def main():
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument('--limit-usd', type=float, default=10, help='never spend more than this in all (default 10)')
    parser.add_argument('--dry-run', action='store_true', help='fetch the photos and print the plan, call no API')
    parser.add_argument('--check-key', action='store_true', help='read one boat, at once, to see that the key works')
    parser.add_argument('--pilot-only', action='store_true', help='stop after the 50 labelled boats')
    options = parser.parse_args()

    photos = json.loads((HERE / 'photos.json').read_text())['boats']
    labels = json.loads((HERE / 'labels.json').read_text())['boats']
    pilot = [label['boat'] for label in labels]
    (CACHE / 'photos').mkdir(parents=True, exist_ok=True)

    if options.check_key:
        check_key(pilot[0], photos[pilot[0]])
        return

    wanted = pilot if options.pilot_only else pilot + [b for b in photos if b not in set(pilot)]
    print(f'photos: {len(wanted)} boats')
    with concurrent.futures.ThreadPoolExecutor(8) as pool:
        list(pool.map(lambda b: fetch(b, photos[b]), wanted))
    wanted = [b for b in wanted if (CACHE / 'photos' / f'{b}.jpg').exists()]
    if options.dry_run:
        sheets = (len(wanted) + 1) // 2
        print(f'{len(wanted)} photos ready, {sheets} sheets; Haiku can cost at most ${worst_case(HAIKU, sheets):.2f}')
        return

    reader = Reader(anthropic.Anthropic(), options.limit_usd)
    reader.read(HAIKU, [b for b in pilot if b in wanted])
    result = score(reader.state['answers'][HAIKU], labels)
    print(f"pilot: {result['found']:.0%} of the windows found, {result['right']:.0%} of the finds right, "
          f"wall colour {result['walls']}")
    if result['found'] < .9 or result['right'] < .88:
        sys.exit('The pilot is below 90 % found or 88 % right (the test of 25 December gave 95 and 94), so nothing else was read.')
    if options.pilot_only:
        return

    unread = reader.read(HAIKU, wanted)
    haiku = reader.state['answers'][HAIKU]
    reasons = {b: reason for b in wanted if (reason := odd(haiku[b]) if b in haiku else 'not read')}
    counts = {reason: list(reasons.values()).count(reason) for reason in sorted(set(reasons.values()))}
    print(f'{len(reasons)} odd boats for Sonnet: {counts}; {len(unread)} not read by Haiku')
    reader.read(SONNET, list(reasons))

    sonnet = reader.state['answers'][SONNET]
    boats = {b: {**(sonnet.get(b) or haiku[b]), 'by': 'sonnet' if b in sonnet else 'haiku'}
             for b in sorted(wanted) if b in sonnet or b in haiku}
    save(CACHE / 'windows.json', {'pilot': result, 'spentUsd': round(reader.state['spent'], 4), 'boats': boats})
    print(f"{len(boats)} boats, {sum(len(b['openings']) for b in boats.values())} openings, "
          f"${reader.state['spent']:.2f} in all: {CACHE / 'windows.json'}")


if __name__ == '__main__':
    main()
