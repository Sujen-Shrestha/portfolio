import { useState } from "react";
import { education, experience, profile, projects, skills } from "../data/profile";
import { goTo, switchUser } from "../session";

const FEATURED = 4;

const SERVICES = [
  {
    icon: "💬",
    title: "AI assistants that know your data",
    text: "Chatbots and search tools that answer questions from a company's own documents, reports and databases, accurately and with sources.",
  },
  {
    icon: "🎙️",
    title: "Voice agents & automation",
    text: "AI receptionists and workflows that handle calls, tag products and turn days of manual reporting into minutes.",
  },
  {
    icon: "⚙️",
    title: "Reliable data & backend systems",
    text: "The APIs, pipelines and forecasting models behind the scenes that keep data flowing and products running.",
  },
];

function yearsSince(iso: string) {
  const ms = Date.now() - new Date(iso).getTime();
  return Math.round(ms / (365.25 * 24 * 3600 * 1000));
}

const firstJob = experience.reduce((a, r) => (r.start < a ? r.start : a), experience[0].start);
const companies = new Set(experience.map((r) => r.company)).size;
const initials = profile.name.split(" ").map((w) => w[0]).join("");

export default function SimpleSite() {
  const [allProjects, setAllProjects] = useState(false);
  const [menu, setMenu] = useState(false);
  const shown = allProjects ? projects : projects.slice(0, FEATURED);
  const years = Math.max(1, yearsSince(firstJob));

  const nav = [
    ["about", "About"],
    ["experience", "Experience"],
    ["projects", "Projects"],
    ["skills", "Skills"],
    ["contact", "Contact"],
  ];

  return (
    <div className="simple">
      <header className="s-nav">
        <div className="s-wrap s-nav-inner">
          <a className="s-brand" href="#top" aria-label="Back to top">
            <span className="s-logo">{initials}</span>
            <span>{profile.name}</span>
          </a>
          <button className="s-menu-btn" aria-expanded={menu} aria-controls="s-links" onClick={() => setMenu(!menu)}>
            {menu ? "Close" : "Menu"}
          </button>
          <nav id="s-links" className={`s-links ${menu ? "open" : ""}`} onClick={() => setMenu(false)}>
            {nav.map(([id, label]) => <a key={id} href={`#${id}`}>{label}</a>)}
            <button className="s-switch" onClick={switchUser} title="Back to the account picker">Switch user</button>
          </nav>
        </div>
      </header>

      <main id="top">
        <section className="s-hero s-wrap" id="about">
          <div className="s-hero-text">
            <p className="s-eyebrow">{profile.role} · {profile.location}</p>
            <h1>Hi, I'm {profile.name.split(" ")[0]}.<br />I build practical AI that saves people time.</h1>
            <p className="s-lead">{profile.summary}</p>
            <div className="s-actions">
              <a className="s-btn primary" href="/resume.pdf" target="_blank" rel="noopener">Download CV</a>
              <a className="s-btn" href={`mailto:${profile.email}`}>Email me</a>
              <a className="s-btn" href={profile.linkedin} target="_blank" rel="noopener">LinkedIn</a>
            </div>
          </div>
          <ul className="s-stats" aria-label="At a glance">
            <li><b>~{years} yrs</b><span>professional experience</span></li>
            <li><b>{companies}</b><span>companies</span></li>
            <li><b>{projects.length}</b><span>projects built</span></li>
            <li><b>B.E.</b><span>Computer Science</span></li>
          </ul>
        </section>

        <section className="s-section s-wrap">
          <h2>What I do</h2>
          <div className="s-services">
            {SERVICES.map((s) => (
              <article key={s.title} className="s-card">
                <span className="s-icon" aria-hidden>{s.icon}</span>
                <h3>{s.title}</h3>
                <p>{s.text}</p>
              </article>
            ))}
          </div>
        </section>

        <section className="s-section s-wrap" id="experience">
          <h2>Experience</h2>
          <ol className="s-timeline">
            {experience.map((r) => (
              <li key={r.company + r.start}>
                <div className="s-role-head">
                  <div>
                    <h3>{r.title}</h3>
                    <p className="s-company">{r.company}</p>
                  </div>
                  <span className="s-period">{r.period}</span>
                </div>
                <ul>{r.highlights.map((h) => <li key={h}>{h}</li>)}</ul>
              </li>
            ))}
          </ol>
        </section>

        <section className="s-section s-wrap" id="projects">
          <h2>Projects</h2>
          <div className="s-projects">
            {shown.map((p) => (
              <a key={p.title} className="s-card s-project" href={p.url} target="_blank" rel="noopener">
                <div className="s-project-head">
                  <h3>{p.title}</h3>
                  <span className="s-year">{p.year}</span>
                </div>
                <p>{p.description}</p>
                <div className="s-tags">{p.tech.map((t) => <span key={t}>{t}</span>)}</div>
                <span className="s-more">View on GitHub →</span>
              </a>
            ))}
          </div>
          {projects.length > FEATURED && (
            <button className="s-btn s-center" onClick={() => setAllProjects(!allProjects)}>
              {allProjects ? "Show fewer" : `Show all ${projects.length} projects`}
            </button>
          )}
        </section>

        <section className="s-section s-wrap s-two" id="skills">
          <div>
            <h2>Skills</h2>
            <dl className="s-skills">
              {Object.entries(skills).map(([group, items]) => (
                <div key={group}>
                  <dt>{group}</dt>
                  <dd className="s-tags">{items.map((i) => <span key={i}>{i}</span>)}</dd>
                </div>
              ))}
            </dl>
          </div>
          <div>
            <h2>Education</h2>
            <article className="s-card">
              <h3>{education.degree}</h3>
              <p className="s-company">{education.university}</p>
              <p>{education.college}</p>
              <p className="s-meta"><span>{education.years}</span><span>CGPA {education.cgpa}</span></p>
              <div className="s-tags">{education.coursework.map((c) => <span key={c}>{c}</span>)}</div>
            </article>
          </div>
        </section>

        <section className="s-section s-wrap" id="contact">
          <div className="s-contact">
            <div>
              <h2>Let's work together</h2>
              <p>Open to AI engineering roles, contracts and collaborations. The quickest way to reach me is email.</p>
              <div className="s-actions">
                <a className="s-btn primary" href={`mailto:${profile.email}`}>{profile.email}</a>
                <a className="s-btn" href="/resume.pdf" target="_blank" rel="noopener">Download CV</a>
              </div>
            </div>
            <ul className="s-contact-list">
              <li><span>Phone</span><a href={`tel:${profile.phone.replace(/[^+\d]/g, "")}`}>{profile.phone}</a></li>
              <li><span>LinkedIn</span><a href={profile.linkedin} target="_blank" rel="noopener">sujen-shrestha</a></li>
              <li><span>GitHub</span><a href={profile.github} target="_blank" rel="noopener">Sujen-Shrestha</a></li>
              <li><span>Location</span><b>{profile.location}</b></li>
            </ul>
          </div>
        </section>
      </main>

      <footer className="s-footer s-wrap">
        <span>© {new Date().getFullYear()} {profile.name}</span>
        <span>
          Are you a developer? <button onClick={() => goTo("root")}>Open the VS Code version →</button>
        </span>
      </footer>
    </div>
  );
}
