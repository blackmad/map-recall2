/**
 * One typed entry point for every model call in the lean face pipeline (faces-and-smoothness plan, 2026-11-29).
 *
 * No API dollars. Backends:
 *   - `claude`: the Claude CLI's print mode on the subscription login (`claude -p`). Never `--bare` (that reads only an
 *     API key). ANTHROPIC_API_KEY and friends are removed from the child environment, so a key that appears later cannot
 *     turn the pipeline into an API bill. Runs from a neutral working directory with an explicit system prompt and no
 *     setting sources, so a call loads no repo CLAUDE.md or memory. Images go by path and are read with the Read tool.
 *   - `ollama`: a local model on http://127.0.0.1:11434 (shares the GPU with the game; batches only when no ride or gate
 *     runs, which `machineQuiet()` callers decide).
 *   - `jev`: typed yes/no facts stay on scripts/jev/run.mjs within its caps; this module does not call Jev itself.
 *
 * Every call is cached by its full input (backend, model, system, prompt, schema, image bytes) and appended to a usage
 * ledger (`artifacts/model-calls/ledger.jsonl`) with tokens, stage and face, so the per-face cap (150k tokens by default; env FACE_CAP_TOKENS) can be
 * enforced before a call and the pilot's tokens per face are measured, not guessed.
 */
import {spawn} from 'node:child_process';
import {createHash} from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

export type Backend = 'claude' | 'ollama';

export interface ModelCallRequest {
  backend: Backend;
  /** `claude-haiku-5-5`, `claude-sonnet-5-5`, `claude-opus-5-5`, or an ollama tag such as `qwen3-vl:8b-instruct`. */
  model: string;
  system: string;
  prompt: string;
  /** JSON schema the answer must satisfy (claude: `--json-schema`; ollama: `format`). */
  schema?: object;
  /** Absolute image paths. */
  images?: string[];
  /** Ledger labels. */
  stage: string;
  face?: string;
  /** claude only: `--effort`. */
  effort?: 'low' | 'medium' | 'high';
  /** Per-face token cap; the call is refused when the face's ledger total is already at or over it. */
  faceCapTokens?: number;
  timeoutMs?: number;
  /** Skip the cache read (the result is still written). */
  fresh?: boolean;
  /**
   * An independent sample of the same request (lean judge, rule 7): sample k > 1 has its own cache entry, so a rerun
   * re-reads each sample instead of drawing a new one. Absent or 1 keeps the request's key as it always was.
   */
  sample?: number;
}

export interface Usage {
  input: number;
  cacheCreation: number;
  cacheRead: number;
  output: number;
  /** input + cacheCreation + cacheRead + output: what counts against the subscription allowance and the face cap. */
  total: number;
}

export interface ModelCallResult<T = unknown> {
  ok: boolean;
  value?: T;
  raw: string;
  error?: string;
  usage: Usage;
  ms: number;
  cached: boolean;
  key: string;
}

/** The default per-face cap. */
export const FACE_CAP_TOKENS = 150_000;
/**
 * The cap in force: env FACE_CAP_TOKENS when set (round 3 of the lean pilot runs at 250000, approved by David on
 * 2026-11-29 for that round), else the 150k default. A request's own `faceCapTokens` wins over both.
 */
export function faceCapTokens(env: NodeJS.ProcessEnv = process.env): number {
  const v = Number(env.FACE_CAP_TOKENS);
  return Number.isFinite(v) && v > 0 ? v : FACE_CAP_TOKENS;
}
const ROOT = process.env.MODEL_CALL_DIR ?? path.resolve('artifacts/model-calls');
export const LEDGER = path.join(ROOT, 'ledger.jsonl');
const CACHE = path.join(ROOT, 'cache');
const NEUTRAL = path.join(os.tmpdir(), 'map-recall-model-call');
/** Environment variables that would bill an API key instead of the subscription. */
export const BILLING_ENV = ['ANTHROPIC_API_KEY', 'ANTHROPIC_AUTH_TOKEN', 'CLAUDE_CODE_USE_BEDROCK', 'CLAUDE_CODE_USE_VERTEX', 'ANTHROPIC_BASE_URL'];

const ZERO: Usage = {input: 0, cacheCreation: 0, cacheRead: 0, output: 0, total: 0};

export function usageOf(u: {input?: number; cacheCreation?: number; cacheRead?: number; output?: number}): Usage {
  const input = u.input ?? 0, cacheCreation = u.cacheCreation ?? 0, cacheRead = u.cacheRead ?? 0, output = u.output ?? 0;
  return {input, cacheCreation, cacheRead, output, total: input + cacheCreation + cacheRead + output};
}

