// ============================================================
// app/api/office/[handle]/route.ts
// GET — Public challenger office data aggregator
//
// Reads from:
//   - challengers (progress, track, badges, ad_id)
//   - ad_signups  (arena points, tier, champion status)
//   - activity_log (recent activity via challenger uuid)
//   - clock       (current day/week context)
//
// Public endpoint — no auth required
// Used by: /office/[handle] page + antcpu.io community grid
// ============================================================

import { createClient } from '@supabase/supabase-js';
import { notifyDiscord, DC } from '../../../lib/discord';
import { NextRequest, NextResponse } from 'next/server';

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
);

const CORS = {
  'Access-Control-Allow-Origin':      '*',
  'Access-Control-Allow-Methods':     'GET, PATCH, OPTIONS',
  'Access-Control-Allow-Headers':     'Content-Type',
  'Cache-Control':                    'no-store, no-cache, must-revalidate',
  'CDN-Cache-Control':                'no-store',
  'Vercel-CDN-Cache-Control':         'no-store',
};

// ── Types ─────────────────────────────────────────────────────
type ChallengerRow = {
  id:               string;
  handle:           string;
  intern_id:        string;
  name:             string | null;
  first_name:       string | null;
  last_name:        string | null;
  initials:         string | null;
  flag:             string | null;
  color:            string | null;
  track:            string | null;
  country:          string | null;
  progress_pct:     number | null;
  role_title:       string | null;
  badges:           string[] | null;
  completed_gates:  string[] | null;
  tasks_done:       number | null;
  submissions:      number | null;
  last_seen:        string | null;
  cohort:           string | null;
  cohort_short:     string | null;
  ad_id:            string | null;
  ad_url:           string | null;
  profile_complete: boolean | null;
  github_handle:    string | null;
  brand_slug:       string | null;
  stack:            string | null;
  channels:         string | null;
  bio:              string | null;
  links:            unknown;
  is_captain:       boolean | null;
  team_id:          string | null;
  email:            string;
  cutoff_status:    string | null;
  captain_team:     string | null;
  team_notes:       string | null;
  elevation_level:  number | null;
  elevation_note:   string | null;
  banner_url:       string | null;
  banner_unlocked:      boolean | null;
  arena_boost_unlocked: boolean | null;
  cv_public:            boolean | null;
  is_graduate:          boolean | null;
  profile_type:         string | null;
};

type ArenaRow = {
  points:              number | null;
  membership_tier:     string | null;
  is_country_champion: boolean | null;
  streak_days:         number | null;
  visit_count:         number | null;
  brand_name:          string | null;
  last_seen_at:        string | null;
};

type ActivityRow = {
  label:      string | null;
  icon:       string | null;
  type:       string | null;
  created_at: string | null;
  gate_id:    string | null;
  points:     number | null;
};

// ── Handlers ──────────────────────────────────────────────────
export async function OPTIONS() {
  return new NextResponse(null, { status: 200, headers: CORS });
}

// ── Search sync helper ────────────────────────────────────────────────────────
async function syncProfile(handle: string) {
  try {
    await fetch(`${process.env.NEXT_PUBLIC_APP_URL || 'https://antcpu-ads.vercel.app'}/api/search/sync`, {
      method:  'POST',
      headers: { 'Content-Type': 'application/json', 'x-admin-key': process.env.AGENT_TOKEN || 'antcpu-agent-2026' },
      body:    JSON.stringify({ scope: 'challenger', handle }),
    });
  } catch {}
}

