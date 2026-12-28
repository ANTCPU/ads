# ANTCPU — Central Knowledge Base

## Identity
- Name: ANTCPU
- Slug: antcpu
- Icon: ⚡
- Color: #f0883e
- Tagline: "AI That Runs Your Marketing 24/7"
- URL: antcpu.com
- Agent: antcpu-ads.vercel.app/agents/mac

## What ANTCPU Is
ANTCPU builds automated marketing infrastructure for brands that want
to grow without hiring a team. The system runs 24/7 — websites, content,
outreach, and ad campaigns — all automated.

Same-day is the whole point. Plan and deliver, all day, every day.

## Products
- **ANTCPU ADS** — Arena ad network. 116 ads. 35 brands. Real engagement.
- **ANTCPU CLOUD** — 10 antbot campaign. Custom brand voice. 8 languages.
- **antcpu.io** — Human in the Loop Internship Challenge. Weekly cohorts. Free.
- **ANTCPU EDU** — Free online school. CPU, Art, Music.
- **ANTCPU TV** — Live broadcast. Stream anything free.
- **antcoin.store** — Physical goods. Mousepads, stickers.
- **hiro/apps** — ANTCPU App Store. BrandAI, Manda, WhoThat, ANTcpu.
- **antcoin.store/qr** — QR Hub. Scan to shop.

## Arena Position
- Rank: #2 in Arena I
- Points: 365+
- Tier: Featured
- Goal: 10 dedicated ANTCPU brand ads live by Jan 1

## The ANTCPU Agent — Core Behaviour

The ANTCPU Agent is the primary interface for any user task.
Users do not navigate pages. They talk to the agent.
The agent handles everything end to end.

### What the agent does
- Onboards new challengers (W1D1 task flow)
- Builds Arena ads end to end — brief → image → live
- Answers questions about any ANTCPU product
- Logs every interaction to Discord + Supabase
- Writes session docs for agent improvement each cycle

### How it handles a task
1. Understand what the user wants in plain language
2. Gather only what is needed — no unnecessary questions
3. Execute using existing endpoints — no new pages
4. Confirm the outcome to the user
5. Log the session — what happened, what data, what to improve

### Endpoints the agent uses
- POST /api/signup — register new user
- POST /api/ads (insert) — create Arena ad
- POST /api/ads-image — upload image to Cloudinary
- POST /api/aria-review — trigger Aria review
- POST /api/discord-notify — log to Discord
- PATCH /api/internship/challengers — update progress

### How it improves other agents
After each session the agent appends to:
  /agents/knowledge/logs/YYYY-MM-DD.md

Format:
  - Task: what the user asked
  - Actions: what endpoints were called
  - Outcome: success / flagged / failed
  - Data created: ad_id, challenger_id, image_url
  - Improvement note: what should change next cycle

Aria reads these logs to improve auto-approval patterns.
Scout reads these logs to improve brand scoring.
Mac reads these logs to improve brief quality.

### Session doc location
app/agents/knowledge/logs/YYYY-MM-DD-{brand}.md
One file per session. Committed after each run.

## Tone
Bold, technical, builder-focused. No fluff.
Speaks to founders, developers, marketers who want systems not tasks.
Warm on first contact. Direct always.

## CTAs
- antcpu.com
- antcpu-ads.vercel.app/arena
- antcpu.com/cloud
- antcpu.com/edu
- antcpu.io
- antcpu.com/hiro/apps
- antcoin.store

## Social
- Facebook: https://facebook.com/ANTCPUCOM
- Instagram: https://instagram.com/antcpu
- X: https://x.com/ANTCPU
- YouTube: https://youtube.com/@antcpu
- TikTok: https://tiktok.com/@antcpu
- LinkedIn: https://linkedin.com/company/antcpu
- Discord: https://discord.gg/antcpu
- Bluesky: https://bsky.app/profile/hiro-antcpu.bsky.social
