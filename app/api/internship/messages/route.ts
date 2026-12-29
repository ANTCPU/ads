// ============================================================
// app/api/internship/messages/route.ts
// GET   ?intern_id=                -> inbox threads
// GET   ?intern_id=&thread_id=     -> thread replies
// POST                             -> send a message
// PATCH ?id=&intern_id=            -> mark single message read
// PATCH ?thread_id=&intern_id=     -> mark thread + parent read
//
// Completely separate from community_posts.
// Direct messages only — 1:1 between challengers and owner/staff.
//
// v2 (Dec 2026):
// — Discord: raw process.env.DISCORD_INTERN fetch replaced
//   with notifyInternship('intern_dm') via lib/discord.ts
// — PATCH thread: now marks parent message read too (was replies only)
// — GET: is_system messages filtered out (health probe noise)
// — POST: 25% progress gate — DMs unlock at Week 1 complete
// — POST: null guard on notification insert (email may be null)
// — GET thread: pagination added (?before= cursor, limit 20 default)
// — resolveChallenger: progress_pct added to select for gate check
//
// v1.1 (Oct 2026):
// — POST: Discord fires on send, flagged messages skip Discord
// — isReply flag — new thread vs reply in embed title
//
// v1.0 (Oct 2026):
// — New table: direct_messages
// — GET: thread list grouped by parent_id
// — POST: validates both parties, sanitizes content
// — PATCH: marks single message or thread read
// ============================================================

import { createClient }              from '@supabase/supabase-js';
import { NextRequest, NextResponse }  from 'next/server';
import { notifyInternship, DC }       from '../../../lib/discord';

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
);

const CORS = {
  'Access-Control-Allow-Origin':  '*',
  'Access-Control-Allow-Methods': 'GET, POST, PATCH, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type',
  'Cache-Control':                'no-store, max-age=0',
};

const MAX_LENGTH    = 500;
const THREAD_LIMIT  = 20;
const DM_GATE_PCT   = 25; // DMs unlock at 25% — Week 1 complete

export async function OPTIONS() {
  return new NextResponse(null, { status: 200, headers: CORS });
}

// ── Cohort helper ──────────────────────────────────────────────
function currentCohort(): string {
  const months = [
    'january','february','march','april','may','june',
    'july','august','september','october','november','december'
  ];
  const now = new Date();
  return months[now.getUTCMonth()] + '-' + now.getUTCFullYear();
}

// ── Content sanitizer ──────────────────────────────────────────
function sanitize(raw: string): {
  clean:   string;
  flagged: boolean;
  reason:  string | null;
} {
  const t = raw.trim();
  if (/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/.test(t))
    return { clean: t, flagged: true, reason: 'email_detected' };
  if (/https?:\/\/(?!antcpu\.(io|com|cloud)|github\.com\/ANTCPU)[^\s]+/i.test(t))
    return { clean: t, flagged: true, reason: 'external_url' };
  if (/\b(find me on|dm me|reach me at|contact me outside|message me outside|whatsapp|telegram|signal)\b/i.test(t))
    return { clean: t, flagged: true, reason: 'contact_fishing' };
  const hasPhone = /\b\d[\d\s\-().]{6,}\d\b/.test(t);
  return { clean: t, flagged: hasPhone, reason: hasPhone ? 'possible_phone' : null };
}

// ── Resolve challenger ─────────────────────────────────────────
// progress_pct included for DM gate check
async function resolveChallenger(intern_id: string) {
  const { data } = await supabase
    .from('challengers')
    .select('id, intern_id, first_name, initials, color, email, cohort, track, progress_pct')
    .eq('intern_id', intern_id)
    .maybeSingle();
  return data ?? null;
}

