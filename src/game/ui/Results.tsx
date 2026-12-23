import { lookOf } from "../render/sprites";
import { RIVALS } from "../data/rivals";
import { ART, PLACE_ART } from "../load";
import { bestKey, fineText, PRIZES, rupees, raceSeconds, type Save } from "../save";
import { position } from "../sim/race";
import { SEG, type RaceState, type Rider } from "../sim/types";
import { clock } from "./Menu";

export type Result = { outcome: "finished" | "busted" | "wrecked" | "drowned" | "crushed"; place: number; seconds: number | null; change: number; record: boolean; top: { look: string; name: string }[] };
const FACES = ["player", "police", "chiya", "thule", "baje", "momo", "yeti", "hero", "dai"]; // order in portraits.webp

export function readResult(s: RaceState, before: Save, after: Save): Result {
  const nameOf = (r: Rider) => (r.id === "player" ? "You" : RIVALS.find((x) => x.look === lookOf(r.id))!.name);
  const top = s.riders.filter((r) => r.kind !== "police").sort((a, b) => position(s, a.id) - position(s, b.id)).slice(0, 3);
  return {
    outcome: s.riders[0].mode === "wrecked" && s.riders[0].x < -(s.map.segments[Math.floor(s.riders[0].z / SEG)]?.lake ?? 99) ? "drowned" : s.riders[0].mode === "wrecked" && s.riders[0].frame > 0 ? "crushed" : (s.riders[0].mode as Result["outcome"]), place: position(s, "player"), seconds: raceSeconds(s), change: after.money - before.money,
    record: before.best[bestKey(s.map, s.level)] !== undefined && after.best[bestKey(s.map, s.level)] < before.best[bestKey(s.map, s.level)],
    top: top.map((r) => ({ look: lookOf(r.id), name: nameOf(r) })),
  };
}

export const Portrait = ({ look }: { look: string }) => (
  <span className="sr-face" style={{ backgroundImage: `url(${ART.portraits})`, backgroundPosition: `${(FACES.indexOf(look) / (FACES.length - 1)) * 100}% 0` }} aria-hidden />
);

/** Every ending has a painting of its own; the lake one is Pokhara's. */
const SCENES: Record<Result["outcome"], string> = { finished: ART.gang, busted: ART.busted, wrecked: ART.wreck, crushed: ART.wreck, drowned: PLACE_ART.pokhara };
const ordinal = (n: number) => `${n}${["th", "st", "nd", "rd"][n] ?? "th"}`;

export function Results({ r, save, persistent, onAgain, onMenu }: { r: Result; save: Save; persistent: boolean; onAgain: () => void; onMenu: () => void }) {
  const won = r.outcome === "finished" && r.place <= PRIZES.length;
  const [nepali, title] =
    r.outcome === "busted" ? ["पक्राउ!", "Busted"] : r.outcome === "drowned" ? ["फेवामा डुब्यो!", "Lost in Phewa Lake"] : r.outcome === "crushed" ? ["कुल्चियो!", "Run over"] : r.outcome === "wrecked" ? ["बाइक सकियो!", "Bike wrecked"]
      : r.place === 1 ? ["सडकको राजा!", "You won"] : won ? ["स्याबास!", `${ordinal(r.place)} place`] : ["अर्को चोटि!", `${ordinal(r.place)} place`];
  return (
    <div className="sr-scene">
      <img className="sr-art" src={SCENES[r.outcome]} alt="" />
      <div className={`sr-sheet clear ${r.outcome === "wrecked" || r.outcome === "crushed" || r.outcome === "busted" ? "low aside" : r.outcome === "finished" ? "" : "low"}`}>
        <div className="sr-card">
          <h2><span lang="ne">{nepali}</span><small>{title}</small></h2>
          {r.outcome === "finished" && <ol className="sr-top">{r.top.map((t, i) => <li key={t.look} className={t.look === "player" ? "me" : ""}><Portrait look={t.look} /><b>{i + 1}</b> {t.name}</li>)}</ol>}
          <p>
            {r.seconds !== null && <>Time {clock(r.seconds)}{r.record && <strong> · New best!</strong>}<br /></>}
            {r.outcome === "busted" ? fineText(r.change) : won ? <>Prize: {rupees(r.change)}</> : r.outcome === "finished" ? "Finish in the top 3 to win prize money." : r.outcome === "drowned" ? "The lake keeps the bike. Stay off the left bank." : r.outcome === "crushed" ? "Too many riders went over you on foot. Dodge with A and D, and watch who you annoy." : "It wouldn't start again. Five hard crashes finish a bike."}
            <br /><span className="sr-purse">Purse {rupees(save.money)}</span>
          </p>
          {!persistent && <p className="sr-note">Progress won't be saved in this browser</p>}
          <div className="sr-actions"><button className="sr-btn hot" onClick={onAgain}>Race again</button><button className="sr-btn" onClick={onMenu}>Menu</button></div>
        </div>
      </div>
    </div>
  );
}
