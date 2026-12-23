import { useEffect, useState, type KeyboardEvent } from "react";
import { MAPS } from "../data/maps";
import { LEVELS, RULES } from "../data/difficulty";
import { PLACE_ART } from "../load";
import { bestKey, type Save } from "../save";
import type { MapDef } from "../sim/types";
import { metres, nameIn } from "../text";
import { PlayIcon } from "./icons";
import { useText } from "./lang";
import { clock } from "./Menu";
import { route } from "./MiniMap";

/** The road's real shape, start to flag, with its famous places. */
function Route({ map }: { map: MapDef }) {
  const r = route(map), [sx, sy] = r.at(0), [ex, ey] = r.at(map.length);
  return (
    <svg className="sr-route sr-map" viewBox="0 0 160 70" aria-hidden>
      <path d={r.d} className="out" /><path d={r.d} className="in" />
      {map.sites?.map((q) => { const [x, y] = r.at(q.z); return <circle key={q.id} className="site" cx={x} cy={y} r="2.4" />; })}
      <circle className="me" cx={sx} cy={sy} r="4.4" /><rect className="flag" x={ex - 3.6} y={ey - 3.6} width="7.2" height="7.2" />
    </svg>
  );
}
/** Difficulty in chillies, out of five. */
function Chillies({ n }: { n: number }) {
  const { t, n: num } = useText();
  return (
    <span className="sr-chillies" role="img" aria-label={`${t.rough} ${num(n)} ${t.of} ${num(5)}`}>
      {[1, 2, 3, 4, 5].map((k) => <svg key={k} viewBox="0 0 20 24" className={k <= n ? "on" : ""} aria-hidden><path d="M12 6c5 2 5 10-7 17 4-5 2-8 2-12 0-4 2-6 5-5z" /><path className="stalk" d="M11 6c0-2 1-4 4-5" /></svg>)}
    </span>
  );
}

/** The chosen road's painting, fading over the last one. */
function Backdrop({ id }: { id: string }) {
  const [under, setUnder] = useState(id);
  useEffect(() => { const t = setTimeout(() => setUnder(id), 450); return () => clearTimeout(t); }, [id]);
  return <>{under !== id && <img className="sr-art" src={PLACE_ART[under]} alt="" />}<img key={id} className="sr-art sr-fade" src={PLACE_ART[id]} data-map={id} alt="" /></>;
}

export function Maps({ save, onPick, onLevel, onRide, onBack }: { save: Save; onPick: (id: string) => void; onLevel: (l: Save["level"]) => void; onRide: () => void; onBack: () => void }) {
  const { l, t, n } = useText(), at = Math.max(0, MAPS.findIndex((m) => m.id === save.map)), map = MAPS[at];
  const arrows = (e: KeyboardEvent) => {
    const by = { ArrowRight: 1, ArrowLeft: -1, ArrowDown: 3, ArrowUp: -3 }[e.key];
    if (!by) return;
    e.preventDefault();
    onPick(MAPS[(at + by + MAPS.length) % MAPS.length].id);
  };
  return (
    <div className="sr-scene sr-maps" onKeyDown={arrows}>
      <Backdrop id={map.id} />
      <div className="sr-sheet">
        <h2>{t.maps}</h2>
        <div className="sr-picks">
          {MAPS.map((m) => { const best = save.best[bestKey(m, save.level)]; return (
            <button key={m.id} className="sr-pick" aria-pressed={m === map} onClick={() => onPick(m.id)} onDoubleClick={onRide}>
              <img src={PLACE_ART[m.id]} alt="" />
              <Route map={m} />
              <b>{nameIn(l, m)}</b>
              <span className="sr-facts"><span>{metres(m.length, l)}</span><Chillies n={m.rough} /></span>
              <small>{best === undefined ? t.noBest : `${t.best} ${n(clock(best))}`}</small>
            </button>
          ); })}
        </div>
        <p className="sr-about">{map.about[l]}</p>
        <div className="sr-actions">
          <button className="sr-btn" onClick={onBack}>{t.back}</button>
          <span className="sr-switches" role="group" aria-label={t.difficulty}>{LEVELS.map((v) => <button key={v} className="sr-switch" aria-pressed={save.level === v} onClick={() => onLevel(v)}>{RULES[v].name[l]}</button>)}</span>
          <button className="sr-btn hot" onClick={onRide}><PlayIcon /> {t.ride}</button>
        </div>
      </div>
    </div>
  );
}
