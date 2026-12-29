// ============================================================
// app/api/internship/session/route.ts
// POST — Challenger presence ping
//
// Called from: antcpu.io/dashboard/, /dev/, /marketing/
// Frequency:   every 5 minutes while page is open
//
// Updates:
//   sessions.last_seen       — presence tracking
//   challengers.last_seen    — flag recalculation source
//   challengers.last_seen_at — keep in sync
//   challengers.visit_count  — incremented on first ping of day
//   challengers.last_visit_date — stamped on first ping of day
//
// Does NOT create sessions — register/route.ts owns that.
// Does NOT advance progress — progress/route.ts owns that.
// Does NOT write activity_log — too noisy for a ping.
//
// Returns: { ok, handle, last_seen, first_visit_today }
//
// v2 (Dec 2026):
//   — First daily visit detection added
//   — visit_count + last_visit_date stamped on challengers
//   — notifyInternship('intern_visit') fires on first daily ping
//   — One Discord signal per challenger per day maximum
//   — resolve select expanded: track, cohort, visit_count,
//     last_visit_date, nudge_sent_at, nudge_responded_at
//
// v1 (Oct 2026):
//   — New file — session route was missing entirely
//   — Fixes sessions_active = 0 (all sessions frozen at signup)
//   — Fixes last_seen never updating on return visits
//   — Captures ip_country from x-vercel-ip-country if null
// ============================================================

import { NextRequest, NextResponse } from 'next/server';
import { createClient }              from '@supabase/supabase-js';
import { notifyInternship, DC }      from '../../../lib/discord';

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
);

const CORS = {
  'Access-Control-Allow-Origin':  'https://antcpu.io',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type',
  'Cache-Control':                'no-store',
};

const ok  = (data: object)         => NextResponse.json(data,           { headers: CORS });
const err = (msg: string, s = 400) => NextResponse.json({ error: msg }, { status: s, headers: CORS });

export async function OPTIONS() {
  return new NextResponse(null, { status: 204, headers: CORS });
}

export async function POST(req: NextRequest) {
  try {

    // ── 1. Parse body ────────────────────────────────────────
    const body = await req.json();
    const { intern_id, session_id } = body;

    if (!intern_id) return err('intern_id required');

    // ── 2. Resolve challenger ────────────────────────────────
    const { data: challenger } = await supabase
      .from('challengers')
      .select('id, handle, intern_id, track, cohort, visit_count, last_visit_date, nudge_sent_at, nudge_responded_at')
      .eq('intern_id', intern_id)
      .eq('status', 'active')
      .maybeSingle();

    if (!challenger) return err('Challenger not found', 404);

    const now   = new Date();
    const today = now.toISOString().slice(0, 10);

    // ── 3. First daily visit detection ───────────────────────
    const firstVisitToday = challenger.last_visit_date !== today;
    const visitCount      = firstVisitToday
      ? (challenger.visit_count ?? 0) + 1
      : (challenger.visit_count ?? 0);

    // ── 4. Update challengers ─────────────────────────────────
    try {
      const nudgeUpdate = (challenger.nudge_sent_at && !challenger.nudge_responded_at)
        ? { nudge_responded_at: now.toISOString() }
        : {};

      await supabase
        .from('challengers')
        .update({
          last_seen:    now.toISOString(),
          last_seen_at: now.toISOString(),
          ...(firstVisitToday ? {
            visit_count:     visitCount,
            last_visit_date: today,
          } : {}),
          ...nudgeUpdate,
        })
        .eq('intern_id', intern_id);
    } catch { /* non-fatal */ }

    // ── 5. Update sessions.last_seen ─────────────────────────
    try {
      const sessionQuery = supabase
        .from('sessions')
        .update({ last_seen: now.toISOString() });

      if (session_id) {
        await sessionQuery.eq('id', session_id);
      } else {
        await sessionQuery
          .eq('intern_id', intern_id)
          .order('created_at', { ascending: false })
          .limit(1);
      }
    } catch { /* non-fatal */ }

    // ── 6. Capture ip_country if still null ──────────────────
    const ipCountry = req.headers.get('x-vercel-ip-country');
    if (ipCountry) {
      try {
        await supabase
          .from('sessions')
          .update({ ip_country: ipCountry })
          .eq('intern_id', intern_id)
          .is('ip_country', null);
      } catch { /* non-fatal */ }
    }

    // ── 7. Discord — first visit of day only ─────────────────
    if (firstVisitToday) {
      notifyInternship('intern_visit', {
        title:  (challenger.handle ?? intern_id) + ' is back',
        color:  DC.teal,
        fields: [
          { name: 'Visit',  value: '#' + visitCount,         inline: true },
          { name: 'Track',  value: challenger.track  ?? '-', inline: true },
          { name: 'Cohort', value: challenger.cohort ?? '-', inline: true },
          { name: 'Date',   value: today,                    inline: true },
        ],
        footer: 'session ping - ' + intern_id,
        url:    'https://antcpu.io/dashboard/',
      }).catch(() => {});
    }

    // ── 8. Return ─────────────────────────────────────────────
    return ok({
      ok:                true,
      handle:            challenger.handle,
      intern_id,
      last_seen:         now.toISOString(),
      first_visit_today: firstVisitToday,
      visit_count:       visitCount,
    });

  } catch (e: unknown) {
    const message = e instanceof Error ? e.message : 'Unknown error';
    console.error('[internship/session] POST error:', message);
    return err(message, 500);
  }
}
