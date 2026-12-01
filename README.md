# OMNIX GPT

A responsive AI chat workspace powered by the DeepSeek API. Built with Next.js 14, React, TypeScript, and Tailwind CSS.

## Included

- Dark, crimson-accented responsive chat interface
- AI modes: General, Coding, Research, Creative, Math, and Roblox
- Server-side DeepSeek Chat Completions integration
- API key kept on the server; never exposed to browser JavaScript
- Local recent-chat titles (stored in the browser)
- Loading, retry, and provider-error states
- Mobile and desktop layouts
- Creator credit: Made by Ivan James Espino

## Requirements

- Node.js 20 or newer
- A DeepSeek API key

## Run locally

1. Clone this repository.
2. Install dependencies:

   ```bash
   npm install
   ```

3. Copy `.env.example` to `.env.local`.
4. Set your real key in `.env.local`:

   ```env
   DEEPSEEK_API_KEY=your_real_key_here
   DEEPSEEK_MODEL=deepseek-chat
   ```

5. Start the development server:

   ```bash
   npm run dev
   ```

6. Open http://localhost:3000.

## Deploy to Vercel

1. Import this GitHub repository into Vercel.
2. Add `DEEPSEEK_API_KEY` under Project Settings → Environment Variables.
3. Optionally add `DEEPSEEK_MODEL` (defaults to `deepseek-chat`).
4. Deploy or redeploy the project.

Do not commit `.env.local`, paste API keys into frontend files, or share screenshots containing secrets. The `.env.example` file is only a placeholder.

## API

The frontend sends recent conversation messages to `POST /api/chat`. The server route calls `https://api.deepseek.com/chat/completions` with the secret key from the server environment and returns the assistant reply.

## Current scope

This is the initial working chat foundation. Conversation titles are saved locally in the current browser; full account login, cloud-synced conversation history, file uploads, and a database are not included yet.
