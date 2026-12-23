/**
 * Spaced-repetition store for Canal Recall.
 *
 * Canal Recall is a plain-<script> page outside the Vite build, so it cannot
 * import src/firebase.ts directly. This module is bundled to an IIFE global and
 * bridges the game to the review scheduler the React app already uses, writing
 * to the same localStorage keys and the same per-uid Firestore collections.
 *
 * Signed out it still works: everything is mirrored locally and the cloud write
 * is simply skipped.
 */
import { ReviewState, scheduleReview } from '../spacedRepetition';
import { getFeatureKey } from '../utils/featureIdentity';
import { getTransitLineKey, getTransitStopKey } from './transit/identity';
import type { TransitMode } from './transit/network';
import { RoundResult, StreetFeature } from '../types';
import { LatLon, chunkCenter, isKnownNear, isSuppressedNear } from './recallChunks';
import { belongsToKnowledgeItem } from './knowledgeReview';
import { scheduleExposure } from './recallExposure';
import { canalFirebase, type CanalFirebase } from './firebaseShared';
import { loadRouteHistory, mergeHistories, saveRouteHistory, toCloudDoc, type RideRecord } from './routeHistory';
import { saveStamp, syncStamps, type StampCloud } from './collection/stampSync';
import type { StampRecord } from './collection/poiCollection';
import type { CanalCollectionApi } from './collection/browser';

export { RECALL_LOCAL_RADIUS_METERS, RECALL_CHUNK_METERS } from './recallChunks';

const STATES_KEY = 'mapRecall_reviewStates_v1';
const EVENTS_KEY = 'mapRecall_reviewEvents_v1';

export interface RecallFeature {
  name: string;
  type: string;
  cityId: string;
  /**
   * Where the rider was when the question was asked — not the feature's own
   * centre. Knowledge of a name is local, so identity is the name plus this
   * point snapped to a grid; see `recallChunks`.
   */
  center: LatLon;
}

type StateMap = Record<string, ReviewState>;

const read = <T,>(key: string, fallback: T): T => {
  try { return JSON.parse(localStorage.getItem(key) || '') as T; } catch { return fallback; }
};
const write = (key: string, value: unknown) => {
  try { localStorage.setItem(key, JSON.stringify(value)); } catch { /* private mode */ }
};
const stateId = (state: Pick<ReviewState, 'featureKey' | 'mode'>) => `${state.featureKey}_${state.mode}`;
const routeNameKey = (name: string): string => name.normalize('NFD')
  .replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();

const LINE_NAME_RE = /^(tram|metro|ferry)\s+(.+)$/i;

function parseLineDisplayName(name: string): { mode: TransitMode; ref: string } | null {
  const match = name.trim().match(LINE_NAME_RE);
  if (!match) return null;
  return { mode: match[1].toLowerCase() as TransitMode, ref: match[2].trim() };
}

/** Collapse place-local review chunks into a conservative per-name routing prior. */
export function routeMasteryFromStates(
  states: readonly ReviewState[], cityId: string, now = Date.now(),
): Record<string, number> {
  const result: Record<string, number> = {};
  for (const state of states) {
    const feature = state.featureSnapshot;
    if (state.mode !== 'guess_name' || feature.cityId !== cityId
      || !['street', 'canal', 'line'].includes(feature.type)) continue;
    const key = routeNameKey(feature.name);
    if (!key || state.repetitions <= 0) continue;
    const practiced = Math.min(1, state.repetitions / 3);
    const current = state.dueAt > now ? practiced : practiced * 0.5;
    result[key] = Math.max(result[key] ?? 0, current);
  }
  return result;
}

/**
 * Practised street/canal/line names whose review interval has elapsed.
 * The overview paints these with a warm “due” tint so spaced review is visible
 * on the knowledge map, not only in the cold-open hop.
 */
