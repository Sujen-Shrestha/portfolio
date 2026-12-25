import atlasUrl from "./assets/atlas.webp";
import crewUrl from "./assets/crew.webp";
import gangSheetUrl from "./assets/gang-sheet.webp";
import bustedUrl from "./assets/busted.webp";
import dashUrl from "./assets/dash.webp";
import firstUrl from "./assets/first.webp";
import gangUrl from "./assets/gang.webp";
import lastUrl from "./assets/last.webp";
import logoUrl from "./assets/logo.webp";
import logoNeUrl from "./assets/logo-ne.webp";
import middleUrl from "./assets/middle.webp";
import portraitsUrl from "./assets/portraits.webp";
import wreckUrl from "./assets/wreck.webp";
import { mapById } from "./data/maps";
import { backdropOf } from "./render/backdrop";
import { groundOf } from "./render/ground";
import { THEMES } from "./render/themes";
import { woundsOf } from "./render/wounds";
import { getReady, setNight, setPlaceSheet, setSculpted, setSheet } from "./render/sprites";
import type { Language } from "./text";

export const ART = { gang: gangUrl, busted: bustedUrl, wreck: wreckUrl, first: firstUrl, middle: middleUrl, last: lastUrl, portraits: portraitsUrl };
export const LOGO: Record<Language, string> = { en: logoUrl, ne: logoNeUrl };
const byId = (files: Record<string, string>, pre: string) => Object.fromEntries(Object.entries(files).map(([p, url]) => [p.slice(p.lastIndexOf("/") + 1 + pre.length, p.lastIndexOf(".")), url]));
/** Each map has its own loading picture. */
export const PLACE_ART = byId(import.meta.glob<string>("./assets/place-*.webp", { eager: true, query: "?url", import: "default" }), "place-");
/** One for each way of going over the edge. */
export const FALL_ART = byId(import.meta.glob<string>("./assets/fall-*.webp", { eager: true, query: "?url", import: "default" }), "fall-");
/** The same, small, for choosing among them. */
export const THUMBS = byId(import.meta.glob<string>("./assets/thumbs/*.webp", { eager: true, query: "?url", import: "default" }), "");
/** And its own landmarks and houses, fetched only when that map is chosen. */
const SHEETS = byId(import.meta.glob<string>("./assets/sets/*.webp", { eager: true, query: "?url", import: "default" }), "");
const FRAMES = import.meta.glob<unknown>("./assets/sets/*.json", { import: "default" });

async function image(url: string): Promise<HTMLImageElement> {
  const img = new Image();
  img.src = url;
  await img.decode();
  return img;
}

/** Fetch everything the menu and a race need, reporting real progress from 0 to 1. */
export async function loadAssets(onProgress: (fraction: number) => void, language: Language = "en"): Promise<void> {
  // Weights are rough shares of the download. Fonts may fail without stopping the game.
  const jobs: [number, Promise<unknown>][] = [
    [2, image(atlasUrl).then(setSheet)], [4, image(crewUrl).then((i) => setSculpted(0, i))], [4, image(gangSheetUrl).then((i) => setSculpted(1, i))],
    [1, image(gangUrl)], [1, image(dashUrl)], [1, image(LOGO[language])], [1, image(portraitsUrl)],
    [1, Promise.all(["सडक राजा", "Sadak"].map((t) => document.fonts.load('40px "Yatra One"', t))).catch(() => {})],
  ];
  const total = jobs.reduce((n, [w]) => n + w, 0);
  let done = 0;
  onProgress(0);
  await Promise.all(jobs.map(([w, j]) => j.then(() => onProgress((done += w) / total))));
}

const fetched = new Map<string, Promise<[HTMLImageElement, unknown] | null>>();
/** Download a place's scenery, ready to be used. Asking again is free, unless it failed; afresh asks anew beside a request that may be stuck, and takes whichever comes first. */
export async function fetchPlace(id: string, afresh = false): Promise<void> {
  const old = fetched.get(id);
  let job = old;
  if (!job || afresh) {
    job = SHEETS[id] ? Promise.all([image(old ? `${SHEETS[id]}?again=${Date.now()}` : SHEETS[id]), FRAMES[`./assets/sets/${id}.json`]()]) : Promise.resolve(null);
    if (old) job = Promise.race([old, job]);
    fetched.set(id, job);
    job.catch(() => { if (fetched.get(id) === job) fetched.delete(id); });
  }
  await job;
}
/** Make a downloaded place the one that is drawn. */
export async function usePlace(id: string): Promise<void> {
  const got = await fetched.get(id);
  if (got) setPlaceSheet(got[1], got[0]);
  for (const other of fetched.keys()) if (other !== id) fetched.delete(other); // one at a time is enough to hold
  await setNight(THEMES[mapById(id).theme].night ?? null);
  getReady(THEMES[mapById(id).theme].foot);
  // Painted now, so that the race does not stop to do it.
  backdropOf(THEMES[mapById(id).theme]);
  for (const kind of ["tar", "dirt", "grass", "crazed", "ridged", ...(mapById(id).forks?.some((f) => f.left.brick || f.right.brick) ? ["brick" as const] : [])] as const) groundOf(kind);
  woundsOf(THEMES[mapById(id).theme]);
}
/** The picture is decoration: a race still starts without it. The scenery is not. */
export async function loadPlace(id: string): Promise<void> {
  const picture = image(PLACE_ART[id]).then(() => {}, () => {});
  await fetchPlace(id);
  await usePlace(id);
  await picture;
}
