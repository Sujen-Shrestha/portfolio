import { useEffect, useRef, useState, type ReactNode } from "react";
import { education, experience, profile, projects, skills } from "../data/profile";
import { guides, guideUrl, type Guide } from "../data/guides";
import { AppIcon, type AppIconName } from "./AppIcon";
import { findEgg, playOnce, toast } from "./eggs";
import Sadak from "./Sadak";
import { track } from "../analytics";

export type AppId = "about" | "experience" | "projects" | "guides" | "skills" | "resume" | "contact" | "vscode" | "sadak" | "trash";

export type AppCtx = {
  open: (id: AppId, arg?: string) => void;
  /** Optional argument from the last open() call, e.g. a guide slug. */
  arg?: string;
  theme: "light" | "dark";
  /** This window is focused and not minimised. */
  active: boolean;
};

export type AppDef = {
  id: AppId;
  title: string;
  icon: AppIconName;
  /** Preferred size; clamped to the screen when opened. */
  size: [number, number];
  /** Content fills the window edge to edge (iframes) instead of scrolling with padding. */
  bleed?: boolean;
  render: (ctx: AppCtx) => ReactNode;
};

export type LinkDef = { label: string; icon: AppIconName; href: string };

const firstJob = experience.reduce((a, r) => (r.start < a ? r.start : a), experience[0].start);
const years = Math.max(1, Math.round((Date.now() - new Date(firstJob).getTime()) / (365.25 * 864e5)));
const companies = new Set(experience.map((r) => r.company)).size;
const firstName = profile.name.split(" ")[0];

function About({ open }: { open: (id: AppId) => void }) {
  return (
    <div className="doc">
      <p className="tag-pill"><i aria-hidden /> Open to AI engineering roles &amp; contracts</p>
      <h1>Hi, I'm {firstName}. I build <mark>practical AI</mark> that saves people time.</h1>
      <p className="lead">{profile.summary}</p>
      <ul className="stats" aria-label="At a glance">
        <li><b>~{years} yrs</b><span>experience</span></li>
        <li><b>{companies}</b><span>companies</span></li>
        <li><b>{projects.length}</b><span>projects</span></li>
        <li><b>B.E.</b><span>Computer Science</span></li>
      </ul>
      <div className="actions">
        <button className="btn primary" onClick={() => open("projects")}>See my projects</button>
        <button className="btn" onClick={() => open("vscode")}>Open VS Code</button>
        <a className="btn" href="/resume.pdf" download>Download CV</a>
      </div>
      <div className="callout">
        <b>Tip:</b> this is a little desktop. Click the icons to open apps, drag windows around by their title bar,
        and resize them from the corner. Developers: <button className="link" onClick={() => open("vscode")}>VS Code</button> has
        a working terminal, and there are a few easter eggs hidden around the desktop. Press <kbd>/</kbd> or <kbd>Ctrl K</kbd> to search.
      </div>
    </div>
  );
}

function Experience() {
  return (
    <div className="doc">
      <h2>Experience</h2>
      <ol className="timeline">
        {experience.map((r) => (
          <li key={r.company + r.start}>
            <div className="role-head">
              <div>
                <h3>{r.title}</h3>
                <p className="muted">{r.company}</p>
              </div>
              <span className="chip">{r.period}</span>
            </div>
            <ul>{r.highlights.map((h) => <li key={h}>{h}</li>)}</ul>
          </li>
        ))}
      </ol>
    </div>
  );
}

function Projects() {
  const [query, setQuery] = useState("");
  const q = query.trim().toLowerCase();
  const shown = q
    ? projects.filter((p) => [p.title, p.description, ...p.tech].some((t) => t.toLowerCase().includes(q)))
    : projects;
  return (
    <div className="finder">
      <div className="finder-bar">
        <span className="muted">{shown.length} of {projects.length} items</span>
        <input
          type="search" placeholder="Filter by name or tech…" value={query}
          onChange={(e) => setQuery(e.target.value)} aria-label="Filter projects"
        />
      </div>
      <div className="project-grid">
        {shown.map((p) => (
          <a key={p.title} className="project" href={p.url} target="_blank" rel="noopener">
            <div className="project-head">
              <AppIcon name="projects" size={30} />
              <h3>{p.title}</h3>
              <span className="chip">{p.year}</span>
            </div>
            <p>{p.description}</p>
            <div className="tags">{p.tech.map((t) => <span key={t}>{t}</span>)}</div>
            <span className="more">View on GitHub →</span>
          </a>
        ))}
        {!shown.length && <p className="muted empty">No projects match “{query}”.</p>}
      </div>
    </div>
  );
}

