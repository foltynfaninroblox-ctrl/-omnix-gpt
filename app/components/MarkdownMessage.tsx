"use client";

import { ReactNode, useState } from "react";

function inline(text: string): ReactNode[] {
  const parts = text.split(/(\*\*[^*]+\*\*|`[^`]+`|\*[^*]+\*)/g);
  return parts.map((part, i) => {
    if (part.startsWith("**") && part.endsWith("**")) return <strong key={i}>{part.slice(2, -2)}</strong>;
    if (part.startsWith("`") && part.endsWith("`")) return <code className="inline-code" key={i}>{part.slice(1, -1)}</code>;
    if (part.startsWith("*") && part.endsWith("*")) return <em key={i}>{part.slice(1, -1)}</em>;
    return part;
  });
}

function CodeArtifact({ code, language, filename }: { code: string; language: string; filename: string }) {
  const [expanded, setExpanded] = useState(false);
  const [copied, setCopied] = useState(false);
  const languageExtensions: Record<string, string> = { javascript: "js", typescript: "ts", tsx: "tsx", jsx: "jsx", python: "py", html: "html", css: "css", json: "json", bash: "sh", shell: "sh", sql: "sql", markdown: "md", yaml: "yml", rust: "rs", java: "java", csharp: "cs", "c++": "cpp", go: "go", ruby: "rb", php: "php", lua: "lua", luau: "luau" };\n  const extension = languageExtensions[language.toLowerCase()] || (filename.split(".").pop() || "txt");
  const safeName = filename.replace(/[^a-zA-Z0-9._-]/g, "_");
  function download() {
    const blob = new Blob([code], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = safeName.includes(".") ? safeName : safeName + "." + extension;
    document.body.appendChild(link); link.click(); link.remove(); URL.revokeObjectURL(url);
  }
  async function copy() {
    try { await navigator.clipboard.writeText(code); setCopied(true); window.setTimeout(() => setCopied(false), 1600); }
    catch { setCopied(false); }
  }
  return (
    <div className="code-artifact">
      <button type="button" className="code-artifact-main" onClick={() => setExpanded(value => !value)} aria-expanded={expanded}>
        <span className="code-artifact-icon" aria-hidden="true">▤</span>
        <span className="code-artifact-meta"><strong>{safeName}</strong><small>{language.toUpperCase()} · Script file</small></span>
        <span className="code-artifact-chevron">{expanded ? "⌃" : "⌄"}</span>
      </button>
      <div className="code-artifact-actions">
        <button type="button" onClick={download} aria-label={"Download " + safeName} title="Download file">↓</button>
        <button type="button" onClick={() => void copy()} aria-label="Copy script" title="Copy script">{copied ? "✓" : "▢"}</button>
      </div>
      {expanded && <pre className="code-artifact-preview"><code>{code}</code></pre>}
    </div>
  );
}

function CodeBlock({ code, language }: { code: string; language: string }) {
  const [copied, setCopied] = useState(false);
  async function copy() {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    } catch {
      setCopied(false);
    }
  }
  return (
    <div className="md-code">
      <div className="md-code-head">
        <span>{language || "CODE"}</span>
        <button type="button" onClick={() => void copy()} aria-label="Copy code">{copied ? "✓ Copied" : "▢ Copy"}</button>
      </div>
      <pre><code>{code}</code></pre>
    </div>
  );
}

export default function MarkdownMessage({ content }: { content: string }) {
  const lines = content.replace(/\r\n/g, "\n").split("\n");
  const blocks: ReactNode[] = [];
  let i = 0;

  while (i < lines.length) {
    const line = lines[i];
    if (!line.trim()) { i++; continue; }

    const fence = line.match(/^\s*```\s*([\w.+-]*)(.*)$/);
    if (fence) {
      const language = fence[1] || "code";
      const attributes = fence[2] || "";
      const filenameMatch = attributes.match(/(?:filename|file|title)=[\"']([^\"']+)[\"']/i);
      i++;
      const codeLines: string[] = [];
      while (i < lines.length && !/^\s*```\s*$/.test(lines[i])) codeLines.push(lines[i++]);
      if (i < lines.length) i++;
      const code = codeLines.join("\n");
      // Convert complete files into individual downloadable cards when the model names them
      // either in the fence (filename="...") or in a heading immediately above the fence.
      const contextStart = Math.max(0, i - codeLines.length - 5);
      const contextEnd = Math.max(0, i - codeLines.length);
      const contextLines = lines.slice(contextStart, contextEnd).reverse();
      const filenamePatterns = [
        /(?:filename|file|title)\s*[:=]\s*["'`]?([^"'\u0060\s]+\.[a-z0-9]{1,8})/i,
        /^\s*\*{0,2}([A-Za-z0-9_./-]+\.[a-z0-9]{1,8})\*{0,2}\s*$/i,
        /\b([A-Za-z0-9_./-]+\.(?:html?|css|js|jsx|ts|tsx|py|lua|luau|json|md|sql|sh|yml|yaml))\b/i
      ];
      const contextualName = contextLines.map(value => {
        for (const pattern of filenamePatterns) {
          const match = value.match(pattern);
          if (match?.[1]) return match[1].replace(/^["'`]|["'`]$/g, "");
        }
        return null;
      }).find(Boolean);
      const filename = filenameMatch?.[1] || contextualName;
      // Every fenced code block becomes its own downloadable file card.
      const defaultNames: Record<string, string> = {
        lua: "SprintDoubleJump.lua", luau: "Script.luau",
        html: "index.html", css: "style.css",
        javascript: "script.js", js: "script.js",
        typescript: "script.ts", ts: "script.ts",
        tsx: "page.tsx", jsx: "App.jsx",
        python: "main.py", py: "main.py",
        json: "data.json", bash: "script.sh", shell: "script.sh",
        sql: "query.sql", markdown: "README.md", yaml: "config.yml"
      };
      const inferred = defaultNames[language.toLowerCase()] || ("code." + (language.toLowerCase() || "txt"));
      const finalFilename = filename || inferred;
      blocks.push(<CodeArtifact key={blocks.length} code={code} language={language} filename={finalFilename} />);
      continue;
    }

    if (/^\s*\|?.+\|.+\|?\s*$/.test(line) && i + 1 < lines.length && /^\s*\|?\s*:?-{2,}:?\s*(\|\s*:?-{2,}:?\s*)+\|?\s*$/.test(lines[i + 1])) {
      const parseRow = (row: string) => row.trim().replace(/^\|/, "").replace(/\|$/, "").split("|").map(cell => cell.trim());
      const headers = parseRow(line);
      i += 2;
      const rows: string[][] = [];
      while (i < lines.length && lines[i].includes("|") && lines[i].trim()) rows.push(parseRow(lines[i++]));
      blocks.push(
        <div className="md-table-wrap" key={blocks.length}><table className="md-table"><thead><tr>{headers.map((cell, n) => <th key={n}>{inline(cell)}</th>)}</tr></thead><tbody>{rows.map((row, r) => <tr key={r}>{headers.map((_, c) => <td key={c}>{inline(row[c] || "")}</td>)}</tr>)}</tbody></table></div>
      );
      continue;
    }

    const heading = line.match(/^\s*(#{1,4})\s+(.+)$/);
    if (heading) {
      const level = heading[1].length;
      const text = heading[2];
      const Tag = (level === 1 ? "h2" : level === 2 ? "h3" : "h4") as "h2" | "h3" | "h4";
      blocks.push(<Tag className="md-heading" key={blocks.length}>{inline(text)}</Tag>);
      i++;
      continue;
    }

    if (/^\s*(---+|___+|\*\*\*+)\s*$/.test(line)) {
      blocks.push(<hr className="md-rule" key={blocks.length} />);
      i++;
      continue;
    }

    const listMatch = line.match(/^\s*([-*+] |\d+\. )(.*)$/);
    if (listMatch) {
      const ordered = /^\s*\d+\./.test(line);
      const items: ReactNode[] = [];
      while (i < lines.length) {
        const match = lines[i].match(/^\s*([-*+] |\d+\. )(.*)$/);
        if (!match || /^\s*\d+\./.test(lines[i]) !== ordered) break;
        items.push(<li key={items.length}>{inline(match[2])}</li>);
        i++;
      }
      blocks.push(ordered ? <ol className="md-list" key={blocks.length}>{items}</ol> : <ul className="md-list" key={blocks.length}>{items}</ul>);
      continue;
    }

    const paragraph: string[] = [];
    while (i < lines.length && lines[i].trim() && !/^\s*(```|#{1,4}\s|[-*+] |\d+\. |---+\s*$)/.test(lines[i])) {
      paragraph.push(lines[i].trim());
      i++;
    }
    blocks.push(<p className="md-paragraph" key={blocks.length}>{paragraph.map((part, n) => <span key={n}>{n > 0 && <br />}{inline(part)}</span>)}</p>);
  }

  return <div className="markdown-content">{blocks}</div>;
}
