import { useEffect, useRef, useState } from "react";
import { marked } from "marked";
import { ActionButton, Icon } from "./common";
import { answer, chatSuggestions } from "../data/chat";
import * as A from "../state/actions";

type Msg = { role: "user" | "bot"; text: string };

export default function Chat({ width }: { width: number }) {
  const [msgs, setMsgs] = useState<Msg[]>([]);
  const [input, setInput] = useState("");
  const [typing, setTyping] = useState(false);
  const listRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    listRef.current?.scrollTo({ top: listRef.current.scrollHeight });
  }, [msgs]);

  useEffect(() => inputRef.current?.focus(), []);

  const ask = (q: string) => {
    if (!q.trim() || typing) return;
    setInput("");
    const full = answer(q);
    setMsgs((m) => [...m, { role: "user", text: q }, { role: "bot", text: "" }]);
    setTyping(true);
    A.log(`chat: ${q}`);
    let i = 0;
    const step = () => {
      i = Math.min(full.length, i + 4 + Math.floor(Math.random() * 6));
      setMsgs((m) => [...m.slice(0, -1), { role: "bot", text: full.slice(0, i) }]);
      if (i < full.length) setTimeout(step, 16);
      else setTyping(false);
    };
    setTimeout(step, 350);
  };

  const onLinkClick = (e: React.MouseEvent) => {
    const a = (e.target as HTMLElement).closest("a");
    if (!a) return;
    e.preventDefault();
    const href = a.getAttribute("href") || "";
    if (href === "/resume.pdf") A.openFile("resume.pdf");
    else A.openExternal(href);
  };

  return (
    <aside className="chat" style={{ width }} aria-label="Chat">
      <div className="sidebar-title">
        <span>CHAT</span>
        <div className="sidebar-title-actions">
          <ActionButton icon="add" title="New Chat" onClick={() => setMsgs([])} />
          <ActionButton icon="close" title="Close" onClick={A.toggleChat} />
        </div>
      </div>
      <div className="chat-list" ref={listRef} onClick={onLinkClick}>
        {!msgs.length && (
          <div className="chat-welcome">
            <div className="chat-logo"><Icon name="copilot" /></div>
            <h3>Ask SujenBot</h3>
            <p>An offline assistant that knows Sujen's experience, projects and skills. It won't hallucinate a single thing.</p>
            <div className="chat-suggestions">
              {chatSuggestions.map((s) => (
                <button key={s} className="chat-chip" onClick={() => ask(s)}>
                  <Icon name="sparkle" /> {s}
                </button>
              ))}
            </div>
          </div>
        )}
        {msgs.map((m, i) => (
          <div key={i} className={`chat-msg ${m.role}`}>
            <div className="chat-author">
              {m.role === "user" ? <span className="avatar small">You</span> : <span className="chat-bot-icon"><Icon name="copilot" /></span>}
              <b>{m.role === "user" ? "You" : "SujenBot"}</b>
            </div>
            {m.role === "bot" ? (
              <div className="chat-text markdown" dangerouslySetInnerHTML={{ __html: (marked.parse(m.text || "…") as string) }} />
            ) : (
              <div className="chat-text">{m.text}</div>
            )}
          </div>
        ))}
      </div>
      <div className="chat-input">
        <textarea
          ref={inputRef}
          placeholder="Ask about Sujen…"
          value={input}
          rows={2}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey) {
              e.preventDefault();
              ask(input);
            }
          }}
        />
        <div className="chat-input-bar">
          <span className="chat-model"><Icon name="sparkle" /> SujenBot (offline)</span>
          <button className="action-btn" title="Send (Enter)" onClick={() => ask(input)} disabled={!input.trim() || typing}>
            <Icon name="send" />
          </button>
        </div>
      </div>
    </aside>
  );
}
