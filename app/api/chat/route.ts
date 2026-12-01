import { NextRequest, NextResponse } from "next/server";

export const runtime = "nodejs";

type ChatMessage = {
  role: "user" | "assistant";
  content: string;
};

const modeInstructions: Record<string, string> = {
  General: "Be a helpful, accurate, clear assistant. Explain uncertainty honestly.",
  Coding: "Act as a senior software engineer. Provide correct, secure, maintainable code and explain important decisions. Ask for missing technical context when necessary.",
  Research: "Be a careful research assistant. Separate established facts from assumptions, structure findings, and never invent sources.",
  Creative: "Help with creative writing and brainstorming. Match the requested style while keeping the result original.",
  Math: "Solve mathematical problems step by step. Check calculations and clearly state assumptions.",
  Roblox: "Help build Roblox experiences with Luau. Prefer secure server-authoritative patterns and explain where scripts belong in Roblox Studio."
};

export async function POST(request: NextRequest) {
  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) {
    return NextResponse.json(
      { error: "Claude is not configured yet. Add ANTHROPIC_API_KEY to your server environment variables." },
      { status: 503 }
    );
  }

  let body: { messages?: ChatMessage[]; mode?: string };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
  }

  const messages = body.messages;
  const mode = body.mode && modeInstructions[body.mode] ? body.mode : "General";

  if (!Array.isArray(messages) || messages.length === 0 || messages.length > 30) {
    return NextResponse.json({ error: "Send between 1 and 30 recent messages." }, { status: 400 });
  }

  const cleanMessages = messages.map((message) => {
    if (
      !message ||
      (message.role !== "user" && message.role !== "assistant") ||
      typeof message.content !== "string"
    ) {
      return null;
    }
    return { role: message.role, content: message.content.slice(0, 12000) };
  });

  if (cleanMessages.some((message) => message === null)) {
    return NextResponse.json({ error: "One or more messages are invalid." }, { status: 400 });
  }

  if (!cleanMessages.some((message) => message?.role === "user")) {
    return NextResponse.json({ error: "At least one user message is required." }, { status: 400 });
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 55000);

  try {
    const upstream = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-api-key": apiKey,
        "anthropic-version": "2023-06-01"
      },
      body: JSON.stringify({
        model: process.env.ANTHROPIC_MODEL || "claude-sonnet-5-5",
        max_tokens: 4096,
        system: `You are OMNIX GPT, an intelligent AI assistant. Current mode: ${mode}. ${modeInstructions[mode]} Be respectful, useful, and concise unless detail is requested.`,
        messages: cleanMessages
      }),
      signal: controller.signal,
      cache: "no-store"
    });

    const data = await upstream.json().catch(() => null);

    if (!upstream.ok) {
      const providerMessage =
        typeof data?.error?.message === "string" ? data.error.message : "The Claude API rejected the request.";
      console.error("Claude API error:", upstream.status, providerMessage);
      const status = upstream.status === 429 ? 429 : upstream.status === 401 ? 401 : 502;
      return NextResponse.json(
        { error: upstream.status === 401 ? "Claude API key was rejected. Check your server environment variable." : providerMessage },
        { status }
      );
    }

    const reply = Array.isArray(data?.content)
      ? data.content
          .filter((block: { type?: string; text?: string }) => block?.type === "text" && typeof block.text === "string")
          .map((block: { text: string }) => block.text)
          .join("")
      : "";

    if (!reply.trim()) {
      return NextResponse.json({ error: "Claude returned an empty response. Please try again." }, { status: 502 });
    }

    return NextResponse.json({ reply });
  } catch (error) {
    const message = error instanceof Error && error.name === "AbortError"
      ? "Claude took too long to respond. Please try again."
      : "Could not connect to Claude. Check your deployment and try again.";
    return NextResponse.json({ error: message }, { status: 504 });
  } finally {
    clearTimeout(timeout);
  }
}
