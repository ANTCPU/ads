// app/api/doorbell/route.ts
// ─── Page view tracker ────────────────────────────────────────────────────────
// POST — records a page view to page_views table
//        enriches with handle, visitor_type, cohort, intern_id from email
// GET  — returns last 50 visits
//
// visitor_type:
//   challenger — found in challengers table (active)
//   ads_user   — found in ad_signups table
//   visitor    — unknown / anonymous
//
// v4 (Dec 2026):
//   — handle, visitor_type, cohort, intern_id enrichment on write
//   — last_seen_at updated on challengers when handle resolves
//   — Discord ping on office visits by known challengers
//   — intern_gate ping extended: /office/*, /arena, /internship/*
// ─────────────────────────────────────────────────────────────────────────────

import { NextRequest, NextResponse } from 'next/server';
import { createClient }              from '@supabase/supabase-js';
import { notifyInternship, DC }      from '../../lib/discord';

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
);

const CORS = {
  'Access-Control-Allow-Origin':  '*',
  'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type',
};

export async function OPTIONS() {
  return new NextResponse(null, { status: 204, headers: CORS });
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();

    // Sanitise
    const page  = String(body.page  || '/').slice(0, 200);
    const ref   = String(body.ref   || 'direct').slice(0, 200);
    const ts    = String(body.ts    || new Date().toISOString()).slice(0, 30);
    const ua    = String(body.ua    || 'unknown').slice(0, 300);
    const email = body.email
      ? String(body.email).trim().toLowerCase().slice(0, 200)
      : null;

    // ── Identity enrichment ───────────────────────────────────
    let handle:       string | null = null;
    let visitor_type: string        = 'visitor';
    let cohort:       string | null = null;
    let intern_id:    string | null = null;

    if (email) {
      // Check challengers first — higher signal
      const { data: challenger } = await supabase
        .from('challengers')
        .select('handle, cohort, intern_id, status')
        .eq('email', email)
        .eq('status', 'active')
        .maybeSingle();

      if (challenger) {
        handle       = challenger.handle;
        visitor_type = 'challenger';
        cohort       = challenger.cohort;
        intern_id    = challenger.intern_id;

        // Update last_seen_at — feeds nudge engine hrsSince
        await supabase
          .from('challengers')
          .update({ last_seen_at: new Date().toISOString() })
          .eq('intern_id', intern_id);

      } else {
        // Fall back to ads_user
        const { data: adsUser } = await supabase
          .from('ad_signups')
          .select('brand_name')
          .eq('email', email)
          .maybeSingle();

        if (adsUser) visitor_type = 'ads_user';
      }
    }

    // ── Write enriched row ────────────────────────────────────
    await supabase.from('page_views').insert([{
      page, ref, ts, ua, email,
      brand:        body.brand        || null,
      role:         body.role         || null,
      trial_status: body.trialStatus  || null,
      handle,
      visitor_type,
      cohort,
      intern_id,
    }]);

    // ── Discord pings ─────────────────────────────────────────

    // Week pages
    if (page.startsWith('/internship/week/')) {
      const weekNum = page.split('/').filter(Boolean).pop() ?? '?';
      notifyInternship('intern_gate', {
        title:  `📅 Week ${weekNum} page — ${visitor_type}`,
        color:  DC.intern,
        fields: [
          { name: 'Who',    value: handle ?? email ?? 'anonymous', inline: true },
          { name: 'Page',   value: `https://antcpu-ads.vercel.app${page}`, inline: true },
          { name: 'Ref',    value: ref || 'direct', inline: true },
          { name: 'Cohort', value: cohort ?? '—',   inline: true },
        ],
        footer: `doorbell v4 · ${ts}`, timestamp: true,
      }).catch(() => null);
    }

    // Apply page
    if (page === '/apply' || page === '/apply/complete') {
      notifyInternship('intern_gate', {
        title:  page === '/apply/complete' ? '✅ Registration complete' : '👀 Apply page visit',
        color:  DC.intern,
        fields: [
          { name: 'Email', value: email ?? 'anonymous', inline: true },
          { name: 'Ref',   value: ref || 'direct',      inline: true },
          { name: 'Type',  value: visitor_type,         inline: true },
        ],
        footer: `doorbell v4 · ${ts}`, timestamp: true,
      }).catch(() => null);
    }

    // Challenger visiting office or arena — active but not in their own office
    if (visitor_type === 'challenger' && handle) {
      const isOwnOffice = page === `/office/${handle}`;
      if (!isOwnOffice && (page.startsWith('/office/') || page === '/arena' || page.startsWith('/internship/'))) {
        notifyInternship('intern_gate', {
          title:  `👀 Challenger active — ${handle}`,
          color:  DC.teal,
          fields: [
            { name: 'Page',   value: page,           inline: true },
            { name: 'Cohort', value: cohort ?? '—',  inline: true },
            { name: 'Ref',    value: ref || 'direct', inline: true },
          ],
          footer: `doorbell v4 · ${ts}`, timestamp: true,
        }).catch(() => null);
      }
    }

    return NextResponse.json({ received: true }, { headers: CORS });

  } catch {
    return NextResponse.json({ error: 'bad request' }, { status: 400, headers: CORS });
  }
}

export async function GET() {
  try {
    const { data } = await supabase
      .from('page_views')
      .select('page, ref, ts, email, handle, visitor_type, cohort')
      .order('ts', { ascending: false })
      .limit(50);

    return NextResponse.json({ recent: data || [] }, { headers: CORS });
  } catch {
    return NextResponse.json({ recent: [] }, { headers: CORS });
  }
}
