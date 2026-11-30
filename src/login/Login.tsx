import { useEffect, useRef, useState } from "react";
import type { Mode } from "../session";
import { profile } from "../data/profile";

type Account = {
  mode: Mode;
  user: string;
  avatar: string;
  who: string;
  what: string;
  password: string;
};

const ACCOUNTS: Account[] = [
  {
    mode: "guest",
    user: "Guest",
    avatar: "👋",
    who: "Recruiters, HR & visitors",
    what: "A clean, simple overview: who I am, my experience, projects and how to reach me.",
    password: "",
  },
  {
    mode: "root",
    user: "root",
    avatar: "#",
    who: "Developers & tech folks",
    what: "The full interactive version: a working VS Code with a terminal, git history and easter eggs.",
    password: "hunter2hunter2",
  },
];

const HOST = "knightmarecastle";
const reduceMotion = () => window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

function useClock() {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(t);
  }, []);
  return now;
}

export default function Login({ onEnter }: { onEnter: (mode: Mode) => Promise<void> }) {
  const now = useClock();
  const [selected, setSelected] = useState<Account | null>(null);
  const [typed, setTyped] = useState(0);
  const [status, setStatus] = useState("");
  const [failed, setFailed] = useState(false);
  const busy = selected !== null && !failed;
  const firstCard = useRef<HTMLButtonElement>(null);

  useEffect(() => firstCard.current?.focus(), []);

  const signIn = (acc: Account) => {
    if (busy) return;
    setSelected(acc);
    setFailed(false);
    setTyped(0);
    setStatus(acc.password ? "Authenticating…" : "Signing in…");
    const fast = reduceMotion();
    const steps = fast ? 0 : acc.password.length;
    let i = 0;
    const tick = () => {
      if (i < steps) {
        setTyped(++i);
        setTimeout(tick, 45);
        return;
      }
      setStatus(acc.mode === "root" ? "Access granted. Starting workspace…" : "Welcome! Loading…");
      const started = Date.now();
      onEnter(acc.mode)
        .then(() => {
          // Keep the hand-off from feeling like a glitch on fast connections.
          const left = fast ? 0 : 350 - (Date.now() - started);
          if (left > 0) return new Promise((r) => setTimeout(r, left));
        })
        .catch(() => {
          setFailed(true);
          setStatus("Couldn't load that view. Check your connection and try again.");
        });
    };
    setTimeout(tick, fast ? 0 : 250);
  };

  const time = now.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
  const date = now.toLocaleDateString([], { weekday: "long", month: "long", day: "numeric" });

  return (
    <div className="login">
      <div className="login-bg" aria-hidden />
      <header className="login-top">
        <span className="login-host">{HOST}</span>
        <span className="login-top-time">{date.split(",")[0]} {time}</span>
      </header>

      <main className="login-center">
        <div className="login-clock" aria-hidden>{time}</div>
        <div className="login-date">{date}</div>

        <h1 className="login-title">
          Welcome to {profile.name}'s portfolio
          <span>Who's visiting? Pick an account to sign in. No password needed.</span>
        </h1>

        <div className="login-accounts" role="list">
          {ACCOUNTS.map((acc, i) => {
            const active = selected?.mode === acc.mode;
            return (
              <button
                key={acc.mode}
                ref={i === 0 ? firstCard : undefined}
                role="listitem"
                className={`login-card ${acc.mode} ${active ? "active" : ""} ${busy && !active ? "faded" : ""}`}
                onClick={() => signIn(acc)}
                disabled={busy && !active}
                aria-label={`Sign in as ${acc.user}: ${acc.who}. ${acc.what}`}
              >
                <span className="login-avatar">{acc.avatar}</span>
                <span className="login-user">{acc.user}</span>
                <span className="login-who">{acc.who}</span>
                <span className="login-what">{acc.what}</span>
                {active ? (
                  <span className="login-pass" aria-live="polite">
                    {acc.password && <span className="login-dots">{"•".repeat(typed)}<i className="login-caret" /></span>}
                    <span className={`login-status ${failed ? "error" : ""}`}>
                      {!failed && <i className="login-spinner" />}
                      {status}
                    </span>
                  </span>
                ) : (
                  <span className="login-go">Sign in →</span>
                )}
              </button>
            );
          })}
        </div>

        {failed && (
          <button className="login-retry" onClick={() => selected && (setFailed(false), signIn(selected))}>
            Try again
          </button>
        )}

        <p className="login-hint">Not sure? Choose <b>Guest</b>. You can switch accounts at any time.</p>
      </main>

      <footer className="login-foot">
        <span>{profile.role} · {profile.location}</span>
        <a href={`mailto:${profile.email}`}>{profile.email}</a>
      </footer>
    </div>
  );
}
