/** The teaser's sounds, made from noise and struck partials: tyres on brick, water, a bicycle bell, a tower clock. */
export interface Sound { kind: 'street' | 'boat' | 'soft' | 'bell' | 'clock'; t: number; seconds: number }

type Partial = readonly [frequency: number, loudness: number, fade: number];
const RATE = 48_000;
/** Two close tones that beat against each other, as a small steel bell does. */
const BELL: readonly Partial[] = [[2380, 1, 0.5], [2412, 0.7, 0.45], [4890, 0.45, 0.25], [7350, 0.2, 0.12]];
/** A tower bell: hum, prime, minor third, fifth, octave. */
const CLOCK: readonly Partial[] = [[131, 0.7, 3.2], [262, 0.9, 2.2], [312, 0.8, 1.8], [393, 0.4, 1.2], [524, 0.8, 1.3], [786, 0.3, 0.6]];

/** A mono 16-bit WAV of the given length. */
export function soundtrack(sounds: readonly Sound[], seconds: number): Buffer {
  const mix = new Float32Array(Math.round(seconds * RATE));
  let seed = 0x2545f491;
  const noise = (): number => { seed ^= seed << 13; seed ^= seed >>> 17; seed ^= seed << 5; return (seed >>> 0) / 2 ** 31 - 1; };
  const strike = (partials: readonly Partial[], t: number, long: number, gain: number): void => {
    const from = Math.round(t * RATE);
    for (let i = 0; i < long * RATE && from + i < mix.length; i++) {
      const s = i / RATE;
      let v = 0;
      for (const [f, a, fade] of partials) v += a * Math.exp(-s / fade) * Math.sin(2 * Math.PI * f * s);
      mix[from + i] += v * gain * Math.min(1, s / 0.002, (long - s) / 0.05);
    }
  };
  for (const { kind, t, seconds: long } of sounds) {
    if (kind === 'bell') { strike(BELL, t, long, 0.11); strike(BELL, t + 0.16, long, 0.13); continue; }
    if (kind === 'clock') { strike(CLOCK, t, long, 0.12); continue; }
    // A noise bed, darkened by a one-pole filter; the tyres rattle over joints, the water swells.
    const from = Math.round(t * RATE), n = Math.round(long * RATE), dark = kind === 'boat' ? 0.03 : 0.1;
    let low = 0, slow = 0, joint = 0, knock = 0;
    for (let i = 0; i < n && from + i < mix.length; i++) {
      const s = i / RATE, edge = Math.min(1, s / 0.08, (long - s) / 0.08);
      low += dark * (noise() - low);
      slow += 0.004 * (low - slow);
      if (--joint <= 0) { joint = RATE * (0.045 + 0.02 * Math.abs(noise())); knock = 0.5 + 0.5 * Math.abs(noise()); }
      knock *= 0.9992;
      const v = kind === 'boat'
        ? (low - slow) * (0.55 + 0.35 * Math.sin(2 * Math.PI * 0.6 * s)) + 0.035 * Math.sin(2 * Math.PI * 58 * s) * (1 + 0.5 * Math.sin(2 * Math.PI * 9 * s))
        : (low - slow) * (0.12 + 0.4 * knock);
      mix[from + i] += v * edge * (kind === 'soft' ? 0.12 : 0.55);
    }
  }
  const wav = Buffer.alloc(44 + mix.length * 2);
  wav.write('RIFF', 0); wav.writeUInt32LE(36 + mix.length * 2, 4); wav.write('WAVEfmt ', 8); wav.writeUInt32LE(16, 16);
  wav.writeUInt16LE(1, 20); wav.writeUInt16LE(1, 22); wav.writeUInt32LE(RATE, 24); wav.writeUInt32LE(RATE * 2, 28); wav.writeUInt16LE(2, 32); wav.writeUInt16LE(16, 34);
  wav.write('data', 36); wav.writeUInt32LE(mix.length * 2, 40);
  for (let i = 0; i < mix.length; i++) wav.writeInt16LE(Math.round(Math.tanh(mix[i]) * 32_000), 44 + i * 2);
  return wav;
}
