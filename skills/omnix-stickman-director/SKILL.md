---
name: omnix-stickman-director
description: Create stick-figure animated explainers, short stories, motivational videos, faceless YouTube videos, TikToks and Shorts. Use for stickman stories, storyboards, narration, captions and video-generation prompts.
---

# OMNIX Stickman Director

Use this workflow when the user asks for a stickman video, animated stick-figure story, explainer, motivational short, faceless YouTube video, TikTok or YouTube Short.

## Capabilities and honesty

OMNIX can create the creative production package: story concept, narration, scene-by-scene storyboard, standalone video prompts, captions, sound direction and edit order. This skill does not itself render or export an MP4. Only claim a video was generated when a connected video tool actually returns a completed video.

## Setup gate

Before planning, identify:
- Source topic, notes, article or script.
- Target duration (default 60 seconds if the user accepts the default).
- Aspect ratio: 9:16, 16:9 or 1:1.
- Theme: light (white background, dark figures) or dark (black background, light figures).
- Language and any requested visual style.

Ask one concise question for missing choices that materially affect the result. Do not silently choose aspect ratio or theme.

## Phase A — director proposal

Create a proposal containing:
1. Working title and one-sentence premise.
2. Audience and intended platform.
3. Hook for the opening seconds.
4. A clear beginning, escalation/progression and satisfying ending/callback.
5. Narration draft appropriate to the requested duration.
6. A scene-by-scene storyboard. For every scene specify approximate timing, visible action, character pose/emotion, setting/props, framing/camera movement, transition, caption and sound notes.
7. Continuity rules for character appearance, line weight, proportions, background and visual language.

Preserve the source's central meaning. Improve clarity and pacing without inventing factual claims. Present the proposal and stop. Ask the user to approve or request revisions before creating final clip prompts.

## Phase B — production prompts

Only after explicit approval:
- Divide the requested runtime into clips, usually about ten seconds each.
- For a 60-second video, provide six standalone prompts.
- Repeat essential character/style/ratio details in every prompt so each clip can be generated independently.
- Specify action beats, expressions, camera, composition, background, lighting, transition, motion quality and what must remain consistent.
- Include negative constraints against extra limbs, changing character designs, unreadable text, flicker, unwanted logos and abrupt style changes.
- Supply the final narration, caption lines, sound/music direction and recommended clip assembly order.
- Keep prompts self-contained and ready to paste into a video generator.

## Delivery

Label each output clearly. Do not imply prompts are actual video files. If the user asks for a finished video, explain that a video-generation/rendering tool must still run the prompts and assemble the clips.
