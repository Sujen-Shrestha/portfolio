import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { siGit } from "simple-icons";

export const Icon = ({ name, className = "", style, title }: { name: string; className?: string; style?: CSSProperties; title?: string }) => (
  <i className={`codicon codicon-${name} ${className}`} style={style} title={title} aria-hidden={!title} />
);

const PythonLogo = () => (
  <svg viewBox="16 16 32 32" width="16" height="16" aria-hidden>
    <path d="M31.885 16c-8.124 0-7.617 3.523-7.617 3.523l.01 3.65h7.752v1.095H21.197S16 23.678 16 31.876c0 8.196 4.537 7.906 4.537 7.906h2.708v-3.804s-.146-4.537 4.465-4.537h7.688s4.32.07 4.32-4.175v-7.019S40.374 16 31.885 16zm-4.275 2.454a1.393 1.393 0 1 1 0 2.79 1.393 1.393 0 0 1 0-2.79z" fill="#3B77A8" />
    <path d="M32.115 47.833c8.124 0 7.617-3.523 7.617-3.523l-.01-3.65H31.97v-1.095h10.832S48 40.155 48 31.958c0-8.197-4.537-7.906-4.537-7.906h-2.708v3.803s.146 4.537-4.465 4.537h-7.688s-4.32-.07-4.32 4.175v7.019s-.656 4.247 7.833 4.247zm4.275-2.454a1.393 1.393 0 1 1 0-2.79 1.393 1.393 0 0 1 0 2.79z" fill="#FFD43B" />
  </svg>
);

export function FileIcon({ path }: { path: string }) {
  const name = path.split("/").pop() || "";
  if (name.endsWith(".py")) return <span className="file-icon"><PythonLogo /></span>;
  if (name.endsWith(".md")) return <Icon name="markdown" className="file-icon" style={{ color: "#519ABA" }} />;
  if (name.endsWith(".json")) return <Icon name="json" className="file-icon" style={{ color: "#CBCB41" }} />;
  if (name.endsWith(".html")) return <Icon name="book" className="file-icon" style={{ color: "#E37933" }} />;
  if (name.endsWith(".pdf")) return <Icon name="file-pdf" className="file-icon" style={{ color: "#E5534B" }} />;
  if (name === ".gitignore")
    return (
      <span className="file-icon">
        <svg viewBox="0 0 24 24" width="14" height="14" aria-hidden><path d={siGit.path} fill="#E8653B" /></svg>
      </span>
    );
  if (name.endsWith(".txt")) return <Icon name="list-flat" className="file-icon" style={{ color: "#89A5B8" }} />;
  return <Icon name="file" className="file-icon" />;
}

export type MenuItem = { label: string; key?: string; run?: () => void; disabled?: boolean; checked?: boolean; submenu?: MenuItem[] } | "-";

export function Menu({ items, onClose, className = "" }: { items: MenuItem[]; onClose: () => void; className?: string }) {
  const [sub, setSub] = useState<number | null>(null);
  return (
    <div className={`menu ${className}`} role="menu" onMouseDown={(e) => e.stopPropagation()}>
      {items.map((it, i) =>
        it === "-" ? (
          <div key={i} className="menu-sep" />
        ) : (
          <div
            key={i}
            role="menuitem"
            className={`menu-item ${it.disabled ? "disabled" : ""}`}
            onMouseEnter={() => setSub(it.submenu ? i : null)}
            onClick={() => {
              if (it.disabled || it.submenu) return;
              onClose();
              it.run?.();
            }}
          >
            <span className="menu-check">{it.checked && <Icon name="check" />}</span>
            <span className="menu-label">{it.label}</span>
            <span className="menu-key">{it.key}</span>
            {it.submenu && <Icon name="chevron-right" className="menu-sub-arrow" />}
            {it.submenu && sub === i && <Menu items={it.submenu} onClose={onClose} className="submenu" />}
          </div>
        ),
      )}
    </div>
  );
}