function Skills() {
  return (
    <div className="doc">
      <h2>Skills</h2>
      <dl className="skills">
        {Object.entries(skills).map(([group, items]) => (
          <div key={group}>
            <dt>{group}</dt>
            <dd className="tags">{items.map((i) => <span key={i}>{i}</span>)}</dd>
          </div>
        ))}
      </dl>
      <h2>Education</h2>
      <div className="card">
        <h3>{education.degree}</h3>
        <p className="muted">{education.university} · {education.college}</p>
        <p className="muted">{education.years} · CGPA {education.cgpa}</p>
        <div className="tags">{education.coursework.map((c) => <span key={c}>{c}</span>)}</div>
      </div>
    </div>
  );
}

function Contact() {
  const [copied, setCopied] = useState(false);
  const copy = () => {
    track("contact_clicked", { method: "copy_email", source: "contact" });
    navigator.clipboard?.writeText(profile.email).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    });
  };
  return (
    <div className="doc">
      <h2>Let's work together</h2>
      <p>Open to AI engineering roles, contracts and collaborations. The quickest way to reach me is email.</p>
      <div className="actions">
        <a className="btn primary" href={`mailto:${profile.email}`}>Email me</a>
        <button className="btn" onClick={copy} aria-live="polite">{copied ? "Copied!" : "Copy address"}</button>
      </div>
      <dl className="contact-list">
        <div><dt>Email</dt><dd><a href={`mailto:${profile.email}`}>{profile.email}</a></dd></div>
        <div><dt>Phone</dt><dd><a href={`tel:${profile.phone.replace(/[^+\d]/g, "")}`}>{profile.phone}</a></dd></div>
        <div><dt>LinkedIn</dt><dd><a href={profile.linkedin} target="_blank" rel="noopener">sujen-shrestha</a></dd></div>
        <div><dt>GitHub</dt><dd><a href={profile.github} target="_blank" rel="noopener">Sujen-Shrestha</a></dd></div>
        <div><dt>Location</dt><dd>{profile.location}</dd></div>
      </dl>
    </div>
  );
}

function Frame({ src, title, toolbar }: { src: string; title: string; toolbar: ReactNode }) {
  const [loaded, setLoaded] = useState(false);
  return (
    <div className="frame">
      <div className="frame-bar">{toolbar}</div>
      <div className="frame-body">
        {!loaded && <div className="frame-loading"><i className="spinner" aria-hidden /> Loading…</div>}
        <iframe src={src} title={title} onLoad={() => setLoaded(true)} />
      </div>
    </div>
  );
}

const fmtDate = (iso: string) => new Date(iso).toLocaleDateString([], { day: "numeric", month: "short", year: "numeric" });

function GuideReader({ guide, theme, onBack }: { guide: Guide; theme: AppCtx["theme"]; onBack: () => void }) {
  const frame = useRef<HTMLIFrameElement>(null);
  const [loaded, setLoaded] = useState(false);
  // Guides are same-origin pages with their own light/dark styles: keep them in step with the desktop.
  const syncTheme = () => {
    const doc = frame.current?.contentDocument;
    if (doc) doc.documentElement.dataset.theme = theme;
  };
  useEffect(syncTheme, [theme]);
  return (
    <div className="frame">
      <div className="frame-bar">
        <button className="btn small" onClick={onBack}>← All guides</button>
        <span className="frame-title">{guide.title}</span>
        <a className="btn small" href={guideUrl(guide)} target="_blank" rel="noopener">Open in new tab ↗</a>
      </div>
      <div className="frame-body">
        {!loaded && <div className="frame-loading"><i className="spinner" aria-hidden /> Loading…</div>}
        <iframe ref={frame} src={guideUrl(guide)} title={guide.title} onLoad={() => { syncTheme(); setLoaded(true); }} />
      </div>
    </div>
  );
}

