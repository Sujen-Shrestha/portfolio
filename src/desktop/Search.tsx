import { Fragment, useEffect, useMemo, useRef, useState } from "react";
import { experience, profile, projects, skills } from "../data/profile";
import { guides } from "../data/guides";
import { AppIcon, type AppIconName } from "./AppIcon";
import { APPS, type AppId } from "./apps";
import { barrelRoll, findEgg, frogRain, nextHint, toast } from "./eggs";
import { track } from "../analytics";

type Item = {
  key: string;
  group: string;
  title: string;
  subtitle?: string;
  icon: AppIconName;
  /** Extra words that should match but aren't shown. */
  keywords?: string;
  run: () => void;
  /** Hidden unless the query starts with one of these. */
  secret?: string[];
};

type Props = {
  onClose: () => void;
  open: (id: AppId, arg?: string) => void;
  toggleTheme: () => void;
};

const SUGGESTED = ["about", "projects", "guides", "vscode", "sadak", "contact"];
const external = (url: string) => window.open(url, "_blank", "noopener");

function buildIndex({ open, toggleTheme }: Omit<Props, "onClose">): Item[] {
  const apps: Item[] = (Object.keys(APPS) as AppId[]).map((id) => ({
    key: id, group: "Apps", title: APPS[id].title, icon: APPS[id].icon,
    keywords: id === "vscode" ? "editor code terminal developer ide" : id === "contact" ? "email hire phone" : id === "sadak" ? "bike game race nepal play motorcycle fight" : "",
    run: () => open(id),
  }));
  return [
    ...apps,
    ...guides.map((g) => ({
      key: `guide:${g.slug}`, group: "Guides", title: g.title, subtitle: `${g.minutes} min read · ${g.tags.join(", ")}`,
      icon: "guides" as const, keywords: g.description, run: () => open("guides", g.slug),
    })),
    ...projects.map((p) => ({
      key: `project:${p.title}`, group: "Projects", title: p.title, subtitle: p.description,
      icon: "projects" as const, keywords: p.tech.join(" "), run: () => { track("outbound_clicked", { target: "github", url: p.url }); external(p.url); },
    })),
    ...experience.map((r) => ({
      key: `role:${r.company}:${r.start}`, group: "Experience", title: r.title, subtitle: `${r.company} · ${r.period}`,
      icon: "experience" as const, keywords: r.highlights.join(" "), run: () => open("experience"),
    })),
    ...Object.entries(skills).map(([group, items]) => ({
      key: `skills:${group}`, group: "Skills", title: group, subtitle: items.join(", "),
      icon: "skills" as const, run: () => open("skills"),
    })),
    { key: "a:theme", group: "Actions", title: "Toggle dark mode", icon: "about", keywords: "theme light night", run: toggleTheme },
    { key: "a:cv", group: "Actions", title: "Download CV", icon: "resume", keywords: "resume pdf", run: () => { track("cv_downloaded", { source: "search" }); location.href = "/resume.pdf"; } },
    {
      key: "a:email", group: "Actions", title: "Copy email address", subtitle: profile.email, icon: "contact",
      run: () => { track("contact_clicked", { method: "copy_email", source: "search" }); navigator.clipboard?.writeText(profile.email).then(() => toast("Email address copied")); },
    },
    { key: "a:github", group: "Links", title: "GitHub", subtitle: profile.github, icon: "github", run: () => { track("outbound_clicked", { target: "github", url: profile.github }); external(profile.github); } },
    { key: "a:linkedin", group: "Links", title: "LinkedIn", subtitle: "sujen-shrestha", icon: "linkedin", run: () => { track("contact_clicked", { method: "linkedin", source: "search" }); external(profile.linkedin); } },
    { key: "a:eggs", group: "Actions", title: "Easter eggs", subtitle: "How many have you found?", icon: "trash", keywords: "secret hint egg", run: () => toast(nextHint()) },
    // Secrets: only appear when you type them.
    {
      key: "s:barrel", group: "Secret", title: "Do a barrel roll", icon: "about", secret: ["do a barrel", "barrel roll"],
      run: () => { barrelRoll(); findEgg("barrel"); },
    },
    {
      key: "s:sudo", group: "Secret", title: "sudo hire sujen", subtitle: "[sudo] password for recruiter: ••••••••", icon: "contact", secret: ["sudo"],
      run: () => { toast("Permission granted. Opening Contact…"); open("contact"); findEgg("sudo"); },
    },
    {
      key: "s:frog", group: "Secret", title: "Make it rain frogs", icon: "about", secret: ["frog", "ribbit", "rain"],
      run: frogRain,
    },
    {
      key: "s:rm", group: "Secret", title: "rm -rf /", subtitle: "Nice try.", icon: "trash", secret: ["rm -rf", "rm "],
      run: () => { toast("rm: cannot remove '/': this portfolio is held together by hope"); open("trash"); },
    },
  ];
}