// ── PATCH — update challenger profile fields + resync search ─────────────────
export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ handle: string }> }
) {
  const { handle } = await params;
  if (!handle) {
    return NextResponse.json({ error: 'Handle required' }, { status: 400, headers: CORS });
  }

  const body = await req.json().catch(() => ({}));
  const allowed = ['bio', 'stack', 'channels', 'github_handle', 'links', 'banner_url', 'cv_public'];
  const update: Record<string, unknown> = {};
  for (const key of allowed) {
    if (key in body) update[key] = body[key];
  }

  if (Object.keys(update).length === 0) {
    return NextResponse.json({ error: 'No valid fields to update' }, { status: 400, headers: CORS });
  }

  const { error } = await supabase
    .from('challengers')
    .update(update)
    .eq('handle', handle);

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500, headers: CORS });
  }

  // Fire search resync — non-blocking
  syncProfile(handle);

  return NextResponse.json({ ok: true, handle, updated: Object.keys(update) }, { headers: CORS });
}

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ handle: string }> }
) {
  const { handle } = await params;

  if (!handle) {
    return NextResponse.json(
      { error: 'Handle required' },
      { status: 400, headers: CORS }
    );
  }

  // Parallel fetch — challenger + clock
  const [challengerRes, clockRes] = await Promise.all([
    supabase
      .from('challengers')
      .select(
        'id, handle, intern_id, name, first_name, last_name, initials, ' +
        'banner_unlocked, arena_boost_unlocked, cv_public, is_graduate, ' +
        'flag, color, track, country, progress_pct, role_title, ' +
        'badges, completed_gates, tasks_done, submissions, ' +
        'last_seen, cohort, cohort_short, ad_id, ad_url, ' +
        'github_handle, stack, channels, bio, links, ' +
        'is_captain, team_id, profile_complete, email, ' +
        'cutoff_status, elevation_level, elevation_note, banner_url, brand_slug, captain_team, team_notes, profile_type'
      )
      .eq('handle', handle)
      .maybeSingle(),
    fetch('https://antcpu-ads.vercel.app/api/clock')
      .then(r => r.json())
      .catch(() => null),
  ]);

  if (challengerRes.error || !challengerRes.data) {
    return NextResponse.json(
      { error: 'Challenger not found' },
      { status: 404, headers: CORS }
    );
  }

  const c = challengerRes.data as unknown as ChallengerRow;


  // ── Doorbell — fire once per hour ─────────────────────────
  // visitor_handle: who is viewing (session handle or 'anonymous')
  // is_owner:       true when challenger views their own office
  // visitor_type:   'owner' | 'challenger' | 'anonymous'
  const { searchParams } = new URL(req.url);
  const visitorHandle  = searchParams.get('visitor')  ?? null;
  const isOwnerParam   = searchParams.get('is_owner') === 'true';
  const visitorType    = isOwnerParam
    ? 'owner'
    : visitorHandle ? 'challenger' : 'anonymous';

  const lastSeen = c.last_seen ? new Date(c.last_seen).getTime() : 0;
  if (lastSeen < Date.now() - 3600000) {
    const track      = c.track === 'marketing' ? '📣 Marketing' : '💻 Dev';
    const doorbellEmoji = visitorType === 'owner'
      ? '🏠' : visitorType === 'challenger' ? '👀' : '🔔';
    notifyDiscord('', 'intern_visit', {
      title:  `${doorbellEmoji} Office ${visitorType === 'owner' ? 'Owner Online' : 'Visit'} — ${c.handle}`,
      color:  DC.intern,
      fields: [
        { name: 'Office',       value: c.handle ?? '—',                    inline: true },
        { name: 'Visitor',      value: visitorHandle ?? 'anonymous',        inline: true },
        { name: 'Visitor Type', value: visitorType,                         inline: true },
        { name: 'Track',        value: track,                               inline: true },
        { name: 'Progress',     value: `${c.progress_pct ?? 0}%`,          inline: true },
        { name: 'Cohort',       value: c.cohort ?? '—',                    inline: true },
      ],
      footer:    'office doorbell · antcpu',
      timestamp: true,
    }).catch(() => {});
  }

  // Parallel fetch — arena ad + recent activity + ad content
  const [arenaRes, activityRes, adRes] = await Promise.all([
    supabase
      .from('ad_signups')
      .select(
        'points, membership_tier, is_country_champion, ' +
        'streak_days, visit_count, brand_name, last_seen_at'
      )
      .eq('email', c.email)
      .maybeSingle(),
    supabase
      .from('activity_log')
      .select('label, icon, type, created_at, gate_id, points')
      .eq('challenger_id', c.id)
      .order('created_at', { ascending: false })
      .limit(5),
    supabase
      .from('ads')
      .select('id, title, description, url, status, category')
      .eq('email', c.email)
      .eq('status', 'active')
      .order('created_at', { ascending: false })
      .limit(1)
      .maybeSingle(),
  ]);

  const arena    = arenaRes.data as unknown as ArenaRow | null;
  const activity = (activityRes.data ?? []) as unknown as ActivityRow[];
  const adData   = adRes.data as { id: string; title: string; description: string; url: string; status: string; category: string } | null;

  return NextResponse.json(
    {
      id:               c.id,
      handle:           c.handle,
      intern_id:        c.intern_id,
      name:             c.name ?? c.first_name,
      initials:         c.initials,
      flag:             c.flag,
      color:            c.color,
      track:            c.track,
      country:          c.country,
      cohort:           c.cohort,
      cohort_short:     c.cohort_short,
      progress_pct:     c.progress_pct ?? 0,
      role_title:       c.role_title,
      badges:           c.badges ?? [],
      completed_gates:  c.completed_gates ?? [],
      tasks_done:       c.tasks_done ?? 0,
      submissions:      c.submissions ?? 0,
      last_seen:        c.last_seen,
      ad_id:            c.ad_id,
      ad_url:           c.ad_url,
      profile_complete: c.profile_complete,
      github_handle:    c.github_handle,
      brand_slug:       c.brand_slug       ?? null,
      stack:            c.stack,
      channels:         c.channels,
      bio:              c.bio,
      links:            c.links,
      is_captain:       c.is_captain,
      team_id:          c.team_id,
      cutoff_status:    c.cutoff_status,
      captain_team:     c.captain_team     ?? null,
      team_notes:       c.team_notes       ?? null,
      elevation_level:  c.elevation_level ?? 0,
      elevation_note:   c.elevation_note,
      banner_url:       c.banner_url       ?? null,
      banner_unlocked:      c.banner_unlocked      ?? false,
      arena_boost_unlocked: c.arena_boost_unlocked ?? false,
      cv_public:            c.cv_public            ?? false,
      is_graduate:          c.is_graduate          ?? false,
      profile_type:         c.profile_type         ?? 'challenger',
      arena: arena
        ? {
            points:      arena.points ?? 0,
            tier:        arena.membership_tier,
            is_champion: arena.is_country_champion ?? false,
            streak:      arena.streak_days ?? 0,
            visits:      arena.visit_count ?? 0,
            brand_name:  arena.brand_name,
            last_active: arena.last_seen_at,
          }
        : null,
      activity,
      clock: clockRes,
      ad: adData
        ? {
            id:          adData.id,
            title:       adData.title,
            description: adData.description,
            url:         adData.url,
            category:    adData.category,
          }
        : null,
    },
    { headers: CORS }
  );
}
