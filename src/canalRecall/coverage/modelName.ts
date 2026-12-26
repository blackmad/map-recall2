/**
 * What the building list calls a placed model. Many recipes were named with a whole description ("Tilanusstraat 23K,
 * Amsterdam-Oost: 2013 block of red-brick …; BAG pand 0363…"), and rows of houses with the id of their block face. The
 * list needs a name to look for, and the description as a separate line.
 */
export type ModelName = { name: string; about?: string };

/** Working notes of the lane that made the model: register numbers, batches, install state. */
const NOTE = /\b(BAG pand|pand \d{6,}|kit batch|lane [a-z]|not installed|recipe batch|\d{16}|OSM (node|way|relation) \d+)\b/i;

/** Heads that say only which part of town; the building itself is in the description. */
const AREA = /^(Oost and Centre|Centre|Jordaan|Oud-Zuid|Zuid|Oost|West|Noord|Westerdok|Westerpark|De Baarsjes|Watergraafsmeer|Buitenveldert|Zeeburg|Spaarndammerbuurt|De Pijp|Oud-West|Nieuw-West)$/;

/** The first colon outside brackets. */
const topColon = (s: string) => {
  let depth = 0;
  for (let i = 0; i < s.length; i++) {
    if (s[i] === '(') depth++; else if (s[i] === ')') depth--;
    else if (s[i] === ':' && s[i + 1] === ' ' && depth <= 0) return i;
  }
  return -1;
};

const sentence = (s: string) => {
  const t = s.replace(/\s+/g, ' ').replace(/^[\s,;:.]+|[\s,;:.]+$/g, '');
  return t ? t[0].toUpperCase() + t.slice(1) : '';
};

/** Drop bracketed or `;`-separated parts that are working notes; keep the rest. */
const withoutNotes = (s: string) => s
  .replace(/\(([^()]*)\)/g, (all, inner: string) => {
    if (!NOTE.test(inner)) return all;
    const kept = inner.split(';').filter(p => !NOTE.test(p)).join(';').trim();
    return kept ? `(${kept})` : '';
  })
  .split(';').filter(p => !NOTE.test(p)).join(';').replace(/\s+/g, ' ').replace(/\s+([,;:.)])/g, '$1').trim();

export function splitModelName(raw: string): ModelName {
  if (/^BAG pand \d+$/.test(raw.trim())) return { name: 'Unnamed building' };
  const clean = withoutNotes(raw) || raw.trim();
  const about: string[] = [];
  let name = clean;
  const colon = topColon(name);
  if (colon > 0) { about.push(name.slice(colon + 2)); name = name.slice(0, colon); }
  if (AREA.test(name) && about.length) {
    const area = name, text = sentence(about[0]), at = text.search(/,? (with|on|in|under|between|before) |, /);
    name = at > 0 ? text.slice(0, at) : text;
    about[0] = `${area}${at > 0 ? `, ${text.slice(at).replace(/^,? /, '')}` : ''}`;
  }
  // A bracket that describes ("1924 Amsterdam School school in yellow brick") moves down; a short one ("Moeder Rots") stays.
  name = name.replace(/\s*\(([^()]*)\)\s*$/, (all, inner: string) => {
    if (inner.length <= 28 && !/\b1[5-9]\d\d|\b20\d\d/.test(inner) && !/Amsterdam/.test(name.slice(0, name.length - all.length))) return all;
    about.unshift(inner);
    return '';
  });
  // Every model stands in Amsterdam; the panel already names the neighbourhood.
  name = name.replace(/,\s*Amsterdam(-[A-Z][\w-]*)?\s*$/, '').trim();
  // A name of this length is still a description: keep up to the last comma that fits.
  if (name.length > 70 && name.includes(', ')) {
    const cut = name.lastIndexOf(', ', 70);
    if (cut > 0) { about.unshift(name.slice(cut + 2)); name = name.slice(0, cut); }
  }
  const text = about.map(a => /^\d{4}$/.test(a.trim()) ? `Built in ${a.trim()}` : sentence(a)).filter(Boolean).join('. ');
  return text ? { name, about: text } : { name };
}

/** A row of houses: the street, with house numbers when the block face's id carries them (`haen-6-62-r1`). */
export function rowName(street: string, title: string, faceId: string): string {
  if (!title.includes(`(${faceId})`)) return title;
  const n = /-(\d{1,3}[a-z]?)-(\d{1,3}[a-z]?)(?:-r\d+)?$/.exec(faceId);
  return n ? `${street} ${n[1]}–${n[2]}` : street;
}
