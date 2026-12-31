/**
 * Canal Recall overlay state. React paints it; the Game reads it. Neither
 * side should go back to inventing a parallel copy of `CanalPreferences`.
 */

import {
  patchLivePreferences,
  type CanalPreferences,
  type ZoomClamp,
} from '../game/preferences.ts';
import type { RoutePoi } from '../game/routeSelection';
import type { ShopCardModel } from '../shopDirectory/card.ts';
import type { ArrivalCardModel } from '../game/arrivalCard.ts';
import type { RideHudModel } from '../game/rideHud.ts';
import type { PauseCardModel } from '../game/pauseCard.ts';
import type { NoticeCardModel } from '../game/noticeCard.ts';

export interface AccountState {
  visible: boolean;
  label: string;
  note: string;
  /** Filled into a `note` placeholder, e.g. how many names sync. */
  noteCount?: number;
  buttonLabel: string;
  busy: boolean;
  /** Set by the recall store's user listener; older callers infer it from `buttonLabel`. */
  signedIn?: boolean;
  photoURL?: string | null;
  /** False when this build has no Firebase config (guest-only). */
  available?: boolean;
}

/** A tour as the setup picker lists it: no stop names, which could answer a question on the way. */
export interface TourOption {
  id: string;
  title: string;
  theme: string;
  stopCount: number;
  /** "checked 2026-10-17" for shop and café tours; see tourRoute.tourCheckedLabel. */
  checked: string | null;
}

export interface OverlayState {
  prefs: CanalPreferences;
  setupOpen: boolean;
  settingsOpen: boolean;
  knowledgeOpen: boolean;
  advancedOpen: boolean;
  routeError: string;
  routePois: readonly RoutePoi[];
  destinationId: string;
  tours: readonly TourOption[];
  /** The tour chosen in setup; '' rides a single route. */
  tourId: string;
  account: AccountState;
  /** The arrival card while a ride is finished (game/arrivalCard.ts); null otherwise. */
  arrival: ArrivalCardModel | null;
  /** Phone layout for the arrival card (44 px targets, no keycaps). */
  arrivalCompact: boolean;
  /** The riding screen's sign and goal card (game/rideHud.ts); null when no ride is on screen. */
  ride: RideHudModel | null;
  /** The place or neighbourhood card at the bottom of the riding screen (overlay/NoticeCard.tsx). */
  notice: NoticeCardModel | null;
  /** The pause card (overlay/PauseCard.tsx); null while riding. */
  pause: PauseCardModel | null;
  /** The clicked shop's card (game/shopRuntime.ts) and its place on screen; null otherwise. */
  shop: { model: ShopCardModel; box: { left: number; bottom: number; width: number; maxHeight: number } } | null;
}

/** What only the riding screen shows. It changes several times a second (the metres to go), so it is drawn on its own. */
const RIDING_KEYS: ReadonlySet<string> = new Set(['ride', 'notice', 'pause', 'shop']);
export type PageState = Omit<OverlayState, 'ride' | 'notice' | 'pause' | 'shop'>;

/**
 * Labels prefixed `#` are catalog keys, resolved where they are drawn: the
 * account state survives a language switch, so its words cannot be baked in.
 */
export const GUEST_ACCOUNT: AccountState = {
  visible: true,
  label: '#account.guest',
  note: '#account.guestNote',
  buttonLabel: '#account.signIn',
  busy: false,
  signedIn: false,
  photoURL: null,
};

export function createOverlayStore(initial: CanalPreferences) {
  // Amsterdam-only (2026-10-22): the ride has no city picker, and a value
  // stored before the picker went away must not start another extract.
  const locked = (prefs: CanalPreferences): CanalPreferences => ({
    ...prefs,
    cityId: 'amsterdam',
  });
  let state: OverlayState = {
    prefs: locked(initial),
    setupOpen: true,
    settingsOpen: false,
    knowledgeOpen: false,
    advancedOpen: false,
    routeError: '',
    routePois: [],
    destinationId: '',
    tours: [],
    tourId: '',
    account: { ...GUEST_ACCOUNT },
    arrival: null,
    arrivalCompact: false,
    ride: null,
    notice: null,
    pause: null,
    shop: null,
  };
  let page: PageState = state;
  const listeners = new Set<() => void>();
  const emit = (): void => {
    for (const listener of listeners) listener();
  };

  return {
    getState: (): OverlayState => state,
    /** The state without what only the riding screen shows: the same object until something else changes. */
    getPage: (): PageState => {
      const now = state;
      if ((Object.keys(now) as (keyof PageState)[]).some(key => !RIDING_KEYS.has(key) && now[key] !== page[key])) page = now;
      return page;
    },
    subscribe: (listener: () => void): (() => void) => {
      listeners.add(listener);
      return () => { listeners.delete(listener); };
    },
    replacePrefs(prefs: CanalPreferences): void {
      state = { ...state, prefs: locked(prefs) };
      emit();
    },
    patchPrefs(patch: Partial<CanalPreferences>, zoom: ZoomClamp): void {
      state = { ...state, prefs: locked(patchLivePreferences(state.prefs, patch, zoom)) };
      emit();
    },
    setSetupOpen(setupOpen: boolean): void {
      state = { ...state, setupOpen, settingsOpen: setupOpen ? false : state.settingsOpen };
      emit();
    },
    setSettingsOpen(settingsOpen: boolean): void {
      state = { ...state, settingsOpen };
      emit();
    },
    setKnowledgeOpen(knowledgeOpen: boolean): void {
      state = { ...state, knowledgeOpen };
      emit();
    },
    setAdvancedOpen(advancedOpen: boolean): void {
      state = { ...state, advancedOpen };
      emit();
    },
    setRouteError(routeError: string): void {
      state = { ...state, routeError };
      emit();
    },
    setRoutePois(routePois: readonly RoutePoi[]): void {
      state = { ...state, routePois, destinationId: routePois.some(poi => poi.id === state.destinationId) ? state.destinationId : '' };
      emit();
    },
    setDestinationId(destinationId: string): void {
      state = { ...state, destinationId };
      emit();
    },
    setTours(tours: readonly TourOption[]): void {
      state = { ...state, tours, tourId: tours.some(tour => tour.id === state.tourId) ? state.tourId : '' };
      emit();
    },
    setTourId(tourId: string): void {
      state = { ...state, tourId, destinationId: tourId ? '' : state.destinationId };
      emit();
    },
    setArrival(arrival: ArrivalCardModel | null, arrivalCompact = false): void {
      if (state.arrival === arrival && state.arrivalCompact === arrivalCompact) return;
      state = { ...state, arrival, arrivalCompact };
      emit();
    },
    setRide(ride: RideHudModel | null): void {
      if (state.ride === ride) return;
      state = { ...state, ride };
      emit();
    },
    setNotice(notice: NoticeCardModel | null): void {
      if (state.notice === notice) return;
      state = { ...state, notice };
      emit();
    },
    setPause(pause: PauseCardModel | null): void {
      if (state.pause === pause) return;
      state = { ...state, pause };
      emit();
    },
    setShop(shop: OverlayState['shop']): void {
      if (state.shop === shop) return;
      state = { ...state, shop };
      emit();
    },
    setAccount(account: Partial<AccountState>): void {
      state = { ...state, account: { ...state.account, ...account } };
      emit();
    },
  };
}

export type OverlayStore = ReturnType<typeof createOverlayStore>;
