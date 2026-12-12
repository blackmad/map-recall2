/**
 * Why a staged kit-retail / kit-dress variant may not install (null = it may): the face's own install gate, read off the
 * staged compile's report.json (block-face/compile.ts `passed` = gates + interference + the GLB audit with the party-wall
 * hole exemption). Lane kitretail-gate-20261212.
 */
export interface StagedReport {
  passed?: boolean;
  gates?: {pass: boolean; pand?: string; id?: string}[];
  interference?: {pass: boolean; left?: string; right?: string}[];
  audit?: {passWithPartyExemption?: boolean; out?: string[]; holes?: {verdict?: string}};
}

export function variantRefusal(r: StagedReport): string | null {
  if (r.passed === true) return null;
  const why: string[] = [];
  const gates = (r.gates ?? []).filter(g => !g.pass), bad = (r.interference ?? []).filter(i => !i.pass);
  if (gates.length) why.push(`gates ${gates.map(g => `${String(g.pand ?? '').slice(-6)}/${g.id}`).join(' ')}`);
  if (bad.length) why.push(`interference ${bad.map(i => `${String(i.left ?? '').slice(-6)}|${String(i.right ?? '').slice(-6)}`).join(' ')}`);
  if (r.audit && !r.audit.passWithPartyExemption) {
    const fails = (r.audit.out ?? []).filter(l => /^\s+FAIL [\w-]+:/.test(l) && !/FAIL holes:/.test(l)).map(l => l.trim().replace(/^FAIL /, ''));
    if (r.audit.holes?.verdict === 'fail') fails.push('holes');
    why.push(`audit ${fails.join('; ') || 'failed'}`);
  }
  return why.join(' | ') || (r.passed === undefined ? 'no staged report verdict' : 'failed');
}
