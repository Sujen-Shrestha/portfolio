import { useEffect, useState, type FormEvent, type ReactNode } from "react";
import joinUrl from "../assets/online-join.webp";
import lostUrl from "../assets/online-lost.webp";
import roomUrl from "../assets/online-room.webp";
import signalUrl from "../assets/online-signal.webp";
import startUrl from "../assets/online-start.webp";
import waitUrl from "../assets/online-wait.webp";
import wonUrl from "../assets/online-won.webp";
import { LEVELS, RULES } from "../data/difficulty";
import { MAPS, mapById } from "../data/maps";
import { RIVALS } from "../data/rivals";
import { createClient, type Client, type Socket, type View } from "../online/client";
import { cleanName, CODE_LENGTH, LOOKS, NAME, type Placing, type RoomInfo } from "../online/messages";
import { COUNTDOWN, TICKS } from "../sim/types";
import { nameIn } from "../text";
import { useText } from "./lang";
import { clock } from "./Menu";
import { Portrait } from "./Results";

/** Everything for riding together. It is a download of its own: solo play never asks for it. */
export { createPlay, type Play } from "../online/play";
export const START_ART = startUrl;

const ME = "sadak-raja:me";
type Me = { name: string; look: string };
/** Storage may be blocked, or hold anything at all. */
export function readMe(): Me {
  try { const v = JSON.parse(localStorage.getItem(ME) ?? "{}"); return { name: typeof v?.name === "string" ? cleanName(v.name) : "", look: LOOKS.includes(v?.look) ? v.look : "player" }; } catch { return { name: "", look: "player" }; }
}
const writeMe = (me: Me) => { try { localStorage.setItem(ME, JSON.stringify(me)); } catch { /* asked again next time */ } };
const shelf = { get: (k: string) => { try { return sessionStorage.getItem(k); } catch { return null; } }, set: (k: string, v: string) => { try { sessionStorage.setItem(k, v); } catch { /* a reload then starts afresh */ } } };
export const connect = (on: Pick<Parameters<typeof createClient>[0], "onView" | "onRace">) =>
  createClient({ ...on, memory: shelf, dial: () => new WebSocket(`${location.protocol === "https:" ? "wss" : "ws"}://${location.host}/play`) as unknown as Socket });

const linkTo = (code: string) => `${location.origin}/sadak-raja/?room=${code}`;

function Scene({ art, className, children }: { art: string; className: string; children: ReactNode }) {
  return <div className={`sr-scene sr-online ${className}`}><img className="sr-art" src={art} alt="" /><div className="sr-sheet clear low"><div className="sr-card">{children}</div></div></div>;
}

/** `code` is the room a link led to. */
export function Room({ view, client, code, onBack }: { view: View; client: Client; code: string | null; onBack: () => void }) {
  const { l, t } = useText(), o = t.online;
  const [again, setAgain] = useState(false); // a new room is wanted after a closed one
  if (view.table) return <Ending table={view.table} look={view.room?.members.find((m) => m.id === view.room!.you)?.look} onRoom={() => client.seen()} onLeave={onBack} />;
  if (view.where === "room" && view.room) return <Inside room={view.room} view={view} client={client} onLeave={onBack} />;
  if (view.where === "lost") return <Scene art={signalUrl} className="aside-left"><h2>{o.lost}</h2><p>{o.lostWhy}</p><div className="sr-actions"><button className="sr-btn hot" onClick={() => client.retry()}>{t.retry}</button><button className="sr-btn" onClick={onBack}>{t.back}</button></div></Scene>;
  if (view.where === "no" && !again) {
    const [title, why] = o.no[view.why!];
    return (
      <Scene art={signalUrl} className="aside-left">
        <h2>{title}</h2><p>{why}</p>
        <div className="sr-actions">
          {view.why === "version" ? <button className="sr-btn hot" onClick={() => location.reload()}>{o.reload}</button> : view.why === "busy" ? <button className="sr-btn hot" onClick={() => client.retry()}>{t.retry}</button> : <button className="sr-btn hot" onClick={() => setAgain(true)}>{o.make}</button>}
          <button className="sr-btn" onClick={onBack}>{t.back}</button>
        </div>
      </Scene>
    );
  }
  return <Door key={l} code={again ? null : code} busy={view.where === "joining"} onOpen={(c, me) => { setAgain(false); client.open(c, me.name, me.look); }} onBack={onBack} />;
}

