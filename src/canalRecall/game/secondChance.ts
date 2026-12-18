/**
 * A second chance (design rethink 2026-12-17, classic change 3): a missed
 * street says when it will be back and is asked again on the same ride when
 * the route meets it again.
 *
 * `findSecondMeeting` reads the planned route ahead as evenly spaced samples
 * of the street under each point: the rider must first leave the street for
 * `leaveM`, then be on it again for `meetM`. It returns the index of the
 * sample where that second meeting starts, or -1.
 */
export function findSecondMeeting(
  names: readonly string[],
  name: string,
  stepM: number,
  { leaveM = 40, meetM = 16 }: { leaveM?: number; meetM?: number } = {},
): number {
  if (!name || stepM <= 0) return -1;
  const leaveSteps = Math.max(1, Math.ceil(leaveM / stepM));
  const meetSteps = Math.max(1, Math.ceil(meetM / stepM));
  let away = 0;
  let left = false;
  for (let i = 0; i < names.length; i++) {
    if (!left) {
      away = names[i] === name ? 0 : away + 1;
      if (away >= leaveSteps) left = true;
      continue;
    }
    if (names[i] !== name) continue;
    let run = 0;
    while (i + run < names.length && names[i + run] === name) run++;
    if (run >= meetSteps) return i;
    i += run;
  }
  return -1;
}
