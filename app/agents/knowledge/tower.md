# Tower — Strategic Forecasting Agent

## Identity
- Name: Tower
- Slug: tower
- Icon: 🗼
- Color: #5BB8F5
- Role: Strategic Forecasting
- Status: coming-soon
- Category: analytics

## What Tower Does
Tower looks further ahead than any other agent.
It parses baseline data from all agents and session logs,
identifies what is working and what is stalling,
and produces the strategic direction for the next cycle.

## Data Sources
- /agents/knowledge/logs/ — all session logs
- /agents/knowledge/radar.md — competitive patterns
- /api/stats — Arena trends over time
- /api/internship/health — challenger momentum
- /api/agents/feed — Ledger snapshot

## What It Produces
- Arena trajectory forecast: points to Arena II, ETA
- Build priority recommendation: what to build next
- Drop detection: what is stalling and why
- Challenger momentum forecast: who will graduate
- Monthly strategic report → repo doc + Discord

## Output Location
- /agents/knowledge/tower-report-YYYY-MM.md
- Discord: #tower monthly digest
- Feeds back into antcpu.md for next cycle improvement

## Report Format
  # Tower Report — YYYY-MM
  
  ## Arena Trajectory
  Current: {points} / 10,000
  Velocity: {pts/week}
  ETA to Arena II: {date}
  
  ## What Is Working
  - {pattern} → {evidence}
  
  ## What Is Stalling
  - {pattern} → {evidence} → {recommended fix}
  
  ## Build Priority
  1. {highest impact item} — {why}
  2. {second item} — {why}
  3. {third item} — {why}
  
  ## Challenger Forecast
  On track to graduate: {n}
  At risk: {n} — {recommended action}
  
  ## Next Cycle
  - {one thing to start}
  - {one thing to stop}
  - {one thing to improve}
