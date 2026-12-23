import atlasUrl from "./assets/atlas.webp";
import { setSheet } from "./render/sprites";

async function image(url: string): Promise<HTMLImageElement> {
  const img = new Image();
  img.src = url;
  await img.decode();
  return img;
}

/** Fetch everything a race needs, reporting real progress from 0 to 1. */
export async function loadAssets(onProgress: (fraction: number) => void): Promise<void> {
  const jobs: Promise<unknown>[] = [
    image(atlasUrl).then(setSheet),
    // Text is drawn on canvas, so the font has to be ready first. The game still works without it.
    document.fonts.load('40px "Yatra One"', "सडक राजा").catch(() => {}),
    document.fonts.load('40px "Yatra One"', "Sadak").catch(() => {}),
  ];
  let done = 0;
  onProgress(0);
  await Promise.all(jobs.map((j) => j.then(() => onProgress(++done / jobs.length))));
}
