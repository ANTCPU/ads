// app/api/agents/ledger/route.ts
// ─── Ledger public endpoint — /agents/ledger profile page ────────────────────
// POST { scope } → fetches /api/agents/feed → returns formatted snapshot
//
// v2 (Dec 2026):
//   — Challenger Activity scope added
//   — Cohort Health scope added
//   — version bumped to ADS_V06
// ─────────────────────────────────────────────────────────────────────────────

import { NextRequest, NextResponse } from 'next/server';

const BASE        = process.env.NEXT_PUBLIC_APP_URL  || 'https://antcpu-ads.vercel.app';
const AGENT_TOKEN = process.env.AGENT_TOKEN          || 'antcpu-agent-2026';

export async function POST(req: NextRequest) {
  try {
    const { scope } = await req.json();

    const res  = await fetch(`${BASE}/api/agents/feed?token=${AGENT_TOKEN}`);
    const data = await res.json();

    if (!res.ok || data.error)
      return NextResponse.json({ error: data.error || 'Ledger unavailable' }, { status: 500 });

    const { arena, today, leaderboard, brands, challengers, health } = data;
    let output = '';

    if (!scope || scope === 'Full Arena') {
      output = [
        '📊 LEDGER — FULL ARENA SNAPSHOT',
        `Updated: ${new Date().toLocaleTimeString()}`,
        '',
        '── Arena totals ──',
        `Active Ads:   ${arena.total_active_ads}`,
        `Total Users:  ${arena.total_users}`,
        `Top Ad:       ${arena.top_ad ? `"${arena.top_ad.title}" by ${arena.top_ad.brand} — ${arena.top_ad.points} pts` : '—'}`,
        '',
        '── Today ──',
        `Clicks today: ${today.clicks}`,
        `Shares today: ${today.shares}`,
        `Top clicked:  ${today.top_clicked_ad ? `"${today.top_clicked_ad.title}" (${today.top_clicked_ad.clicks_today} clicks)` : '—'}`,
        '',
        '── Challengers ──',
        `Active:       ${challengers?.total_active ?? '—'}`,
        `Avg progress: ${challengers?.avg_progress ?? '—'}%`,
        `Stalled:      ${challengers?.stalled ?? '—'}`,
        `Active today: ${challengers?.active_today ?? '—'}`,
      ].join('\n');

    } else if (scope === 'Today only') {
      output = [
        '📊 LEDGER — TODAY',
        `Clicks: ${today.clicks}`,
        `Shares: ${today.shares}`,
        `Top clicked: ${today.top_clicked_ad
          ? `"${today.top_clicked_ad.title}" by ${today.top_clicked_ad.brand} — ${today.top_clicked_ad.clicks_today} clicks`
          : 'No clicks yet today'}`,
      ].join('\n');

    } else if (scope === 'Top 10 brands') {
      const top10 = (brands || []).slice(0, 10);
      output = [
        '📊 LEDGER — TOP 10 BRANDS',
        '',
        ...top10.map((b: any, i: number) =>
          `${i + 1}. ${b.brand} — ${b.points} pts · ${b.ads} ad${b.ads !== 1 ? 's' : ''} · ${b.clicks} clicks · ${b.shares} shares`
        ),
      ].join('\n');

    } else if (scope === 'Membership breakdown') {
      const m = arena.membership || {};
      output = [
        '📊 LEDGER — MEMBERSHIP BREAKDOWN',
        '',
        ...Object.entries(m).map(([tier, count]) =>
          `${tier.charAt(0).toUpperCase() + tier.slice(1)}: ${count}`
        ),
      ].join('\n');

    } else if (scope === 'Challenger Activity') {
      const c = challengers || {};
      const byCohort = Object.entries(c.by_cohort || {})
        .map(([cohort, count]) => `  ${cohort}: ${count}`)
        .join('\n');
      const topPages = (c.top_pages || [])
        .map((p: any, i: number) => `  ${i + 1}. ${p.page} — ${p.count} visits`)
        .join('\n');
      output = [
        '📊 LEDGER — CHALLENGER ACTIVITY',
        '',
        `Total active:  ${c.total_active ?? '—'}`,
        `Avg progress:  ${c.avg_progress ?? '—'}%`,
        `Stalled (48h): ${c.stalled ?? '—'}`,
        `Active today:  ${c.active_today ?? '—'}`,
        '',
        '── By cohort ──',
        byCohort || '  No data',
        '',
        '── Top pages visited ──',
        topPages || '  No data',
      ].join('\n');

    } else if (scope === 'Cohort Health') {
      const c = challengers || {};
      const total    = c.total_active ?? 0;
      const stalled  = c.stalled ?? 0;
      const active   = c.active_today ?? 0;
      const healthy  = total - stalled;
      output = [
        '📊 LEDGER — COHORT HEALTH',
        '',
        `Total active:    ${total}`,
        `Active today:    ${active} (${total > 0 ? Math.round(active / total * 100) : 0}%)`,
        `Healthy:         ${healthy}`,
        `Stalled (48h+):  ${stalled} (${total > 0 ? Math.round(stalled / total * 100) : 0}%)`,
        `Avg progress:    ${c.avg_progress ?? '—'}%`,
        '',
        '── System health ──',
        `Pending review:  ${health?.pending_review ?? '—'}`,
        `Archived total:  ${health?.archived_total ?? '—'}`,
      ].join('\n');
    }

    return NextResponse.json({ output });

  } catch (e: unknown) {
    const msg = e instanceof Error ? e.message : 'Unknown error';
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
