import type { RaceState, Rider, RiderId, Track } from "./types";

/** What the race remembers about one person. Alone, that is the race itself; together, each has their own. */
export const trackOf = (state: RaceState, r: Rider): Track => state.people?.[r.id] ?? state;
/** A clean record. */
export const freshTrack = (): Track => ({ heat: 0, unseenTicks: 0, lastOffence: 0, pursuers: [], arresting: null, lastAlarm: -9999, brush: null, knocked: [], shoving: null, mercyUntil: 0, leading: false });

/** Everyone who is not the computer. They come first in the list of riders. */
export const peopleIn = (state: RaceState): Rider[] => (state.people ? state.riders.filter((r) => r.kind === "player") : [state.riders[0]]);
/** The person closest to a place along the road; one who is riding or on foot, if there is any. */
export function nearestPerson(state: RaceState, z: number): Rider {
  if (!state.people) return state.riders[0];
  const far = (r: Rider) => Math.abs(r.z - z) + (r.mode === "riding" || r.mode === "crashed" ? 0 : 1e6);
  return peopleIn(state).reduce((a, b) => (far(b) < far(a) ? b : a));
}
/** Whoever this officer is after, if it is a person. */
export const chasedBy = (state: RaceState, officer: RiderId): Rider | undefined => peopleIn(state).find((p) => trackOf(state, p).pursuers.includes(officer));