function score(item: Item, q: string): number {
  if (item.secret) return item.secret.some((s) => q.startsWith(s) || (s.startsWith(q) && q.length >= 4)) ? 100 : 0;
  if (!q) return SUGGESTED.includes(item.key) ? 1 : 0;
  const title = item.title.toLowerCase();
  const hay = `${title} ${item.group} ${item.subtitle ?? ""} ${item.keywords ?? ""}`.toLowerCase();
  const words = q.split(/\s+/).filter(Boolean);
  if (!words.every((w) => hay.includes(w))) return 0;
  if (title.startsWith(q)) return 50;
  if (title.includes(q)) return 30;
  return words.every((w) => title.includes(w)) ? 20 : 10;
}

export default function Search({ onClose, open, toggleTheme }: Props) {
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);
  const listRef = useRef<HTMLUListElement>(null);
  const index = useMemo(() => buildIndex({ open, toggleTheme }), [open, toggleTheme]);

  const q = query.trim().toLowerCase();
  const results = useMemo(
    () => index.map((item, i) => ({ item, s: score(item, q), i }))
      .filter((r) => r.s > 0)
      .sort((a, b) => b.s - a.s || a.i - b.i)
      .slice(0, 12)
      .map((r) => r.item),
    [index, q],
  );

  useEffect(() => setActive(0), [q]);
  useEffect(() => {
    listRef.current?.querySelector('[aria-selected="true"]')?.scrollIntoView({ block: "nearest" });
  }, [active]);

  // Log searches people give up on too: they show what visitors expected to find.
  const chosen = useRef(false);
  const lastQuery = useRef("");
  lastQuery.current = q;
  useEffect(() => () => {
    if (!chosen.current && lastQuery.current) track("search_abandoned", { query: lastQuery.current });
  }, []);

  const choose = (item: Item | undefined) => {
    if (!item) return;
    chosen.current = true;
    track("search_result_chosen", { query: q, result: item.title, group: item.group, rank: results.indexOf(item) + 1 });
    onClose();
    item.run();
  };

  const onKey = (e: React.KeyboardEvent) => {
    if (e.key === "ArrowDown") { e.preventDefault(); setActive((a) => Math.min(a + 1, results.length - 1)); }
    else if (e.key === "ArrowUp") { e.preventDefault(); setActive((a) => Math.max(a - 1, 0)); }
    else if (e.key === "Enter") { e.preventDefault(); choose(results[active]); }
    else if (e.key === "Escape") { e.preventDefault(); onClose(); }
  };

  let lastGroup = "";
  return (
    <div className="search-overlay" onPointerDown={onClose}>
      <div className="search" role="dialog" aria-modal aria-label="Search" onPointerDown={(e) => e.stopPropagation()}>
        <div className="search-input">
          <svg viewBox="0 0 24 24" aria-hidden><circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" /></svg>
          <input
            autoFocus value={query} onChange={(e) => setQuery(e.target.value)} onKeyDown={onKey}
            placeholder="Search apps, projects, guides, skills…"
            role="combobox" aria-expanded aria-controls="search-results"
            aria-activedescendant={results[active] ? `sr-${active}` : undefined}
          />
          <kbd>esc</kbd>
        </div>
        <ul className="search-results" id="search-results" role="listbox" ref={listRef}>
          {!q && <li className="search-group" role="presentation">Suggested</li>}
          {results.map((item, i) => {
            const header = q && item.group !== lastGroup ? <li className="search-group" role="presentation">{item.group}</li> : null;
            lastGroup = item.group;
            return (
              <Fragment key={item.key}>
              {header}
              <li id={`sr-${i}`} role="option" aria-selected={i === active}
                className="search-item" onPointerMove={() => setActive(i)} onClick={() => choose(item)}
              >
                <AppIcon name={item.icon} size={26} />
                <span className="search-text">
                  <b>{item.title}</b>
                  {item.subtitle && <small>{item.subtitle}</small>}
                </span>
                {i === active && <kbd>↵</kbd>}
              </li>
              </Fragment>
            );
          })}
          {q && !results.length && (
            <li className="search-empty">No results for “{query}”. Try “python”, “rag” or “guides”.</li>
          )}
        </ul>
        <footer className="search-foot">
          <span><kbd>↑</kbd><kbd>↓</kbd> to move</span>
          <span><kbd>↵</kbd> to open</span>
          <span className="egg-tip">psst… some searches are secret</span>
        </footer>
      </div>
    </div>
  );
}
