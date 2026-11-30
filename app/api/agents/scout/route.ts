// app/api/agents/scout/route.ts
// ─── Scout public endpoint — /agents/scout profile page ──────────────────────
// POST { brand, email } → looks up active ad → returns score breakdown

import { NextRequest, NextResponse } from 'next/server';
import { createClient }              from '@supabase/supabase-js';

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
);

const MOMENTUM: [number, string, string][] = [
  [801, 'Champion territory', '🏆'],
  [401, 'Hot',                '🔥'],
  [151, 'Rising',             '📈'],
  [51,  'Building momentum',  '⚡'],
  [0,   'Getting started',    '🌱'],
];

const NEXT_ACTION: Record<string, string> = {
  'Getting started':    'Share your ad on WhatsApp to earn your first 3 pts',
  'Building momentum':  'Ask 5 people to react — reactions earn 2 pts each',
  'Rising':             'You\'re in the top 30% — boost your ad to jump to featured',
  'Hot':                'One more share push could make you country champion',
  'Champion territory': 'You\'re leading — keep sharing to defend your rank',
};

export async function POST(req: NextRequest) {
  try {
    const { brand, email } = await req.json();

    if (!brand || !email) {
      return NextResponse.json({ error: 'brand and email are required' }, { status: 400 });
    }

    const { data: ads } = await supabase
      .from('ads')
      .select('id, title, tier, points, rank_position, click_count, share_count, like_count, boost_count, reaction_count, status')
      .eq('email', email.trim().toLowerCase())
      .eq('status', 'active')
      .order('points', { ascending: false })
      .limit(5);

    if (!ads || ads.length === 0) {
      return NextResponse.json({
        output: [
          '🔭 SCOUT ANALYSIS',
          '',
          `No active ads found for ${brand} (${email}).`,
          '',
          '→ Head to /create-ad to submit your first ad to the Arena.',
        ].join('\n'),
      });
    }

    const topAd = ads[0];
    const pts   = topAd.points || 0;
    const [, momentumLabel, momentumIcon] = MOMENTUM.find(([min]) => pts >= min)!;
    const nextAction = NEXT_ACTION[momentumLabel] || 'Keep engaging to climb the ranks';

    const breakdown = [
      `Clicks:    ${topAd.click_count    || 0} × 3 = ${(topAd.click_count    || 0) * 3} pts`,
      `Shares:    ${topAd.share_count    || 0} × 5 = ${(topAd.share_count    || 0) * 5} pts`,
      `Likes:     ${topAd.like_count     || 0} × 2 = ${(topAd.like_count     || 0) * 2} pts`,
      `Boosts:    ${topAd.boost_count    || 0} × 5 = ${(topAd.boost_count    || 0) * 5} pts`,
      `Reactions: ${topAd.reaction_count || 0} × 1 = ${(topAd.reaction_count || 0) * 1} pts`,
    ];

    const output = [
      `🔭 SCOUT ANALYSIS — ${brand.toUpperCase()}`,
      '',
      `Ad: "${topAd.title}"`,
      `Tier: ${topAd.tier} · Rank: #${topAd.rank_position || '—'} · Points: ${pts}`,
      '',
      `${momentumIcon} Momentum: ${momentumLabel}`,
      '',
      '── Score breakdown ──',
      ...breakdown,
      `Total: ${pts} pts`,
      '',
      '── Next action ──',
      `→ ${nextAction}`,
      ...(ads.length > 1 ? [
        '',
        `── Other active ads (${ads.length - 1} more) ──`,
        ...ads.slice(1).map(a => `· "${a.title}" — ${a.points || 0} pts · #${a.rank_position || '—'}`),
      ] : []),
    ].join('\n');

    return NextResponse.json({ output });

  } catch (e: unknown) {
    const msg = e instanceof Error ? e.message : 'Unknown error';
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
