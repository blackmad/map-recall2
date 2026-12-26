import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { DOOR_LINES_VERSION, doorLine, parseDoorLines, readSeconds, type DoorLinesFile } from './doorLines.ts';

const file: DoorLinesFile = { version: DOOR_LINES_VERSION, en: { Damstraat: 'It means “dam”.' }, nl: { Damstraat: 'Naar de Dam.' } };

test('a line is spoken after the greeting, in the rider\'s language, and only where something is known', () => {
  assert.equal(doorLine(file, 'Damstraat', 'en', 'Thank you!'), '“Thank you! It means ‘dam’.”');
  assert.equal(doorLine(file, 'Damstraat', 'nl', 'Dank je!'), '“Dank je! Naar de Dam.”');
  assert.equal(doorLine(file, 'Nergensstraat', 'en', 'Hi!'), null);
  assert.equal(doorLine(file, 'constructor', 'en', 'Hi!'), null);
  assert.equal(doorLine({ ...file, version: 99 }, 'Damstraat', 'en', 'Hi!'), null);
  assert.equal(doorLine(null, 'Damstraat', 'en', 'Hi!'), null);
});

test('a longer line stays up longer, within bounds', () => {
  assert.equal(readSeconds(null), 6);
  assert.ok(readSeconds('x'.repeat(100)) > readSeconds('x'.repeat(60)));
  assert.equal(readSeconds('x'.repeat(900)), 13);
});

test('the hand-written list refuses a street named twice and a line without a street', () => {
  assert.deepEqual([...parseDoorLines('# note\n\nA; B | Two streets.\n')], [['A', 'Two streets.'], ['B', 'Two streets.']]);
  assert.throws(() => parseDoorLines('A | one\nA | two'), /two lines/);
  assert.throws(() => parseDoorLines('A line without a street'), /expected/);
});

test('every line fits the ticket, and the extract is up to date', () => {
  for (const [street, line] of parseDoorLines(readFileSync('scripts/delivery/door-lines.txt', 'utf8'))) {
    assert.ok(line.length <= 150 && /[.!?]$/.test(line), `${street}: ${line}`);
  }
  execFileSync(process.execPath, ['--import', 'tsx', 'scripts/delivery/build-door-lines.ts', '--check'], { stdio: 'pipe' });
});
