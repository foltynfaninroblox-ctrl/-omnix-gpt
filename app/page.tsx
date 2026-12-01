"use client";

import { ChangeEvent, FormEvent, KeyboardEvent, useEffect, useRef, useState } from "react";
import MarkdownMessage from "./components/MarkdownMessage";

type Message = { role: "user" | "assistant"; content: string; displayContent?: string };
type TextAttachment = { name: string; content: string };
const modes = ["General", "Coding", "Roblox", "Debugger", "Research", "Creative", "Math"];

const starters = [
  { icon: "◈", title: "Build something", detail: "Plan and ship a useful web app, start to finish.", prompt: "Help me plan and build a useful web app, start to finish." },
  { icon: "‹ ›", title: "Write code", detail: "TypeScript", prompt: "Write a clean, well-documented TypeScript example for " },
  { icon: "⊙", title: "Debug", detail: "Fix an error", prompt: "Help me debug this issue. Here is the error and relevant code: " }
];

export default function Home() {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [mode, setMode] = useState("General");
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [attachments, setAttachments] = useState<TextAttachment[]>([]);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [history, setHistory] = useState<string[]>([]);
  const endRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    try {
      const saved = localStorage.getItem("omnix-history");
      if (saved) setHistory(JSON.parse(saved));
    } catch { /* Ignore invalid local history. */ }
  }, []);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, loading]);

  function newChat() {
    setMessages([]);
    setError("");
    setInput("");
    setAttachments([]);
    inputRef.current?.focus();
  }

  async function sendMessage(text = input) {
    const value = text.trim();
    if ((!value && attachments.length === 0) || loading) return;
    const fileContext = attachments.map((file) => `\n\n--- ATTACHED FILE: ${file.name} ---\n${file.content}\n--- END FILE ---`).join("");
    const displayContent = attachments.length ? `${value}\n\nAttached: ${attachments.map((file) => file.name).join(", ")}` : value;
    const nextMessages: Message[] = [...messages, { role: "user", content: value + fileContext, displayContent }];
    setMessages(nextMessages);
    setInput("");
    setAttachments([]);
    setError("");
    setLoading(true);

    try {
      const response = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messages: nextMessages.slice(-20), mode })
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Something went wrong.");
      const updated = [...nextMessages, { role: "assistant" as const, content: data.reply }];
      setMessages(updated);
      const historyTitle = value || displayContent.trim() || "New chat";
      const title = historyTitle.length > 42 ? historyTitle.slice(0, 42) + "…" : historyTitle;
      setHistory((old) => {
        const next = [title, ...old.filter((item) => item !== title)].slice(0, 12);
        try { localStorage.setItem("omnix-history", JSON.stringify(next)); } catch { /* Storage is optional. */ }
        return next;
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to reach OMNIX.");
    } finally {
      setLoading(false);
      inputRef.current?.focus();
    }
  }

  async function onFilesSelected(event: ChangeEvent<HTMLInputElement>) {
    const chosen = Array.from(event.target.files || []);
    event.target.value = "";
    if (!chosen.length) return;
    const allowed = /\\.(txt|md|js|jsx|ts|tsx|py|lua|luau|json|css|html|htm|csv|xml|yaml|yml|log|sql|sh)$/i;
    const next: TextAttachment[] = [];
    for (const file of chosen.slice(0, 3 - attachments.length)) {
      if (!allowed.test(file.name)) { setError(`${file.name}: unsupported file type. Use text/code files such as .lua, .js, .ts, .py, .json, .md or .txt.`); continue; }
      if (file.size > 5 * 1024) { setError(`${file.name}: file is over the 5 KB limit.`); continue; }
      try { next.push({ name: file.name, content: await file.text() }); }
      catch { setError(`Could not read ${file.name}.`); }
    }
    setAttachments((old) => [...old, ...next].slice(0, 3));
  }

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void sendMessage();
  }

  function onKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      void sendMessage();
    }
  }

  return (
    <main className="shell">
      <aside className="sidebar">
        <a className="brand" href="/" aria-label="OMNIX GPT home">
          <span className="brand-mark">O<span>.</span></span>
          <span className="brand-name">OMNIX<span>GPT</span></span>
        </a>
        <button className="new-chat" onClick={newChat}><span>＋</span> New chat</button>
        <div className="side-label">WORKSPACE</div>
        <button className="side-link active" onClick={newChat}><span>▤</span> AI Chat</button>
        <div className="side-label history-label">RECENT</div>
        <div className="history-list">
          {history.length ? history.map((item, index) => (
            <button className="history-item" key={index} title={item} onClick={() => { setMessages([{ role: "user", content: item }]); setError("This is a recent-chat title only; full conversation sync is not enabled yet."); }}>
              <span>◷</span><span className="history-text">{item}</span>
            </button>
          )) : <p className="empty-history">Your recent chats will appear here.</p>}
        </div>
        <div className="sidebar-bottom">
          <div className="profile"><div className="avatar">IJ</div><div><strong>Ivan James Espino</strong><small>Workspace owner</small></div></div>
          <div className="creator">Made by Ivan James Espino</div>
        </div>
      </aside>

      <section className="main-panel">
        <header className="topbar">
          <a className="mobile-brand" href="/" aria-label="OMNIX home">omnix<span>.</span></a>
          <div className="top-status"><span className="status-dot" /> GROQ INTELLIGENCE</div>
          <button className="top-new" onClick={() => setMobileMenuOpen((open) => !open)} aria-label="Open menu" aria-expanded={mobileMenuOpen}><span className="menu-glyph">☰</span><span className="desktop-new-label" onClick={(event) => event.stopPropagation()}>New chat</span></button>
          {mobileMenuOpen && <div className="mobile-menu"><button onClick={() => { newChat(); setMobileMenuOpen(false); }}>＋ New chat</button><div className="mobile-menu-label">RECENT CHATS</div>{history.slice(0, 5).map((item, index) => <button key={index} onClick={() => { setMessages([{ role: "user", content: item }]); setMobileMenuOpen(false); }}>{item}</button>}</div>}
        </header>

        <div className="content">
          {messages.length === 0 ? (
            <section className="welcome">
              <div className="eyebrow"><span className="eyebrow-line" /> YOUR AI WORKSPACE <span className="eyebrow-line" /></div>
              <div className="orb-wrap"><div className="orb"><div className="orb-core" aria-hidden="true" /></div></div>
              <h1>Think bigger.<br /><span>Build beyond.</span></h1>
              <p className="welcome-copy">Ask questions, write code, explore ideas and<br className="desktop-break" /> turn your thoughts into reality.</p>
              <div className="starter-grid">
                {starters.map((starter) => (
                  <button className="starter-card" key={starter.title} onClick={() => { setInput(starter.prompt); inputRef.current?.focus(); }}>
                    <span className="starter-icon">{starter.icon}</span><strong>{starter.title}</strong><span className="starter-prompt">{starter.detail || starter.prompt}</span><span className="card-arrow">↗</span>
                  </button>
                ))}
              </div>
            </section>
          ) : (
            <section className="conversation" aria-live="polite">
              <div className="conversation-heading"><span className="mini-mark"><img src="/omnix-core.svg" alt="OMNIX AI" className="omnix-avatar-image" /></span><div><strong>OMNIX GPT</strong><small>{mode} mode</small></div></div>
              {messages.map((message, index) => (
                <article className={`message ${message.role}`} key={index}>
                  {message.role === "assistant" && <div className="message-avatar"><img src="/omnix-core.svg" alt="OMNIX AI" className="omnix-avatar-image" /></div>}
                  <div className="message-body"><div className="message-label">{message.role === "user" ? "YOU" : "OMNIX"}</div><div className="message-text">{message.role === "assistant" ? <MarkdownMessage content={message.content} /> : (message.displayContent || message.content)}</div></div>
                </article>
              ))}
              {loading && <div className="thinking"><span className="message-avatar thinking-core-avatar"><img src="/omnix-core.svg" alt="OMNIX AI thinking" className="omnix-avatar-image" /></span><span className="thinking-dots"><i /><i /><i /></span><span>Thinking</span></div>}
              {error && <div className="error-box"><span>!</span>{error}<button onClick={() => void sendMessage(messages[messages.length - 1]?.content || "")}>Retry</button></div>}
              <div ref={endRef} />
            </section>
          )}
        </div>

        <div className="composer-area">
          <div className="mode-row"><span className="mode-caption">MODE</span>{modes.map((item) => <button key={item} className={`mode-chip ${mode === item ? "selected" : ""}`} onClick={() => setMode(item)}>{item}</button>)}</div>
          <form className="composer" onSubmit={onSubmit}>
            {attachments.length > 0 && <div className="attachment-list">{attachments.map((file, index) => <span className="attachment-chip" key={file.name + index}>▤ {file.name}<button type="button" aria-label={`Remove ${file.name}`} onClick={() => setAttachments((old) => old.filter((_, i) => i !== index))}>×</button></span>)}</div>}
            <textarea ref={inputRef} value={input} onChange={(event) => setInput(event.target.value)} onKeyDown={onKeyDown} placeholder="Message OMNIX GPT…" rows={1} maxLength={12000} aria-label="Message OMNIX GPT" />
            <div className="composer-footer"><div className="composer-tools"><button className="attach-button" type="button" onClick={() => fileInputRef.current?.click()} title="Attach up to 3 text or code files (5 KB each)">＋ Attach</button><input ref={fileInputRef} className="file-input" type="file" multiple accept=".txt,.md,.js,.jsx,.ts,.tsx,.py,.lua,.luau,.json,.css,.html,.htm,.csv,.xml,.yaml,.yml,.log,.sql,.sh" onChange={onFilesSelected} /><span>↵ Enter to send · Shift + Enter for a new line</span></div><button className="send-button" type="submit" disabled={(!input.trim() && attachments.length === 0) || loading} aria-label="Send message">↑</button></div>
          </form>
          <div className="footer-note"><p className="disclaimer">OMNIX can make mistakes. Verify important information.</p><p className="creator-credit">Made by <strong>Ivan James Espino</strong></p></div>
        </div>
      </section>
    </main>
  );
}
