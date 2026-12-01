# OMNIX GPT

A responsive AI chat workspace powered by the Groq API, with a bounded server-side tool-calling loop. Built with Next.js 14, React, TypeScript, and Tailwind CSS.

## Included

- Dark, crimson-accented responsive chat interface
- AI modes: General, Coding, Research, Creative, Math, Roblox, and Debugger
- Built-in specialist plugins, including Stickman Director for animated story scripts, storyboards, narration, captions, and video-generation prompts
- Server-side Groq Chat Completions integration\n- Autonomous task planning and allowlisted tools: arithmetic, text analysis, and checklist verification\n- Bounded tool-call loop with server-reported activity steps\n- Explicit limits: no arbitrary code execution, live web search, file mutation, or deployment tools are connected
- API key kept on the server; never exposed to browser JavaScript
- Local recent-chat titles (stored in the browser)
- Loading, retry, and provider-error states
- Mobile and desktop layouts
- Creator credit: Made by Ivan James Espino

## Requirements

- Node.js 20 or newer
- A Groq API key

## Run locally

1. Clone this repository.
2. Install dependencies:

   ```bash
   npm install
   ```

3. Copy `.env.example` to `.env.local`.
4. Set your real key in `.env.local`:

   ```env
   ANTHROPIC_API_KEY=your_real_key_here
   ANTHROPIC_MODEL=claude-sonnet-5-5
   ```

5. Start the development server:

   ```bash
   npm run dev
   ```

6. Open http://localhost:3000.

## Deploy to Vercel

1. Import this GitHub repository into Vercel.
2. Add `ANTHROPIC_API_KEY` under Project Settings → Environment Variables.
3. Optionally add `ANTHROPIC_MODEL` (defaults to `claude-sonnet-5-5`).
4. Deploy or redeploy the project.

Do not commit `.env.local`, paste API keys into frontend files, or share screenshots containing secrets. The `.env.example` file is only a placeholder.

## API

The frontend sends recent conversation messages to `POST /api/chat`. The server route calls the Groq-compatible Chat Completions API at `https://api.groq.com/openai/v1/chat/completions` with the secret key from the server environment. The route can call a bounded set of allowlisted tools and returns the final answer plus actual tool activity.

## Stickman Director plugin

Select **Plugins → Stickman Director** to create stick-figure stories and video plans. OMNIX first prepares a storyboard for approval, then creates scene-by-scene prompts, narration, captions, sound direction, and an editing order. The plugin does not render or export video by itself; an external video-generation tool is required for that final step.

## Current scope

This is the initial working chat foundation. Conversation titles are saved locally in the current browser; full account login, cloud-synced conversation history, file uploads, and a database are not included yet.