/** Cache key over everything that changes the answer; images by content, not path. */
export function callKey(req: ModelCallRequest, readFile: (p: string) => Buffer = fs.readFileSync): string {
  const h = createHash('sha256');
  const thinkOff = req.backend === 'ollama' && process.env.OLLAMA_THINK !== '1';
  h.update(JSON.stringify([req.backend, req.model, req.system, req.prompt, req.schema ?? null, req.effort ?? null, ...(thinkOff ? ['think:false'] : [])]));
  for (const img of req.images ?? []) h.update(createHash('sha256').update(readFile(img)).digest('hex'));
  if (req.sample && req.sample > 1) h.update(`sample:${req.sample}`);
  // Face round 9: images inline instead of through the Read tool (a new request to the model, so a new key).
  if (req.backend === 'claude' && req.images?.length) h.update('images:inline');
  return h.digest('hex').slice(0, 32);
}

/** The child environment for `claude -p`: the parent's, minus anything that would bill an API key. */
export function subscriptionEnv(env: NodeJS.ProcessEnv): NodeJS.ProcessEnv {
  const out = {...env};
  for (const k of BILLING_ENV) delete out[k];
  return out;
}

/**
 * argv for `claude -p`. Pure, tested: never `--bare`, no tools. A call with images reads one stream-json user message from
 * stdin (`inlineMessage`) and answers in stream-json, whose last line is the same result object as `--output-format json`.
 */
export function claudeArgs(req: ModelCallRequest): string[] {
  const io = req.images?.length ? ['--input-format', 'stream-json', '--output-format', 'stream-json', '--verbose'] : [req.prompt, '--output-format', 'json'];
  const args = ['-p', ...io, '--model', req.model, '--system-prompt', req.system,
    '--no-session-persistence', '--setting-sources', '', '--tools', ''];
  if (req.schema) args.push('--json-schema', JSON.stringify(req.schema));
  if (req.effort) args.push('--effort', req.effort);
  if (args.includes('--bare')) throw Error('modelCall: --bare reads an API key; never use it');
  return args;
}

/** The API's per-image limits: 5 MB of base64 and 8000 px a side; a larger image is re-encoded as JPEG (q90) under them. */
export const INLINE_IMAGE = {maxBase64Bytes: 5 * 1024 * 1024, maxSidePx: 8000, jpegQuality: 90} as const;
const MEDIA: Record<string, string> = {'.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.gif': 'image/gif'};

/** One stream-json user message: each image labelled `image i` and inlined in order, then the prompt. Pure. */
export function inlineMessage(prompt: string, images: {data: Buffer; mediaType: string}[]): string {
  const content: unknown[] = [];
  images.forEach((im, i) => content.push({type: 'text', text: `image ${i + 1}:`}, {type: 'image', source: {type: 'base64', media_type: im.mediaType, data: im.data.toString('base64')}}));
  content.push({type: 'text', text: `The ${images.length} image(s) above are numbered in order.\n\n${prompt}`});
  return JSON.stringify({type: 'user', message: {role: 'user', content}}) + '\n';
}

async function inlineImage(p: string): Promise<{data: Buffer; mediaType: string}> {
  const data = fs.readFileSync(p), mediaType = MEDIA[path.extname(p).toLowerCase()] ?? 'image/png';
  const {default: sharp} = await import('sharp');
  const m = await sharp(data).metadata();
  if (Math.ceil(data.length / 3) * 4 <= INLINE_IMAGE.maxBase64Bytes && Math.max(m.width ?? 0, m.height ?? 0) <= INLINE_IMAGE.maxSidePx) return {data, mediaType};
  let img = sharp(data).flatten({background: '#ffffff'});
  if (Math.max(m.width ?? 0, m.height ?? 0) > INLINE_IMAGE.maxSidePx) img = img.resize(INLINE_IMAGE.maxSidePx, INLINE_IMAGE.maxSidePx, {fit: 'inside'});
  return {data: await img.jpeg({quality: INLINE_IMAGE.jpegQuality}).toBuffer(), mediaType: 'image/jpeg'};
}

/** Parses `claude -p --output-format json` output, or the result line (the last) of `--output-format stream-json`. */
export function parseClaudeOutput(stdout: string): {value?: unknown; raw: string; error?: string; usage: Usage} {
  let j: any;
  try { j = JSON.parse(stdout); } catch {
    // stream-json: one event per line; the result event's keys come in no fixed order, so parse each line.
    j = stdout.split('\n').map(l => l.trim()).filter(l => l.startsWith('{')).reverse()
      .map(l => { try { return JSON.parse(l); } catch { return undefined; } }).find(e => e?.type === 'result');
    if (!j) return {raw: stdout.slice(-2000), error: 'unparseable CLI output', usage: ZERO};
  }
  const u = j.usage ?? {};
  const usage = usageOf({input: u.input_tokens, cacheCreation: u.cache_creation_input_tokens, cacheRead: u.cache_read_input_tokens, output: u.output_tokens});
  if (j.is_error || j.subtype !== 'success') return {raw: String(j.result ?? ''), error: `claude: ${j.subtype ?? 'error'} ${j.api_error_status ?? ''}`.trim(), usage};
  let value = j.structured_output;
  if (value === undefined) { try { value = JSON.parse(j.result); } catch { value = j.result; } }
  return {value, raw: String(j.result ?? ''), usage};
}

