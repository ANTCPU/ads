// app/api/agents/aria/route.ts
// ─── Aria public review endpoint — /agents/aria profile page ─────────────────
// Receives ad fields from the agent profile form.
// Runs deterministic scoring — no LLM call needed for pre-review.
// Returns { output } with verdict + score breakdown.

import { NextRequest, NextResponse } from 'next/server';


// ── Search sync helper — fire and forget ─────────────────────────────────────
async function syncSearchIndex(scope: string, payload: Record<string, string>) {
  try {
    await fetch(`${process.env.NEXT_PUBLIC_APP_URL || 'https://antcpu-ads.vercel.app'}/api/search/sync`, {
      method:  'POST',
      headers: { 'Content-Type': 'application/json', 'x-admin-key': process.env.AGENT_TOKEN || 'antcpu-agent-2026' },
      body:    JSON.stringify({ scope, ...payload }),
    });
  } catch {}
}

const CORS = {
  'Access-Control-Allow-Origin':  '*',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type',
};

export async function OPTIONS() {
  return new NextResponse(null, { status: 200, headers: CORS });
}

function scoreAd(title: string, description: string, url: string, category: string) {
  let score = 0;
  const reasons: string[] = [];
  const fixes:   string[] = [];

  // Title
  if (title && title.trim().length > 5) {
    score += 2;
    reasons.push('✅ Title is clear and specific');
  } else {
    fixes.push('Add a specific title — avoid generic phrases like "Best Product"');
  }

  // Description
  if (description && description.trim().length > 20) {
    score += 2;
    reasons.push('✅ Description explains the offer');
  } else {
    fixes.push('Write a description of at least 20 characters explaining what you offer');
  }

  // URL
  if (url && (url.startsWith('http://') || url.startsWith('https://'))) {
    score += 2;
    reasons.push('✅ Valid destination URL');
  } else {
    fixes.push('Add a valid URL starting with https://');
  }

  // Category
  if (category && category.length > 0) {
    score += 1;
    reasons.push('✅ Category selected');
  } else {
    fixes.push('Select a category for your ad');
  }

  // No spam signals
  const spamWords = ['free money', 'guaranteed', 'click here', 'act now', '!!!'];
  const combined  = `${title} ${description}`.toLowerCase();
  const hasSpam   = spamWords.some(w => combined.includes(w));
  if (!hasSpam) {
    score += 2;
    reasons.push('✅ No spam signals detected');
  } else {
    fixes.push('Remove spam-like phrases — they reduce trust and approval likelihood');
  }

  // Verdict
  let verdict: string;
  let verdictIcon: string;
  if (score >= 8) {
    verdict     = 'AUTO_APPROVE';
    verdictIcon = '🦋';
  } else if (score >= 5) {
    verdict     = 'REVIEW';
    verdictIcon = '⚠️';
  } else {
    verdict     = 'REJECT';
    verdictIcon = '❌';
  }

  return { score, verdict, verdictIcon, reasons, fixes };
}

export async function POST(req: NextRequest) {
  try {
    const { title, description, url, category } = await req.json();

    if (!title || !description) {
      return NextResponse.json({ error: 'title and description are required' },
        { status: 400, headers: CORS });
    }

    const { score, verdict, verdictIcon, reasons, fixes } = scoreAd(
      title, description, url, category
    );

    const verdictLabel = verdict === 'AUTO_APPROVE'
      ? 'This ad would auto-approve — it meets all quality criteria.'
      : verdict === 'REVIEW'
      ? 'This ad would go to human review — a few things to improve.'
      : 'This ad would be rejected — please fix the issues below.';

    const output = [
      `${verdictIcon} ARIA VERDICT: ${verdict}`,
      `Score: ${score}/9`,
      '',
      verdictLabel,
      '',
      '── What looks good ──',
      ...reasons.map(r => r),
      ...(fixes.length > 0 ? [
        '',
        '── What to fix ──',
        ...fixes.map(f => `→ ${f}`),
      ] : []),
      '',
      score >= 8
        ? '🚀 Ready to submit — go to Create Ad to publish.'
        : '✏️ Make the fixes above then resubmit for another check.',
    ].join('\n');

    return NextResponse.json({ output, verdict, score }, { headers: CORS });

  } catch (e: unknown) {
    const msg = e instanceof Error ? e.message : 'Unknown error';
    return NextResponse.json({ error: msg }, { status: 500, headers: CORS });
  }
}
