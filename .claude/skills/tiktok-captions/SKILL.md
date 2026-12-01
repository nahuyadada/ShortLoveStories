---
name: tiktok-captions
description: Use when the owner asks for TikTok descriptions, captions, hashtags, a post kit, or YouTube titles/descriptions for a ShortyRom episode ("description for tiktok", "give me the caption for 004", "tiktok desc"), or when post files are missing after a render.
---

# TikTok captions for a ShortyRom episode

## Overview

Every finished episode keeps its captions in `episodes/<id>/out/tiktok.txt` (one block per part, with the
Kevin MacLeod music credit the CC BY license requires). Answer with copy-ready blocks, nothing else.

## Steps

1. **Find the episode.** The owner may say a number ("004"), a title ("Rainstorm", "One Wish"), or "this one"
   (the episode just made). `ls episodes/` maps numbers to folders; skip `_*` test folders.
2. **If `out/tiktok.txt` exists:** read it and reply with it.
3. **If it is missing** (long-form episode with `out/cuts.json`): add `post: { hooks: { 1: '…', 2: '…' }, tags: [...] }`
   to the spec (Part 1 hook = the video's hook; later parts = what the part is about, no spoilers of the ending),
   then run `node tools/post_kit.mjs episodes/<id>`. It works out each part's music credit from what actually
   plays in it, and also writes `partN-post.json` and `post-kit.md`. Commit and push.

## Reply format

For each part, one line `Part N` then a fenced code block with exactly:
```
<hook line with 1-2 emoji>
<"Part N+1 on my page 👀" | "Final part ♡ watch Part 1 first">
#fyp <hashtags> #partN
🎵 <music credit line from partN-credits.txt>
```
Then one line: turn ON "AI-generated content", and don't add a TikTok sound (the music is in the video).

## Rules

- Never post to TikTok and never upload to YouTube from this skill. Captions only.
- Never drop or shorten the music credit line; it is a license requirement.
- No links in TikTok captions. YouTube links only go in `post-kit.md` when the owner uploaded.