export interface LedgerRow { at: string; key: string; backend: Backend; model: string; stage: string; face?: string; ok: boolean; cached: boolean; ms: number; usage: Usage; error?: string }

export function readLedger(file = LEDGER): LedgerRow[] {
  if (!fs.existsSync(file)) return [];
  return fs.readFileSync(file, 'utf8').split('\n').filter(Boolean).map(l => JSON.parse(l));
}

/** Tokens a face has spent so far (cache hits cost nothing and are excluded). */
export function faceTokens(face: string, rows: LedgerRow[] = readLedger()): number {
  return rows.filter(r => r.face === face && !r.cached).reduce((s, r) => s + r.usage.total, 0);
}

function run(cmd: string, args: string[], env: NodeJS.ProcessEnv, cwd: string, timeoutMs: number, stdin?: string): Promise<{code: number | null; stdout: string; stderr: string}> {
  return new Promise(resolve => {
    const p = spawn(cmd, args, {env, cwd, stdio: [stdin === undefined ? 'ignore' : 'pipe', 'pipe', 'pipe']});
    if (stdin !== undefined) p.stdin!.end(stdin);
    let stdout = '', stderr = '';
    p.stdout!.on('data', d => { stdout += d; });
    p.stderr!.on('data', d => { stderr += d; });
    const t = setTimeout(() => p.kill('SIGTERM'), timeoutMs);
    p.on('close', code => { clearTimeout(t); resolve({code, stdout, stderr}); });
  });
}

async function callClaude(req: ModelCallRequest) {
  fs.mkdirSync(NEUTRAL, {recursive: true});
  const stdin = req.images?.length ? inlineMessage(req.prompt, await Promise.all(req.images.map(inlineImage))) : undefined;
  const r = await run(process.env.CLAUDE_BIN ?? 'claude', claudeArgs(req), subscriptionEnv(process.env), NEUTRAL, req.timeoutMs ?? 300_000, stdin);
  const parsed = parseClaudeOutput(r.stdout);
  if (r.code !== 0 && !parsed.error) parsed.error = `claude exited ${r.code}: ${r.stderr.slice(0, 300)}`;
  return parsed;
}

async function callOllama(req: ModelCallRequest) {
  const images = (req.images ?? []).map(p => fs.readFileSync(p).toString('base64'));
  const thinkOff = process.env.OLLAMA_THINK !== '1';
  const body = {model: req.model, stream: true, ...(thinkOff ? {think: false} : {}), format: req.schema, options: {temperature: 0},
    messages: [{role: 'system', content: req.system}, {role: 'user', content: req.prompt, images}]};
  const res = await fetch(process.env.OLLAMA_URL ?? 'http://127.0.0.1:11434/api/chat', {method: 'POST', headers: {'content-type': 'application/json'}, body: JSON.stringify(body), signal: AbortSignal.timeout(req.timeoutMs ?? 600_000)});
  if (!res.ok) {
    const errText = await res.text().catch(() => '');
    return {raw: errText, error: `ollama ${res.status}`, usage: ZERO};
  }
  let raw = '', input = 0, output = 0, buf = '';
  const reader = res.body!.getReader(), dec = new TextDecoder();
  while (true) {
    const {done, value} = await reader.read();
    if (done) break;
    buf += dec.decode(value, {stream: true});
    for (let nl = buf.indexOf('\n'); nl !== -1; nl = buf.indexOf('\n')) {
      const line = buf.slice(0, nl).trim();
      buf = buf.slice(nl + 1);
      if (!line) continue;
      const chunk = JSON.parse(line);
      if (chunk.message?.content) raw += String(chunk.message.content);
      if (chunk.done) { input = chunk.prompt_eval_count ?? input; output = chunk.eval_count ?? output; }
    }
  }
  const usage = usageOf({input, output});
  try { return {value: JSON.parse(raw), raw, usage}; } catch { return {value: raw, raw, usage, error: req.schema ? 'ollama: answer is not JSON' : undefined}; }
}