/* ── GET ──────────────────────────────────────────────────── */

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const intern_id = searchParams.get('intern_id') || null;
    const thread_id = searchParams.get('thread_id') || null;
    const before    = searchParams.get('before')    || null;
    const limit     = Math.min(parseInt(searchParams.get('limit') || String(THREAD_LIMIT)), 50);

    if (!intern_id) {
      return NextResponse.json(
        { error: 'intern_id required' },
        { status: 400, headers: CORS }
      );
    }

    // ── Thread view — replies for a specific thread ────────────
    if (thread_id) {
      let repliesQuery = supabase
        .from('direct_messages')
        .select('id, content, sender_intern_id, recipient_intern_id, is_read, is_flagged, parent_id, is_system, created_at')
        .eq('parent_id', thread_id)
        .eq('is_flagged', false)
        .eq('is_system', false)
        .order('created_at', { ascending: true })
        .limit(limit);

      if (before) repliesQuery = repliesQuery.lt('created_at', before);

      const { data, error } = await repliesQuery;
      if (error)
        return NextResponse.json({ error: error.message }, { status: 500, headers: CORS });

      // Fetch parent message
      const { data: parent } = await supabase
        .from('direct_messages')
        .select('id, content, sender_intern_id, recipient_intern_id, is_read, is_flagged, parent_id, is_system, created_at')
        .eq('id', thread_id)
        .eq('is_system', false)
        .maybeSingle();

      const messages = [
        ...(parent ? [parent] : []),
        ...(data || []),
      ];

      // Resolve author data for all intern_ids in thread
      const ids = [...new Set(messages.flatMap((m: any) =>
        [m.sender_intern_id, m.recipient_intern_id].filter(Boolean)
      ))];

      const authorMap: Record<string, any> = {};
      if (ids.length > 0) {
        const { data: challengers } = await supabase
          .from('challengers')
          .select('intern_id, first_name, initials, color')
          .in('intern_id', ids);
        (challengers || []).forEach((c: any) => { authorMap[c.intern_id] = c; });
      }

      const shaped = messages.map((m: any) => ({
        ...m,
        author:  authorMap[m.sender_intern_id] ?? null,
        is_mine: m.sender_intern_id === intern_id,
      }));

      return NextResponse.json(
        { messages: shaped, count: shaped.length, thread_id },
        { headers: CORS }
      );
    }

    // ── Thread list — top-level messages only ──────────────────
    let listQuery = supabase
      .from('direct_messages')
      .select('id, content, sender_intern_id, recipient_intern_id, is_read, created_at')
      .is('parent_id', null)
      .eq('is_flagged', false)
      .eq('is_system', false)
      .or('sender_intern_id.eq.' + intern_id + ',recipient_intern_id.eq.' + intern_id)
      .order('created_at', { ascending: false })
      .limit(limit);

    if (before) listQuery = listQuery.lt('created_at', before);

    const { data, error } = await listQuery;
    if (error)
      return NextResponse.json({ error: error.message }, { status: 500, headers: CORS });

    const threads = data || [];

    const otherIds = [...new Set(
      threads.map((t: any) =>
        t.sender_intern_id === intern_id
          ? t.recipient_intern_id
          : t.sender_intern_id
      ).filter(Boolean)
    )];

    const otherMap: Record<string, any> = {};
    if (otherIds.length > 0) {
      const { data: others } = await supabase
        .from('challengers')
        .select('intern_id, first_name, initials, color')
        .in('intern_id', otherIds);
      (others || []).forEach((c: any) => { otherMap[c.intern_id] = c; });
    }

    const shaped = threads.map((t: any) => {
      const otherId = t.sender_intern_id === intern_id
        ? t.recipient_intern_id
        : t.sender_intern_id;
      return {
        id:         t.id,
        content:    t.content,
        preview:    t.content.slice(0, 60),
        is_read:    t.is_read,
        created_at: t.created_at,
        is_mine:    t.sender_intern_id === intern_id,
        other:      otherMap[otherId] ?? null,
      };
    });

    return NextResponse.json(
      { threads: shaped, count: shaped.length },
      { headers: CORS }
    );

  } catch (e: unknown) {
    const message = e instanceof Error ? e.message : 'Unknown error';
    return NextResponse.json({ error: message }, { status: 500, headers: CORS });
  }
}

