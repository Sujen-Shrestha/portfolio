import { Icon } from "./common";
import { setState, useStore, type Toast } from "../state/store";
import * as A from "../state/actions";
import { switchUser } from "../session";
import { profile } from "../data/profile";

const sevIcon = { info: ["info", "var(--info-fg)"], warning: ["warning", "var(--warning-fg)"], error: ["error", "var(--error-fg)"] } as const;

function ToastView({ t, inCenter }: { t: Toast; inCenter?: boolean }) {
  const [icon, color] = sevIcon[t.severity];
  return (
    <div className="toast" role="status">
      <div className="toast-main">
        <Icon name={icon} style={{ color }} className="toast-icon" />
        <div className="toast-msg">{t.message}</div>
        <div className="toast-tools">
          {!inCenter && <button className="action-btn" title="Clear Notification" onClick={() => A.dismissToast(t.id)}><Icon name="close" /></button>}
        </div>
      </div>
      <div className="toast-foot">
        <span className="toast-source">Source: {t.source ?? "Sujen's Portfolio"}</span>
        <div className="toast-actions">
          {t.actions?.map((a) => (
            <button key={a.label} className={`btn tiny ${a.primary ? "primary" : "secondary"}`} onClick={() => { A.dismissToast(t.id); a.run(); }}>
              {a.label}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

export function Notifications() {
  const toasts = useStore((s) => s.toasts);
  const centerOpen = useStore((s) => s.centerOpen);
  const log = useStore((s) => s.notificationLog);
  if (centerOpen)
    return (
      <div className="notification-center" role="dialog" aria-label="Notifications">
        <div className="nc-header">
          <span>{log.length ? "NOTIFICATIONS" : "NO NEW NOTIFICATIONS"}</span>
          <div>
            <button className="action-btn" title="Clear All Notifications" onClick={() => setState({ notificationLog: [], toasts: [] })}><Icon name="clear-all" /></button>
            <button className="action-btn" title="Hide Notifications" onClick={() => setState({ centerOpen: false })}><Icon name="chevron-down" /></button>
          </div>
        </div>
        <div className="nc-list">
          {log.map((t) => <ToastView key={t.id} t={t} inCenter />)}
        </div>
      </div>
    );
  return (
    <div className="toasts" aria-live="polite">
      {toasts.map((t) => <ToastView key={t.id} t={t} />)}
    </div>
  );
}

export function Modal() {
  const modal = useStore((s) => s.modal);
  if (!modal) return null;
  const close = () => setState({ modal: null });
  const about = [
    "Version: 4.0.0 (years of experience)",
    "Commit: c41f0e2 (Techtrums, Aug 2026)",
    `Date: ${new Date().toISOString().slice(0, 10)}`,
    "Electron: coffee ☕",
    "Chromium: curiosity",
    "Node.js: 22",
    "V8: LangGraph",
    `OS: Ubuntu laptop in ${profile.location}, via Cloudflare Tunnel`,
  ].join("\n");
  return (
    <div className="modal-overlay" onMouseDown={close}>
      <div className="modal" role="dialog" aria-modal onMouseDown={(e) => e.stopPropagation()}>
        <div className="modal-body">
          <Icon name={modal === "about" ? "vscode" : "warning"} className={`modal-icon ${modal}`} />
          <div>
            {modal === "about" ? (
              <>
                <h2>{profile.name}</h2>
                <pre className="modal-detail">{about}</pre>
              </>
            ) : (
              <>
                <h2>Are you sure you want to leave?</h2>
                <p className="modal-detail">Sujen's portfolio would miss you. Before you go, maybe grab the resume or say hi?</p>
              </>
            )}
          </div>
        </div>
        <div className="modal-actions">
          {modal === "about" ? (
            <>
              <button className="btn secondary" onClick={() => { navigator.clipboard?.writeText(about); close(); }}>Copy</button>
              <button className="btn primary" onClick={close}>OK</button>
            </>
          ) : (
            <>
              <button className="btn secondary" onClick={() => { close(); A.downloadResume(); }}>Download Resume</button>
              <button className="btn secondary" onClick={() => { close(); A.openExternal(`mailto:${profile.email}`); }}>Say Hi</button>
              <button className="btn secondary" onClick={switchUser}>Back to Desktop</button>
              <button className="btn primary" onClick={close}>Stay</button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