export function ContextMenu({ x, y, items, onClose }: { x: number; y: number; items: MenuItem[]; onClose: () => void }) {
  const ref = useRef<HTMLDivElement>(null);
  const [pos, setPos] = useState({ x, y });
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    setPos({ x: Math.min(x, window.innerWidth - r.width - 4), y: Math.min(y, window.innerHeight - r.height - 4) });
  }, [x, y]);
  useEffect(() => {
    const close = () => onClose();
    const esc = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("mousedown", close);
    window.addEventListener("blur", close);
    window.addEventListener("keydown", esc);
    return () => {
      window.removeEventListener("mousedown", close);
      window.removeEventListener("blur", close);
      window.removeEventListener("keydown", esc);
    };
  }, [onClose]);
  return createPortal(
    <div ref={ref} className="context-menu" style={{ left: pos.x, top: pos.y }}>
      <Menu items={items} onClose={onClose} />
    </div>,
    document.body,
  );
}

export function useContextMenu() {
  const [menu, setMenu] = useState<{ x: number; y: number; items: MenuItem[] } | null>(null);
  const open = (e: React.MouseEvent, items: MenuItem[]) => {
    e.preventDefault();
    e.stopPropagation();
    setMenu({ x: e.clientX, y: e.clientY, items });
  };
  const node = menu ? <ContextMenu {...menu} onClose={() => setMenu(null)} /> : null;
  return { open, node };
}

export function Sash({ direction, onDrag, onDoubleClick }: { direction: "vertical" | "horizontal"; onDrag: (delta: number) => void; onDoubleClick?: () => void }) {
  const [active, setActive] = useState(false);
  const start = (e: React.PointerEvent) => {
    e.preventDefault();
    setActive(true);
    let last = direction === "vertical" ? e.clientX : e.clientY;
    const move = (ev: PointerEvent) => {
      const cur = direction === "vertical" ? ev.clientX : ev.clientY;
      onDrag(cur - last);
      last = cur;
    };
    const up = () => {
      setActive(false);
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      document.body.classList.remove("dragging-" + direction);
    };
    document.body.classList.add("dragging-" + direction);
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
  };
  return <div className={`sash sash-${direction} ${active ? "active" : ""}`} onPointerDown={start} onDoubleClick={onDoubleClick} />;
}

export function Section({ title, defaultOpen = true, actions, children, badge, grow }: { title: string; defaultOpen?: boolean; actions?: ReactNode; children: ReactNode; badge?: ReactNode; grow?: boolean }) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <div className={`pane-section ${open ? "open" : ""} ${grow && open ? "grow" : ""}`}>
      <div className="pane-header" onClick={() => setOpen(!open)} role="button" aria-expanded={open}>
        <Icon name={open ? "chevron-down" : "chevron-right"} />
        <span className="pane-title">{title}</span>
        {badge}
        <div className="pane-actions" onClick={(e) => e.stopPropagation()}>
          {actions}
        </div>
      </div>
      {open && <div className="pane-body">{children}</div>}
    </div>
  );
}

export function useNarrow(bp = 900) {
  const [narrow, setNarrow] = useState(() => window.innerWidth < bp);
  useEffect(() => {
    const on = () => setNarrow(window.innerWidth < bp);
    window.addEventListener("resize", on);
    return () => window.removeEventListener("resize", on);
  }, [bp]);
  return narrow;
}

export const ActionButton =({ icon, title, onClick, active }: { icon: string; title: string; onClick: () => void; active?: boolean }) => (
  <button className={`action-btn ${active ? "active" : ""}`} title={title} aria-label={title} onClick={onClick}>
    <Icon name={icon} />
  </button>
);

export function highlightMatch(text: string, positions: number[]) {
  if (!positions.length) return text;
  const set = new Set(positions);
  return text.split("").map((ch, i) => (set.has(i) ? <b key={i} className="hl">{ch}</b> : ch));
}

export function fuzzy(query: string, text: string): number[] | null {
  if (!query) return [];
  const q = query.toLowerCase(), s = text.toLowerCase();
  const sub = s.indexOf(q);
  if (sub >= 0) return Array.from({ length: q.length }, (_, i) => sub + i);
  const pos: number[] = [];
  let j = 0;
  for (let i = 0; i < s.length && j < q.length; i++) if (s[i] === q[j]) { pos.push(i); j++; }
  return j === q.length ? pos : null;
}