/** Who you are, and which room. */
function Door({ code, busy, onOpen, onBack }: { code: string | null; busy: boolean; onOpen: (code: string | null, me: Me) => void; onBack: () => void }) {
  const { t } = useText(), o = t.online, [me] = useState(readMe), [name, setName] = useState(me.name), [typed, setTyped] = useState(code ?? "");
  const good = cleanName(name), full = typed.length === CODE_LENGTH;
  const go = (c: string | null) => { if (!good) return; const next = { ...me, name: good }; writeMe(next); onOpen(c, next); };
  const submit = (e: FormEvent) => { e.preventDefault(); if (!typed || full) go(full ? typed : null); };
  if (busy) return <Scene art={joinUrl} className="aside-right"><h2>{o.title}</h2><p role="status">{o.connecting}</p><div className="sr-actions"><button className="sr-btn" onClick={onBack}>{t.back}</button></div></Scene>;
  return (
    <Scene art={joinUrl} className="aside-right">
      <h2>{code ? `${o.room} ${code}` : o.title}</h2>
      <form onSubmit={submit}>
        <label><span>{o.name}</span><input className="sr-input" data-first={!me.name || undefined} value={name} onChange={(e) => setName(e.target.value)} maxLength={NAME * 4} autoComplete="nickname" enterKeyHint="go" spellCheck={false} /></label>
        {code ? <div className="sr-actions"><button type="submit" className="sr-btn hot" disabled={!good}>{o.join}</button><button type="button" className="sr-btn" onClick={onBack}>{t.back}</button></div> : <>
          <div className="sr-actions"><button type="button" className={full ? "sr-btn" : "sr-btn hot"} disabled={!good} onClick={() => go(null)}>{o.make}</button></div>
          <label><span>{o.or} {o.code}</span><span className="sr-pair"><input className="sr-input code" lang="en" value={typed} onChange={(e) => setTyped(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, CODE_LENGTH))} autoComplete="off" autoCapitalize="characters" spellCheck={false} enterKeyHint="go" /><button type="submit" className={full ? "sr-btn hot" : "sr-btn"} disabled={!good || !full}>{o.join}</button></span></label>
          <div className="sr-actions"><button type="button" className="sr-btn" onClick={onBack}>{t.back}</button></div>
        </>}
      </form>
    </Scene>
  );
}

const Star = ({ label }: { label: string }) => <svg className="sr-star" viewBox="0 0 20 20" role="img" aria-label={label}><path d="M10 1l2.8 5.9 6.4.8-4.7 4.4 1.2 6.4L10 15.4l-5.7 3.1 1.2-6.4L.8 7.7l6.4-.8z" /></svg>;

