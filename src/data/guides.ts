/**
 * Long-form guides. Each one is a standalone HTML page under public/guides/<slug>/.
 * To publish a new guide: drop its folder in public/guides and add an entry here.
 */
export type Guide = {
  slug: string;
  title: string;
  description: string;
  /** ISO date first published. */
  date: string;
  minutes: number;
  tags: string[];
};

export const guides: Guide[] = [
  {
    slug: "laptop-vps",
    title: "Your old laptop is a VPS",
    description: "Host a website from an old laptop with Cloudflare Tunnel: step-by-step setup plus how it works under the hood.",
    date: "2026-11-30",
    minutes: 10,
    tags: ["Self-hosting", "Cloudflare Tunnel", "Linux", "Nginx"],
  },
];

// Point at index.html explicitly: the Vite dev server does not map folder URLs to it.
export const guideUrl = (g: Guide) => `/guides/${g.slug}/index.html`;