/* ── POST ─────────────────────────────────────────────────── */

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const {
      sender_intern_id,
      recipient_intern_id,
      content,
      parent_id = null,
      cohort,
    } = body;

    // ── Validate required fields ───────────────────────────────
    if (!sender_intern_id || !recipient_intern_id) {
      return NextResponse.json(
        { error: 'sender_intern_id and recipient_intern_id required' },
        { status: 400, headers: CORS }
      );
    }

    if (!content?.trim()) {
      return NextResponse.json(
        { error: 'content is required' },
        { status: 400, headers: CORS }
      );
    }

    if (content.trim().length > MAX_LENGTH) {
      return NextResponse.json(
        { error: 'content exceeds ' + MAX_LENGTH + ' characters' },
        { status: 400, headers: CORS }
      );
    }

    if (sender_intern_id === recipient_intern_id) {
      return NextResponse.json(
        { error: 'cannot message yourself' },
        { status: 400, headers: CORS }
      );
    }

    // ── Resolve both parties ───────────────────────────────────
    const sender = await resolveChallenger(sender_intern_id);
    if (!sender) {
      return NextResponse.json(
        { error: 'Sender not found' },
        { status: 401, headers: CORS }
      );
    }

    const recipient = await resolveChallenger(recipient_intern_id);
    if (!recipient) {
      return NextResponse.json(
        { error: 'Recipient not found' },
        { status: 404, headers: CORS }
      );
    }

    // ── DM gate — unlocks at 25% (Week 1 complete) ────────────
    // Owner/staff (intern-antcpu-*) bypass the gate
    const isStaff = sender_intern_id.startsWith('intern-antcpu-') ||
                    sender_intern_id.startsWith('intern-mentor-');
    if (!isStaff && (sender.progress_pct ?? 0) < DM_GATE_PCT) {
      return NextResponse.json(
        { error: 'DMs unlock when you complete Week 1 (25% progress)' },
        { status: 403, headers: CORS }
      );
    }

    // ── Sanitise ───────────────────────────────────────────────
    const { clean, flagged, reason } = sanitize(content);
    const resolvedCohort = cohort || sender.cohort || currentCohort();

    // ── Insert ─────────────────────────────────────────────────
    const { data: message, error: insertError } = await supabase
      .from('direct_messages')
      .insert({
        cohort:              resolvedCohort,
        sender_id:           sender.id,
        sender_intern_id:    sender.intern_id,
        recipient_id:        recipient.id,
        recipient_intern_id: recipient.intern_id,
        content:             clean,
        is_read:             false,
        is_flagged:          flagged,
        is_system:           false,
        parent_id:           parent_id || null,
      })
      .select()
      .single();

    if (insertError)
      return NextResponse.json(
        { error: insertError.message },
        { status: 500, headers: CORS }
      );

    // ── Side effects — non-blocking ────────────────────────────
    const sideEffects: Promise<any>[] = [];

    // In-app notification — null guard on email
    if (recipient.intern_id) {
      sideEffects.push(
          Promise.resolve(supabase.from('notifications').insert({
          intern_id: recipient.intern_id,
          ...(recipient.email ? { email: recipient.email } : {}),
          type:    'chat',
          title:   '\u{1F4AC} Message from ' + sender.first_name,
          message: clean.slice(0, 80),
          link:    '/workspace/',
          read:    false,
          })).then(() => {}).catch(() => {})
      );
    }

    // Discord — notifyInternship replaces raw webhook fetch
    // Flagged + system messages skip Discord
    if (!flagged && !body.is_system) {
      const isReply    = !!parent_id;
      const trackEmoji = sender.track === 'marketing' ? '\u{1F4E3}' : '\u{1F4BB}';

      sideEffects.push(
        void Promise.resolve(notifyInternship('intern_dm', {
          title:       isReply
            ? '\u{1F4AC} Reply \u2014 ' + sender.first_name
            : '\u{1F4AC} New DM \u2014 ' + sender.first_name,
          description: clean.slice(0, 200),
          color:       DC.teal,
          fields: [
            { name: 'From',  value: trackEmoji + ' ' + sender.first_name + ' \u00B7 ' + sender.intern_id, inline: true },
            { name: 'To',    value: recipient.first_name,                                                   inline: true },
            { name: 'Type',  value: isReply ? 'Reply' : 'New thread',                                      inline: true },
          ],
          footer: 'direct message \u00B7 ' + resolvedCohort,
          url:    'https://antcpu.io/dashboard/',
        })).catch(() => {})
      );
    }

    await Promise.allSettled(sideEffects);

    return NextResponse.json(
      {
        ok:      true,
        flagged,
        reason,
        message: {
          ...message,
          author: {
            first_name: sender.first_name,
            initials:   sender.initials,
            color:      sender.color,
            intern_id:  sender.intern_id,
          },
        },
      },
      { status: 201, headers: CORS }
    );

  } catch (e: unknown) {
    const message = e instanceof Error ? e.message : 'Unknown error';
    return NextResponse.json({ error: message }, { status: 500, headers: CORS });
  }
}

/* ── PATCH ────────────────────────────────────────────────── */
// Mark single message or full thread as read.
// Thread: marks parent + all replies (was replies only in v1).

export async function PATCH(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const id        = searchParams.get('id')        || null;
    const thread_id = searchParams.get('thread_id') || null;
    const intern_id = searchParams.get('intern_id') || null;

    if (!intern_id) {
      return NextResponse.json(
        { error: 'intern_id required' },
        { status: 400, headers: CORS }
      );
    }

    // ── Mark single message read ───────────────────────────────
    if (id) {
      const { error } = await supabase
        .from('direct_messages')
        .update({ is_read: true })
        .eq('id', id)
        .eq('recipient_intern_id', intern_id);

      if (error)
        return NextResponse.json({ error: error.message }, { status: 500, headers: CORS });

      return NextResponse.json({ ok: true, marked: 'single' }, { headers: CORS });
    }

    // ── Mark thread read — parent + all replies ────────────────
    // v2 fix: also marks the parent message itself (was replies only)
    if (thread_id) {
      await Promise.all([
        // Mark all replies
        supabase
          .from('direct_messages')
          .update({ is_read: true })
          .eq('parent_id', thread_id)
          .eq('recipient_intern_id', intern_id),
        // Mark parent message
        supabase
          .from('direct_messages')
          .update({ is_read: true })
          .eq('id', thread_id)
          .eq('recipient_intern_id', intern_id),
      ]);

      return NextResponse.json({ ok: true, marked: 'thread' }, { headers: CORS });
    }

    return NextResponse.json(
      { error: 'id or thread_id required' },
      { status: 400, headers: CORS }
    );

  } catch (e: unknown) {
    const message = e instanceof Error ? e.message : 'Unknown error';
    return NextResponse.json({ error: message }, { status: 500, headers: CORS });
  }
}
