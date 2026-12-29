// ============================================================
// app/api/agents/antcpu/route.ts
// ⚡ ANTCPU Agent — cross-platform AI assistant
//
// ONE endpoint. ALL surfaces. ALL languages.
//
// Surfaces:
//   popup     — 2 sentences + 1 CTA (antcpu.com widget, embeds)
//   dashboard — full reply + live context (antcpu.io dashboard)
//   chat      — conversational, no limit (agents/mac page)
//   inline    — 1 sentence (tooltips, hints)
//   mobile    — 2 sentences, emoji ok (mobile web)
//
// Language: auto-detected from message. Responds in same language.
//
// Image flow:
//   generate_image=true → describe image → upload to Cloudinary
//   image_url provided  → push through Cloudinary for CDN
//
// Logging:
//   agent_runs table (via existing pattern)
//   Discord: intern_message event (if intern_id provided)
//
// v1 (Dec 2026):
//   — Initial build
//   — botId=6 → ANTCPU_CONTEXT via /api/agents/run
//   — Live context: clock + challenger injected into prompt
//   — Cloudinary upload pipeline (URL-based)
//   — Surface shaping
//   — Language detection
// ============================================================

import { NextRequest, NextResponse }  from 'next/server';
import { createClient }               from '@supabase/supabase-js';
import { ANTCPU_CONTEXT, ARENA_CONTEXT } from '../../../lib/agents';
import { notifyInternship, DC }          from '../../../lib/discord';

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
);

const BASE = process.env.NEXT_PUBLIC_APP_URL || 'https://antcpu-ads.vercel.app';

const CORS = {
  'Access-Control-Allow-Origin':  '*',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, x-surface, x-intern-id',
  'Cache-Control':                'no-store',
};

export async function OPTIONS() {
  return new NextResponse(null, { status: 204, headers: CORS });
}

// ── Surface defaults ───────────────────────────────────────────────────────────
const VALID_SURFACES = new Set(['popup', 'dashboard', 'chat', 'inline', 'mobile']);
const DEFAULT_SURFACE = 'chat';

// ── Language detection — heuristic, Gemini handles the rest ───────────────────
function detectLang(text: string): string {
  if (/[\u0600-\u06FF]/.test(text)) return 'ar';
  if (/[\u0900-\u097F]/.test(text)) return 'hi';
  if (/[\u4E00-\u9FFF]/.test(text)) return 'zh';
  if (/[\uAC00-\uD7AF]/.test(text)) return 'ko';
  if (/[\u0400-\u04FF]/.test(text)) return 'ru';
  if (/[\u0E00-\u0E7F]/.test(text)) return 'th';
  if (/[\u3040-\u30FF]/.test(text)) return 'ja';
  // Latin-script language hints
  const lower = text.toLowerCase();
  if (/\b(hola|gracias|cómo|qué|por favor|buenos)\b/.test(lower)) return 'es';
  if (/\b(bonjour|merci|comment|qu'est|s'il vous)\b/.test(lower)) return 'fr';
  if (/\b(olá|obrigado|como|você|por favor)\b/.test(lower)) return 'pt';
  if (/\b(hallo|danke|wie|bitte|ich|das)\b/.test(lower)) return 'de';
  if (/\b(ciao|grazie|come|per favore|sono)\b/.test(lower)) return 'it';
  if (/\b(merhaba|teşekkür|nasıl|lütfen|ben)\b/.test(lower)) return 'tr';
  if (/\b(halo|terima kasih|bagaimana|tolong|saya)\b/.test(lower)) return 'id';
  return 'en';
}

// ── Cloudinary upload — URL-based ─────────────────────────────────────────────
async function uploadToCloudinary(
  imageUrl:  string,
  folder:    string,
  tags:      string[],
): Promise<{ url: string; public_id: string } | null> {
  try {
    const cloud  = process.env.CLOUDINARY_CLOUD_NAME;
    const preset = process.env.CLOUDINARY_UPLOAD_PRESET;
    if (!cloud || !preset) return null;

    const form = new FormData();
    form.append('file',           imageUrl);
    form.append('upload_preset',  preset);
    form.append('folder',         folder);
    form.append('tags',           tags.join(','));

    const res = await fetch(
      `https://api.cloudinary.com/v1_1/${cloud}/image/upload`,
      { method: 'POST', body: form }
    );

    if (!res.ok) return null;
    const data = await res.json();
    return { url: data.secure_url, public_id: data.public_id };
  } catch {
    return null;
  }
}