function Guides({ arg, theme }: AppCtx) {
  const [slug, setSlug] = useState<string | undefined>(arg);
  useEffect(() => setSlug(arg), [arg]);
  const guide = guides.find((g) => g.slug === slug);
  useEffect(() => { if (guide) track("guide_opened", { slug: guide.slug, title: guide.title }); }, [guide]);
  if (guide) return <GuideReader guide={guide} theme={theme} onBack={() => setSlug(undefined)} />;
  const sorted = [...guides].sort((a, b) => b.date.localeCompare(a.date));
  return (
    <div className="finder">
      <div className="finder-bar">
        <span className="muted">{guides.length} {guides.length === 1 ? "guide" : "guides"} · notes from things I've built</span>
      </div>
      <div className="guide-list">
        {sorted.map((g) => (
          <button key={g.slug} className="guide-card" onClick={() => setSlug(g.slug)}>
            <AppIcon name="guides" size={40} />
            <span className="guide-text">
              <b>{g.title}</b>
              <span className="muted">{g.description}</span>
              <span className="guide-meta">
                <span className="chip">{fmtDate(g.date)}</span>
                <span className="chip">{g.minutes} min read</span>
                {g.tags.map((t) => <span key={t} className="tag">{t}</span>)}
              </span>
            </span>
          </button>
        ))}
        <p className="muted guide-soon">More guides on the way. Want one on a topic? <a href={`mailto:${profile.email}?subject=Guide%20idea`}>Suggest it</a>.</p>
      </div>
    </div>
  );
}

const TRASH = [
  ["final_final_v3_REAL.ipynb", "Notebook", "Replaced by an actual pipeline"],
  ["prompt_that_worked_once.txt", "Text", "Never reproduced"],
  ["rewrite_everything_in_rust.md", "Markdown", "Maybe next year"],
  ["node_modules/", "Folder", "4.2 GB, no regrets"],
  ["bugs.log", "Log", "Fixed. Mostly."],
];

function Trash() {
  const ref = useRef<HTMLDivElement>(null);
  const empty = () => {
    playOnce(ref.current, "shake", 500);
    toast("Couldn't empty the Trash: some bugs are permanent.");
    findEgg("trash");
  };
  return (
    <div className="finder" ref={ref}>
      <div className="finder-bar">
        <span className="muted">{TRASH.length} items</span>
        <button className="btn small" onClick={empty}>Empty Trash</button>
      </div>
      <table className="list">
        <thead><tr><th>Name</th><th>Kind</th><th>Note</th></tr></thead>
        <tbody>{TRASH.map(([n, k, note]) => <tr key={n}><td>{n}</td><td className="muted">{k}</td><td className="muted">{note}</td></tr>)}</tbody>
      </table>
    </div>
  );
}

export const APPS: Record<AppId, AppDef> = {
  about: { id: "about", title: "About me", icon: "about", size: [640, 620], render: ({ open }) => <About open={open} /> },
  experience: { id: "experience", title: "Experience", icon: "experience", size: [660, 600], render: () => <Experience /> },
  projects: { id: "projects", title: "Projects", icon: "projects", size: [820, 600], bleed: true, render: () => <Projects /> },
  guides: { id: "guides", title: "Guides", icon: "guides", size: [880, 720], bleed: true, render: (ctx) => <Guides {...ctx} /> },
  skills: { id: "skills", title: "Skills", icon: "skills", size: [620, 580], render: () => <Skills /> },
  resume: {
    id: "resume", title: "Resume.pdf", icon: "resume", size: [760, 900], bleed: true,
    render: () => (
      <Frame
        src="/resume.pdf" title="Resume"
        toolbar={<><span className="muted">Resume.pdf</span><a className="btn small primary" href="/resume.pdf" download>Download</a></>}
      />
    ),
  },
  contact: { id: "contact", title: "Contact", icon: "contact", size: [500, 500], render: () => <Contact /> },
  vscode: {
    id: "vscode", title: "VS Code", icon: "vscode", size: [1180, 760], bleed: true,
    render: () => (
      <Frame
        src="/?as=root&embed=1" title="VS Code"
        toolbar={<><span className="muted">sujen-portfolio: a working editor, terminal and git history</span><a className="btn small" href="/?as=root">Open full screen ↗</a></>}
      />
    ),
  },
  sadak: { id: "sadak", title: "Sadak Raja", icon: "sadak", size: [1024, 720], bleed: true, render: ({ active }) => <Sadak active={active} /> },
  trash: { id: "trash", title: "Trash", icon: "trash", size: [560, 340], bleed: true, render: () => <Trash /> },
};

/** Desktop layout: left column of documents, right column of apps and links. */
export const LEFT_ICONS: AppId[] = ["about", "experience", "projects", "guides", "skills", "resume", "contact"];
export const RIGHT_ICONS: (AppId | LinkDef)[] = [
  "vscode",
  "sadak",
  { label: "GitHub", icon: "github", href: profile.github },
  { label: "LinkedIn", icon: "linkedin", href: profile.linkedin },
];
