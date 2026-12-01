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

    const fence = line.match(/^\s*```\s*([\w.+-]*)\s*$/);
    if (fence) {
      const language = fence[1] || "code";
      i++;
      const codeLines: string[] = [];
      while (i < lines.length && !/^\s*```\s*$/.test(lines[i])) codeLines.push(lines[i++]);
      if (i < lines.length) i++;
      blocks.push(<CodeBlock key={blocks.length} code={codeLines.join("\n")} language={language} />);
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
