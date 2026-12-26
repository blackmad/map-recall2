/**
 * What the customer says when they open the door: one line about their street (David, 2026-12-26). The English lines are
 * written by hand in scripts/delivery/door-lines.txt, each from the city register's own explanation of the name; in Dutch
 * they say the register's own words. scripts/delivery/build-door-lines.ts writes the extract read here.
 */
export const DOOR_LINES_VERSION = 1;
export const DOOR_LINES_FILE = 'delivery-door-lines.json';

export interface DoorLinesFile {
  version: number;
  en: Record<string, string>;
  nl: Record<string, string>;
}

/** The customer's words, greeting first, as quoted speech; null when nothing is known about the street in this language. */
export function doorLine(file: DoorLinesFile | null | undefined, street: string, language: string, greeting: string): string | null {
  if (file?.version !== DOOR_LINES_VERSION) return null;
  const lines = language === 'nl' ? file.nl : file.en;
  const line = typeof lines[street] === 'string' ? lines[street] : null;
  // Words quoted inside speech take single marks.
  return line ? `“${greeting} ${line.replace(/“/g, '‘').replace(/”/g, '’')}”` : null;
}

/** Ride seconds the line stays up: time to stop, look up and read it at an easy pace. The rider can move on sooner. */
export function readSeconds(line: string | null): number {
  return Math.min(13, Math.max(6, 3 + (line?.length ?? 0) / 14));
}

/** Read door-lines.txt: `A; B | line`, `#` for a comment. Throws on a line it cannot read or a street named twice. */
export function parseDoorLines(text: string): Map<string, string> {
  const out = new Map<string, string>();
  for (const [index, raw] of text.split('\n').entries()) {
    if (!raw.trim() || raw.startsWith('#')) continue;
    const [names, line, extra] = raw.split(' | ');
    if (!names || !line || extra !== undefined) throw new Error(`door-lines.txt:${index + 1}: expected "street; street | line"`);
    for (const name of names.split('; ')) {
      if (out.has(name)) throw new Error(`door-lines.txt:${index + 1}: ${name} has two lines`);
      out.set(name, line.trim());
    }
  }
  return out;
}