export function routeReviewDueFromStates(
  states: readonly ReviewState[], cityId: string, now = Date.now(),
): Record<string, true> {
  const result: Record<string, true> = {};
  for (const state of states) {
    const feature = state.featureSnapshot;
    if (state.mode !== 'guess_name' || feature.cityId !== cityId
      || !['street', 'canal', 'line'].includes(feature.type)) continue;
    const key = routeNameKey(feature.name);
    if (!key || state.repetitions <= 0 || state.dueAt > now) continue;
    result[key] = true;
  }
  return result;
}

/** The scheduler is written against the React game's round shape. */
function asRoundResult(feature: RecallFeature, correct: boolean, timeSpentMs: number, helped = false): RoundResult {
  return {
    ...(helped ? { helpedRecall: true } : {}),
    roundNumber: 0,
    feature: feature as unknown as StreetFeature,
    gameMode: 'guess_name',
    userSelectedName: correct ? feature.name : '_wrong_',
    isCorrect: correct,
    pointsEarned: correct ? 1 : 0,
    timeSpentMs,
  };
}

/** The signed-in rider as the HUD shows them. */
export interface RecallUser {
  uid: string;
  label: string;
  photoURL: string | null;
}

class RecallStore {
  private states: StateMap = {};
  private auth: import('firebase/auth').Auth | null = null;
  private db: import('firebase/firestore').Firestore | null = null;
  /** SDK namespaces the shared app was created with; see firebaseShared.ts. */
  private fb: CanalFirebase | null = null;
  private uid: string | null = null;
  private listeners: Array<(user: RecallUser | null) => void> = [];
  /** Mastery gating is opt-in so a fresh player is still asked everything. */
  enabled = true;
  private markHistoryReady: () => void = () => {};
  /** Settles once the first sign-in answer and (when signed in) the cloud
   *  pull have landed, or immediately for guests. Consumers that plan from
   *  learning history (home destination picks) wait on this, briefly. */
  private readonly historySettled = new Promise<void>(resolve => { this.markHistoryReady = resolve; });

  /** Resolves when learning history is as complete as it will get, or after
   *  `timeoutMs`, whichever is first. Never rejects. */
  historyReady(timeoutMs = 1500): Promise<void> {
    return Promise.race([
      this.historySettled,
      new Promise<void>(resolve => setTimeout(resolve, timeoutMs)),
    ]);
  }

  async init(): Promise<void> {
    this.states = read<StateMap>(STATES_KEY, {});
    if (typeof window === 'undefined') { this.markHistoryReady(); return; } // Node tests / scripts
    try {
      const fb = await canalFirebase();
      if (!fb) { this.markHistoryReady(); return; } // guest mode
      this.fb = fb;
      this.auth = fb.auth;
      this.db = fb.db;
      fb.authApi.onAuthStateChanged(this.auth, (user) => {
        this.uid = user ? user.uid : null;
        this._emitUser();
        if (this.uid) {
          void this.pull().finally(() => this.markHistoryReady());
          void this.syncRides();
          void this.syncStamps();
        } else this.markHistoryReady();
      });
      // Every stamp the ride records (collection/browser.ts) is mirrored while signed in.
      window.addEventListener('canal-stamp-recorded', (event) => {
        const record = (event as CustomEvent<{ record?: StampRecord }>).detail?.record;
        if (record) void this.saveStampRecord(record);
      });
    } catch (reason) {
      console.warn('Ride Amsterdam progress is local only:', reason);
      this.markHistoryReady();
    }
  }

  get available(): boolean { return this.auth !== null; }
  get signedIn(): boolean { return this.uid !== null; }
  onUserChange(listener: (user: RecallUser | null) => void): void {
    this.listeners.push(listener);
  }

  async signIn(): Promise<void> {
    if (!this.auth || !this.fb) throw new Error('Sign-in is unavailable — no Firebase config.');
    const { GoogleAuthProvider, signInWithPopup } = this.fb.authApi;
    await signInWithPopup(this.auth, new GoogleAuthProvider());
  }

