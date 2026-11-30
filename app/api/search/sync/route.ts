// app/api/search/sync/route.ts
// POST — resyncs profiles and ads into search_results table
// Called after: profile update, slug change, ad approval, handle change
// Auth: AGENT_TOKEN or x-admin-key header
// Scopes: all | challengers | ads | challenger (single) | ad (single)

import { NextRequest, NextResponse } from 'next/server';
import { createClient }              from '@supabase/supabase-js';

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
);

const AGENT_TOKEN = process.env.AGENT_TOKEN || 'antcpu-agent-2026';

const CORS = {
  'Access-Control-Allow-Origin':  '*',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, x-admin-key',
};

export async function OPTIONS() {
  return new NextResponse(null, { status: 204, headers: CORS });
}

export async function POST(req: NextRequest) {
  const token    = req.nextUrl.searchParams.get('token');
  const adminKey = req.headers.get('x-admin-key');
  if (token !== AGENT_TOKEN && adminKey !== AGENT_TOKEN) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401, headers: CORS });
  }

  const body                    = await req.json().catch(() => ({}));
  const { scope = 'all', handle, ad_id } = body;
  const results: { type: string; upserted: number; errors: number }[] = [];

  // ── Single challenger ─────────────────────────────────────────────────────
  if (scope === 'challenger' && handle) {
    const { data: c } = await supabase
      .from('challengers')
      .select('handle, first_name, last_name, track, country, cohort, progress_pct, bio')
      .eq('handle', handle)
      .eq('status', 'active')
      .maybeSingle();

    if (c) {
      const name     = [c.first_name, c.last_name].filter(Boolean).join(' ') || c.handle;
      const keywords = [c.handle, name, c.country, c.track, c.cohort, c.bio].filter(Boolean).join(' ');
      const { error } = await supabase.from('search_results').upsert({
        id:         `challenger-${c.handle}`,
        type:       'challenger',
        title:      name,
        subtitle:   `${c.track === 'dev' ? '💻' : '📣'} ${c.track} · ${c.country} · ${c.progress_pct}%`,
        slug:       c.handle,
        url:        `/office/${c.handle}`,
        keywords,
        points:     c.progress_pct,
        active:     true,
        updated_at: new Date().toISOString(),
      }, { onConflict: 'id' });
      results.push({ type: 'challenger', upserted: error ? 0 : 1, errors: error ? 1 : 0 });
    }
    return NextResponse.json({ ok: true, results }, { headers: CORS });
  }

  // ── Single ad ─────────────────────────────────────────────────────────────
  if (scope === 'ad' && ad_id) {
    const { data: ad } = await supabase
      .from('ads')
      .select('id, brand, title, description, category, tier, points, brand_slug')
      .eq('id', ad_id)
      .eq('status', 'active')
      .maybeSingle();

    if (ad) {
      const keywords = [ad.brand, ad.title, ad.description, ad.category, ad.tier].filter(Boolean).join(' ');
      const { error } = await supabase.from('search_results').upsert({
        id:         `ad-${ad.id}`,
        type:       'ad',
        title:      ad.title,
        subtitle:   `${ad.brand} · ${ad.category} · ${ad.tier}`,
        slug:       ad.brand_slug || ad.id,
        url:        ad.brand_slug ? `/arena/${ad.brand_slug}` : `/arena`,
        keywords,
        points:     ad.points || 0,
        active:     true,
        updated_at: new Date().toISOString(),
      }, { onConflict: 'id' });
      results.push({ type: 'ad', upserted: error ? 0 : 1, errors: error ? 1 : 0 });
    }
    return NextResponse.json({ ok: true, results }, { headers: CORS });
  }

  // ── Full resync — challengers ─────────────────────────────────────────────
  if (scope === 'all' || scope === 'challengers') {
    const { data: challengers } = await supabase
      .from('challengers')
      .select('handle, first_name, last_name, track, country, cohort, progress_pct, bio')
      .eq('status', 'active')
      .limit(500);

    let upserted = 0; let errors = 0;
    for (const c of challengers || []) {
      const name     = [c.first_name, c.last_name].filter(Boolean).join(' ') || c.handle;
      const keywords = [c.handle, name, c.country, c.track, c.cohort, c.bio].filter(Boolean).join(' ');
      const { error } = await supabase.from('search_results').upsert({
        id:         `challenger-${c.handle}`,
        type:       'challenger',
        title:      name,
        subtitle:   `${c.track === 'dev' ? '💻' : '📣'} ${c.track} · ${c.country} · ${c.progress_pct}%`,
        slug:       c.handle,
        url:        `/office/${c.handle}`,
        keywords,
        points:     c.progress_pct,
        active:     true,
        updated_at: new Date().toISOString(),
      }, { onConflict: 'id' });
      error ? errors++ : upserted++;
    }
    results.push({ type: 'challenger', upserted, errors });
  }

  // ── Full resync — ads ─────────────────────────────────────────────────────
  if (scope === 'all' || scope === 'ads') {
    const { data: ads } = await supabase
      .from('ads')
      .select('id, brand, title, description, category, tier, points, brand_slug')
      .eq('status', 'active')
      .limit(500);

    let upserted = 0; let errors = 0;
    for (const ad of ads || []) {
      const keywords = [ad.brand, ad.title, ad.description, ad.category, ad.tier].filter(Boolean).join(' ');
      const { error } = await supabase.from('search_results').upsert({
        id:         `ad-${ad.id}`,
        type:       'ad',
        title:      ad.title,
        subtitle:   `${ad.brand} · ${ad.category} · ${ad.tier}`,
        slug:       ad.brand_slug || ad.id,
        url:        ad.brand_slug ? `/arena/${ad.brand_slug}` : `/arena`,
        keywords,
        points:     ad.points || 0,
        active:     true,
        updated_at: new Date().toISOString(),
      }, { onConflict: 'id' });
      error ? errors++ : upserted++;
    }
    results.push({ type: 'ad', upserted, errors });
  }

  return NextResponse.json({ ok: true, scope, results }, { headers: CORS });
}
