// app/api/agents/mac/route.ts
// ─── Mac — deterministic campaign generator ───────────────────────────────────
// No LLM. Uses Arena data patterns + template engine.
// Input: brand brief → Output: structured campaign copy
// Scales to any user count — zero external API dependency.

import { NextRequest, NextResponse } from 'next/server';
import { createClient }              from '@supabase/supabase-js';

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
);

const CORS = {
  'Access-Control-Allow-Origin':  '*',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type',
};

export async function OPTIONS() {
  return new NextResponse(null, { status: 200, headers: CORS });
}

// ── Tone modifiers ────────────────────────────────────────────────────────────
const TONE_CONFIG: Record<string, {
  opener: string; cta: string; hashStyle: string; linkedinOpen: string;
}> = {
  'Casual & friendly':   { opener: 'Hey!',          cta: 'Check it out →',       hashStyle: 'fun',    linkedinOpen: 'Excited to share'         },
  'Professional':        { opener: '',               cta: 'Learn more →',         hashStyle: 'pro',    linkedinOpen: 'We\'re proud to announce'  },
  'Bold & energetic':    { opener: '🔥',             cta: 'Get in now →',         hashStyle: 'hype',   linkedinOpen: 'Big news'                  },
  'Community-focused':   { opener: 'Our community',  cta: 'Join us →',            hashStyle: 'local',  linkedinOpen: 'Together we\'re building'  },
  'Inspirational':       { opener: 'Every journey',  cta: 'Start yours today →',  hashStyle: 'inspo',  linkedinOpen: 'The future belongs to'     },
};

const HASHTAG_SETS: Record<string, string[]> = {
  fun:   ['#PiNetwork', '#MapOfPi', '#PiCommerce', '#ShopWithPi', '#CryptoLocal'],
  pro:   ['#PiNetwork', '#PiCommerce', '#BlockchainCommerce', '#MapOfPi', '#Web3'],
  hype:  ['#PiNetwork', '#MapOfPi', '#PiArena', '#CryptoNow', '#BuildInPublic'],
  local: ['#PiNetwork', '#MapOfPi', '#PiCommunity', '#LocalFirst', '#PiSellers'],
  inspo: ['#PiNetwork', '#MapOfPi', '#PiEconomy', '#FutureOfCommerce', '#Pi'],
};

// ── Pull top performing ads for pattern matching ──────────────────────────────
async function getTopAds(category?: string) {
  const query = supabase
    .from('ads')
    .select('title, description, tier, points, share_count, click_count, category')
    .eq('status', 'active')
    .order('points', { ascending: false })
    .limit(20);

  const { data } = await query;
  return data || [];
}

// ── Build positioning from brief ──────────────────────────────────────────────
function buildPositioning(brand: string, product: string, audience: string, goal: string): string {
  const goalLower = goal.toLowerCase();
  if (goalLower.includes('order') || goalLower.includes('buy') || goalLower.includes('purchase'))
    return `${brand} makes it easy for ${audience} to get ${product} — fast, trusted, and payable with Pi.`;
  if (goalLower.includes('traffic') || goalLower.includes('visit') || goalLower.includes('foot'))
    return `${brand} is where ${audience} discover ${product} — right on Map of Pi.`;
  if (goalLower.includes('aware') || goalLower.includes('know') || goalLower.includes('discover'))
    return `${brand} brings ${product} to ${audience} — powered by the Pi Network.`;
  return `${brand} connects ${audience} with ${product} through the power of Pi commerce.`;
}

// ── Build Arena ad title (max 80 chars) ───────────────────────────────────────
function buildTitle(brand: string, product: string, tone: string): string {
  const templates = [
    `${brand} — ${product} on Map of Pi`,
    `Get ${product} from ${brand} — Pay with Pi`,
    `${brand} is Live in the Arena — ${product}`,
    `Discover ${brand}: ${product} for the Pi Community`,
  ];
  const idx = tone === 'Bold & energetic' ? 2
            : tone === 'Professional'     ? 1
            : tone === 'Community-focused'? 3
            : 0;
  const title = templates[idx];
  return title.length > 80 ? title.slice(0, 77) + '…' : title;
}

