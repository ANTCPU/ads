# Agent Session Logs

One file per session. Format: YYYY-MM-DD-{brand}.md

Each log records:
- Task: what the user asked
- Actions: endpoints called
- Outcome: success / flagged / failed
- Data: ad_id, challenger_id, image_url
- Improvement note: what to change next cycle

Agents read these logs each cycle to improve.
Aria → approval patterns
Scout → scoring gaps
Mac → brief quality