  async signOut(): Promise<void> {
    if (!this.auth || !this.fb) return;
    await this.fb.authApi.signOut(this.auth);
  }

  /**
   * Wipe spaced-repetition memory for street/canal names. Local always;
   * cloud too when signed in. Leaves authentication and Canal preferences
   * alone — “start over learning”, not “delete my account”.
   */
  async clearKnowledge(): Promise<number> {
    const cleared = Object.keys(this.states).length;
    this.states = {};
    write(STATES_KEY, {});
    write(EVENTS_KEY, {});
    if (this.uid && this.db) {
      try {
        const { collection, getDocs, writeBatch } = this.fb!.firestoreApi;
        for (const name of ['reviewStates', 'reviewEvents'] as const) {
          const snapshot = await getDocs(collection(this.db, 'users', this.uid, name));
          let batch = writeBatch(this.db);
          let pending = 0;
          for (const entry of snapshot.docs) {
            batch.delete(entry.ref);
            pending += 1;
            if (pending >= 400) {
              await batch.commit();
              batch = writeBatch(this.db);
              pending = 0;
            }
          }
          if (pending > 0) await batch.commit();
        }
      } catch (reason) {
        console.warn('Could not clear cloud recall progress:', reason);
      }
    }
    this._emitUser();
    return cleared;
  }

  private _emitUser(): void {
    const user: RecallUser | null = this.uid
      ? {
        uid: this.uid,
        label: this.auth?.currentUser?.displayName
          || this.auth?.currentUser?.email
          || 'Signed in',
        photoURL: this.auth?.currentUser?.photoURL || null,
      }
      : null;
    for (const listener of this.listeners) listener(user);
  }

  keyFor(feature: RecallFeature): string {
    if (feature.type === 'stop') {
      return getTransitStopKey({
        cityId: feature.cityId,
        name: feature.name,
        center: feature.center,
      });
    }
    if (feature.type === 'line') {
      const parsed = parseLineDisplayName(feature.name);
      if (parsed) {
        return getTransitLineKey({
          cityId: feature.cityId,
          mode: parsed.mode,
          ref: parsed.ref,
          name: feature.name,
          center: feature.center,
        });
      }
    }
    return getFeatureKey(feature as unknown as StreetFeature);
  }

  /**
   * True when this name has been answered near here recently enough that asking
   * again is noise — a wrong answer counts, because the scheduler parks it for
   * ten minutes so a correction is not immediately re-tested.
   */
  isSuppressedHere(feature: RecallFeature, now = Date.now()): boolean {
    if (!this.enabled) return false;
    return isSuppressedNear(this.nearQuery(feature, now));
  }

  /**
   * True when the rider has actually got this name right near here and is still
   * inside its review interval. The stricter bar, for places where a wrong
   * answer must not read as knowledge — such as the waterway at a bridge.
   * Deliberately independent of `enabled`: turning off "skip what I know" asks
   * more questions, it does not claim the rider knows less.
   */
  isKnownHere(feature: RecallFeature, now = Date.now()): boolean {
    return isKnownNear(this.nearQuery(feature, now));
  }

  private nearQuery(feature: RecallFeature, now: number) {
    return {
      states: Object.values(this.states),
      name: feature.name,
      cityId: feature.cityId,
      point: feature.center,
      now,
    };
  }

  /** How many name-and-place answers are being held, for the HUD. */
  get masteredCount(): number {
    const now = Date.now();
    return Object.values(this.states).filter((state) => state.dueAt > now && state.repetitions > 0).length;
  }

  /**
   * Every place the player has proved a name, for seeding map labels. The game
   * projects these into world pixels once per race rather than asking the store
   * per label per frame.
   */
  knownPlaces(now = Date.now()): Array<{ name: string; center: LatLon }> {
    return Object.values(this.states)
      .filter((state) => state.mode === 'guess_name' && state.repetitions > 0 && state.dueAt > now)
      .map((state) => ({ name: state.featureSnapshot.name, center: state.featureSnapshot.center as LatLon }));
  }

