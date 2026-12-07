// app/api/agents/ant/route.ts
// ─── ANT pods — deterministic + optional AI enhancement ──────────────────────
// All real Arena data. Templates always work.
// AI (Gemini) enriches output only when GOOGLE_AI_KEY is available.

import { NextRequest, NextResponse } from 'next/server';
import { createClient }              from '@supabase/supabase-js';

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
);

const BASE = process.env.NEXT_PUBLIC_APP_URL || 'https://antcpu-ads.vercel.app';

const CORS = {
  'Access-Control-Allow-Origin':  '*',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type',
};

export async function OPTIONS() {
  return new NextResponse(null, { status: 200, headers: CORS });
}

// ── Pull real Arena data for context ─────────────────────────────────────────
async function getArenaContext(country: string) {
  const [{ data: topAds }, { data: countryAds }] = await Promise.all([
    supabase
      .from('ads').select('title, description, brand, points, share_count, category')
      .eq('status', 'active').order('points', { ascending: false }).limit(5),
    supabase
      .from('ads').select('title, brand, points')
      .eq('status', 'active').eq('country', country)
      .order('points', { ascending: false }).limit(3),
  ]);
  return { topAds: topAds || [], countryAds: countryAds || [] };
}

// ── Deterministic output builders per pod ────────────────────────────────────

function ant01(brand: string, type: string, country: string, topAds: any[]) {
  const topBrand = topAds[0]?.brand || 'Map of Pi';
  const topPts   = topAds[0]?.points || 0;
  return [
    `📡 ANT-01 — BRAND AWARENESS — ${brand.toUpperCase()}`,
    '',
    '1. ' + `${brand} is the go-to destination for ${type} in ${country} — trusted by the Pi Network community.`,
    '',
    '2. ' + `When Pi Network users in ${country} need ${type}, they find ${brand} on Map of Pi — verified, local, and ready to serve.`,
    '',
    '3. ' + `${brand} brings ${type} to the Pi economy. Join 148K+ sellers already on Map of Pi.`,
    '',
    '── Arena context ──',
    `Top performer right now: "${topBrand}" at ${topPts} pts — study their positioning.`,
    `Your goal: clear, specific, local. Generic claims lose to specific ones every time.`,
  ].join('\n');
}

function ant02(brand: string, type: string, country: string) {
  const h = (s: string) => s.length > 30 ? s.slice(0, 27) + '…' : s;
  const d = (s: string) => s.length > 90 ? s.slice(0, 87) + '…' : s;
  return [
    `🔍 ANT-02 — GOOGLE ADS — ${brand.toUpperCase()}`,
    '',
    'Ad Set 1:',
    `Headline: ${h(`${brand} — ${type} in ${country}`)}`,
    `Description: ${d(`Find ${type} on Map of Pi. Pay with Pi. Trusted by the Pi Network community in ${country}.`)}`,
    '',
    'Ad Set 2:',
    `Headline: ${h(`${type} — Pay with Pi`)}`,
    `Description: ${d(`${brand} accepts Pi payments. Browse ${type} on Map of Pi — 2.1M+ users, 148K sellers.`)}`,
    '',
    'Ad Set 3:',
    `Headline: ${h(`Map of Pi — ${country} Sellers`)}`,
    `Description: ${d(`${brand} is live on Map of Pi. Discover ${type} near you. KYC verified. Free to use.`)}`,
  ].join('\n');
}

function ant03(brand: string, type: string, country: string) {
  return [
    `📸 ANT-03 — INSTAGRAM — ${brand.toUpperCase()}`,
    '',
    'Post 1:',
    `Caption: ${brand} is live on Map of Pi 🗺️ Get your ${type} and pay with Pi. Tap the link to find us. 👇`,
    `CTA: Shop now on Map of Pi`,
    `Tags: #mapofpi #pinetwork #${country.toLowerCase().replace(/\s/g,'')} #picommerce #shopwithpi`,
    '',
    'Post 2:',
    `Caption: Real ${type}. Real Pi payments. ${brand} is building the Pi economy in ${country} one order at a time 🇳🇬⚡`,
    `CTA: Find us on Map of Pi`,
    `Tags: #mapofpi #pinetwork #picommunity #${type.toLowerCase().replace(/\s/g,'')} #pieconomy`,
  ].join('\n');
}

function ant04(brand: string, type: string, country: string) {
  return [
    `🐦 ANT-04 — TWITTER/X — ${brand.toUpperCase()}`,
    '',
    `1. ${brand} now accepts Pi payments for ${type} in ${country}. Find us on Map of Pi 🗺️ #mapofpi #pinetwork`,
    '',
    `2. Did you know 148,000+ sellers are on Map of Pi? ${brand} is one of them — ${type} in ${country}. #picommerce`,
    '',
    `3. Pi Network users in ${country}: ${brand} has ${type} ready for you. Pay with Pi. No bank needed. #mapofpi`,
    '',
    `4. The Pi economy is real. ${brand} proves it — ${type} available now on Map of Pi. #buildinpublic #pinetwork`,
    '',
    `5. Proud to be part of the Pi community in ${country}. ${brand} — ${type} — Map of Pi. Come find us 🙌 #picommunity`,
  ].join('\n');
}