function Inside({ room, view, client, onLeave }: { room: RoomInfo; view: View; client: Client; onLeave: () => void }) {
  const { l, t } = useText(), o = t.online, [copied, setCopied] = useState(false), host = room.host === room.you, link = linkTo(room.code), me = room.members.find((m) => m.id === room.you);
  useEffect(() => { if (me) writeMe({ name: me.name, look: me.look }); }, [me?.look, me?.name]);
  useEffect(() => { if (!copied) return; const c = setTimeout(() => setCopied(false), 1800); return () => clearTimeout(c); }, [copied]);
  const copy = () => { const ok = () => setCopied(true), old = () => { const a = Object.assign(document.createElement("textarea"), { value: link }); document.body.append(a); a.select(); try { if (document.execCommand("copy")) ok(); } finally { a.remove(); } }; if (navigator.clipboard) navigator.clipboard.writeText(link).then(ok, old); else old(); };
  const named = (look: string) => nameIn(l, RIVALS.find((r) => r.look === look) ?? { name: "Sadak Raja", nepali: "सडक राजा" });
  const at = MAPS.findIndex((m) => m.id === room.road), turn = (by: number) => client.send({ t: "set", road: MAPS[(at + by + MAPS.length) % MAPS.length].id });
  return (
    <Scene art={room.racing ? waitUrl : roomUrl} className={room.racing ? "sr-room waits" : "sr-room"}>
      <section className="sr-invite">
        <h2><small>{o.room}</small><span lang="en" data-testid="code">{room.code}</span></h2>
        <div className="sr-actions">
          <button className={room.members.length < 2 && !room.racing ? "sr-btn hot-ish" : "sr-btn"} onClick={copy}>{copied ? o.copied : o.copy}</button>
          {"share" in navigator && <button className="sr-btn" onClick={() => void navigator.share({ title: "Sadak Raja", url: link }).catch(() => {})}>{o.share}</button>}
          <button className="sr-btn" onClick={onLeave}>{o.leave}</button>
        </div>
        <p role="status">{view.away ? o.away : view.taken ? o.taken : o.invite}</p>
      </section>
      <section className="sr-riders" role="group" aria-label={o.rider}>
        {LOOKS.map((look) => {
          const m = room.members.find((q) => q.look === look), mine = m === me && !!m;
          return (
            <button key={look} className={`sr-rider${m ? " in" : ""}${m && !m.here ? " gone" : ""}`} aria-pressed={mine} disabled={!!m && !mine} onClick={() => !m && client.send({ t: "set", look })}>
              <Portrait look={look} /><b>{m && m.id === room.host && <Star label={o.host} />}{m ? m.name : named(look)}</b><small>{m ? named(look) : o.free}</small>
            </button>
          );
        })}
      </section>
      <section className="sr-setup">
        {room.racing ? <><h3>{o.racing}</h3><p>{o.nextOne}</p></> : <>
          <div className="sr-road" role="group" aria-label={o.road}>{host && <button className="sr-switch" aria-label={o.before} onClick={() => turn(-1)}>◀</button>}<b>{nameIn(l, mapById(room.road))}</b>{host && <button className="sr-switch" aria-label={o.after} onClick={() => turn(1)}>▶</button>}</div>
          {host ? <span className="sr-switches" role="group" aria-label={t.difficulty}>{LEVELS.map((v) => <button key={v} className="sr-switch" aria-pressed={room.level === v} onClick={() => client.send({ t: "set", level: v })}>{RULES[v].name[l]}</button>)}</span> : <p>{t.difficulty}: {RULES[room.level].name[l]}</p>}
          {host ? <button className="sr-switch" role="switch" aria-checked={room.rivals} aria-pressed={room.rivals} onClick={() => client.send({ t: "set", rivals: !room.rivals })}>{o.rivals}: {room.rivals ? o.on : o.off}</button> : <p>{o.rivals}: {room.rivals ? o.on : o.off}</p>}
          {host ? <button className="sr-btn hot big" data-first onClick={() => client.send({ t: "start" })}>{o.start}</button> : <p className="sr-sign">{o.waitHost}</p>}
        </>}
      </section>
    </Scene>
  );
}

/** Who came home when. */
function Ending({ table, look, onRoom, onLeave }: { table: Placing[]; look?: string; onRoom: () => void; onLeave: () => void }) {
  const { l, t, n } = useText(), place = table.findIndex((p) => p.name !== null && p.look === look) + 1;
  return (
    <div className="sr-scene sr-ending sr-together">
      <img className="sr-art" src={place === 1 ? wonUrl : lostUrl} alt="" />
      <div className="sr-sheet clear low strip"><div className="sr-card">
        <h2>{place === 1 ? t.won : t.places[Math.max(0, place - 2)]}</h2>
        <ol className="sr-top">{table.map((p, i) => <li key={p.look} className={i + 1 === place ? "me" : ""}><b>{n(i + 1)}</b><Portrait look={p.look} /><span>{p.name ?? nameIn(l, RIVALS.find((r) => r.look === p.look)!)}<time>{p.time === null ? t.dnf : n(clock((p.time - COUNTDOWN) / TICKS))}</time></span></li>)}</ol>
        <div className="sr-actions"><button className="sr-btn hot" onClick={onRoom}>{t.online.toRoom}</button><button className="sr-btn" onClick={onLeave}>{t.online.leave}</button></div>
      </div></div>
    </div>
  );
}
