// app/api/agents/ant/route.ts
// ─── ANT pod public endpoint — /agents/ant-01 through ant-10 ─────────────────
// Receives brand context + pod id from the agent profile form.
// Builds pod-specific prompt → calls /api/agents/run (Gemini 2.5 Flash).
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

const POD_PROMPTS: Record<string, string> = {
  'ant-01': 'Write 3 brand positioning statements. Each under 2 sentences. Target: new Pi Network users discovering the shop for the first time.',
  'ant-02': 'Write 3 Google Search ad sets. Each: Headline (max 30 chars) + Description (max 90 chars). Target: people searching for this shop type + Pi Network.',
  'ant-03': 'Write 2 Instagram posts. Each: caption (max 150 chars) + CTA + 5 hashtags. Focus on the shop\'s unique offering and Pi payment trust.',
  'ant-04': 'Write 5 tweets. Mix: 2 stats-based, 2 utility-focused, 1 community pride. Each under 280 chars. Include #mapofpi and relevant local hashtags.',
  'ant-05': 'Write a Reddit post for r/PiNetwork. Title + body (max 200 words). Conversational, no marketing speak. End with a question.',
  'ant-06': 'Write a 60-second YouTube Shorts script. Scene 1 [0-10s] / Scene 2 [10-35s] / Scene 3 [35-55s] / CTA [55-60s]. Include on-screen text cues in [brackets].',
  'ant-07': 'Write a TikTok concept targeting crypto-curious Gen Z. Hook [first 3 seconds] + 3 scene breakdown + CTA. Angle: you can spend Pi at a real local shop right now.',
  'ant-08': 'Write a 200-word SEO blog intro. Keywords: Pi Network marketplace, buy with Pi, Pi commerce, Map of Pi sellers. Format: H1 title + 2 paragraphs.',
  'ant-09': 'Write a Discord announcement for the Pi Network community server. Max 150 words. End with a question to drive replies.',
  'ant-10': 'Write a welcome email. Subject line + 3 short paragraphs: Para 1 welcome + what Map of Pi is. Para 2 shop is now live. Para 3 what the antbots are doing + CTA to share.',
};

export async function POST(req: NextRequest) {
  try {
    const { brand, type, country, pod, podName, podRole } = await req.json();

    if (!brand || !type) {
      return NextResponse.json({ error: 'brand and type are required' },
        { status: 400, headers: CORS });
    }

    const podKey    = (pod || 'ant-01').toLowerCase();
    const podPrompt = POD_PROMPTS[podKey] || POD_PROMPTS['ant-01'];

    const prompt = `
You are ${podName || 'ANT-01'}, an ANTCPU ADS content pod. Role: ${podRole || 'Brand Awareness'}.
Output only — no preamble, no commentary. Just the content.

Shop context:
- Brand / Shop: ${brand}
- Type: ${type}
- Country: ${country || 'Global'}
- Platform: Map of Pi (mapofpi.com) — Pi Network commerce

Task: ${podPrompt}
`.trim();

    const res  = await fetch(`${BASE}/api/agents/run`, {
      method:  'POST',
      headers: { 'Content-Type': 'application/json' },
      body:    JSON.stringify({ prompt, botId: 0, channel: podKey }),
    });
    const data = await res.json();

    if (!res.ok || data.error) {
      return NextResponse.json({ error: data.error || 'Pod failed' },
        { status: 500, headers: CORS });
    }

    return NextResponse.json({ output: data.result }, { headers: CORS });

  } catch (e: unknown) {
    const msg = e instanceof Error ? e.message : 'Unknown error';
    return NextResponse.json({ error: msg }, { status: 500, headers: CORS });
  }
}
