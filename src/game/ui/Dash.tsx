import { metres } from "../text";
import dashUrl from "../assets/dash.webp";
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
      <path d={arc(cx, cy, r - 7, angle(red), SWEEP)} stroke="#ff3b3b" strokeWidth="5" fill="none" />
      {Array.from({ length: n * 2 + 1 }, (_, i) => { const a = angle((i * step) / 2), [x1, y1] = polar(cx, cy, r - 5, a), [x2, y2] = polar(cx, cy, r - (i % 2 ? 11 : 17), a); return <path key={i} d={`M${x1} ${y1}L${x2} ${y2}`} stroke="#fff4e2" strokeWidth={i % 2 ? 1.6 : 3} />; })}
      {Array.from({ length: n + 1 }, (_, i) => { const [x, y] = polar(cx, cy, r - 28, angle(i * step)); return <text key={i} x={x} y={y + 5} textAnchor="middle" fontSize="13.5" fill="#fff4e2">{num(i * step)}</text>; })}
      <text x={cx} y={cy - r * 0.27} textAnchor="middle" fontSize="10" fill="#c9b6e8">{label}</text>
      {children}
      <g className="needle" opacity=".45" style={{ transform: `translate(3px, 5px) rotate(${angle(value)}deg)`, transformOrigin: `${cx}px ${cy}px` }}><path d={`M${cx - 3.5} ${cy + 14}L${cx - 1} ${cy - r + 16}h2L${cx + 3.5} ${cy + 14}Z`} fill="#000" /></g>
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
  <g className={on ? "sr-lamp on" : "sr-lamp"}>{on && <circle cx={x} cy={y} r="9.6" fill={color} />}<g fill={on ? "#120a1f" : "#75678c"} transform={`translate(${x} ${y}) scale(.84) translate(${-x} ${-y})`}>{children}</g>{on && <ellipse cx={x - 2} cy={y - 5} rx="4.5" ry="2" fill="#fff" opacity=".55" />}</g>
);

/** An indicator's light, over the lens in the painting. */
const Blinker = ({ side, lit }: { side: 1 | -1; lit: boolean }) => (
  <g className={lit ? "sr-blink on" : "sr-blink"} data-side={side < 0 ? "left" : "right"} transform={side < 0 ? undefined : "translate(1200 0) scale(-1 1)"}>
    {lit && <><ellipse cx="291" cy="41" rx="62" ry="48" fill="url(#sr-amber)" /><rect x="267" y="26" width="48" height="30" rx="11" fill="#ffc447" /><path d="M275 34h32M275 41h32M275 48h32" stroke="#fff6d0" strokeWidth="3" strokeLinecap="round" /></>}
  </g>
);

/** The glass is laid over the drawing, not put inside it: Safari does not scale HTML held in an SVG. Placed in the drawing's own units. */
const Mirror = ({ x, d }: { x: number; d: HudData }) => (
  <span className={d.police !== null ? "sr-mirror hunted" : "sr-mirror"} style={{ left: `${(x - 74) / 12}%`, top: `${(-118 / 260) * 100}%` }}><canvas className="sr-glass" data-side={x < 600 ? "left" : "right"} width="272" height="160" /></span>
);

/** The phone in its holder, finding the way: the next place on top, the whole route under it. */
function Phone({ d }: { d: HudData }) {
  const { l } = useText();
  return (
    <g transform="rotate(5 950 160)">
      <clipPath id="sr-screen"><rect x="868" y="119" width="164" height="82" rx="7" /></clipPath>
      <g clipPath="url(#sr-screen)">
        <rect x="868" y="119" width="164" height="82" fill="#22344a" />
        <path d="M868 186L912 119M906 201L962 119M950 201L1004 119M998 201L1032 150M868 150L1032 172M868 172L1032 194M900 119L1032 137" stroke="#2f4762" strokeWidth="2.5" fill="none" /><path d="M868 196Q900 176 934 192T1032 180V201H868Z" fill="#2a5578" /><path d="M986 138l26 4-5 16-25-4Z" fill="#2c5a48" />
        <MiniMap d={d} x={874} y={137} width={152} height={62} />
        <rect x="868" y="119" width="164" height="17" fill="#157a52" />
        {d.next && <><path d="M883 123l5 5.5h-3.2v5h-3.6v-5h-3.2Z" fill="#fff" /><text x="892" y="131.5" fontSize="10.5" fill="#fff">{metres(d.next.gap, l)}<tspan dx="5" fontSize={d.next.name.length > 17 ? 7.2 : 8.5} fill="#d2f5e2">{d.next.name}</tspan></text></>}
        <path d="M868 119h62l-34 82h-28Z" fill="#fff" opacity=".05" />
      </g>
    </g>
  );
}

