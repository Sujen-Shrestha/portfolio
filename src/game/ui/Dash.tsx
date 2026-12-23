import type { HudData } from "./readHud";
import { MiniMap } from "./MiniMap";
import { useText } from "./lang";

const polar = (cx: number, cy: number, r: number, deg: number) => { const a = ((deg - 90) * Math.PI) / 180; return [cx + Math.cos(a) * r, cy + Math.sin(a) * r]; };
const arc = (cx: number, cy: number, r: number, from: number, to: number) => { const [x1, y1] = polar(cx, cy, r, from), [x2, y2] = polar(cx, cy, r, to); return `M${x1} ${y1}A${r} ${r} 0 ${to - from > 180 ? 1 : 0} 1 ${x2} ${y2}`; };
const SWEEP = 125;

/** One round clock with ticks, numbers, a red zone and a needle. */
function Dial({ cx, cy, r, max, step, value, red, label, children }: { cx: number; cy: number; r: number; max: number; step: number; value: number; red: number; label: string; children?: React.ReactNode }) {
  const { n: num } = useText();
  const angle = (v: number) => -SWEEP + (Math.max(0, Math.min(v, max)) / max) * SWEEP * 2;
  const n = Math.round(max / step);
  return (
    <g>
      <circle cx={cx} cy={cy} r={r + 9} fill="url(#sr-chrome)" stroke="#120a1f" strokeWidth="3" />
      <circle cx={cx} cy={cy} r={r + 1} fill="#120a1f" />
      <circle cx={cx} cy={cy} r={r - 2} fill="url(#sr-face)" />
      <path d={arc(cx, cy, r - 7, angle(red), SWEEP)} stroke="#ff3b3b" strokeWidth="5" fill="none" />
      {Array.from({ length: n * 2 + 1 }, (_, i) => { const a = angle((i * step) / 2), [x1, y1] = polar(cx, cy, r - 5, a), [x2, y2] = polar(cx, cy, r - (i % 2 ? 11 : 17), a); return <path key={i} d={`M${x1} ${y1}L${x2} ${y2}`} stroke="#fff4e2" strokeWidth={i % 2 ? 1.6 : 3} />; })}
      {Array.from({ length: n + 1 }, (_, i) => { const [x, y] = polar(cx, cy, r - 28, angle(i * step)); return <text key={i} x={x} y={y + 5} textAnchor="middle" fontSize="13.5" fill="#fff4e2">{num(i * step)}</text>; })}
      <text x={cx} y={cy - r * 0.27} textAnchor="middle" fontSize="10" fill="#c9b6e8">{label}</text>
      {children}
      <g className="needle" style={{ transform: `rotate(${angle(value)}deg)`, transformOrigin: `${cx}px ${cy}px` }}>
        <path d={`M${cx - 3.5} ${cy + 14}L${cx - 1} ${cy - r + 16}h2L${cx + 3.5} ${cy + 14}Z`} fill="#ff4a2e" stroke="#120a1f" strokeWidth=".8" />
      </g>
      <circle cx={cx} cy={cy} r="8.5" fill="url(#sr-chrome)" stroke="#120a1f" strokeWidth="2" />
      <path d={arc(cx, cy, r - 14, -62, 18)} stroke="#fff" strokeOpacity=".13" strokeWidth="16" strokeLinecap="round" fill="none" />
    </g>
  );
}

/** Segmented LCD bar, like a fuel gauge. */
function Gauge({ x, y, label, value, color }: { x: number; y: number; label: string; value: number; color: string }) {
  const on = Math.ceil(value / 10);
  return (
    <g role="meter" aria-label={label} aria-valuenow={Math.round(value)} aria-valuemin={0} aria-valuemax={100}>
      <text x={x} y={y} fontSize="13" fill="#1f2a1c">{label}</text>
      {Array.from({ length: 10 }, (_, i) => <rect key={i} className={i < on ? "on" : ""} x={x + i * 14.6} y={y + 5} width="12" height="12" rx="1.5" fill={i < on ? (value <= 30 ? "#c4161c" : color) : "#1f2a1c"} opacity={i < on ? 1 : 0.13} />)}
    </g>
  );
}

const Lamp = ({ x, y, on, color, children }: { x: number; y: number; on: boolean; color: string; children: React.ReactNode }) => (
  <g className={on ? "sr-lamp on" : "sr-lamp"}><circle cx={x} cy={y} r="11" fill={on ? color : "#2a2038"} stroke="#120a1f" strokeWidth="2" /><g fill={on ? "#120a1f" : "#5c4f74"}>{children}</g></g>
);

