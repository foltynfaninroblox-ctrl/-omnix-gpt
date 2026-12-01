import { NextRequest, NextResponse } from "next/server";

export const runtime = "nodejs";

type ChatMessage = {
  role: "user" | "assistant";
  content: string;
};

const modeInstructions: Record<string, string> = {
  General: "Be a helpful, accurate, clear assistant. Explain uncertainty honestly.",
  Coding: "Act as a senior software engineer. Provide correct, secure, maintainable code, explain important decisions, and include setup instructions when useful.",
  Research: "Be a careful research assistant. Separate established facts from assumptions, structure findings, and never invent sources.",
  Creative: "Help with creative writing and brainstorming. Match the requested style while keeping the result original.",
  Math: "Solve mathematical problems carefully, show useful steps, and check calculations.",
  Roblox: "Act as an expert Roblox Studio Luau developer. Write complete, well-commented scripts and state exactly where each Script, LocalScript, or ModuleScript belongs. Prefer server-authoritative, exploit-resistant designs for the user's own experiences. Help with legitimate game development, debugging, admin tools, anti-cheat, and security testing. Do not provide scripts intended to exploit or cheat in games the user does not own, bypass anti-cheat, or harm other players.",
  Debugger: "Act as a careful debugging engineer. Identify likely root causes, ask for missing logs or code when needed, provide a minimal fix, explain why it works, and never claim code was tested unless it actually was."
};

export async function POST(request: NextRequest) {
  const apiKey = process.env.GROQ_API_KEY;
  if (!apiKey) {
    return NextResponse.json(
      { error: "Groq is not configured yet. Add GROQ_API_KEY to your Vercel server environment variables." },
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
    const upstream = await fetch("https://api.groq.com/openai/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${apiKey}`
      },
      body: JSON.stringify({
        model: process.env.GROQ_MODEL || "openai/gpt-oss-120b",
        max_tokens: 4096,
        messages: [
          {
            role: "system",
            content: `You are OMNIX GPT, an intelligent AI assistant. Current mode: ${mode}. ${modeInstructions[mode]} Be respectful, useful, and concise unless detail is requested. If a task is ambiguous, ask a focused clarification instead of guessing. Format code in fenced code blocks and label the language when known.`
          },
          ...cleanMessages
        ]
      }),
      signal: controller.signal,
      cache: "no-store"
    });

    const data = await upstream.json().catch(() => null);

    if (!upstream.ok) {
      const providerMessage =
        typeof data?.error?.message === "string" ? data.error.message : "The Groq API rejected the request.";
      console.error("Groq API error:", upstream.status, providerMessage);
      const status = upstream.status === 429 ? 429 : upstream.status === 401 ? 401 : 502;
      return NextResponse.json(
        {
          error: upstream.status === 401
            ? "Groq API key was rejected. Check GROQ_API_KEY in your Vercel environment variables."
            : upstream.status === 429
              ? "Groq's free usage limit was reached. Wait a little and try again."
              : providerMessage
        },
        { status }
      );
    }

    const reply = data?.choices?.[0]?.message?.content;
    if (typeof reply !== "string" || !reply.trim()) {
      return NextResponse.json({ error: "Groq returned an empty response. Please try again." }, { status: 502 });
    }

    return NextResponse.json({ reply });
  } catch (error) {
    const message = error instanceof Error && error.name === "AbortError"
      ? "Groq took too long to respond. Please try again."
      : "Could not connect to Groq. Check your deployment and try again.";
    return NextResponse.json({ error: message }, { status: 504 });
  } finally {
    clearTimeout(timeout);
  }
}
