import { useState } from "react";
import { Icon } from "../common";
import { setState, useStore } from "../../state/store";
import * as A from "../../state/actions";
import { terminal } from "../../shell/terminal";
import { experience, profile, projects } from "../../data/profile";

const starts = [
  { icon: "account", label: "About Sujen", run: () => A.openFile("src/about.py") },
  { icon: "history", label: "Experience", run: () => A.openFile("src/experience.py") },
  { icon: "rocket", label: "Projects", run: () => A.openFile("src/projects.py") },
  { icon: "file-pdf", label: "Open Resume (PDF)", run: () => A.openFile("resume.pdf") },
  { icon: "copilot", label: "Ask SujenBot", run: () => setState({ chatVisible: true }) },
  { icon: "book", label: "Guide: Your Laptop as a VPS", run: () => A.openFile("guides/laptop-as-a-vps.html") },
  { icon: "mail", label: "Get in Touch", run: () => A.openExternal(`mailto:${profile.email}`) },
];

export default function Welcome() {
  const achievements = useStore((s) => s.achievements);
  const showWelcome = useStore((s) => s.settings.showWelcome);
  const [walk, setWalk] = useState(true);
  const done = A.achievementList.filter(([k]) => achievements[k]).length;

  const stepRun: Record<string, () => void> = {
    openAbout: () => A.openFile("src/about.py"),
    runMain: () => { A.openFile("src/main.py"); A.startDebugging(); },
    terminalHelp: () => { A.showPanel("terminal"); terminal.runCommand("help"); },
    changeTheme: () => A.openQuick("theme"),
    easterEgg: () => { A.showPanel("terminal"); terminal.runCommand("secret"); },
    search: () => A.showView("search"),
  };

  return (
    <div className="welcome scroll">
      <div className="welcome-inner">
        <header className="welcome-header">
          <h1>{profile.name}</h1>
          <p className="subtitle">{profile.role} · Editing evolved</p>
        </header>
        <div className="welcome-cols">
          <div className="welcome-col">
            <section>
              <h2>Start</h2>
              {starts.map((s) => (
                <a key={s.label} className="welcome-link" onClick={s.run}>
                  <Icon name={s.icon} /> {s.label}
                </a>
              ))}
            </section>
            <section>
              <h2>Recent</h2>
              {projects.slice(0, 5).map((p) => (
                <div key={p.title} className="recent-row">
                  <a onClick={() => A.openExternal(p.url)}>{p.title}</a>
                  <span className="dim">~/github/{p.url.split("/").slice(-2).join("/")}</span>
                </div>
              ))}
              <a className="welcome-more" onClick={() => A.openFile("src/projects.py")}>More...</a>
            </section>
            <section>
              <h2>Now</h2>
              <p className="welcome-now">
                <b>{experience[0].title}</b> at <b>{experience[0].company}</b>. {experience[0].highlights[0]}.
              </p>
            </section>
          </div>
          <div className="welcome-col">
            <section>
              <h2>Walkthroughs</h2>
              <div className={`walkthrough ${walk ? "open" : ""}`}>
                <div className="walkthrough-head" onClick={() => setWalk(!walk)}>
                  <Icon name="star-full" className="walk-icon" />
                  <div>
                    <div className="walk-title">Get Started with Sujen</div>
                    <div className="dim">Explore the portfolio like you'd explore VS Code</div>
                  </div>
                  <span className="walk-count">{done}/{A.achievementList.length}</span>
                </div>
                <div className="walk-progress"><div style={{ width: `${(done / A.achievementList.length) * 100}%` }} /></div>
                {walk && (
                  <ul className="walk-steps">
                    {A.achievementList.map(([k, label]) => (
                      <li key={k} className={achievements[k] ? "done" : ""} onClick={stepRun[k]}>
                        <Icon name={achievements[k] ? "pass-filled" : "circle-large-outline"} />
                        {label}
                      </li>
                    ))}
                  </ul>
                )}
              </div>
              <div className="walkthrough">
                <div className="walkthrough-head" onClick={() => A.openFile("README.md")}>
                  <Icon name="mortar-board" className="walk-icon" />
                  <div>
                    <div className="walk-title">Learn the Fundamentals</div>
                    <div className="dim">F1 for commands · Ctrl+P to open files · Ctrl+` for the terminal</div>
                  </div>
                </div>
              </div>
              <div className="walkthrough">
                <div className="walkthrough-head" onClick={() => A.showView("extensions")}>
                  <Icon name="extensions" className="walk-icon" />
                  <div>
                    <div className="walk-title">Browse the Stack</div>
                    <div className="dim">Every skill is an extension, with where it was used</div>
                  </div>
                </div>
              </div>
            </section>
          </div>
        </div>
        <label className="welcome-footer">
          <input type="checkbox" checked={showWelcome} onChange={(e) => A.updateSettings({ showWelcome: e.target.checked })} /> Show welcome page on startup
        </label>
      </div>
    </div>
  );
}