// ── Intent detection — fast heuristic before Gemini ──────────────────────────
function detectIntent(message: string): string {
  const m = message.toLowerCase();
  if (/\b(w1d1|day 1|first task|build.*ad|create.*ad|arena ad|my ad)\b/.test(m))
    return 'w1d1';
  if (/\b(progress|gate|percent|how far|week \d|complete)\b/.test(m))
    return 'progress';
  if (/\b(internship|cohort|challenge|apply|join|register)\b/.test(m))
    return 'internship';
  if (/\b(arena|points|rank|tier|champion|leaderboard)\b/.test(m))
    return 'arena';
  if (/\b(edu|course|class|learn|lesson|school)\b/.test(m))
    return 'edu';
  if (/\b(store|merch|mousepad|sticker|buy|shop)\b/.test(m))
    return 'store';
  if (/\b(image|photo|picture|logo|generate|upload)\b/.test(m))
    return 'image';
  if (/\b(price|cost|how much|free|paid|subscription)\b/.test(m))
    return 'pricing';
  if (/\b(contact|email|hire|consult|project|build.*site|website)\b/.test(m))
    return 'services';
  return 'general';
}

// ── CTA by intent ─────────────────────────────────────────────────────────────
function ctaForIntent(intent: string, surface: string): { label: string; url: string } | null {
  if (surface === 'inline') return null;
  switch (intent) {
    case 'w1d1':
    case 'arena':      return { label: 'Open Arena',       url: BASE + '/arena' };
    case 'internship': return { label: 'Apply Now',        url: 'https://antcpu.io/apply' };
    case 'edu':        return { label: 'Browse Courses',   url: 'https://antcpu.com/edu' };
    case 'store':      return { label: 'Shop Now',         url: 'https://antcoin.store' };
    case 'services':   return { label: 'Start a Project',  url: 'https://antcpu.com/#contact' };
    case 'progress':   return { label: 'View Dashboard',   url: 'https://antcpu.io/dashboard' };
    default:           return { label: 'Explore ANTCPU',   url: 'https://antcpu.com' };
  }
}

/* ── POST ─────────────────────────────────────────────────── */