  /**
   * Places whose review interval has elapsed — candidates for a cold-open hop.
   * Includes any practised guess_name chunk that is due (wrong or right).
   */
  dueReviews(now = Date.now()): Array<{
    name: string;
    type: string;
    cityId: string;
    center: [number, number];
    dueAt: number;
  }> {
    const out: Array<{
      name: string;
      type: string;
      cityId: string;
      center: [number, number];
      dueAt: number;
    }> = [];
    for (const state of Object.values(this.states)) {
      if (state.mode !== 'guess_name' || state.repetitions <= 0) continue;
      if (state.dueAt > now) continue;
      const snap = state.featureSnapshot;
      const [lat, lng] = snap.center || [];
      if (!snap.name || !Number.isFinite(lat) || !Number.isFinite(lng)) continue;
      out.push({
        name: snap.name,
        type: snap.type,
        cityId: snap.cityId,
        center: [lat, lng],
        dueAt: state.dueAt,
      });
    }
    return out;
  }

  /**
   * Whether this name has ever been met in the city: shown, passed, asked or
   * answered, anywhere. A name never met is taught before it is tested
   * (recallRuntime `_teachesFirstMeeting`, design rethink change 1).
   */
  hasMet(name: string, cityId: string): boolean {
    const key = routeNameKey(name);
    if (!key) return true;
    return Object.values(this.states).some(state => state.featureSnapshot.cityId === cityId
      && routeNameKey(state.featureSnapshot.name) === key);
  }

  /** Whether anything at all has been met in the city; false on a rider's first ride. */
  hasMetAny(cityId: string): boolean {
    return Object.values(this.states).some(state => state.featureSnapshot.cityId === cityId);
  }

  /** Per-name familiarity used only as a small route preference. */
  routeMastery(cityId: string, now = Date.now()): Record<string, number> {
    return routeMasteryFromStates(Object.values(this.states), cityId, now);
  }

  /** Per-name flags for overview “review due” ink (and any future routing bias). */
  routeReviewDue(cityId: string, now = Date.now()): Record<string, true> {
    return routeReviewDueFromStates(Object.values(this.states), cityId, now);
  }

  /**
   * Practised street/canal places with coordinates — used to grow the home
   * learning radius and prefer destinations that still have unfamiliar corridors.
   */
  homeMasterySamples(
    cityId: string,
    now = Date.now(),
  ): Array<{ lat: number; lng: number; mastery: number }> {
    const out: Array<{ lat: number; lng: number; mastery: number }> = [];
    for (const state of Object.values(this.states)) {
      const feature = state.featureSnapshot;
      if (state.mode !== 'guess_name' || feature.cityId !== cityId) continue;
      if (!['street', 'canal'].includes(feature.type)) continue;
      if (state.repetitions <= 0) continue;
      const [lat, lng] = feature.center;
      if (!Number.isFinite(lat) || !Number.isFinite(lng)) continue;
      const practiced = Math.min(1, state.repetitions / 3);
      const mastery = state.dueAt > now ? practiced : practiced * 0.5;
      out.push({ lat, lng, mastery });
    }
    return out;
  }

  /**
   * Put every local chunk for a named item back into the due queue. This is a
   * self-reported practice request, not a quiz result, so it deliberately does
   * not create an event, increment lapses, or change recall-rate statistics.
   */
  queueForPractice(itemKey: string, now = Date.now()): number {
    let changed = 0;
    for (const [key, state] of Object.entries(this.states)) {
      if (!belongsToKnowledgeItem(state, itemKey) || state.dueAt <= now) continue;
      const queued = { ...state, dueAt: now };
      this.states[key] = queued;
      changed += 1;
      if (this.uid && this.db) void this.push(queued);
    }
    if (changed > 0) write(STATES_KEY, this.states);
    return changed;
  }