/** Makes one model call (or serves it from the cache), records it in the ledger and returns the parsed answer. */
/**
 * A claude -p call's tokens before it is made (cacheCreation + cacheRead + output, as the ledger counts them). Fitted on
 * the round-6 ring face ledger (40 calls, within -12 % / +8 % per stage): a call without images costs about 1.5k plus
 * 0.46 a character of system + prompt + schema (JSON-heavy text, written to the cache once). A call with images sends
 * them inline (stream-json, round 9) in one turn: refitted on the round-9 ledger (27 image calls, least squares on input:
 * 2.47k + 0.466 a character + 1.1k an image), with the image term raised to 1.5k to cover the author's long answers
 * (output up to 11k). Before round 9 the Read tool's second turn counted the prompt twice (4k + 0.9 a char + 2.5k an
 * image). Plus `outputGuess` for the answer. Pure.
 */
export const CALL_ESTIMATE = {text: {base: 1500, perChar: 0.46}, images: {base: 2500, perChar: 0.47, perImage: 1500}, outputGuess: 3000} as const;
export function estimateCallTokens(req: Pick<ModelCallRequest, 'system' | 'prompt' | 'schema' | 'images'>, e = CALL_ESTIMATE): number {
  const chars = req.system.length + req.prompt.length + (req.schema ? JSON.stringify(req.schema).length : 0), n = req.images?.length ?? 0;
  const input = n ? e.images.base + chars * e.images.perChar + n * e.images.perImage : e.text.base + chars * e.text.perChar;
  return Math.round(input + e.outputGuess);
}

export async function modelCall<T = unknown>(req: ModelCallRequest): Promise<ModelCallResult<T>> {
  // Calls run from a neutral working directory: an image path must be absolute or the model cannot open it.
  if (req.images?.length) req = {...req, images: req.images.map(p => path.resolve(p))};
  const key = callKey(req);
  const cacheFile = path.join(CACHE, `${key}.json`);
  const t0 = Date.now();
  const record = (res: ModelCallResult<T>) => {
    fs.mkdirSync(ROOT, {recursive: true});
    const row: LedgerRow = {at: new Date().toISOString(), key, backend: req.backend, model: req.model, stage: req.stage, face: req.face, ok: res.ok, cached: res.cached, ms: res.ms, usage: res.usage, error: res.error};
    fs.appendFileSync(LEDGER, JSON.stringify(row) + '\n');
    return res;
  };
  if (!req.fresh && fs.existsSync(cacheFile)) {
    const c = JSON.parse(fs.readFileSync(cacheFile, 'utf8'));
    return record({ok: true, value: c.value, raw: c.raw, usage: c.usage, ms: Date.now() - t0, cached: true, key});
  }
  if (req.face) {
    const cap = req.faceCapTokens ?? faceCapTokens(), spent = faceTokens(req.face);
    if (spent >= cap) return record({ok: false, raw: '', error: `face ${req.face} is at ${spent} tokens, cap ${cap}: stopped, not retried`, usage: ZERO, ms: 0, cached: false, key});
    // Face round 7: the cap holds across a call, not only before it. A call whose estimate would carry the face past the
    // cap is refused before it is made (claude only; ollama is free).
    const est = req.backend === 'claude' ? estimateCallTokens(req) : 0;
    if (spent + est > cap) return record({ok: false, raw: '', error: `face ${req.face} is at ${spent} tokens; this call is estimated at ${est}, cap ${cap}: not made`, usage: ZERO, ms: 0, cached: false, key});
  }
  const out = req.backend === 'claude' ? await callClaude(req) : await callOllama(req);
  // A schema call that came back as prose (the model refused or could not read an image) is a failure, never cached.
  if (req.schema && !out.error && (out.value === null || typeof out.value !== 'object')) out.error = `no structured answer: ${String(out.raw).slice(0, 200)}`;
  const res: ModelCallResult<T> = {ok: !out.error, value: out.value as T, raw: out.raw, error: out.error, usage: out.usage, ms: Date.now() - t0, cached: false, key};
  if (res.ok) {
    fs.mkdirSync(CACHE, {recursive: true});
    fs.writeFileSync(cacheFile, JSON.stringify({req: {...req, images: req.images}, value: res.value, raw: res.raw, usage: res.usage}));
  }
  return record(res);
}

/** Summary of the ledger per stage and model, for the pilot's per-stage table. */
export function ledgerSummary(rows: LedgerRow[] = readLedger()) {
  const by = new Map<string, {calls: number; cached: number; failed: number; tokens: number; ms: number}>();
  for (const r of rows) {
    const k = `${r.stage}\t${r.backend}:${r.model}`;
    const s = by.get(k) ?? {calls: 0, cached: 0, failed: 0, tokens: 0, ms: 0};
    s.calls++; if (r.cached) s.cached++; if (!r.ok) s.failed++;
    if (!r.cached) { s.tokens += r.usage.total; s.ms += r.ms; }
    by.set(k, s);
  }
  return [...by].map(([k, s]) => ({stage: k.split('\t')[0], model: k.split('\t')[1], ...s}));
}