function ant05(brand: string, type: string, country: string) {
  return [
    `👾 ANT-05 — REDDIT — ${brand.toUpperCase()}`,
    '',
    `Title: ${brand} is now accepting Pi for ${type} in ${country} — here's how it works`,
    '',
    `Body: Hey r/PiNetwork,`,
    '',
    `We just listed ${brand} on Map of Pi — a ${type} business based in ${country}.`,
    `We've been following the Pi ecosystem for a while and decided to take the leap.`,
    `Setup was straightforward — KYC verified, no bank account needed, live within a day.`,
    '',
    `We're now accepting Pi payments and showing up on the Map of Pi seller map.`,
    `If you're in ${country} and looking for ${type}, come find us.`,
    '',
    `Has anyone else here made the jump to accepting Pi? What's been your experience so far?`,
  ].join('\n');
}

function ant06(brand: string, type: string, country: string) {
  return [
    `🎬 ANT-06 — YOUTUBE SHORTS SCRIPT — ${brand.toUpperCase()}`,
    '',
    `[Scene 1 — 0-10s]`,
    `[On screen: "Did you know you can spend Pi right now?"]`,
    `Voiceover: "Pi Network users in ${country} — ${brand} is live on Map of Pi."`,
    '',
    `[Scene 2 — 10-35s]`,
    `[On screen: Show Map of Pi app, find ${brand} on the map]`,
    `Voiceover: "Browse ${type}, tap to order, pay with Pi. KYC verified. No bank needed."`,
    `[On screen: Pi payment confirmation screen]`,
    `Voiceover: "Real ${type}. Real Pi. Real fast."`,
    '',
    `[Scene 3 — 35-55s]`,
    `[On screen: Happy customer, ${brand} logo]`,
    `Voiceover: "${brand} — part of the Pi economy in ${country}."`,
    '',
    `[CTA — 55-60s]`,
    `[On screen: "Find us on Map of Pi → mapofpi.com"]`,
    `Voiceover: "Search ${brand} on Map of Pi today."`,
  ].join('\n');
}

function ant07(brand: string, type: string, country: string) {
  return [
    `🎵 ANT-07 — TIKTOK CONCEPT — ${brand.toUpperCase()}`,
    '',
    `Hook [0-3s]: "Wait — you can actually spend Pi on ${type} right now? 👀"`,
    '',
    `Scene 1 [3-12s]:`,
    `Open Map of Pi app. Search for ${brand} in ${country}.`,
    `[Text overlay: "148K+ sellers. Real shops. Real Pi."]`,
    '',
    `Scene 2 [12-25s]:`,
    `Browse ${type} at ${brand}. Add to order.`,
    `[Text overlay: "No bank account needed"]`,
    `Pi payment screen appears. Confirm.`,
    `[Text overlay: "Paid in Pi ✅"]`,
    '',
    `Scene 3 [25-45s]:`,
    `${type} arrives / service delivered. Reaction shot.`,
    `[Text overlay: "The Pi economy is already here"]`,
    '',
    `CTA [45-60s]: "Find ${brand} on Map of Pi → link in bio"`,
    `[Text overlay: "#mapofpi #pinetwork #${country.toLowerCase().replace(/\s/g,'')}"]`,
  ].join('\n');
}

function ant08(brand: string, type: string, country: string) {
  return [
    `📝 ANT-08 — SEO BLOG INTRO — ${brand.toUpperCase()}`,
    '',
    `H1: Find ${type} that accept Pi in ${country} — ${brand} on Map of Pi`,
    '',
    `Para 1:`,
    `The Pi Network marketplace is growing fast — and ${brand} is proof. Based in ${country}, ${brand} offers ${type} and accepts Pi payments through Map of Pi, the world's most-used Pi commerce platform. With 2.1M+ users and 148,000 verified sellers, Map of Pi makes it easy to find local businesses that accept Pi in your area.`,
    '',
    `Para 2:`,
    `Whether you're a Pi Network user looking to spend your Pi or a seller ready to tap into the Pi economy, ${brand} is a verified Map of Pi seller in ${country}. Search for ${type} on Map of Pi, find ${brand}, and complete your purchase with Pi — no bank account needed. The future of Pi commerce is already here.`,
    '',
    `Keywords: Pi Network marketplace, buy with Pi, Pi commerce, Map of Pi sellers, ${type} ${country}`,
  ].join('\n');
}