  /**
   * Erase every place-local chunk of one named item — locally always, and in
   * the signed-in cloud copy too — so the next encounter schedules it like a
   * brand-new name. Unlike queueForPractice this is a hard reset: repetitions,
   * ease, and lapses go with the states. The review-event log stays, because
   * those reviews really happened and forgetting a street should not rewrite
   * recall-rate or activity history.
   */
  forgetItem(itemKey: string): number {
    const forgotten: ReviewState[] = [];
    for (const [key, state] of Object.entries(this.states)) {
      if (!belongsToKnowledgeItem(state, itemKey)) continue;
      forgotten.push(state);
      delete this.states[key];
    }
    if (forgotten.length > 0) {
      write(STATES_KEY, this.states);
      if (this.uid && this.db) void this.deleteFromCloud(forgotten);
    }
    return forgotten.length;
  }

  /** Cloud half of forgetItem. Without it, the next pull() merges the states
   *  straight back, undoing the forget on every reload. */
  private async deleteFromCloud(states: readonly ReviewState[]): Promise<void> {
    try {
      const { doc, writeBatch } = this.fb!.firestoreApi;
      const batch = writeBatch(this.db!);
      for (const state of states) {
        batch.delete(doc(this.db!, 'users', this.uid!, 'reviewStates', stateId(state)));
      }
      await batch.commit();
    } catch (reason) {
      console.warn('Could not forget cloud recall progress:', reason);
    }
  }

  /**
   * Record an answer against the *place* it was given, so one correct answer on
   * the Overtoom by the Vondelpark does not retire the whole street. Snapping
   * happens here rather than at the call sites so a recorded centre and the
   * centre a later query reads back can never drift apart.
   */
  record(feature: RecallFeature, correct: boolean, timeSpentMs = 6000, { helped = false }: { helped?: boolean } = {}): ReviewState {
    const chunked = { ...feature, center: chunkCenter(feature.center) };
    const key = `${this.keyFor(chunked)}_guess_name`;
    const scheduled = scheduleReview(asRoundResult(chunked, correct, timeSpentMs, helped), this.states[key]);
    this.states[key] = scheduled.state;
    write(STATES_KEY, this.states);
    const events = read<Record<string, unknown>>(EVENTS_KEY, {});
    events[scheduled.event.id] = scheduled.event;
    write(EVENTS_KEY, events);
    if (this.uid && this.db) void this.push(scheduled.state, scheduled.event);
    return scheduled.state;
  }

  /**
   * Note that a name was shown but not asked (a riding question that timed
   * out, or was left behind). Exposure, not recall: no review event, no
   * repetition, and a name already known keeps its schedule. An unknown name is
   * parked for a short first interval so it is not asked again straight away;
   * see `recallExposure.ts`.
   */
  expose(feature: RecallFeature, now = Date.now()): ReviewState {
    const chunked = { ...feature, center: chunkCenter(feature.center) };
    const key = `${this.keyFor(chunked)}_guess_name`;
    const previous = this.states[key];
    const next = scheduleExposure({
      featureKey: getFeatureKey(chunked as unknown as StreetFeature),
      snapshot: { name: chunked.name, type: chunked.type as StreetFeature['type'], cityId: chunked.cityId, center: chunked.center },
    }, previous, now);
    if (next === previous) return next;
    this.states[key] = next;
    write(STATES_KEY, this.states);
    if (this.uid && this.db) void this.push(next);
    return next;
  }

