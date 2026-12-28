# antcpu.io Internship Challenge — Brand Knowledge Base

## Identity
- Name: antcpu Internship Challenge
- Slug: internship
- Icon: 🔭
- Color: #00ff88
- Tagline: "31 days. Real roles. Real CV."
- URL: antcpu.io

## What It Is
A monthly global internship challenge. Free. Online. No experience required.
The application process IS the internship — every checkpoint earns a real job title.

## Current Cohort
- December 2026 — Day 7, Week 1, Explorer phase
- 19 challengers active
- 9 countries
- January cohort opens Jan 1 2027

## Tracks
- 💻 Developer — real PRs on live Vercel codebase, real users, real traffic
- 📣 Marketing — grow antcpu, real campaigns, real analytics

## Progress Gates
- 5% — Register → 👤 Registered
- 10% — Complete Profile → 🤖 AI Tool User
- 25% — Submit Week 1 → 🔭 Explorer
- 50% — Submit Week 2 → ⚡ Creator
- 75% — Submit Week 3 → 🤝 Collaborator
- 95% — Team Activity → 🚀 Leader
- 100% — Final Submission → 🏆 Intern

## What Challengers Earn
- Real job titles at every checkpoint
- CV line items backed by real work
- References from 55% onwards
- Public portfolio
- Internship at 100% (top performers)
- antcpu Builders Network membership

## Stats
- 31 days per cohort
- 5 hours/week commitment
- 100% remote and global
- Free always

## January Cohort Images
- Banner: amandaland/Cohorts/jan-2027-banner (Cloudinary)
- Square: amandaland/Cohorts/jan-2027-square (Cloudinary)

## Tone
Bold, direct, global. Speaks to ambitious learners who want proof not certificates.

## CTAs
- antcpu.io
- antcpu.io/apply
- antcpu.io/leaderboard
- antcpu.io/next

## W1D1 — Day 1 Task: Meet the ANTCPU Agent

Every challenger's first task is the same regardless of track.
No setup required. No page navigation. Just open the agent.

Entry point: antcpu-ads.vercel.app/agents/mac

### Mobile path (phone — fast, 3 steps)
1. Open ANTCPU Agent → say your name and what you're building
2. Agent drafts your Arena ad — approve or edit in one tap
3. Ad goes live → share your Arena profile link
✓ W1D1 complete — progress ticks to 10%

### Desktop path (full brief — same outcome + more)
1. Open ANTCPU Agent
2. Answer: name · brand · what you do · URL · image (optional)
3. Agent drafts ad + 3 platform copy snippets
4. Review → approve → live
5. Copy your platform posts for social
✓ W1D1 complete — progress ticks to 10% + social content ready

### What gets written to Supabase on completion
- challengers.w1d1_completed = true
- challengers.w1d1_completed_at = timestamp
- challengers.arena_ad_id = new ad UUID
- ads.source_agent = 'antcpu-agent'
- ads.challenger_id = challenger UUID

### What gets logged to Discord
🤖 W1D1 Complete
Challenger: {name} · {track} · {country}
Ad: "{title}" → {url}
Image: {cloudinary_url or 'logo fallback'}
Status: live / pending_review
Duration: {minutes}
Improvement note: {any friction observed}

### Progress gate this unlocks
5%  → Registered (apply page)
10% → W1D1 complete (this task) → title: 🤖 AI Tool User

### January cohort note
First weekly cohort. W1D1 = Jan 1 2027.
This is the first time challengers have a real guided Day 1 task.
Everything above needs to be live before Jan 1.
