import { NextRequest, NextResponse } from "next/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  const apiKey = process.env.GROQ_API_KEY;
  if (!apiKey) return NextResponse.json({ error: "OMNIX AI storyboard is not configured. Add GROQ_API_KEY in Vercel Environment Variables." }, { status: 503 });

  let body: { prompt?: string; duration?: number; format?: string; language?: string; style?: string };
  try { body = await request.json(); } catch { return NextResponse.json({ error: "Invalid request." }, { status: 400 }); }

  const prompt = typeof body.prompt === "string" ? body.prompt.trim().slice(0, 3000) : "";
  const duration = [30, 60, 90].includes(Number(body.duration)) ? Number(body.duration) : 30;
  const format = ["16:9", "1:1"].includes(String(body.format)) ? String(body.format) : "9:16";
  const language = typeof body.language === "string" ? body.language.slice(0, 40) : "English";
  const style = typeof body.style === "string" ? body.style.slice(0, 40) : "Cinematic";
  if (!prompt) return NextResponse.json({ error: "Describe the video you want to create first." }, { status: 400 });

  // Use Groq's lightweight, low-latency model by default. Owners can override it
  // with GROQ_MODEL in Vercel without changing application code.
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 30000);
  try {
    const upstream = await fetch("https://api.groq.com/openai/v1/chat/completions", {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${apiKey}` },
      body: JSON.stringify({
        model: process.env.GROQ_MODEL || "llama-3.1-8b-instant",
        temperature: 0.55,
        max_tokens: 3000,
        response_format: { type: "json_object" },
        messages: [
          {
            role: "system",
            content: "You are OMNIX, a fast professional video director. Return ONLY valid JSON with keys title, hook, narration, scenes. Create exactly 6 concise but visually specific scenes. Each scene: {number, seconds, location, action, camera, caption, narration, mood, sound}. Keep characters and visual continuity consistent. Divide the requested runtime across the six scenes. Captions are short. Narration must use the requested language. Never claim a rendered video file was created."
          },
          {
            role: "user",
            content: `Create a ${duration}-second ${format} video storyboard in ${language}, visual style: ${style}. Idea: ${prompt}. Give it a strong opening, clear progression and satisfying ending. Return JSON only.`
          }
        ]
      }),
      signal: controller.signal,
      cache: "no-store"
    });

    const data = await upstream.json().catch(() => null);
    if (!upstream.ok) {
      const message = data?.error?.message || "The AI provider rejected the storyboard request.";
      return NextResponse.json(
        { error: upstream.status === 429 ? "Groq's usage limit was reached. Try again later." : message },
        { status: upstream.status === 429 ? 429 : 502 }
      );
    }

    const raw = data?.choices?.[0]?.message?.content;
    if (typeof raw !== "string") return NextResponse.json({ error: "The AI returned no storyboard." }, { status: 502 });

    let storyboard;
    try { storyboard = JSON.parse(raw); } catch {
      return NextResponse.json({ error: "The AI returned an unreadable storyboard. Please try again." }, { status: 502 });
    }
    if (!storyboard || !Array.isArray(storyboard.scenes) || storyboard.scenes.length < 1) {
      return NextResponse.json({ error: "The storyboard was incomplete. Please try again." }, { status: 502 });
    }

    // Normalize the response so the UI always receives the expected fields.
    storyboard.scenes = storyboard.scenes.slice(0, 6).map((scene: any, index: number) => ({
      number: index + 1,
      seconds: Number(scene.seconds) || Math.round(duration / 6),
      location: String(scene.location || `Scene ${index + 1}`),
      action: String(scene.action || ""),
      camera: String(scene.camera || ""),
      caption: String(scene.caption || ""),
      narration: String(scene.narration || ""),
      mood: String(scene.mood || ""),
      sound: String(scene.sound || "")
    }));
    return NextResponse.json({ storyboard });
  } catch (error) {
    const timedOut = error instanceof Error && error.name === "AbortError";
    return NextResponse.json(
      { error: timedOut ? "OMNIX took too long to respond. Please try again." : "Could not connect to Groq." },
      { status: timedOut ? 504 : 502 }
    );
  } finally {
    clearTimeout(timeout);
  }
}
