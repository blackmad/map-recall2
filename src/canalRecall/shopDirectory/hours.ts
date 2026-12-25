/**
 * OSM `opening_hours` for a card: today's hours, and the week. Only the plain grammar shops use (days, times, off,
 * 24/7); a value with anything else (weeks, months, sunset) gives null and the card says nothing rather than guess.
 */
const DAYS = ['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su'] as const;
/** Monday first; each day its spans in minutes ([600, 1080]; an end past 1440 is after midnight), [] closed, null not stated. */
export type Week = Array<Array<[number, number]> | null>;

const SPEC = /^((?:(?:Mo|Tu|We|Th|Fr|Sa|Su|PH|SH)(?:\s*-\s*(?:Mo|Tu|We|Th|Fr|Sa|Su))?\s*,?\s*)*)(.*)$/;
const minutes = (h: string, m: string) => { const v = Number(h) * 60 + Number(m); return Number(h) <= 28 && Number(m) < 60 ? v : NaN; };

export function parseHours(value: string | undefined): Week | null {
  const text = (value ?? '').replace(/"[^"]*"/g, '').replace(/[–—]/g, '-').trim();
  if (!text) return null;
  if (/^24\/7$/.test(text)) return DAYS.map(() => [[0, 1440]]);
  const week: Week = DAYS.map(() => null);
  let said = false;
  // "Su-Th 12:00-01:00, Fr,Sa 12:00-02:00": a comma before a day that has its own times starts a rule too.
  const rules = text.split(/;|\|\|/).flatMap(rule => rule.split(/(?<=\d|off|closed|\+)\s*,\s*(?=(?:Mo|Tu|We|Th|Fr|Sa|Su|PH)\b)/));
  for (const raw of rules) {
    const rule = raw.trim().replace(/:\s+(?=\d)/, ' '); if (!rule) continue;
    const [, dayText, rest] = SPEC.exec(rule)!, days = new Set<number>(); let holidayOnly = !!dayText.trim();
    for (const part of dayText.split(',').map(d => d.replace(/\s/g, '')).filter(Boolean)) {
      const [a, b] = part.split('-'); if (a === 'PH' || a === 'SH') continue;
      holidayOnly = false;
      const i = DAYS.indexOf(a as never), j = b ? DAYS.indexOf(b as never) : i;
      if (i < 0 || j < 0) return null;
      for (let d = i; ; d = (d + 1) % 7) { days.add(d); if (d === j) break; }
    }
    if (holidayOnly) continue; // public holidays are not a weekday
    if (!dayText.trim()) for (let d = 0; d < 7; d++) days.add(d);
    const times = rest.trim(), spans: Array<[number, number]> = [];
    if (!times) continue; // only a comment ("by appointment")
    if (!/^(off|closed)$/i.test(times)) for (const t of times.split(',').map(v => v.trim()).filter(Boolean)) {
      const m = /^(\d{1,2}):(\d{2})\s*-\s*(\d{1,2}):(\d{2})\+?$/.exec(t); if (!m) return null;
      const from = minutes(m[1], m[2]); let to = minutes(m[3], m[4]); if (!Number.isFinite(from) || !Number.isFinite(to)) return null;
      if (to <= from) to += 1440;
      spans.push([from, to]);
    }
    for (const d of days) week[d] = spans;
    said = true;
  }
  return said ? week : null;
}

const clock = (m: number) => `${String(Math.floor((m % 1440) / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
const spansText = (s: Array<[number, number]>) => s.map(([a, b]) => `${clock(a)}–${b === 1440 && a === 0 ? '24:00' : clock(b)}`).join(', ');

/** The weekday (Monday 0) and minute it is in Amsterdam. */
export function amsterdamNow(now: Date): { day: number; minute: number } {
  const p = Object.fromEntries(new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Amsterdam', weekday: 'short', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).formatToParts(now).map(x => [x.type, x.value]));
  return { day: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].indexOf(p.weekday), minute: Number(p.hour) * 60 + Number(p.minute) };
}

export type HoursToday = { state: 'open' | 'closed'; /** "10:00–17:00"; '' on a closed day. */ today: string };
/** What to print for today, or null when the mapped value does not say. */
export function hoursToday(value: string | undefined, now: Date): HoursToday | null {
  const week = parseHours(value); if (!week) return null;
  const { day, minute } = amsterdamNow(now), today = week[day], before = week[(day + 6) % 7];
  const late = (before ?? []).some(([, b]) => b > 1440 && minute < b - 1440);
  if (!today) return late ? { state: 'open', today: '' } : null;
  return { state: late || today.some(([a, b]) => minute >= a && minute < b) ? 'open' : 'closed', today: spansText(today) };
}
