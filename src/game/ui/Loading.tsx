import { useEffect, useState } from "react";
import { ART, PLACE_ART } from "../load";
import type { MapDef } from "../sim/types";

const SIGNS = [
  ["बिस्तारै जानुहोस्, चिया तातै छ।", "Go slowly, the tea is still hot."],
  ["हर्न बजाउनुहोस्, गाईले सुन्दैन।", "Honk all you like, the cow isn't listening."],
  ["ओभरटेक नगर्नुहोस्, अगाडि पनि जाम छ।", "Don't overtake, there's a jam up there too."],
  ["हेलमेट लगाउनुहोस्, कपाल पछि मिलाउनुहोस्।", "Wear the helmet, fix your hair later."],
  ["पाँच मिनेटमा पुग्छु!", "“I'll be there in five minutes!”"],
];

function RoadBar({ value, label }: { value: number; label: string }) {
  const pct = Math.round(value * 100);
  return (
    <div className="sr-load" role="progressbar" aria-label={label} aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100}>
      <i style={{ width: `${pct}%` }} /><b style={{ left: `${pct}%` }} />
    </div>
  );
}

export function Loading({ progress }: { progress: number }) {
  const [n, setN] = useState(() => Math.floor(Math.random() * SIGNS.length));
  useEffect(() => { const t = setInterval(() => setN((i) => (i + 1) % SIGNS.length), 2600); return () => clearInterval(t); }, []);
  return (
    <div className="sr-scene">
      <img className="sr-art" src={ART.gang} alt="" />
      <img className="sr-logo" src={ART.logo} alt="Sadak Raja" />
      <div className="sr-foot">
        <p className="sr-sign"><span lang="ne">{SIGNS[n][0]}</span><small>{SIGNS[n][1]}</small></p>
        <RoadBar value={progress} label="Loading the game" />
      </div>
    </div>
  );
}

/** Shown between the menu and the race, with that map's own painting. */
export function PlaceLoading({ map, progress }: { map: MapDef; progress: number }) {
  return (
    <div className="sr-scene">
      <img className="sr-art" src={PLACE_ART[map.id]} alt="" />
      <div className="sr-foot">
        <h2 className="sr-place-name"><span lang="ne">{map.nepali}</span><small>{map.name}</small></h2>
        <RoadBar value={progress} label={`Loading ${map.name}`} />
      </div>
    </div>
  );
}
