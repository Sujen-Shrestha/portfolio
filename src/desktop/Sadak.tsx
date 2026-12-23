import { Component, lazy, Suspense, useMemo, useState, type ReactNode } from "react";
import { captureError } from "../analytics";

class Boundary extends Component<{ onRetry: () => void; children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  componentDidCatch(err: unknown) { captureError(err, { app: "sadak" }); }
  render() {
    if (!this.state.failed) return this.props.children;
    return (
      <div className="doc">
        <h2>Sadak Raja didn't load</h2>
        <p className="muted">The game couldn't be downloaded. Check your connection and try again.</p>
        <button className="btn primary" onClick={this.props.onRetry}>Retry</button>
      </div>
    );
  }
}

/** The game is a separate download, fetched only when its window opens. */
export default function Sadak({ active }: { active: boolean }) {
  const [attempt, setAttempt] = useState(0);
  const Game = useMemo(() => lazy(() => import("../game/ui/Game")), [attempt]);
  return (
    <Boundary key={attempt} onRetry={() => setAttempt((n) => n + 1)}>
      <Suspense fallback={<div className="doc"><p className="muted">Loading Sadak Raja…</p></div>}><Game active={active} /></Suspense>
    </Boundary>
  );
}
