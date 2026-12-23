import type { ReactNode } from "react";
import type { Language } from "../text";

const Svg = ({ name, box, children }: { name: string; box: string; children: ReactNode }) => <svg className="sr-icon" data-icon={name} viewBox={box} aria-hidden focusable="false">{children}</svg>;
const TEETH = Array.from({ length: 8 }, (_, i) => <rect key={i} x="10" y="1" width="4" height="5" rx="1" transform={`rotate(${i * 45} 12 12)`} />);
const rays = (n: number, cx: number, cy: number, out: number, into: number) => Array.from({ length: n * 2 }, (_, i) => { const a = (i * Math.PI) / n, r = i % 2 ? into : out; return `${(cx + r * Math.sin(a)).toFixed(1)},${(cy - r * Math.cos(a)).toFixed(1)}`; }).join(" ");

export const PlayIcon = () => <Svg name="play" box="0 0 24 24"><path d="M6 3.8v16.4a1.3 1.3 0 0 0 2 1.1l12.6-8.2a1.3 1.3 0 0 0 0-2.2L8 2.7a1.3 1.3 0 0 0-2 1.1z" fill="currentColor" /></Svg>;
export const SettingsIcon = () => <Svg name="settings" box="0 0 24 24"><g fill="currentColor">{TEETH}</g><circle cx="12" cy="12" r="5.6" fill="none" stroke="currentColor" strokeWidth="4" /></Svg>;

export const CupIcon = () => <Svg name="cup" box="0 0 24 24"><path d="M6 3h12v2h4v3c0 3-2 5-5 5a5 5 0 0 1-3.5 2.8V18H17v3H7v-3h3.5v-2.2A5 5 0 0 1 7 13c-3 0-5-2-5-5V5h4zm0 4H4v1c0 1.5.8 2.5 2.2 2.9zm12 0v3.9C19.2 10.5 20 9.5 20 8V7z" fill="currentColor" /></Svg>;

/** Drawn, because flag emoji are missing on Windows. */
export function Flag({ of }: { of: Language }) {
  if (of === "ne") return (
    <Svg name="flag-ne" box="0 0 100 122">
      <path d="M5 8v109h83L40 63h48z" fill="#dc143c" stroke="#fff" strokeWidth="10" strokeLinejoin="round" />
      <path d="M5 8v109h83L40 63h48z" fill="#dc143c" stroke="#003893" strokeWidth="6" strokeLinejoin="round" />
      <path d="M13 40a14 14 0 0 0 28 0a15 12 0 0 1-28 0z" fill="#fff" /><polygon points={rays(8, 27, 43, 8, 5)} fill="#fff" />
      <polygon points={rays(12, 27, 90, 15, 9)} fill="#fff" />
    </Svg>
  );
  return (
    <Svg name="flag-en" box="0 0 60 36">
      <path d="M0 0h60v36H0z" fill="#012169" />
      <path d="M0 0l60 36M60 0L0 36" stroke="#fff" strokeWidth="7" /><path d="M0 0l60 36M60 0L0 36" stroke="#c8102e" strokeWidth="2.6" />
      <path d="M30 0v36M0 18h60" stroke="#fff" strokeWidth="11" /><path d="M30 0v36M0 18h60" stroke="#c8102e" strokeWidth="6.5" />
    </Svg>
  );
}
