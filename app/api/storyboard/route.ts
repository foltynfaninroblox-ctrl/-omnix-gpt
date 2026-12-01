import { NextRequest, NextResponse } from "next/server";

export const runtime = "nodejs";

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

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 50000);
  try {
    const upstream = await fetch("https://api.groq.com/openai/v1/chat/completions", {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${apiKey}` },
      body: JSON.stringify({
        model: process.env.GROQ_MODEL || "openai/gpt-oss-120b",
        temperature: 0.65,
        max_tokens: 5000,
        response_format: { type: "json_object" },
        messages: [
          { role: "system", content: "You are OMNIX, a professional general-purpose AI video director. Turn any user idea into an original production-ready storyboard. Return ONLY valid JSON with keys title, hook, narration, scenes. scenes must be an array of 6 to 12 objects. Each scene object: {number, seconds, location, action, camera, caption, narration, mood, sound}. Keep characters, wardrobe, environment and visual style consistent across scenes. Make each scene visually specific and filmable, with clear subject movement, camera framing and lighting. Captions are short readable phrases. Narration must match the selected language. Do not claim that a rendered video file has been created." },
          { role: "user", content: `Create a ${duration}-second ${format} video storyboard in ${language}, visual style: ${style}. User's video idea: ${prompt}. Divide the runtime across 6-12 scenes. Include a compelling opening, coherent progression and satisfying ending. Return JSON only.` }
        ]
      }),
      signal: controller.signal,
      cache: "no-store"
    });
    const data = await upstream.json().catch(() => null);
    if (!upstream.ok) {
      const message = data?.error?.message || "The AI provider rejected the storyboard request.";
      return NextResponse.json({ error: upstream.status === 429 ? "Groq's usage limit was reached. Try again later." : message }, { status: upstream.status === 429 ? 429 : 502 });
    }
    const raw = data?.choices?.[0]?.message?.content;
    if (typeof raw !== "string") return NextResponse.json({ error: "The AI returned no storyboard." }, { status: 502 });
    let storyboard;
    try { storyboard = JSON.parse(raw); } catch { return NextResponse.json({ error: "The AI returned an unreadable storyboard. Please try again." }, { status: 502 }); }
    if (!storyboard || !Array.isArray(storyboard.scenes) || storyboard.scenes.length < 1) return NextResponse.json({ error: "The storyboard was incomplete. Please try again." }, { status: 502 });
    return NextResponse.json({ storyboard });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error && error.name === "AbortError" ? "Storyboard generation timed out." : "Could not connect to Groq." }, { status: 504 });
  } finally { clearTimeout(timeout); }
}
