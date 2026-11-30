// app/api/agents/mac/route.ts
// ─── Mac public form endpoint — /agents/mac profile page ─────────────────────
// Receives brand brief from the agent profile form.
// Builds a structured prompt → calls /api/agents/run (Gemini 2.5 Flash).
// Returns { output } for the form result panel.

import { NextRequest, NextResponse } from 'next/server';

const BASE = process.env.NEXT_PUBLIC_APP_URL || 'https://antcpu-ads.vercel.app';

const CORS = {
  'Access-Control-Allow-Origin':  '*',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type',
};

export async function OPTIONS() {
  return new NextResponse(null, { status: 200, headers: CORS });
}

export async function POST(req: NextRequest) {
  try {
    const { brand, product, audience, goal, tone } = await req.json();

    if (!brand || !product || !goal) {
      return NextResponse.json({ error: 'brand, product and goal are required' },
        { status: 400, headers: CORS });
    }

    const toneGuide = tone
      ? `Tone: ${tone}.`
      : 'Tone: Casual & friendly.';

    const prompt = `
You are Mac, the Marketing AI Commander for ANTCPU ADS.
${toneGuide}
Output only — no preamble, no commentary.

Brand brief:
- Brand: ${brand}
- Product / Service: ${product}
- Target audience: ${audience || 'general'}
- Goal: ${goal}

Return exactly this structure:

POSITIONING
[One sharp brand positioning statement — max 2 sentences]

ARENA AD TITLE
[Max 80 chars — verb-led, specific]

ARENA AD DESCRIPTION
[Max 200 chars — problem → solution → CTA]

TWITTER/X
[Max 280 chars — punchy, include relevant hashtags]

WHATSAPP
[Conversational, shareable, max 160 chars]

LINKEDIN
[Professional, benefit-led, max 300 chars]

NEXT STEP
[One recommended action to take in the Arena]
`.trim();

    const res  = await fetch(`${BASE}/api/agents/run`, {
      method:  'POST',
      headers: { 'Content-Type': 'application/json' },
      body:    JSON.stringify({ prompt, botId: 5, channel: 'mac-brief' }),
    });
    const data = await res.json();

    if (!res.ok || data.error) {
      return NextResponse.json({ error: data.error || 'Mac failed' },
        { status: 500, headers: CORS });
    }

    return NextResponse.json({ output: data.result }, { headers: CORS });

  } catch (e: unknown) {
    const msg = e instanceof Error ? e.message : 'Unknown error';
    return NextResponse.json({ error: msg }, { status: 500, headers: CORS });
  }
}