  private async push(state: ReviewState, event?: unknown): Promise<void> {
    try {
      const { doc, writeBatch } = this.fb!.firestoreApi;
      const clean = <T,>(value: T): T => JSON.parse(JSON.stringify(value)) as T;
      const batch = writeBatch(this.db!);
      batch.set(doc(this.db!, 'users', this.uid!, 'reviewStates', stateId(state)), clean(state));
      if (event) {
        batch.set(doc(this.db!, 'users', this.uid!, 'reviewEvents', (event as { id: string }).id), clean(event));
      }
      await batch.commit();
    } catch (reason) {
      console.warn('Could not sync recall progress:', reason);
    }
  }

  /** Merge newer cloud state down, then upload anything the cloud has not seen. */
  private async pull(): Promise<void> {
    try {
      const { collection, getDocs } = this.fb!.firestoreApi;
      const snapshot = await getDocs(collection(this.db!, 'users', this.uid!, 'reviewStates'));
      snapshot.forEach((entry) => {
        const cloud = entry.data() as ReviewState;
        const key = stateId(cloud);
        if (!this.states[key] || cloud.lastReviewedAt > this.states[key].lastReviewedAt) this.states[key] = cloud;
      });
      write(STATES_KEY, this.states);
    } catch (reason) {
      console.warn('Could not load recall progress:', reason);
    }
  }

  // ---- Ride history (routeHistory.ts) ----

  /** Mirror one finished ride to `users/{uid}/gameSessions/{id}`; a no-op for guests. */
  async saveRide(record: RideRecord): Promise<boolean> {
    if (!this.uid || !this.db || !this.fb) return false;
    try {
      const { doc, setDoc } = this.fb.firestoreApi;
      await setDoc(doc(this.db, 'users', this.uid, 'gameSessions', record.id), toCloudDoc(record));
      return true;
    } catch (reason) {
      console.warn('Could not sync ride history:', reason);
      return false;
    }
  }

  // ---- POI stamps (collection/poiCollection.ts) ----

  private stampCloud(): StampCloud | null {
    if (!this.uid || !this.db || !this.fb) return null;
    return { db: this.db, api: this.fb.firestoreApi as unknown as StampCloud['api'], uid: this.uid };
  }

  /** Mirror one stamp to `users/{uid}/poiStamps/{id}`; a no-op for guests. */
  async saveStampRecord(record: StampRecord): Promise<boolean> {
    const cloud = this.stampCloud();
    if (!cloud) return false;
    try {
      await saveStamp(cloud, record);
      return true;
    } catch (reason) {
      console.warn('Could not sync landmark stamps:', reason);
      return false;
    }
  }

  /** On sign-in: merge cloud stamps into the ride's collection and push what the cloud lacks. */
  private async syncStamps(): Promise<void> {
    const collection = (window as unknown as { CanalCollection?: CanalCollectionApi }).CanalCollection;
    const cloud = this.stampCloud();
    if (!collection || !cloud) return;
    try {
      await syncStamps(cloud, remote => collection.merge(remote));
      window.dispatchEvent(new CustomEvent('canal-stamps-synced'));
    } catch (reason) {
      console.warn('Could not sync landmark stamps:', reason);
    }
  }

  /** On sign-in: pull cloud rides into this device's history, push rides the cloud lacks. */
  private async syncRides(): Promise<void> {
    if (!this.uid || !this.db || !this.fb) return;
    try {
      const { collection, getDocs, doc, writeBatch } = this.fb.firestoreApi;
      const snapshot = await getDocs(collection(this.db, 'users', this.uid, 'gameSessions'));
      const storage = typeof localStorage === 'undefined' ? null : localStorage;
      const { merged, upload } = mergeHistories(loadRouteHistory(storage), snapshot.docs.map(entry => entry.data()));
      saveRouteHistory(storage, merged);
      if (!upload.length) return;
      const batch = writeBatch(this.db);
      for (const record of upload) batch.set(doc(this.db, 'users', this.uid, 'gameSessions', record.id), toCloudDoc(record));
      await batch.commit();
    } catch (reason) {
      console.warn('Could not sync ride history:', reason);
    }
  }
}

export const store = new RecallStore();
