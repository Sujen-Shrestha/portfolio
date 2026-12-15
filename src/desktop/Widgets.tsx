import { useEffect, useRef, useState } from "react";
import { findEgg, playOnce, toast } from "./eggs";

const HOME_TZ = "Asia/Kathmandu";
const DAYS = ["Mo", "Tu", "We", "Th", "Fr", "Sa", "Su"];

/** Re-render every `ms`, aligned to the next tick so the second hand doesn't drift. */
export function useNow(ms = 1000) {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    let t: ReturnType<typeof setTimeout>;
    const tick = () => {
      setNow(new Date());
      t = setTimeout(tick, ms - (Date.now() % ms));
    };
    t = setTimeout(tick, ms - (Date.now() % ms));
    return () => clearTimeout(t);
  }, [ms]);
  return now;
}

/** Wall-clock parts of `d` in a time zone. */
function partsIn(d: Date, timeZone: string) {
  const p = Object.fromEntries(
    new Intl.DateTimeFormat("en-GB", { timeZone, hour: "numeric", minute: "numeric", second: "numeric", hourCycle: "h23" })
      .formatToParts(d).map((x) => [x.type, Number(x.value)]),
  );
  return { h: p.hour as number, m: p.minute as number, s: p.second as number };
}

export function ClockWidget() {
  const now = useNow(1000);
  const visitorTz = Intl.DateTimeFormat().resolvedOptions().timeZone;
  const { h, m, s } = partsIn(now, visitorTz);
  // Compare wall clocks rather than zone names ("Asia/Katmandu" is a legacy alias).
  const homeParts = partsIn(now, HOME_TZ);
  const sameZone = homeParts.h === h && homeParts.m === m;
  const home = now.toLocaleTimeString([], { timeZone: HOME_TZ, hour: "numeric", minute: "2-digit" });
  const homeH = homeParts.h;
  const awake = homeH >= 9 && homeH < 22;

  // Three quick clicks on the face: time flies.
  const clicks = useRef<number[]>([]);
  const dial = useRef<HTMLDivElement>(null);
  const onDial = () => {
    const t = Date.now();
    clicks.current = [...clicks.current.filter((c) => t - c < 1500), t];
    if (clicks.current.length < 3) return;
    clicks.current = [];
    playOnce(dial.current, "spin", 2000);
    toast("⏳ Time flies when you're reading a good portfolio.");
    findEgg("timeflies");
  };

  const hand = (deg: number) => ({ transform: `rotate(${deg}deg)` });
  return (
    <section className="widget clock-widget" aria-label="Clock">
      <div className="dial" aria-hidden ref={dial} onClick={onDial}>
        {Array.from({ length: 12 }, (_, i) => <i key={i} className={i % 3 ? "" : "major"} style={hand(i * 30)} />)}
        <b className="hour" style={hand((h % 12) * 30 + m / 2)} />
        <b className="minute" style={hand(m * 6 + s / 10)} />
        <b className="second" style={hand(s * 6)} />
        <span className="pin" />
      </div>
      <div className="clock-text">
        <time className="big" dateTime={now.toISOString()}>
          {now.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })}
        </time>
        <span className="muted">{sameZone ? "Kathmandu, Nepal" : "Your time"}</span>
        {!sameZone && (
          <span className="home" title={awake ? "Sujen's local time" : "Sujen's local time: replies may wait until morning"}>
            <i className={awake ? "on" : ""} aria-hidden />
            Kathmandu {home}{awake ? "" : " · asleep"}
          </span>
        )}
      </div>
    </section>
  );
}

const sameDay = (a: Date, b: Date) =>
  a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();

export function CalendarWidget() {
  const now = useNow(60_000);
  const [offset, setOffset] = useState(0);
  const view = new Date(now.getFullYear(), now.getMonth() + offset, 1);
  const lead = (view.getDay() + 6) % 7; // Monday-first
  const daysInMonth = new Date(view.getFullYear(), view.getMonth() + 1, 0).getDate();
  const cells: (Date | null)[] = [
    ...Array<null>(lead).fill(null),
    ...Array.from({ length: daysInMonth }, (_, i) => new Date(view.getFullYear(), view.getMonth(), i + 1)),
  ];
  while (cells.length % 7) cells.push(null);
  const title = view.toLocaleDateString([], { month: "long", year: "numeric" });

  return (
    <section className="widget cal-widget" aria-label="Calendar">
      <header>
        <div>
          <span className="weekday">{now.toLocaleDateString([], { weekday: "long" })}</span>
          <strong>{title}</strong>
        </div>
        <div className="cal-nav">
          <button onClick={() => setOffset(offset - 1)} aria-label="Previous month">‹</button>
          {offset !== 0 && <button className="today-btn" onClick={() => setOffset(0)}>Today</button>}
          <button onClick={() => setOffset(offset + 1)} aria-label="Next month">›</button>
        </div>
      </header>
      <table>
        <thead><tr>{DAYS.map((d) => <th key={d} scope="col">{d}</th>)}</tr></thead>
        <tbody>
          {Array.from({ length: cells.length / 7 }, (_, r) => (
            <tr key={r}>
              {cells.slice(r * 7, r * 7 + 7).map((d, c) => (
                <td key={c} className={d && sameDay(d, now) ? "today" : c > 4 ? "weekend" : ""} aria-current={d && sameDay(d, now) ? "date" : undefined}>
                  {d?.getDate()}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  );
}
