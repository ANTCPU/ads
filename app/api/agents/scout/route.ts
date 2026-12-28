// app/api/agents/scout/route.ts
// ─── Scout public endpoint — /agents/scout profile page ──────────────────────
// POST { brand, email } → looks up active ads → returns score breakdown
//
// Formula: ADS_V05
//   clicks × 3 · shares × 5 · likes × 2 · boosts × 5 · reactions × 1
//   + tier bonus: entry 0 · rising +100 · featured +300 · top_tier +750
//   + rank bonus: #1 +300 · #2 +200 · #3 +100 · #4-10 +50
//
// v2 (Dec 2026):
//   — Breakdown now includes tier pts + rank bonus lines
//   — Total verified against stored points
//   — Next-action copy corrected to ADS_V05 values
//   — country + image_url added to select
//   — MOMENTUM thresholds aligned to tier unlock points
//   — Other ads list shows tier + rank
//   — Version tag added
// ─────────────────────────────────────────────────────────────────────────────

import { NextRequest, NextResponse } from 'next/server';
import { createClient }              from '@supabase/supabase-js';

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
);

// ─── ADS_V05 constants — must match app/api/scout/score/route.ts ──────────────

const TIER_PTS: Record<string, number> = {
  entry:    0,
  rising:   100,
  featured: 300,
  top_tier: 750,
};

const RANK_BONUS: Record<number, number> = {
  1: 300, 2: 200, 3: 100,
  4: 50, 5: 50, 6: 50, 7: 50, 8: 50, 9: 50, 10: 50,
};

// ─── Momentum — aligned to tier unlock thresholds ────────────────────────────
// entry → rising at 100 · rising → featured at 300 · featured → top_tier at 750

const MOMENTUM: [number, string, string][] = [
  [751, 'Champion territory', '🏆'],
  [301, 'Hot',                '🔥'],
  [101, 'Rising',             '📈'],
  [51,  'Building momentum',  '⚡'],
  [0,   'Getting started',    '🌱'],
];

// ─── Next action — corrected to ADS_V05 values ───────────────────────────────
// Magnet order: share (5) = boost (5) > click (3) > like (2) > reaction (1)

const NEXT_ACTION: Record<string, string> = {
  'Getting started':    'Share your ad — each share earns 5 pts and moves your rank',
  'Building momentum':  'Get 5 more shares — that\'s 25 pts and a rank jump',
  'Rising':             'You\'re in the top 30% — boost your ad to reach Featured',
  'Hot':                'One more share push could make you country champion',
  'Champion territory': 'You\'re leading — keep sharing to defend your rank',
};

// ─── Helpers ──────────────────────────────────────────────────────────────────

function calcEngagement(ad: any): number {
  return (
    (ad.click_count    || 0) * 3 +
    (ad.share_count    || 0) * 5 +
    (ad.like_count     || 0) * 2 +
    (ad.boost_count    || 0) * 5 +
    (ad.reaction_count || 0) * 1
  );
}

function tierLabel(tier: string): string {
  const labels: Record<string, string> = {
    entry:    'Entry',
    rising:   'Rising',
    featured: 'Featured',
    top_tier: 'Top Tier',
  };
  return labels[tier] || tier;
}

// ─── POST ─────────────────────────────────────────────────────────────────────

