import atlasUrl from "./assets/atlas.webp";
import bustedUrl from "./assets/busted.webp";
import firstUrl from "./assets/first.webp";
import gangUrl from "./assets/gang.webp";
import lastUrl from "./assets/last.webp";
import logoUrl from "./assets/logo.webp";
import logoNeUrl from "./assets/logo-ne.webp";
import middleUrl from "./assets/middle.webp";
import pokharaUrl from "./assets/place-pokhara.webp";
import portraitsUrl from "./assets/portraits.webp";
import wreckUrl from "./assets/wreck.webp";
import { setSheet } from "./render/sprites";
import type { Language } from "./text";

export const ART = { gang: gangUrl, busted: bustedUrl, wreck: wreckUrl, first: firstUrl, middle: middleUrl, last: lastUrl, portraits: portraitsUrl };
export const LOGO: Record<Language, string> = { en: logoUrl, ne: logoNeUrl };
/** Each map has its own painted loading scene. */
export const PLACE_ART: Record<string, string> = { pokhara: pokharaUrl };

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
    [6, image(atlasUrl).then(setSheet)],
    [1, image(gangUrl)], [1, image(LOGO[language])], [1, image(portraitsUrl)],
    [1, Promise.all(["सडक राजा", "Sadak"].map((t) => document.fonts.load('40px "Yatra One"', t))).catch(() => {})],
  ];
  const total = jobs.reduce((n, [w]) => n + w, 0);
  let done = 0;
  onProgress(0);
  await Promise.all(jobs.map(([w, j]) => j.then(() => onProgress((done += w) / total))));
}

/** The scene is decoration: a race still starts if its picture cannot be fetched. */
export const loadPlace = (id: string) => image(PLACE_ART[id]).then(() => {}, () => {});