/** Handlebar grip with rubber ribs, lever, switchgear and brake reservoir. */
function Grip({ side, lit }: { side: 1 | -1; lit: boolean }) {
  return (
    <g transform={side < 0 ? undefined : "translate(1200 0) scale(-1 1)"}>
      <path d="M430 96C340 92 300 70 236 66" stroke="#120a1f" strokeWidth="30" fill="none" /><path d="M430 96C340 92 300 70 236 66" stroke="url(#sr-chrome)" strokeWidth="23" fill="none" />
      <path d="M420 150C360 150 300 118 262 84" stroke="#120a1f" strokeWidth="7" fill="none" />
      <path d="M232 40C150 14 70 22 34 46" stroke="#120a1f" strokeWidth="15" strokeLinecap="round" fill="none" /><path d="M232 40C150 14 70 22 34 46" stroke="#c9cfe0" strokeWidth="9" strokeLinecap="round" fill="none" />
      <g transform="rotate(4 120 66)">
        <rect x="26" y="46" width="176" height="42" rx="15" fill="#2b2340" stroke="#120a1f" strokeWidth="4" />
        {Array.from({ length: 13 }, (_, i) => <rect key={i} x={44 + i * 11} y="49" width="5" height="36" rx="2" fill="#47395f" />)}
        <rect x="16" y="43" width="15" height="48" rx="6" fill="url(#sr-chrome)" stroke="#120a1f" strokeWidth="3" />
      </g>
      <rect x="206" y="36" width="52" height="54" rx="9" fill="#352a4d" stroke="#120a1f" strokeWidth="4" />
      <circle cx="222" cy="54" r="6" fill={side > 0 ? "#ff3b3b" : "#ffc21f"} /><rect x="233" y="48" width="17" height="11" rx="3" fill="#8d95ac" /><rect x="216" y="68" width="32" height="10" rx="4" fill="#120a1f" />
      <g className={lit ? "sr-blink on" : "sr-blink"} data-side={side < 0 ? "left" : "right"}>{lit && <ellipse cx="291" cy="40" rx="58" ry="44" fill="url(#sr-amber)" />}<path d="M291 62v14" stroke="#120a1f" strokeWidth="9" /><rect x="262" y="22" width="58" height="40" rx="15" fill="#2b2340" stroke="#120a1f" strokeWidth="4" /><rect x="268" y="28" width="46" height="28" rx="11" fill={lit ? "#ffc447" : "#8a4a12"} /><path d="M276 34h30M276 42h30M276 50h30" stroke={lit ? "#fff6d0" : "#b8691f"} strokeWidth="3" strokeLinecap="round" /></g>
    </g>
  );
}

/** The arm a mirror stands on. */
const Stalk = ({ x }: { x: number }) => { const d = `M${x < 600 ? 240 : 960} 50L${x} -34`; return <><path d={d} stroke="#120a1f" strokeWidth="13" /><path d={d} stroke="#8d95ac" strokeWidth="7" /></>; };
/** The glass is laid over the drawing, not put inside it: Safari does not scale HTML held in an SVG. Placed in the drawing's own units. */
const Mirror = ({ x, d }: { x: number; d: HudData }) => (
  <span className={d.police !== null ? "sr-mirror hunted" : "sr-mirror"} style={{ left: `${(x - 74) / 12}%`, top: `${(-118 / 260) * 100}%` }}><canvas className="sr-glass" data-side={x < 600 ? "left" : "right"} width="272" height="160" /></span>
);