export async function POST(req: NextRequest) {
  const t0 = Date.now();

  try {
    const body = await req.json();
    const {
      message,
      surface:        rawSurface,
      intern_id,
      email,
      lang:           langOverride,
      generate_image  = false,
      image_url,
      image_prompt,
    } = body;

    if (!message?.trim()) {
      return NextResponse.json(
        { error: 'message is required' },
        { status: 400, headers: CORS }
      );
    }

    const surface = VALID_SURFACES.has(rawSurface) ? rawSurface : DEFAULT_SURFACE;
    const lang    = langOverride || detectLang(message);
    const intent  = detectIntent(message);
    const logId   = crypto.randomUUID();

    // ── Load live context ──────────────────────────────────────────────────────
    let clock:      any = null;
    let challenger: any = null;

    const [clockRes, challengerRes] = await Promise.allSettled([
      fetch(BASE + '/api/clock', { cache: 'no-store' }).then(r => r.json()).catch(() => null),
      intern_id
        ? supabase
            .from('challengers')
            .select('first_name, handle, track, cohort, progress_pct, flag, intern_id')
            .eq('intern_id', intern_id)
            .maybeSingle()
            .then(({ data }) => data)
        : Promise.resolve(null),
    ]);

    if (clockRes.status === 'fulfilled')      clock      = clockRes.value;
    if (challengerRes.status === 'fulfilled') challenger = challengerRes.value;

    // ── Build context-injected prompt ─────────────────────────────────────────
    const renderedContext = ANTCPU_CONTEXT
      .replace('{{SURFACE}}',          surface)
      .replace('{{TIMESTAMP}}',        new Date().toISOString())
      .replace('{{COHORT}}',           clock?.cohort           ?? 'january-2027-monthly')
      .replace('{{DAY}}',              String(clock?.day       ?? '—'))
      .replace('{{TOTAL_DAYS}}',       String(clock?.total_days ?? '31'))
      .replace('{{CHALLENGER_NAME}}',  challenger?.handle      ?? challenger?.first_name ?? 'Guest')
      .replace('{{TRACK}}',            challenger?.track       ?? '—')
      .replace('{{PROGRESS}}',         String(challenger?.progress_pct ?? 0))
      .replace('{{INTERN_ID}}',        intern_id               ?? '—')
      .replace('{{ARENA_CONTEXT}}',    ARENA_CONTEXT);

    const fullPrompt = renderedContext + '\n\nUser: ' + message;

    // ── Call Gemini via /api/agents/run ────────────────────────────────────────
    const geminiRes = await fetch(BASE + '/api/agents/run', {
      method:  'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        prompt:  fullPrompt,
        botId:   6,
        channel: surface,
        email:   email ?? null,
      }),
    });

    let reply = 'I am here to help. What do you need?';
    let tokens = 0;

    if (geminiRes.ok) {
      const geminiData = await geminiRes.json();
      reply  = geminiData.result  ?? reply;
      tokens = geminiData.tokens  ?? 0;
    }

    // ── Shape reply for surface ────────────────────────────────────────────────
    if (surface === 'inline') {
      // 1 sentence only
      reply = reply.split(/[.!?]/)[0].trim() + '.';
    } else if (surface === 'popup' || surface === 'mobile') {
      // Max 2 sentences
      const sentences = reply.match(/[^.!?]+[.!?]+/g) ?? [reply];
      reply = sentences.slice(0, 2).join(' ').trim();
    }

    // ── Cloudinary image pipeline ──────────────────────────────────────────────
    // generate_image is reserved for antcoin territory
    // antcoin (samplecoin) is consumed to unlock image creation on the antchain
    // For now: user-provided image_url uploads to Cloudinary for CDN delivery
    // generate_image=true returns a stub pointing to antcoin gate
    let image: { url: string; public_id: string } | null = null;
    let imageGated = false;

    if (generate_image) {
      // Gated — antcoin required
      imageGated = true;
    } else if (image_url) {
      const folder = 'antcpu/agent-generated';
      const tags   = ['agent', surface, intern_id ?? 'public'].filter(Boolean);
      image = await uploadToCloudinary(image_url, folder, tags);
    }

    // ── CTA ────────────────────────────────────────────────────────────────────
    const cta = ctaForIntent(intent, surface);

    // ── Discord log — only if challenger is identified ─────────────────────────
    if (intern_id && challenger) {
      notifyInternship('intern_message', {
        title:       '⚡ Agent — ' + (challenger.handle ?? intern_id),
        description: message.slice(0, 200),
        color:       DC.orange,
        fields: [
          { name: 'Surface', value: surface,                        inline: true },
          { name: 'Intent',  value: intent,                         inline: true },
          { name: 'Lang',    value: lang,                           inline: true },
          { name: 'Track',   value: challenger.track  ?? '—',       inline: true },
          { name: 'Progress',value: (challenger.progress_pct ?? 0) + '%', inline: true },
        ],
        footer: 'antcpu agent · ' + (clock?.cohort ?? 'january-2027'),
        url:    'https://antcpu.io/dashboard/',
      }).catch(() => {});
    }

    // ── Log to agent_runs ──────────────────────────────────────────────────────
    Promise.resolve(supabase.from('agent_runs').insert({
      agent_id:     'antcpu',
      channel:      surface,
      trigger:      'user',
      input:        message.slice(0, 500),
      output:       reply.slice(0, 500),
      tokens,
      status:       'complete',
      email:        email ?? null,
      source_route: '/api/agents/antcpu',
      })).then(() => {}).catch(() => {});

    // ── Response ───────────────────────────────────────────────────────────────
    return NextResponse.json({
      ok:      true,
      reply,
      lang,
      intent,
      surface,
      log_id:  logId,
      ms:      Date.now() - t0,
      ...(image      ? { image }      : {}),
      ...(imageGated ? { image_gated: true, image_gate_url: 'https://antcpu.com/antcoin' } : {}),
      ...(cta     ? { cta }     : {}),
      ...(challenger ? {
        context: {
          handle:   challenger.handle,
          track:    challenger.track,
          progress: challenger.progress_pct,
          cohort:   challenger.cohort,
          day:      clock?.day ?? null,
        },
      } : {}),
    }, { headers: CORS });

  } catch (e: unknown) {
    const message = e instanceof Error ? e.message : 'Unknown error';
    console.error('[agents/antcpu] error:', message);
    return NextResponse.json(
      { error: message },
      { status: 500, headers: CORS }
    );
  }
}
