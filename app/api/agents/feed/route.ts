// app/api/agents/feed/route.ts
// ─── Agent Feed — Arena + Challenger data snapshot ────────────────────────────
// Token-gated GET — returns full Arena state for agent context.
// Used by: Ledger (analytics), admin agent panel, future SDK.
//
// v2 (Dec 2026):
//   — challengers block added — active count, avg progress, stalled, active today
//   — page_views challenger activity — top pages visited by challengers
//   — feeds Ledger 'Challenger Activity' scope
// ─────────────────────────────────────────────────────────────────────────────

import { NextRequest, NextResponse }     from 'next/server';
import { createClient }                  from '@supabase/supabase-js';
import { AGENT_REGISTRY, ARENA_CONTEXT } from '../../../lib/agents';

const supabase    = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
);
const AGENT_TOKEN = process.env.AGENT_TOKEN || 'antcpu-agent-2026';
const BASE_URL    = process.env.NEXT_PUBLIC_APP_URL || 'https://antcpu-ads.vercel.app';

export async function GET(req: NextRequest) {
  const token = req.nextUrl.searchParams.get('token');
  if (token !== AGENT_TOKEN)
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const todayStart = new Date();
  todayStart.setHours(0, 0, 0, 0);
  const todayISO = todayStart.toISOString();

  const [
    { data: ads },
    { data: signups },
    { data: systemAds },
    { data: pendingAds },
    { data: archivedAds },
    { data: todayClicks },
    { data: todayShares },
    { data: challengerRows },
    { data: challengerViews },
    health,
  ] = await Promise.all([
    supabase.from('ads').select('*').eq('status', 'active').order('points', { ascending: false }),
    supabase.from('ad_signups').select('email, brand_name, status, points, membership_tier, created_at').order('created_at', { ascending: false }).limit(20),
    supabase.from('ads').select('id, title, brand, points, share_count, click_count, image_url').eq('is_system', true).order('points', { ascending: false }),
    supabase.from('ads').select('id, brand, title, created_at').eq('status', 'pending_review'),
    supabase.from('ads').select('id').eq('status', 'archived'),
    supabase.from('ad_clicks').select('ad_id, created_at').gte('created_at', todayISO),
    supabase.from('ad_shares').select('ad_id, created_at').gte('created_at', todayISO),
    supabase.from('challengers').select('handle, cohort, track, progress_pct, status, last_seen_at')
      .eq('status', 'active')
      .not('profile_type', 'eq', 'team')
      .not('profile_type', 'eq', 'founder'),
    supabase.from('page_views').select('handle, visitor_type, cohort, page, ts')
      .eq('visitor_type', 'challenger')
      .order('ts', { ascending: false })
      .limit(100),
    fetch(`${BASE_URL}/api/internship/health`, { cache: 'no-store' })
      .then(r => r.ok ? r.json() : null).catch(() => null),
  ]);

  // ── Arena ─────────────────────────────────────────────────
  const totalAds   = ads?.length || 0;
  const totalUsers = signups?.length || 0;
  const topAd      = ads?.[0] || null;

  const clicksByAd: Record<string, number> = {};
  (todayClicks || []).forEach((c: any) => {
    clicksByAd[c.ad_id] = (clicksByAd[c.ad_id] || 0) + 1;
  });
  const topClickedAdId = Object.entries(clicksByAd).sort((a, b) => b[1] - a[1])[0]?.[0] || null;
  const topClickedAd   = topClickedAdId ? (ads || []).find((a: any) => a.id === topClickedAdId) : null;

  const membershipBreakdown: Record<string, number> = {
    trial: 0, member: 0, rising: 0, veteran: 0, champion: 0, subscriber: 0,
  };
  (signups || []).forEach((s: any) => {
    const tier = s.membership_tier || 'trial';
    membershipBreakdown[tier] = (membershipBreakdown[tier] || 0) + 1;
  });

  const leaderboard = (ads || []).slice(0, 5).map((a: any, i: number) => ({
    rank: i + 1, brand: a.brand, title: a.title,
    points: a.points || 0, clicks: a.click_count || 0,
    shares: a.share_count || 0, tier: a.tier,
    is_system: a.is_system || false, has_image: !!a.image_url,
  }));

  const brandMap: Record<string, { ads: number; points: number; clicks: number; shares: number }> = {};
  (ads || []).forEach((a: any) => {
    if (!brandMap[a.brand]) brandMap[a.brand] = { ads: 0, points: 0, clicks: 0, shares: 0 };
    brandMap[a.brand].ads++;
    brandMap[a.brand].points += a.points      || 0;
    brandMap[a.brand].clicks += a.click_count || 0;
    brandMap[a.brand].shares += a.share_count || 0;
  });
  const brands = Object.entries(brandMap)
    .map(([brand, stats]) => ({ brand, ...stats }))
    .sort((a, b) => b.points - a.points);

  const withImage    = (ads || []).filter((a: any) => !!a.image_url).length;
  const withoutImage = totalAds - withImage;

  // ── Challenger analytics ──────────────────────────────────
  const now  = Date.now();
  const rows = challengerRows ?? [];
  const views = challengerViews ?? [];

  const cohortCounts: Record<string, number> = {};
  rows.forEach((c: any) => {
    cohortCounts[c.cohort] = (cohortCounts[c.cohort] || 0) + 1;
  });

  const avgProgress = rows.length
    ? Math.round(rows.reduce((s: number, c: any) => s + (c.progress_pct ?? 0), 0) / rows.length)
    : 0;

  const stalled = rows.filter((c: any) => {
    const hrs = c.last_seen_at ? (now - new Date(c.last_seen_at).getTime()) / 3600000 : 9999;
    return hrs > 48 && (c.progress_pct ?? 0) < 25;
  }).length;

  const activeToday = rows.filter((c: any) =>
    c.last_seen_at && (now - new Date(c.last_seen_at).getTime()) < 86400000
  ).length;

  const pageCount: Record<string, number> = {};
  views.forEach((v: any) => { pageCount[v.page] = (pageCount[v.page] || 0) + 1; });
  const topPages = Object.entries(pageCount)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5)
    .map(([page, count]) => ({ page, count }));

  // ── Response ──────────────────────────────────────────────
  return NextResponse.json({
    status:    'ok',
    timestamp: new Date().toISOString(),
    agent: {
      id:      'antcpu-agent',
      version: 'ADS_V06',
      roster:  AGENT_REGISTRY.map(a => ({ id: a.id, name: a.name, icon: a.icon, role: a.role })),
      context: ARENA_CONTEXT,
    },
    arena: {
      total_active_ads: totalAds,
      total_users:      totalUsers,
      top_ad: topAd ? {
        brand: topAd.brand, title: topAd.title, points: topAd.points,
        clicks: topAd.click_count, shares: topAd.share_count, tier: topAd.tier,
      } : null,
      membership: membershipBreakdown,
    },
    today: {
      clicks: todayClicks?.length || 0,
      shares: todayShares?.length || 0,
      top_clicked_ad: topClickedAd ? {
        brand:        (topClickedAd as any).brand,
        title:        (topClickedAd as any).title,
        clicks_today: clicksByAd[(topClickedAd as any).id] || 0,
      } : null,
    },
    leaderboard,
    brands,
    image_readiness: {
      with_image: withImage, without_image: withoutImage,
      pct_ready:  totalAds > 0 ? Math.round((withImage / totalAds) * 100) : 0,
    },
    health: {
      pending_review:   pendingAds?.length  || 0,
      archived_total:   archivedAds?.length || 0,
      system_ads_total: systemAds?.length   || 0,
    },
    challengers: {
      total_active: rows.length,
      avg_progress: avgProgress,
      stalled,
      active_today: activeToday,
      by_cohort:    cohortCounts,
      top_pages:    topPages,
    },
    recent_signups: signups || [],
    internship: health ? {
      status:              health.status,
      calendar:            health.calendar,
      presence:            health.presence,
      cohort_overview:     health.cohort,
      needs_attention:     health.ai?.needs_attention     ?? [],
      recommended_actions: health.ai?.recommended_actions ?? [],
      ai_context:          health.ai?.context             ?? [],
    } : null,
  });
}