export function Dash({ d }: { d: HudData }) {
  const { t, n } = useText();
  const gears = 5, g = Math.min(gears - 0.01, (d.kmh / 140) * gears), rpm = d.onFoot ? 0 : 1.2 + (d.kmh ? (g % 1) * 6 + Math.floor(g) * 0.4 : 0);
  return (
    <div className={`sr-dash ${d.off ? "off" : ""}`}>
      <div className="sr-bars">
      <svg viewBox="0 0 1200 260">
        <defs>
          <linearGradient id="sr-chrome" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#fff" /><stop offset=".45" stopColor="#aab2c8" /><stop offset=".55" stopColor="#5e6580" /><stop offset="1" stopColor="#d5dbea" /></linearGradient>
          <radialGradient id="sr-face"><stop offset="0" stopColor="#3a2a5c" /><stop offset="1" stopColor="#150c25" /></radialGradient>
          <radialGradient id="sr-amber"><stop offset="0" stopColor="#ffb52e" stopOpacity=".95" /><stop offset="1" stopColor="#ff8a1f" stopOpacity="0" /></radialGradient>
          <linearGradient id="sr-shell" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#4a3f63" /><stop offset=".12" stopColor="#2c2342" /><stop offset="1" stopColor="#181026" /></linearGradient>
          <linearGradient id="sr-tank" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#ff5a4a" /><stop offset="1" stopColor="#a01424" /></linearGradient>
        </defs>
        <Stalk x={150} /><Stalk x={1050} />
        <Grip side={-1} lit={d.signal === -1} /><Grip side={1} lit={d.signal === 1} />
        {/* Tank rising behind the cluster */}
        <path d="M330 290C350 226 420 206 600 206S850 226 870 290Z" fill="url(#sr-tank)" stroke="#120a1f" strokeWidth="5" /><path d="M392 252C450 228 520 222 600 222S750 228 808 252" stroke="#ffc21f" strokeWidth="6" fill="none" />
        {/* Cluster housing */}
        <path d="M352 64Q356 20 402 16H798Q844 20 848 64L838 196Q834 226 800 228H400Q366 226 362 196Z" fill="url(#sr-shell)" stroke="#120a1f" strokeWidth="5" />
        {[[374, 40], [826, 40], [382, 208], [818, 208]].map(([x, y]) => <g key={`${x}${y}`}><circle cx={x} cy={y} r="6" fill="#8d95ac" stroke="#120a1f" strokeWidth="1.5" /><path d={`M${x - 3.5} ${y}h7`} stroke="#120a1f" strokeWidth="1.8" /></g>)}

        <Dial cx={458} cy={122} r={78} max={160} step={20} value={d.kmh} red={130} label={t.kmh}>
          <rect x={426} y={156} width="64" height="24" rx="4" fill="#0c0716" stroke="#5e6580" /><text x={458} y={174} textAnchor="middle" fontSize="19" fill="#ffc21f" data-testid="speed">{n(d.kmh)}</text>
        </Dial>
        <Dial cx={742} cy={122} r={78} max={10} step={2} value={rpm} red={8} label={t.rpm}>
          <rect x={724} y={154} width="36" height="28" rx="4" fill="#0c0716" stroke="#5e6580" /><text x={742} y={175} textAnchor="middle" fontSize="21" fill="#7dff9a">{d.kmh < 3 ? t.neutral : n(Math.floor(g) + 1)}</text>
        </Dial>

        {/* LCD between the clocks */}
        <rect x="546" y="60" width="108" height="0" /><rect x="544" y="58" width="112" height="118" rx="8" fill="#120a1f" /><rect x="549" y="63" width="102" height="108" rx="5" fill="#b9c98a" />
        <g transform="translate(555 78) scale(.62)">
          <Gauge x={0} y={0} label={t.stamina} value={d.stamina} color="#24592c" />
          <Gauge x={0} y={38} label={t.bike} value={d.frame} color="#1c3f78" />
          <text x="0" y="92" fontSize="21" fill="#1f2a1c" data-testid="distance">{n((d.gone / 1000).toFixed(1))} / {n((d.total / 1000).toFixed(1))} {t.km}</text>
          <text x="0" y="123" fontSize="17" fill="#1f2a1c">{d.weapon}</text>
        </g>
        <Lamp x={556} y={40} on={d.signal === -1} color="#4ade6a"><path d="M549 40l7-6v4h6v4h-6v4Z" /></Lamp>
        <Lamp x={585} y={40} on={d.frame <= 40} color="#ff8a1f"><path d="M578 36h4v-3h6v3h4v9h-14Z" /></Lamp>
        <Lamp x={615} y={40} on={d.police !== null} color="#4f94ff"><path d="M609 45v-5a6 6 0 0 1 12 0v5Z" /></Lamp>
        <Lamp x={644} y={40} on={d.signal === 1} color="#4ade6a"><path d="M651 40l-7-6v4h-6v4h6v4Z" /></Lamp>
        {/* Ignition key with a tassel */}
        <circle cx="600" cy="201" r="13" fill="url(#sr-chrome)" stroke="#120a1f" strokeWidth="2.5" /><rect x="597" y="194" width="6" height="26" rx="2" fill="#d9b04a" stroke="#120a1f" strokeWidth="1.5" /><path d="M600 220v10m-5 0h10l3 20h-16Z" fill="#e2333a" stroke="#120a1f" strokeWidth="2" />

        {/* Phone strapped to the bar, running the map */}
        <g transform="rotate(5 940 150)">
          <path d="M880 104h110" stroke="#120a1f" strokeWidth="16" /><rect x="864" y="92" width="150" height="112" rx="13" fill="#17101f" stroke="#8d95ac" strokeWidth="3" />
          <rect x="872" y="100" width="134" height="96" rx="7" fill="#2a3d2c" /><MiniMap d={d} x={872} y={100} width={134} height={96} />
          <path d="M872 88l-8 14M1006 88l8 14M872 208l-8-14M1006 208l8-14" stroke="#ff8a1f" strokeWidth="6" strokeLinecap="round" />
        </g>
      </svg>
      <Mirror x={150} d={d} /><Mirror x={1050} d={d} />
      </div>
    </div>
  );
}