function ant09(brand: string, type: string, country: string) {
  return [
    `💬 ANT-09 — DISCORD ANNOUNCEMENT — ${brand.toUpperCase()}`,
    '',
    `📣 New Pi seller alert — ${country}!`,
    '',
    `${brand} is now live on Map of Pi 🗺️`,
    `They offer ${type} and accept Pi payments — KYC verified, no bank needed.`,
    '',
    `Find them on the Map of Pi seller map → mapofpi.com`,
    '',
    `Big shoutout to the Pi community in ${country} for supporting local sellers 🙌`,
    '',
    `Have you found any other great Pi sellers in your area lately? Drop them below 👇`,
  ].join('\n');
}

function ant10(brand: string, type: string, country: string) {
  return [
    `📧 ANT-10 — WELCOME EMAIL — ${brand.toUpperCase()}`,
    '',
    `Subject: Welcome to Map of Pi, ${brand} — your shop is live 🗺️`,
    '',
    `Hi ${brand} team,`,
    '',
    `Welcome to Map of Pi — the world's most-used Pi Network marketplace with 2.1M+ users and 148,000 verified sellers. Your ${type} shop in ${country} is now live and visible to Pi Network users in your area and beyond.`,
    '',
    `Your shop is now showing on the Map of Pi seller map. Pi Network users searching for ${type} in ${country} can find you, browse your offerings, and pay with Pi — no bank account needed on either side.`,
    '',
    `Your ANTCPU ADS antbots are already working for you — sharing your ad across the Arena network, earning points, and building your visibility. Share your Arena link to accelerate: antcpu-ads.vercel.app/arena. Every share earns 3 points and moves you up the leaderboard.`,
    '',
    `Welcome to the Pi economy.`,
    `— The ANTCPU ADS Team`,
  ].join('\n');
}

const POD_BUILDERS: Record<string, (brand: string, type: string, country: string, ctx: any) => string> = {
  'ant-01': (b, t, c, ctx) => ant01(b, t, c, ctx.topAds),
  'ant-02': (b, t, c)      => ant02(b, t, c),
  'ant-03': (b, t, c)      => ant03(b, t, c),
  'ant-04': (b, t, c)      => ant04(b, t, c),
  'ant-05': (b, t, c)      => ant05(b, t, c),
  'ant-06': (b, t, c)      => ant06(b, t, c),
  'ant-07': (b, t, c)      => ant07(b, t, c),
  'ant-08': (b, t, c)      => ant08(b, t, c),
  'ant-09': (b, t, c)      => ant09(b, t, c),
  'ant-10': (b, t, c)      => ant10(b, t, c),
};

// ── Optional AI enhancement ───────────────────────────────────────────────────
async function tryAIEnhancement(base: string, brand: string, type: string, country: string, pod: string): Promise<string | null> {
  const apiKey = process.env.GOOGLE_AI_KEY;
  if (!apiKey) return null;
  try {
    const prompt = `You are an ANTCPU ADS content enhancer. Improve this ${pod} output for ${brand} (${type}, ${country}). Keep the same structure. Make copy more specific, vivid, and conversion-focused. Output only the improved version — no commentary.\n\n${base}`;
    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-3.8-flash:generateContent?key=${apiKey}`,
      { method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ contents: [{ parts: [{ text: prompt }] }], generationConfig: { maxOutputTokens: 1000, temperature: 0.6 } }) }
    );
    const data = await res.json();
    return data.candidates?.[0]?.content?.parts?.[0]?.text || null;
  } catch { return null; }
}

export async function POST(req: NextRequest) {
  try {
    const { brand, type, country = 'Global', pod = 'ant-01', podName, podRole } = await req.json();

    if (!brand || !type) {
      return NextResponse.json({ error: 'brand and type are required' }, { status: 400, headers: CORS });
    }

    const podKey  = pod.toLowerCase();
    const builder = POD_BUILDERS[podKey] || POD_BUILDERS['ant-01'];
    const ctx     = await getArenaContext(country);

    // Always build deterministic output first
    const base = builder(brand, type, country, ctx);

    // Try AI enhancement — falls back to base silently if unavailable
    const enhanced = await tryAIEnhancement(base, brand, type, country, podName || podKey);
    const output   = enhanced || base;
    const aiUsed   = !!enhanced;

    return NextResponse.json({
      output,
      ai_enhanced: aiUsed,
      pod: podKey,
      arena_context: {
        top_ads:     ctx.topAds.length,
        country_ads: ctx.countryAds.length,
      },
    }, { headers: CORS });

  } catch (e: unknown) {
    const msg = e instanceof Error ? e.message : 'Unknown error';
    return NextResponse.json({ error: msg }, { status: 500, headers: CORS });
  }
}