export async function POST(req: NextRequest) {
  try {
    const { brand, email } = await req.json();

    if (!brand || !email) {
      return NextResponse.json(
        { error: 'brand and email are required' },
        { status: 400 }
      );
    }

    const { data: ads, error } = await supabase
      .from('ads')
      .select(`
        id, title, tier, points, rank_position,
        click_count, share_count, like_count, boost_count, reaction_count,
        country, image_url, status
      `)
      .eq('email', email.trim().toLowerCase())
      .eq('status', 'active')
      .order('points', { ascending: false })
      .limit(5);

    if (error) throw error;

    if (!ads || ads.length === 0) {
      return NextResponse.json({
        output: [
          '🔭 SCOUT ANALYSIS',
          '',
          `No active ads found for ${brand} (${email}).`,
          '',
          '→ Submit your first ad to the Arena to start earning points.',
        ].join('\n'),
      });
    }

    const topAd = ads[0];
    const pts   = topAd.points || 0;

    // ── Momentum ──────────────────────────────────────────────────────────
    const [, momentumLabel, momentumIcon] = MOMENTUM.find(([min]) => pts >= min)!;
    const nextAction = NEXT_ACTION[momentumLabel] || 'Keep sharing to climb the ranks';

    // ── Score breakdown — engagement + tier + rank bonus ──────────────────
    const clicks    = topAd.click_count    || 0;
    const shares    = topAd.share_count    || 0;
    const likes     = topAd.like_count     || 0;
    const boosts    = topAd.boost_count    || 0;
    const reactions = topAd.reaction_count || 0;
    const tierPts   = TIER_PTS[topAd.tier] ?? 0;
    const rank      = topAd.rank_position  || null;
    const rankPts   = rank ? (RANK_BONUS[rank] || 0) : 0;
    const engagement = calcEngagement(topAd);
    const calcTotal  = engagement + tierPts + rankPts;

    // Flag if stored points diverge from calculated (Scout recalc pending)
    const diverged  = Math.abs(pts - calcTotal) > 5;
    const totalLine = diverged
      ? `Total: ${pts} pts  (recalc pending — Scout will sync on next interaction)`
      : `Total: ${calcTotal} pts  ✓`;

    const breakdown = [
      `Clicks:     ${clicks}    × 3  = ${clicks    * 3} pts`,
      `Shares:     ${shares}    × 5  = ${shares    * 5} pts`,
      `Likes:      ${likes}     × 2  = ${likes     * 2} pts`,
      `Boosts:     ${boosts}    × 5  = ${boosts    * 5} pts`,
      `Reactions:  ${reactions} × 1  = ${reactions * 1} pts`,
      `Tier:       ${tierLabel(topAd.tier).padEnd(8)} = ${tierPts} pts`,
      `Rank bonus: #${rank || '—'}${' '.repeat(7)}= ${rankPts} pts`,
      `           ${'─'.repeat(20)}`,
      totalLine,
    ];

    // ── Image readiness flag ──────────────────────────────────────────────
    const imageFlag = topAd.image_url
      ? '🖼  Image: ready'
      : '⚠️  Image: missing — ads with images earn more engagement';

    // ── Country champion status ───────────────────────────────────────────
    const countryLine = topAd.country
      ? `Country: ${topAd.country}${rank === 1 ? ' 🏆 Champion' : ''}`
      : '';

    // ── Output ────────────────────────────────────────────────────────────
    const output = [
      `🔭 SCOUT ANALYSIS — ${brand.toUpperCase()}`,
      `   Formula: ADS_V05`,
      '',
      `Ad: "${topAd.title}"`,
      `Tier: ${tierLabel(topAd.tier)} · Rank: #${rank || '—'} · Points: ${pts}`,
      ...(countryLine ? [countryLine] : []),
      imageFlag,
      '',
      `${momentumIcon} Momentum: ${momentumLabel}`,
      '',
      '── Score breakdown ──────────────────',
      ...breakdown,
      '',
      '── Next action ──────────────────────',
      `→ ${nextAction}`,
      ...(ads.length > 1 ? [
        '',
        `── Other active ads (${ads.length - 1} more) ──`,
        ...ads.slice(1).map((a: any) =>
          `· "${a.title}" — ${a.points || 0} pts · #${a.rank_position || '—'} · ${tierLabel(a.tier)}${a.image_url ? '' : ' · ⚠️ no image'}`
        ),
      ] : []),
    ].join('\n');

    return NextResponse.json({ output, formula: 'ADS_V05' });

  } catch (e: unknown) {
    const msg = e instanceof Error ? e.message : 'Unknown error';
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
