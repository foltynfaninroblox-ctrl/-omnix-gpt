"use client";

import { ChangeEvent, FormEvent, KeyboardEvent, useEffect, useRef, useState } from "react";
import MarkdownMessage from "./components/MarkdownMessage";

type Message = { role: "user" | "assistant"; content: string; displayContent?: string; activitySteps?: string[] };
type Attachment = { name: string; content: string };
type ChatSession = { id: string; title: string; messages: Message[]; mode: string; updatedAt: number };
type WorkspaceFile = { path: string; content: string; updatedAt?: number };
type PendingTask = { messages: Message[]; mode: string; plugin: string; lastMessage: string; savedAt: number };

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
  const [loading, setLoading] = useState(false);
  const [activityIndex, setActivityIndex] = useState(0);
  const activityIndexRef = useRef(0);
  const [error, setError] = useState("");
  const [sessions, setSessions] = useState<ChatSession[]>([]);
  const [activeSessionId, setActiveSessionId] = useState<string | null>(null);
  const [workspaceFiles, setWorkspaceFiles] = useState<WorkspaceFile[]>([]);
  const [pendingTask, setPendingTask] = useState<PendingTask | null>(null);
  const [attachments, setAttachments] = useState<Attachment[]>([]);
  const [menuOpen, setMenuOpen] = useState(false);
  const [composerExpanded, setComposerExpanded] = useState(false);
  const [pluginsOpen, setPluginsOpen] = useState(false);
  const [activePlugin, setActivePlugin] = useState("none");
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const endRef = useRef<HTMLDivElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);
  const shouldAutoScrollRef = useRef(true);

  const activitySteps = mode === "Roblox" || activePlugin === "roblox"
    ? ["Understanding the Roblox script requirements", "Planning the Luau solution", "Preparing the script and Studio setup steps", "Reviewing the response for completeness", "Finalizing the answer"]
    : mode === "Coding" || mode === "Debugger" || activePlugin === "code"
    ? ["Understanding the task and constraints", "Planning the implementation", "Preparing code and explanations", "Reviewing for edge cases", "Finalizing the response"]
    : mode === "Research" || activePlugin === "research"
    ? ["Understanding the question", "Organizing the key points", "Preparing a clear, careful answer", "Checking for uncertainty and assumptions", "Finalizing the response"]
    : ["Understanding your request", "Organizing the response", "Preparing a helpful answer", "Reviewing for clarity", "Finalizing the response"];

  useEffect(() => {
    if (!loading) return;
    const timer = window.setInterval(() => {
      setActivityIndex((current) => {
        const next = Math.min(current + 1, activitySteps.length - 1);
        activityIndexRef.current = next;
        return next;
      });
    }, 1500);
    return () => window.clearInterval(timer);
  }, [loading, activitySteps.length]);

  // Track whether the reader is already near the bottom. If they scroll up,
  // pause automatic scrolling until they return to the bottom themselves.
  useEffect(() => {
    const contentElement = contentRef.current;
    const updateScrollIntent = () => {
      const element = contentRef.current;
      if (element && element.scrollHeight > element.clientHeight + 4) {
        shouldAutoScrollRef.current =
          element.scrollHeight - element.scrollTop - element.clientHeight < 120;
      } else {
        const doc = document.documentElement;
        shouldAutoScrollRef.current =
          doc.scrollHeight - window.scrollY - window.innerHeight < 120;
      }
    };
    contentElement?.addEventListener("scroll", updateScrollIntent, { passive: true });
    window.addEventListener("scroll", updateScrollIntent, { passive: true });
    updateScrollIntent();
    return () => {
      contentElement?.removeEventListener("scroll", updateScrollIntent);
      window.removeEventListener("scroll", updateScrollIntent);
    };
  }, []);

  useEffect(() => {
    if (!shouldAutoScrollRef.current) return;
    const element = contentRef.current;
    if (element && element.scrollHeight > element.clientHeight + 4) {
      element.scrollTo({ top: element.scrollHeight, behavior: "smooth" });
    } else {
      window.scrollTo({ top: document.documentElement.scrollHeight, behavior: "smooth" });
    }
  }, [messages, loading]);

  useEffect(() => {
    try {
      const savedFiles = localStorage.getItem("omnix-workspace");
      if (savedFiles) { const parsedFiles = JSON.parse(savedFiles); if (Array.isArray(parsedFiles)) setWorkspaceFiles(parsedFiles.filter((f) => f && typeof f.path === "string" && typeof f.content === "string").slice(0, 30)); }
      const pending = localStorage.getItem("omnix-pending-task");
      if (pending) { const parsed = JSON.parse(pending); if (parsed && Array.isArray(parsed.messages) && typeof parsed.lastMessage === "string") { setPendingTask(parsed); setMessages(parsed.messages); setMode(parsed.mode || "General"); } }
      const saved = localStorage.getItem("omnix-sessions");
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) setSessions(parsed.filter((item) => item && typeof item.id === "string" && Array.isArray(item.messages)));
      }
    } catch {}
  }, []);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, loading]);

  // Keep the textarea sized to its content, but reset it when the composer
  // returns to its compact state (including after the mobile keyboard closes).
  useEffect(() => {
    const textarea = inputRef.current;
    if (!textarea) return;
    if (!composerExpanded) {
      textarea.style.height = "";
      textarea.style.overflowY = "hidden";
      return;
    }
    textarea.style.height = "auto";
    const mobile = window.matchMedia("(max-width: 760px)").matches;
    const maxHeight = mobile ? 72 : 150;
    const nextHeight = Math.min(textarea.scrollHeight, maxHeight);
    textarea.style.height = nextHeight + "px";
    textarea.style.overflowY = textarea.scrollHeight > maxHeight ? "auto" : "hidden";
  }, [input, composerExpanded]);

  function saveSession(nextMessages: Message[], nextMode: string, existingId: string | null) {
    const firstUser = nextMessages.find((message) => message.role === "user");
    const title = (firstUser?.displayContent || firstUser?.content || "New chat").slice(0, 48);
    const session: ChatSession = {
      id: existingId || (typeof crypto !== "undefined" && "randomUUID" in crypto ? crypto.randomUUID() : String(Date.now())),
      title,
      messages: nextMessages,
      mode: nextMode,
      updatedAt: Date.now()
    };
    setSessions((old) => {
      const updated = [session, ...old.filter((item) => item.id !== session.id)].slice(0, 30);
      try { localStorage.setItem("omnix-sessions", JSON.stringify(updated)); } catch {}
      return updated;
    });
    setActiveSessionId(session.id);
  }

  function openSession(session: ChatSession) {
    setMessages(session.messages);
    setMode(session.mode || "General");
    setActiveSessionId(session.id);
    setInput("");
    setError("");
    setAttachments([]);
    setMenuOpen(false);
  }

  function deleteSession(id: string) {
    setSessions((old) => {
      const updated = old.filter((item) => item.id !== id);
      try { localStorage.setItem("omnix-sessions", JSON.stringify(updated)); } catch {}
      return updated;
    });
    if (activeSessionId === id) {
      setActiveSessionId(null);
      setMessages([]);
    }
  }

  function newChat() {
    setActiveSessionId(null);
    setMessages([]);
    setInput("");
    setError("");
    setAttachments([]);
    setComposerExpanded(false);
    setMenuOpen(false);
  }

  async function sendMessage(text?: string, baseMessages: Message[] = messages, requestMode: string = mode, requestPlugin: string = activePlugin) {
    const value = (text ?? input).trim();
    if ((!value && attachments.length === 0) || loading) return;
    const fileText = attachments.map((file) => "\n\n--- ATTACHED FILE: " + file.name + " ---\n" + file.content + "\n--- END FILE ---").join("");
    const display = attachments.length ? value + "\n\nAttached: " + attachments.map((file) => file.name).join(", ") : value;
    shouldAutoScrollRef.current = true;
    const next: Message[] = [...baseMessages, { role: "user", content: value + fileText, displayContent: display }];
    const pending: PendingTask = { messages: next, mode: requestMode, plugin: requestPlugin, lastMessage: value + fileText, savedAt: Date.now() };
    setPendingTask(pending);
    try { localStorage.setItem("omnix-pending-task", JSON.stringify(pending)); } catch {}
    setMessages(next);
    setInput("");
    setAttachments([]);
    setComposerExpanded(false);
    setError("");
    activityIndexRef.current = 0;
    setActivityIndex(0);
    setLoading(true);
    try {
      const response = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messages: next.slice(-20), mode: requestMode, plugin: requestPlugin, workspaceFiles })
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Something went wrong.");
      if (typeof data.reply !== "string") throw new Error("The AI returned an empty response.");
      const serverSteps = Array.isArray(data.activitySteps) ? data.activitySteps.filter((step: unknown) => typeof step === "string") : [...activitySteps.slice(0, activityIndexRef.current + 1), "Response ready"];\n      const returnedFiles = Array.isArray(data.workspaceFiles) ? data.workspaceFiles.filter((f: any) => f && typeof f.path === "string" && typeof f.content === "string").slice(0, 30) : workspaceFiles;
      setWorkspaceFiles(returnedFiles);
      try { localStorage.setItem("omnix-workspace", JSON.stringify(returnedFiles)); localStorage.removeItem("omnix-pending-task"); } catch {}
      setPendingTask(null);
      const completed = [...next, { role: "assistant" as const, content: data.reply, activitySteps: serverSteps }];
      setMessages(completed);
      saveSession(completed, requestMode, activeSessionId);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to reach OMNIX.");
    } finally {
      setLoading(false);
    }
  }

  function resumePendingTask() {
    if (!pendingTask || loading) return;
    setMode(pendingTask.mode || "General");
    setActivePlugin(pendingTask.plugin || "none");
    void sendMessage(pendingTask.lastMessage, pendingTask.messages.slice(0, -1), pendingTask.mode, pendingTask.plugin);
  }

  function downloadWorkspaceFile(file: WorkspaceFile) {
    const blob = new Blob([file.content], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob); const link = document.createElement("a");
    link.href = url; link.download = file.path.split("/").pop() || "omnix-file.txt";
    document.body.appendChild(link); link.click(); link.remove(); URL.revokeObjectURL(url);
  }

  async function onFilesSelected(event: ChangeEvent<HTMLInputElement>) {
    const files = Array.from(event.target.files || []);
    event.target.value = "";
    const allowed = /\.(txt|md|js|jsx|ts|tsx|py|lua|luau|json|css|html|htm|csv|xml|yaml|yml|log|sql|sh)$/i;
    const added: Attachment[] = [];
    for (const file of files.slice(0, Math.max(0, 3 - attachments.length))) {
      if (!allowed.test(file.name)) {
        setError(file.name + ": unsupported file type.");
        continue;
      }
      if (file.size > 5120) {
        setError(file.name + ": file is over the 5 KB limit.");
        continue;
      }
      try {
        added.push({ name: file.name, content: await file.text() });
      } catch {
        setError("Could not read " + file.name + ".");
      }
    }
    setAttachments((old) => [...old, ...added].slice(0, 3));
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
        <a className="side-link" href="/studio" style={{textDecoration:"none"}}><span>◉</span> Stickman Studio</a>
        <a className="side-link" href="/roblox-studio" style={{textDecoration:"none"}}><span>🎬</span> Roblox Story Studio <span style={{marginLeft:"auto",fontSize:9}}>NEW</span></a>
        <div className="side-label history-label">RECENT</div>
        <div className="history-list">
          {sessions.length ? sessions.map((session) => (
            <div className={"history-row " + (activeSessionId === session.id ? "current" : "")} key={session.id}>
              <button className="history-item" title={session.title} onClick={() => openSession(session)}>
                <span>◷</span><span className="history-text">{session.title}</span>
              </button>
              <button className="history-delete" aria-label={"Delete " + session.title} title="Delete chat" onClick={() => deleteSession(session.id)}>×</button>
            </div>
          )) : <p className="empty-history">Your saved conversations will appear here.</p>}
        </div>
        <div className="sidebar-bottom">
          <div className="profile"><div className="avatar">IJ</div><div><strong>Ivan James Espino</strong><small>Workspace owner</small></div></div>
          <div className="creator">Made by Ivan James Espino</div>
        </div>
      </aside>

      <section className="main-panel">
        <header className="topbar">
          <a className="mobile-brand" href="/">omnix<span>.</span></a>
          <div className="top-status"><span className="status-dot" /> GROQ INTELLIGENCE</div>
          <button className="top-new" onClick={() => setMenuOpen((open) => !open)} aria-label="Open menu" aria-expanded={menuOpen}>
            <span className="menu-glyph">☰</span><span className="desktop-new-label">New chat</span>
          </button>
          {menuOpen && <div className="mobile-menu">
            <button onClick={newChat}>＋ New chat</button>
            <a href="/studio" style={{display:"block",padding:"12px",borderRadius:9,color:"#ff8296",textDecoration:"none",fontSize:13}}>◉ Stickman Studio ↗</a>
            <a href="/roblox-studio" style={{display:"block",padding:"12px",borderRadius:9,color:"#ff8296",textDecoration:"none",fontSize:13}}>🎬 Roblox Story Studio ↗</a>
            <div className="mobile-menu-label">WORKSPACE</div>
            <button type="button" className="mobile-plugin-menu-trigger" onClick={() => setPluginsOpen((open) => !open)} aria-expanded={pluginsOpen}>
              <span>✣</span> Plugins <small>{activePlugin === "none" ? "Browse library" : "1 active"}</small>
            </button>
            {activePlugin !== "none" && <div className="mobile-active-plugin">
              <span>Active: {activePlugin === "code" ? "Code Assistant" : activePlugin === "roblox" ? "Roblox Studio" : activePlugin === "research" ? "Research" : activePlugin === "stickman" ? "Stickman Director" : "Writing"}</span>
              <button type="button" onClick={() => setActivePlugin("none")}>Turn off</button>
            </div>}
            {pluginsOpen && <section className="plugin-drawer mobile-plugin-drawer" aria-label="OMNIX plugin library">
              <div className="plugin-drawer-head"><div><strong>Plugin library</strong><small>Choose a specialist for your next message.</small></div><button type="button" onClick={() => setPluginsOpen(false)} aria-label="Close plugins">×</button></div>
              <div className="plugin-grid">
                {[
                  {id:"code",icon:"‹ ›",name:"Code Assistant",desc:"Build, explain and review code."},
                  {id:"roblox",icon:"◈",name:"Roblox Studio",desc:"Luau scripts and Roblox systems."},
                  {id:"research",icon:"⌕",name:"Research",desc:"Structured analysis and fact checking."},
                  {id:"writing",icon:"✎",name:"Writing",desc:"Draft, rewrite and improve text."},
                  {id:"stickman",icon:"◉",name:"Stickman Director",desc:"Create stickman stories, storyboards and video prompts."},
                  {id:"robloxstory",icon:"🎬",name:"Roblox Story Director",desc:"Write cinematic Roblox stories and scene plans."}
                ].map((plugin) => <button type="button" key={plugin.id} className={"plugin-card " + (activePlugin === plugin.id ? "selected" : "")} onClick={() => { setActivePlugin(plugin.id); setPluginsOpen(false); }}>
                  <span className="plugin-card-icon">{plugin.icon}</span><span className="plugin-card-copy"><strong>{plugin.name}</strong><small>{plugin.desc}</small></span><span className="plugin-install">{activePlugin === plugin.id ? "Active ✓" : "Use"}</span>
                </button>)}
              </div>
              <p className="plugin-disclaimer">Built-in OMNIX plugins. External app connections and live web search are not enabled yet. Stickman Director creates production-ready plans and prompts; video rendering requires a connected video tool.</p>
              <button type="button" className="plugin-clear" onClick={() => { setActivePlugin("none"); setPluginsOpen(false); }}>Turn off plugin</button>
            </section>}
            <div className="mobile-menu-label">RECENT CHATS</div>
            {sessions.slice(0, 8).map((session) => <button key={session.id} onClick={() => openSession(session)}>{session.title}</button>)}
          </div>}
        </header>

        <div className="content" ref={contentRef}>
          {messages.length === 0 ? (
            <section className="welcome">
              <div className="eyebrow"><span className="eyebrow-line" /> YOUR AI WORKSPACE <span className="eyebrow-line" /></div>
              <div className="orb-wrap"><div className="orb"><div className="orb-core" /></div></div>
              <h1>Think bigger.<br /><span>Build beyond.</span></h1>
              <p className="welcome-copy">Ask questions, write code, explore ideas and<br className="desktop-break" /> turn your thoughts into reality.</p>
              <div className="starter-grid">
                {starters.map((starter) => (
                  <button className="starter-card" key={starter.title} onClick={() => { setInput(starter.prompt); setComposerExpanded(true); inputRef.current?.focus(); }}>
                    <span className="starter-icon">{starter.icon}</span>
                    <strong>{starter.title}</strong>
                    <span className="starter-prompt">{starter.detail}</span>
                    <span className="card-arrow">↗</span>
                  </button>
                ))}
              </div>
            </section>
          ) : (
            <section className="conversation" aria-live="polite">
              {pendingTask && !loading && <div className="resume-task-banner"><div><strong>Unfinished task saved</strong><small>OMNIX can continue from your last request.</small></div><button type="button" onClick={resumePendingTask}>Resume task</button><button type="button" className="resume-dismiss" onClick={() => { setPendingTask(null); try { localStorage.removeItem("omnix-pending-task"); } catch {} }}>×</button></div>}
              {workspaceFiles.length > 0 && <div className="workspace-panel"><div className="workspace-panel-heading"><strong>OMNIX WORKSPACE</strong><span>{workspaceFiles.length} file{workspaceFiles.length === 1 ? "" : "s"}</span></div>{workspaceFiles.map((file) => <div className="workspace-file-row" key={file.path}><span>▤ {file.path}</span><button type="button" onClick={() => downloadWorkspaceFile(file)}>Download</button></div>)}</div>}
              <div className="conversation-heading">
                <span className="mini-mark"><img src="/omnix-core.svg" alt="OMNIX AI" className="omnix-avatar-image" /></span>
                <div><strong>OMNIX GPT</strong><small>{mode} mode</small></div>
              </div>
              {messages.map((message, index) => (
                <article className={"message " + message.role} key={index}>
                  {message.role === "assistant" && <div className="message-avatar"><img src="/omnix-core.svg" alt="OMNIX AI" className="omnix-avatar-image" /></div>}
                  <div className="message-body">
                    <div className="message-label">{message.role === "user" ? "YOU" : "OMNIX"}</div>
                    {message.role === "assistant" && message.activitySteps && <details className="activity-log">
                      <summary><span className="activity-summary-icon">✧</span> Completed task activity <span className="activity-summary-chevron">⌄</span></summary>
                      <ol>{message.activitySteps.map((step, stepIndex) => <li className="activity-done" key={stepIndex}><span className="activity-step-icon">✓</span><span>{step}</span></li>)}</ol>
                    </details>}
                    <div className="message-text">{message.role === "assistant" ? <MarkdownMessage content={message.content} /> : (message.displayContent || message.content)}</div>
                  </div>
                </article>
              ))}
              {loading && <div className="activity-live" aria-live="polite">
                <div className="activity-live-heading"><span className="activity-live-spark">✧</span><div><strong>OMNIX is working</strong><small>Live task activity</small></div><span className="activity-live-pulse" /></div>
                <ol>{activitySteps.map((step, stepIndex) => <li className={stepIndex < activityIndex ? "activity-done" : stepIndex === activityIndex ? "activity-current" : "activity-pending"} key={stepIndex}>
                  <span className="activity-step-icon">{stepIndex < activityIndex ? "✓" : stepIndex === activityIndex ? <i /> : "·"}</span><span>{step}</span>{stepIndex === activityIndex && <small>In progress</small>}
                </li>)}</ol>
              </div>}
              {error && <div className="error-box"><span>!</span>{error}<button onClick={() => void sendMessage(messages[messages.length - 1]?.content || "")}>Retry</button></div>}
              <div ref={endRef} />
            </section>
          )}
        </div>

        <div className={"composer-area " + (composerExpanded ? "composer-is-expanded" : "composer-is-collapsed")}>
          <div className="mode-row">{modes.map((item) => (
            <button key={item} type="button" className={"mode-chip " + (mode === item ? "selected" : "")} onClick={() => setMode(item)}>{item}</button>
          ))}</div>
          <form className="composer" onSubmit={onSubmit} onClick={() => { if (!composerExpanded) setComposerExpanded(true); }}>
            {attachments.length > 0 && <div className="attachment-list">{attachments.map((file, index) => (
              <span className="attachment-chip" key={file.name + index}>{file.name}<button type="button" onClick={(event) => { event.stopPropagation(); setAttachments((old) => old.filter((_, i) => i !== index)); }}>×</button></span>
            ))}</div>}
            <textarea ref={inputRef} value={input} onChange={(event) => setInput(event.target.value)} onFocus={() => setComposerExpanded(true)} onBlur={() => { window.setTimeout(() => { if (document.activeElement !== inputRef.current) setComposerExpanded(false); }, 120); }} onKeyDown={onKeyDown} placeholder="Message OMNIX GPT…" rows={composerExpanded ? 2 : 1} maxLength={12000} aria-label="Message OMNIX GPT" />
            {composerExpanded && <button className="composer-collapse" type="button" aria-label="Minimize composer" title="Minimize composer" onClick={(event) => { event.preventDefault(); event.stopPropagation(); setComposerExpanded(false); inputRef.current?.blur(); }}>⌄</button>}
            <div className="composer-footer">
              <div className="composer-tools">
                <button className="attach-button" type="button" aria-label="Attach files" title="Attach files" onClick={(event) => { event.stopPropagation(); setComposerExpanded(true); fileRef.current?.click(); }}>
                  <span aria-hidden="true">＋</span><span className="attach-label">Attach</span>
                </button>
                <input ref={fileRef} className="file-input" type="file" multiple accept=".txt,.md,.js,.jsx,.ts,.tsx,.py,.lua,.luau,.json,.css,.html,.htm,.csv,.xml,.yaml,.yml,.log,.sql,.sh" onChange={onFilesSelected} />
                <span className="auto-label">Auto</span>
                <span className="keyboard-hint">↵ Enter to send · Shift + Enter for a new line</span>
              </div>
              <div className="composer-actions">
                <button className="mic-button" type="button" aria-label="Focus message input" title="Voice input" onClick={(event) => { event.stopPropagation(); setComposerExpanded(true); inputRef.current?.focus(); }}>
                  <svg viewBox="0 0 24 24" aria-hidden="true"><rect x="9" y="2.5" width="6" height="12" rx="3"/><path d="M5.5 11.5a6.5 6.5 0 0 0 13 0M12 18v3M9 21h6"/></svg>
                </button>
                <button className="send-button" type="button" aria-label={input.trim() || attachments.length ? "Send message" : "Expand composer"} title={input.trim() || attachments.length ? "Send message" : "Expand composer"} disabled={loading} onClick={(event) => { event.stopPropagation(); if (input.trim() || attachments.length) void sendMessage(); else { setComposerExpanded(true); inputRef.current?.focus(); } }}>
                  {input.trim() || attachments.length ? "↑" : <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 12h1M7 8v8M11 4v16M15 8v8M19 10v4M23 12h-1"/></svg>}
                </button>
              </div>
            </div>
          </form>
          <div className="footer-note">
            <p className="disclaimer">OMNIX can make mistakes. Verify important information.</p>
            <p className="creator-credit">Made by <strong>Ivan James Espino</strong></p>
          </div>
        </div>
      </section>
    </main>
  );
}
