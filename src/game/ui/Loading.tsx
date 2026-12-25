import { useEffect, useState } from "react";
import { ART, LOGO, PLACE_ART } from "../load";
import { nameIn } from "../text";
import { useText } from "./lang";
import type { MapDef } from "../sim/types";

function RoadBar({ value, label }: { value: number; label: string }) {
  const pct = Math.round(value * 100);
  return (
    <div className="sr-load" role="progressbar" aria-label={label} aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100}>
      <i style={{ width: `${pct}%` }} /><b style={{ left: `${pct}%` }} />
    </div>
  );
}

export function Loading({ progress }: { progress: number }) {
  const { l, t } = useText(), jokes = t.jokes.length;
  const [n, setN] = useState(() => Math.floor(Math.random() * jokes));
  useEffect(() => { const tick = setInterval(() => setN((i) => (i + 1) % jokes), 2600); return () => clearInterval(tick); }, [jokes]);
  return (
    <div className="sr-scene">
      <img className="sr-art" src={ART.gang} alt="" />
      <img className="sr-logo" src={LOGO[l]} alt="Sadak Raja" />
      <div className="sr-foot">
        <p className="sr-sign">{t.jokes[n]}</p>
        <RoadBar value={progress} label={t.loadingGame} />
      </div>
    </div>
  );
}

/** Shown between the menu and the race, with that map's own painting. */
export function PlaceLoading({ map, progress, art }: { map: MapDef; progress: number; art?: string }) {
  const { l, t } = useText();
  return (
    <div className="sr-scene">
      <img className="sr-art" src={art ?? PLACE_ART[map.id]} alt="" />
      <div className="sr-foot">
        <h2 className="sr-place-name">{nameIn(l, map)}</h2>
        <RoadBar value={progress} label={`${t.loading}: ${nameIn(l, map)}`} />
      </div>
    </div>
  );
}
