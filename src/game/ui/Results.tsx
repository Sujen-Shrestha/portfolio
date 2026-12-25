import { lookOf } from "../render/sprites";
import { RIVALS } from "../data/rivals";
import { ART, FALL_ART } from "../load";
import { bestKey, fineText, LEG_PRIZE, PRIZES, rupees, raceSeconds, type Save } from "../save";
import { position } from "../sim/race";
import { overEdge } from "../sim/track";
import { SEG, type Edge, type RaceState } from "../sim/types";
import type { Standing } from "../sim/standings";
import { tripMetres, type Trip } from "../sim/trip";
import { metres, nameIn } from "../text";
import { useText } from "./lang";
import { clock } from "./Menu";

export type Result = { outcome: "finished" | "busted" | "wrecked" | "drowned" | "crushed"; place: number; seconds: number | null; change: number; record: boolean; /** Everyone in finishing order; filled in once the others' times are known. */ table: Standing[]; edge: Edge | "bridge"; /** Which painting, where an ending has several. */ turn: number;
  /** On a trip: metres ridden, places reached and what they paid, whether none was longer, and the longest so far. */ trip?: { m: number; places: number; prize: number; best: boolean; longest: number } };

let turn = 0;
const FACES = ["player", "police", "chiya", "thule", "baje", "momo", "yeti", "hero", "dai"]; // order in portraits.webp

export function readResult(s: RaceState, before: Save, after: Save): Result {
  return {
    turn: turn++, edge: s.map.segments[Math.floor(s.riders[0].z / SEG)]?.deck ? "bridge" : s.map.edge ?? "lake",
    outcome: s.riders[0].mode === "wrecked" && overEdge(s.map, s.riders[0].z, s.riders[0].x) ? "drowned" : s.riders[0].mode === "wrecked" && s.riders[0].frame > 0 ? "crushed" : (s.riders[0].mode as Result["outcome"]), place: position(s, "player"), seconds: raceSeconds(s), change: after.money - before.money,
    record: before.best[bestKey(s.map, s.level)] !== undefined && after.best[bestKey(s.map, s.level)] < before.best[bestKey(s.map, s.level)],
    table: [],
  };
}

/** How a trip ended. Its change of money is the fine alone. */
export function readTrip(t: Trip, before: Save, after: Save): Result {
  const m = Math.round(tripMetres(t)), prize = t.reached * LEG_PRIZE, longest = after.trips[0]?.m ?? m;
  return { ...readResult(t.race, before, after), seconds: null, record: false, change: after.money - before.money - prize, trip: { m, places: t.reached, prize, best: m > (before.trips[0]?.m ?? 0), longest } };
}

export const Portrait = ({ look }: { look: string }) => (
  <span className="sr-face" style={{ backgroundImage: `url(${ART.portraits})`, backgroundPosition: `${(FACES.indexOf(look) / (FACES.length - 1)) * 100}% 0` }} aria-hidden />
);

/** Every ending has a painting of its own; a bridge drops into the river, and the cliff has two. */
const FALLS: Record<Result["edge"], string[]> = { lake: [FALL_ART.lake], river: [FALL_ART.river], bridge: [FALL_ART.river], cliff: [FALL_ART.cliff, FALL_ART.leap] };
const SCENES: Record<Exclude<Result["outcome"], "finished" | "drowned">, string> = { busted: ART.busted, wrecked: ART.wreck, crushed: ART.wreck };
export const endingArt = (outcome: Result["outcome"], place: number, edge: Result["edge"] = "lake", turn = 0) => (outcome === "drowned" ? FALLS[edge][turn % FALLS[edge].length] : outcome !== "finished" ? SCENES[outcome] : place === 1 ? ART.first : place <= 5 ? ART.middle : ART.last);

export function Results({ r, save, persistent, onAgain, onMaps, onMenu }: { r: Result; save: Save; persistent: boolean; onAgain: () => void; onMaps: () => void; onMenu: () => void }) {
  const won = r.outcome === "finished" && r.place <= PRIZES.length;
  const { l, t, n } = useText();
  const title = r.outcome === "drowned" ? t.drowned[r.edge] : r.outcome !== "finished" ? t[r.outcome] : r.place === 1 ? t.won : t.places[r.place - 2];
  const nameOf = (look: string) => (look === "player" ? t.you : nameIn(l, RIVALS.find((x) => x.look === look)!));
  return (
    <div className="sr-scene sr-ending">
      <img className="sr-art" src={endingArt(r.outcome, r.place, r.edge, r.turn)} alt="" />
      <div className={`sr-sheet clear ${r.outcome === "finished" ? "low strip" : r.outcome === "busted" ? "low aside" : "low aside alone"}`}>
        <div className="sr-card">
          <h2>{title}</h2>
          {r.outcome === "finished" && <ol className="sr-top">{r.table.map(({ id, seconds }, i) => <li key={id} className={id === "player" ? "me" : ""}><b>{n(i + 1)}</b><Portrait look={lookOf(id)} /><span>{nameOf(lookOf(id))}<time>{seconds === null ? t.dnf : n(clock(seconds))}</time></span></li>)}</ol>}
          {r.trip && <p className="sr-trip"><b>{metres(r.trip.m, l)}</b>{r.trip.best ? <strong>{t.newBest}</strong> : <span>{t.longest}: {metres(r.trip.longest, l)}</span>}<span>{t.placesReached}: {n(r.trip.places)}{r.trip.prize > 0 && ` · ${t.prize} ${rupees(r.trip.prize, l)}`}</span></p>}
          <p>
            {r.seconds !== null && <>{t.time} {n(clock(r.seconds))}{r.record && <strong> · {t.newBest}</strong>}<br /></>}
            {r.outcome === "busted" ? fineText(r.change, l) : r.outcome === "finished" ? (won ? `${t.prize}: ${rupees(r.change, l)}` : t.tryTop3) : r.outcome === "drowned" ? t.drownedWhy[r.edge] : t[`${r.outcome}Why`]}
            <br /><span className="sr-purse">{t.purse} {rupees(save.money, l)}</span>
          </p>
          {!persistent && <p className="sr-note">{t.notSaved}</p>}
          <div className="sr-actions"><button className="sr-btn hot" onClick={onAgain}>{r.trip ? t.rideAgain : t.again}</button><button className="sr-btn" onClick={onMaps}>{r.trip ? t.levels : t.otherMaps}</button><button className="sr-btn" onClick={onMenu}>{t.menu}</button></div>
        </div>
      </div>
    </div>
  );
}
