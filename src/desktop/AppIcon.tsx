/** Chunky, outlined, flat-colour illustrations for desktop icons and window titles. */
import type { ReactNode } from "react";

const INK = "var(--ink)";
const s = { stroke: INK, strokeWidth: 2.2, strokeLinejoin: "round" as const, strokeLinecap: "round" as const };

const ART: Record<string, ReactNode> = {
  sadak: (
    <>
      <rect x="4" y="4" width="40" height="40" rx="8" fill="#6B2FA0" {...s} />
      <path d="M5 30 16 17l6 7 5-9 16 15Z" fill="#FF8A4C" {...s} />
      <path d="M12 43c2-7 6-12 12-13 6 1 10 6 12 13Z" fill="#3A3450" {...s} />
      <circle cx="24" cy="20" r="8" fill="#E02435" {...s} />
      <path d="M17 21h14" stroke="#fff" strokeWidth="3" />
      <path d="M14 33h20M24 30v11" fill="none" {...s} />
    </>
  ),
  about: (
    <>
      <rect x="7" y="9" width="34" height="32" rx="4" fill="#F7B32B" {...s} />
      <rect x="18" y="5" width="12" height="7" rx="2" fill="#fff" {...s} />
      <circle cx="18" cy="23" r="5" fill="#F25C05" {...s} />
      <path d="M11 35c1.5-4 4-5.5 7-5.5s5.5 1.5 7 5.5" fill="#F25C05" {...s} />
      <path d="M28 21h8M28 26h8M28 31h5" {...s} />
    </>
  ),
  experience: (
    <>
      <path d="M17 14v-4a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v4" fill="none" {...s} />
      <rect x="5" y="14" width="38" height="27" rx="4" fill="#2F5BFF" {...s} />
      <path d="M5 24c12 5 26 5 38 0" fill="none" {...s} />
      <rect x="20" y="22" width="8" height="7" rx="1.5" fill="#F7B32B" {...s} />
    </>
  ),
  projects: (
    <>
      <path d="M5 13a3 3 0 0 1 3-3h10l4 4h18a3 3 0 0 1 3 3v21a3 3 0 0 1-3 3H8a3 3 0 0 1-3-3Z" fill="#E8A33D" {...s} />
      <path d="M5 20h38v18a3 3 0 0 1-3 3H8a3 3 0 0 1-3-3Z" fill="#F7B32B" {...s} />
      <path d="M19 27l-4 4 4 4M29 27l4 4-4 4" fill="none" {...s} />
    </>
  ),
  guides: (
    <>
      <path d="M24 12c-5-4-12-4-18-3v29c6-1 13-1 18 3 5-4 12-4 18-3V9c-6-1-13-1-18 3Z" fill="#3BB273" {...s} />
      <path d="M24 12v29" {...s} />
      <path d="M10 17c3-.6 7-.4 10 1M10 23c3-.6 7-.4 10 1M28 18c3-1.4 7-1.6 10-1" fill="none" stroke="#fff" strokeWidth="2" strokeLinecap="round" />
      <path d="M31 6v13l3.5-2.5L38 19V6Z" fill="#F25C05" {...s} />
    </>
  ),
  skills: (
    <>
      <rect x="5" y="17" width="38" height="24" rx="4" fill="#E5484D" {...s} />
      <path d="M17 17v-5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v5" fill="none" {...s} />
      <path d="M5 27h38" {...s} />
      <rect x="20" y="24" width="8" height="6" rx="1.5" fill="#fff" {...s} />
    </>
  ),
  resume: (
    <>
      <path d="M11 5h19l9 9v27a2 2 0 0 1-2 2H11a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2Z" fill="#fff" {...s} />
      <path d="M30 5v9h9" fill="#ddd" {...s} />
      <rect x="5" y="24" width="26" height="11" rx="2" fill="#E5484D" {...s} />
      <text x="18" y="32.6" textAnchor="middle" fontSize="8.5" fontWeight="800" fill="#fff" fontFamily="system-ui, sans-serif">PDF</text>
      <path d="M15 12h9M15 17h15M15 40h18" {...s} />
    </>
  ),
  contact: (
    <>
      <rect x="5" y="11" width="38" height="28" rx="4" fill="#F59BC2" {...s} />
      <path d="M6 13l18 14 18-14" fill="none" {...s} />
      <circle cx="38" cy="11" r="6" fill="#F25C05" {...s} />
    </>
  ),
  vscode: (
    <>
      <rect x="5" y="5" width="38" height="38" rx="9" fill="#2F5BFF" {...s} />
      <rect x="5" y="5" width="38" height="9" rx="4" fill="#1B3BC4" {...s} />
      <circle cx="11" cy="9.5" r="1.4" fill="#F25C05" />
      <circle cx="15.5" cy="9.5" r="1.4" fill="#F7B32B" />
      <circle cx="20" cy="9.5" r="1.4" fill="#3BB273" />
      <path d="M18 22l-6 6 6 6M30 22l6 6-6 6M26 20l-4 16" fill="none" stroke="#fff" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
    </>
  ),
  github: (
    <>
      <rect x="5" y="5" width="38" height="38" rx="9" fill="#2B2D33" {...s} />
      <circle cx="17" cy="15" r="3.5" fill="#3BB273" stroke="#fff" strokeWidth="2" />
      <circle cx="17" cy="34" r="3.5" fill="#F7B32B" stroke="#fff" strokeWidth="2" />
      <circle cx="31" cy="20" r="3.5" fill="#F25C05" stroke="#fff" strokeWidth="2" />
      <path d="M17 18.5v12M31 23.5c0 5-14 3-14 7" fill="none" stroke="#fff" strokeWidth="2" strokeLinecap="round" />
    </>
  ),
  linkedin: (
    <>
      <rect x="5" y="5" width="38" height="38" rx="9" fill="#3E8EDE" {...s} />
      <circle cx="17" cy="19" r="4.5" fill="#fff" {...s} />
      <circle cx="31" cy="19" r="4.5" fill="#F7B32B" {...s} />
      <path d="M9 36c1-5 4-7 8-7s7 2 8 7M23 36c1-5 4-7 8-7s7 2 8 7" fill="#fff" {...s} />
    </>
  ),
  trash: (
    <>
      <path d="M10 14h28l-3 26a3 3 0 0 1-3 3H16a3 3 0 0 1-3-3Z" fill="#B8BBB0" {...s} />
      <rect x="7" y="9" width="34" height="6" rx="2" fill="#D6D8CF" {...s} />
      <path d="M20 9V6h8v3M19 21l1 16M29 21l-1 16M24 21v16" fill="none" {...s} />
    </>
  ),
  readme: (
    <>
      <path d="M11 5h19l9 9v27a2 2 0 0 1-2 2H11a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2Z" fill="#fff" {...s} />
      <path d="M30 5v9h9" fill="#ddd" {...s} />
      <path d="M15 20h18M15 25h18M15 30h12" {...s} />
      <circle cx="33" cy="35" r="6" fill="#3BB273" {...s} />
      <path d="M33 32.5v.01M33 35.5v2.5" stroke="#fff" strokeWidth="2.2" strokeLinecap="round" />
    </>
  ),
};

export type AppIconName = keyof typeof ART;

export function AppIcon({ name, size = 48 }: { name: AppIconName; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 48 48" aria-hidden focusable="false" className="app-icon">
      {ART[name]}
    </svg>
  );
}
