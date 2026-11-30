// app/go/[slug]/route.ts
// ── Short ad redirect — /go/[slug] ───────────────────────────
// GET /go/minahil        → redirects to ads.url for that brand
// GET /go/minahil?src=pr → logs click source before redirect
//
// Lookup: challengers.brand_slug = slug → ads.email = challengers.email
// Logs:   activity_log click event (fire and forget)
// Falls back to /arena/[slug] if no active ad found
// ─────────────────────────────────────────────────────────────

import { createClient }   from '@supabase/supabase-js';
import { NextRequest, NextResponse } from 'next/server';

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
);

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ slug: string }> }
) {
  const { slug } = await params;
  const src = req.nextUrl.searchParams.get('src') ?? 'direct';

  if (!slug) {
    return NextResponse.redirect(new URL('/arena', req.url));
  }

  // ── 1. Resolve challenger by brand_slug ──
  const { data: challenger } = await supabase
    .from('challengers')
    .select('id, handle, email, intern_id, brand_slug')
    .eq('brand_slug', slug.toLowerCase())
    .maybeSingle();

  if (!challenger) {
    return NextResponse.redirect(new URL('/arena', req.url), { status: 302 });
  }

  // ── 2. Find their active ad ──
  const { data: ad } = await supabase
    .from('ads')
    .select('id, url, title')
    .eq('email', challenger.email)
    .eq('status', 'active')
    .order('created_at', { ascending: false })
    .limit(1)
    .maybeSingle();

  // ── 3. Log click — fire and forget ──
  supabase
    .from('activity_log')
    .insert({
      challenger_id: challenger.id,
      label:         `Ad link clicked via ${src}`,
      icon:          '🔗',
      type:          'ad_click',
      points:        0,
    })
    .then(({ error }) => {
      if (error) console.error('[go] activity log error:', error.message);
    });

  // ── 4. Redirect ──
  if (ad?.url) {
    return NextResponse.redirect(ad.url, { status: 302 });
  }

  // No active ad — fall back to their arena page
  return NextResponse.redirect(
    new URL(`/arena/${slug.toLowerCase()}`, req.url), { status: 302 }
  );
}