// ── Build Arena description (max 200 chars) ───────────────────────────────────
function buildDescription(product: string, audience: string, goal: string): string {
  const desc = `${product} for ${audience}. ${goal.charAt(0).toUpperCase() + goal.slice(1)}. Accept Pi payments — join 148K+ sellers on Map of Pi.`;
  return desc.length > 200 ? desc.slice(0, 197) + '…' : desc;
}

export async function POST(req: NextRequest) {
  try {
    const { brand, product, audience, goal, tone = 'Casual & friendly' } = await req.json();

    if (!brand || !product || !goal) {
      return NextResponse.json(
        { error: 'brand, product and goal are required' },
        { status: 400, headers: CORS }
      );
    }

    const tc       = TONE_CONFIG[tone] || TONE_CONFIG['Casual & friendly'];
    const tags     = HASHTAG_SETS[tc.hashStyle].join(' ');
    const topAds   = await getTopAds();
    const topAd    = topAds[0];
    const avgPts   = topAds.length
      ? Math.round(topAds.reduce((s, a) => s + (a.points || 0), 0) / topAds.length)
      : 0;

    const positioning = buildPositioning(brand, product, audience, goal);
    const arenaTitle  = buildTitle(brand, product, tone);
    const arenaDesc   = buildDescription(product, audience, goal);

    // Twitter/X — max 280
    const tweet = `${tc.opener ? tc.opener + ' ' : ''}${brand} is now live in the ANTCPU ADS Arena. ${product} for ${audience}. ${tc.cta} ${tags}`.slice(0, 280);

    // WhatsApp — conversational
    const whatsapp = `Hey! Check out ${brand} on Map of Pi — ${product}. ${goal}. ${tc.cta} antcpu-ads.vercel.app/arena`.slice(0, 160);

    // LinkedIn — professional
    const linkedin = `${tc.linkedinOpen} ${brand}'s campaign in the ANTCPU ADS Arena.\n\n${product} — built for ${audience}.\n\n${positioning}\n\n${tc.cta} antcpu-ads.vercel.app/arena`.slice(0, 300);

    // Recommended next pod based on goal
    const goalLower = goal.toLowerCase();
    const nextPod = goalLower.includes('video') || goalLower.includes('youtube') ? 'ANT-06 (YouTube Shorts)'
      : goalLower.includes('tiktok') || goalLower.includes('gen z')              ? 'ANT-07 (TikTok)'
      : goalLower.includes('google') || goalLower.includes('search')             ? 'ANT-02 (Google Ads)'
      : goalLower.includes('instagram') || goalLower.includes('photo')           ? 'ANT-03 (Instagram)'
      : goalLower.includes('email')                                              ? 'ANT-10 (Email)'
      : goalLower.includes('community') || goalLower.includes('discord')         ? 'ANT-09 (Discord)'
      : 'ANT-01 (Brand Awareness)';

    const output = [
      `🤖 MAC CAMPAIGN BRIEF — ${brand.toUpperCase()}`,
      '',
      '── Positioning ──',
      positioning,
      '',
      '── Arena Ad Title ──',
      arenaTitle,
      '',
      '── Arena Ad Description ──',
      arenaDesc,
      '',
      '── Twitter / X ──',
      tweet,
      '',
      '── WhatsApp ──',
      whatsapp,
      '',
      '── LinkedIn ──',
      linkedin,
      '',
      '── Arena Intelligence ──',
      `Top ad right now: "${topAd?.title || '—'}" — ${topAd?.points || 0} pts`,
      `Arena average: ${avgPts} pts across ${topAds.length} active ads`,
      `Your target: beat ${avgPts} pts to enter the top half`,
      '',
      '── Next Step ──',
      `→ Submit your Arena ad at /create-ad`,
      `→ Run ${nextPod} for more platform copy`,
      `→ Share 3× in the first 24hrs to build early momentum`,
    ].join('\n');

    return NextResponse.json({ output }, { headers: CORS });

  } catch (e: unknown) {
    const msg = e instanceof Error ? e.message : 'Unknown error';
    return NextResponse.json({ error: msg }, { status: 500, headers: CORS });
  }
}