export function Dash({ d }: { d: HudData }) {
  const { t, n } = useText();
  const gears = 5, g = Math.min(gears - 0.01, (d.kmh / 140) * gears), rpm = d.onFoot ? 0 : 1.2 + (d.kmh ? (g % 1) * 6 + Math.floor(g) * 0.4 : 0);
  return (
    <div className={`sr-dash ${d.off ? "off" : ""}`}>
      <div className="sr-bars">
      {/* Everything that stays still is one painting (tools/sprites/sculpt/dash.ts); what moves or lights up is drawn over it. Outside the drawing, or each twitch of a needle would paint it again. */}
      <img className="sr-painting" src={dashUrl} alt="" />
      <svg viewBox="0 0 1200 260">
        <defs>
          <linearGradient id="sr-chrome" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#fff" /><stop offset=".45" stopColor="#aab2c8" /><stop offset=".55" stopColor="#5e6580" /><stop offset="1" stopColor="#d5dbea" /></linearGradient>
          <radialGradient id="sr-amber"><stop offset="0" stopColor="#ffb52e" stopOpacity=".95" /><stop offset="1" stopColor="#ff8a1f" stopOpacity="0" /></radialGradient>
          <linearGradient id="sr-lcd" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#93a56a" /><stop offset=".14" stopColor="#b7c78a" /><stop offset="1" stopColor="#c6d49a" /></linearGradient>
        </defs>
        <Blinker side={-1} lit={d.signal === -1} /><Blinker side={1} lit={d.signal === 1} />
        <Dial cx={458} cy={122} r={78} max={160} step={20} value={d.kmh} red={130} label={t.kmh}>
          <rect x={426} y={156} width="64" height="24" rx="4" fill="#0c0716" stroke="#5e6580" /><text x={458} y={174} textAnchor="middle" fontSize="19" fill="#ffc21f" data-testid="speed">{n(d.kmh)}</text>
        </Dial>
        <Dial cx={742} cy={122} r={78} max={10} step={2} value={rpm} red={8} label={t.rpm}>
          <rect x={724} y={154} width="36" height="28" rx="4" fill="#0c0716" stroke="#5e6580" /><text x={742} y={175} textAnchor="middle" fontSize="21" fill="#7dff9a">{d.kmh < 3 ? t.neutral : n(Math.floor(g) + 1)}</text>
        </Dial>

        {/* LCD between the clocks */}
        <rect x="550" y="64" width="100" height="106" rx="4" fill="url(#sr-lcd)" />
        <g transform="translate(555 78) scale(.62)">
          <Gauge x={0} y={0} label={t.stamina} value={d.stamina} color="#24592c" />
          <Gauge x={0} y={38} label={t.bike} value={d.frame} color="#1c3f78" />
          <text x="0" y="92" fontSize="21" fill="#1f2a1c" data-testid="distance">{d.trip ? d.trip.total : <>{n((d.gone / 1000).toFixed(1))} / {n((d.total / 1000).toFixed(1))} {t.km}</>}</text>
          <text x="0" y="123" fontSize="17" fill="#1f2a1c">{d.weapon}</text>
        </g>
        <Lamp x={556} y={40} on={d.signal === -1} color="#4ade6a"><path d="M549 40l7-6v4h6v4h-6v4Z" /></Lamp>
        <Lamp x={585} y={40} on={d.frame <= 40} color="#ff8a1f"><path d="M578 36h4v-3h6v3h4v9h-14Z" /></Lamp>
        <Lamp x={615} y={40} on={d.police !== null} color="#4f94ff"><path d="M609 45v-5a6 6 0 0 1 12 0v5Z" /></Lamp>
        <Lamp x={644} y={40} on={d.signal === 1} color="#4ade6a"><path d="M651 40l-7-6v4h-6v4h6v4Z" /></Lamp>
        <Phone d={d} />
      </svg>
      <Mirror x={150} d={d} /><Mirror x={1050} d={d} />
      </div>
    </div>
  );
}
