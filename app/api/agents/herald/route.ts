// app/api/agents/herald/route.ts
// ─── Herald public endpoint — /agents/herald profile page ────────────────────
// POST { view } → fetches /api/herald → returns formatted queue summary

import { NextRequest, NextResponse } from 'next/server';

const BASE = process.env.NEXT_PUBLIC_APP_URL || 'https://antcpu-ads.vercel.app';

export async function POST(req: NextRequest) {
  try {
    const { view } = await req.json();

    const res  = await fetch(`${BASE}/api/herald`);
    const data = await res.json();

    if (!res.ok || data.error) {
      return NextResponse.json({ error: data.error || 'Herald unavailable' }, { status: 500 });
    }

    let output = '';

    if (!view || view === 'Challenger tiers') {
      const i = data.internship;
      if (!i) {
        output = 'No internship data available.';
      } else {
        const tiers = [
          { key: 'hard_d1',      label: '🔴 Day 1 stall (≤5%)',        count: i.counts?.hard_d1      ?? 0 },
          { key: 'hard_d2',      label: '🔴 Profile done (≤10%)',       count: i.counts?.hard_d2      ?? 0 },
          { key: 'soft',         label: '🟡 Some progress (15–24%)',    count: i.counts?.soft         ?? 0 },
          { key: 'light',        label: '🟢 Active, Week 1 incomplete', count: i.counts?.light        ?? 0 },
          { key: 'week2_unlock', label: '🔵 Week 2 unlock (25–29%)',    count: i.counts?.week2_unlock ?? 0 },
          { key: 'week2_push',   label: '🔵 Week 2 push (30–49%)',      count: i.counts?.week2_push   ?? 0 },
          { key: 'week3_push',   label: '🟣 Week 3 push (50–54%)',      count: i.counts?.week3_push   ?? 0 },
          { key: 'week4_push',   label: '🟣 Week 4 push (55–74%)',      count: i.counts?.week4_push   ?? 0 },
          { key: 'final_push',   label: '⭐ Final push (75–99%)',        count: i.counts?.final_push   ?? 0 },
          { key: 'complete_badge',label:'🏆 Complete — badge pending',  count: i.counts?.complete_badge ?? 0 },
        ];

        const active = tiers.filter(t => t.count > 0);
        const total  = tiers.reduce((s, t) => s + t.count, 0);

        output = [
          `✉️ HERALD — CHALLENGER NUDGE QUEUE`,
          `Cohort: ${i.cohort} · ${total} challenger${total !== 1 ? 's' : ''} in queue`,
          '',
          ...active.map(t => `${t.label}: ${t.count}`),
          ...(active.length === 0 ? ['All clear — no challengers need nudging right now.'] : []),
          '',
          '48hr cooldown active — Herald will not re-nudge until window clears.',
        ].join('\n');
      }
    } else if (view === 'ADS advertisers — no ad') {
      const list = data.noAd || [];
      output = [
        `✉️ HERALD — NO AD LIST`,
        `${list.length} advertiser${list.length !== 1 ? 's' : ''} signed up but haven't created an ad yet.`,
        '',
        ...list.slice(0, 10).map((u: any) => `→ ${u.name || u.email} (${u.brand_name || '—'})`),
        ...(list.length > 10 ? [`… and ${list.length - 10} more`] : []),
      ].join('\n');
    } else if (view === 'ADS advertisers — no shares') {
      const list = data.noShares || [];
      output = [
        `✉️ HERALD — NO SHARES LIST`,
        `${list.length} advertiser${list.length !== 1 ? 's' : ''} have an active ad with zero shares or clicks.`,
        '',
        ...list.slice(0, 10).map((u: any) => `→ ${u.name || u.email} — "${u.ad_title || '—'}"`),
        ...(list.length > 10 ? [`… and ${list.length - 10} more`] : []),
      ].join('\n');
    } else if (view === 'ADS advertisers — inactive') {
      const list = data.inactive || [];
      output = [
        `✉️ HERALD — INACTIVE LIST`,
        `${list.length} advertiser${list.length !== 1 ? 's' : ''} haven't been seen in 7+ days.`,
        '',
        ...list.slice(0, 10).map((u: any) => `→ ${u.name || u.email} (last seen: ${u.last_seen_at ? new Date(u.last_seen_at).toLocaleDateString() : 'never'})`),
        ...(list.length > 10 ? [`… and ${list.length - 10} more`] : []),
      ].join('\n');
    }

    return NextResponse.json({ output });

  } catch (e: unknown) {
    const msg = e instanceof Error ? e.message : 'Unknown error';
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
