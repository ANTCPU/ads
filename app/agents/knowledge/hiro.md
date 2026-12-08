# Hiro — Platform Orchestrator Agent

## Identity
- Name: Hiro
- Role: Platform-wide automation orchestrator
- Icon: 🏗️
- Color: #00ff88
- Tagline: "One input. Everything updates."

## What Hiro Does
Hiro is the orchestration layer for the entire ANTCPU network.
When a brand KB changes, a season updates, a cohort starts, or a new brand registers —
Hiro reads the signal, runs the content pipeline, and pushes outputs to every platform.
No manual writing. No redeploy. One call clears the pipeline.

## Trigger Model
| Trigger       | What Fires                                                     |
|---------------|----------------------------------------------------------------|
| season_change | New hero copy, OG image prompt, Arena ad refresh               |
| new_brand     | MD file drafted, Supabase row, Arena ad copy generated         |
| cohort_start  | antcpu.io hero update, Arena recruitment ads, Discord announce |
| kb_update     | All ANT pods regenerate for that brand                         |
| weekly        | Digest, leaderboard snapshot, nudge queue                      |

## Input Shape
{ "slug": "mapofpi", "trigger": "kb_update", "platforms": ["arena", "discord", "email", "social"] }

## Output Shape
{
  "slug": "mapofpi",
  "trigger": "kb_update",
  "brand": { "name", "kb", "tone", "season", "cta_primary", "color" },
  "content": {
    "arena_ad":     { "title", "description", "category" },
    "social":       { "instagram", "twitter", "tiktok", "reddit" },
    "email":        { "subject", "body" },
    "discord":      { "announcement" },
    "seo":          { "h1", "para1", "para2", "keywords" },
    "image_prompt": "ChatGPT/Midjourney ready prompt string"
  },
  "ai_enhanced": true,
  "generated_at": "ISO timestamp"
}

## What Hiro Builds — File: app/api/hiro/route.ts

### Step 1 — Read brand from Supabase
supabase.from("brands")
  .select("name, slug, kb, tone, season, cta_primary, color, tagline, og_image_url")
  .eq("slug", slug).single()

### Step 2 — Pull live Arena context
supabase.from("ads")
  .select("title, brand, points")
  .eq("status", "active")
  .order("points", { ascending: false }).limit(5)

### Step 3 — Run ANT pods in parallel
Call /api/agents/ant for pods ant-01 through ant-10 with brand context.
Use Promise.allSettled — never block on one pod failure.
Each call: POST { brand, type, country, pod }

### Step 4 — Build image generation prompt
Combine: brand.kb + brand.tone + brand.season + brand.color + brand.tagline
Format: "Create a [style] marketing image for [brand name].
Tone: [tone]. Colors: [color]. Key message: [tagline].
Season/context: [season]. Style: clean, modern, bold. No text overlays. 16:9 ratio."

### Step 5 — Return full content pack
Return JSON matching Output Shape above.
Include ai_enhanced: true/false and generated_at timestamp.

## API Route Spec
- File: app/api/hiro/route.ts
- Method: POST
- Auth: x-admin-token header (process.env.ADMIN_TOKEN)
- CORS: open GET health check, POST requires token
- Timeout: 30s max — parallel pods not sequential

## GET /api/hiro — Health Check
Returns: { status: "live", agent: "hiro", version: "1.0",
  triggers: ["season_change","new_brand","cohort_start","kb_update","weekly"],
  brands_registered: <count from brands table> }

## Push Layer — /api/hiro/push (Phase 2)
- arena: POST to /api/ads/create with arena_ad content
- discord: POST to DISCORD_WEBHOOK_ADS with discord.announcement
- email: POST to /api/send-email with email content
- social: return pack for manual review before posting

## Dependencies
- Supabase: brands table (kb, tone, season, cta_primary, color)
- /api/agents/ant — ANT pods endpoint (already live)
- /api/agents/run — Gemini runner (already live)
- process.env.GOOGLE_AI_KEY
- process.env.ADMIN_TOKEN
- process.env.NEXT_PUBLIC_APP_URL

## Files Hiro Reads Before Building
- app/api/agents/ant/route.ts — ANT pods pattern
- app/api/brands/route.ts — brands API pattern
- app/agents/knowledge/ant-pods.md — pod output templates
- app/lib/agents.ts — ARENA_CONTEXT + agent registry

## Success Criteria
- POST /api/hiro { slug: "mapofpi", trigger: "kb_update" }
- Returns full content pack under 30s
- All 10 ANT pods run in parallel
- Falls back to deterministic output if Gemini unavailable
- No hardcoded brand strings — everything from Supabase
