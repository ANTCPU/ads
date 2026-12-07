// app/api/user-auth/route.ts
// ─── Arena User Auth ──────────────────────────────────────────────────────────
// PIN-based authentication for arena users.
// Called by VaultModal login path — public, no auth required.
//
// v2 (Sep 2026):
//   — try/catch wraps full handler — no unhandled crashes
//   — input sanitisation — email + pin capped
//   — country returned in user object — needed by MAC + profile/full
//   — void pattern — consistent with codebase
// ─────────────────────────────────────────────────────────────────────────────

import { NextRequest, NextResponse } from 'next/server';
import { createClient }              from '@supabase/supabase-js';

// ─── In-memory rate limiter ───────────────────────────────────────────────────
// 10 attempts per IP per 15 min window.
// Per-instance only — replace with @vercel/kv for cross-instance enforcement.

const _authAttempts = new Map<string, { count: number; resetAt: number }>();

function checkRateLimit(ip: string): boolean {
  const now    = Date.now();
  const window = 15 * 60 * 1000;
  const max    = 10;
  const entry  = _authAttempts.get(ip);
  if (!entry || now > entry.resetAt) {
    _authAttempts.set(ip, { count: 1, resetAt: now + window });
    return true;
  }
  if (entry.count >= max) return false;
  entry.count++;
  return true;
}

// ─── Super admin check — server-side only ────────────────────────────────────
// SUPER_EMAIL + SUPER_PIN live in env — never NEXT_PUBLIC_.
// Client sees identical response to a normal PIN user.

function isSuperAdmin(email: string): boolean {
  const s = process.env.SUPER_EMAIL || '';
  return s.length > 0 && email === s;
}

function superPinValid(pin: string): boolean {
  return pin === (process.env.SUPER_PIN || '');
}



const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
);

const BASE_URL = process.env.NEXT_PUBLIC_APP_URL || 'https://antcpu-ads.vercel.app';

function notify(email: string, type: string, title: string, message: string) {
  void fetch(`${BASE_URL}/api/notify`, {
    method:  'POST',
    headers: { 'Content-Type': 'application/json' },
    body:    JSON.stringify({ email, type, title, message }),
  }).catch(() => {});
}

export async function POST(req: NextRequest) {
  try {
    // ── Rate limit ────────────────────────────────────────────────────────────
    const ip = req.headers.get('x-forwarded-for')?.split(',')[0]?.trim()
            ?? req.headers.get('x-real-ip')
            ?? 'unknown';

    if (!checkRateLimit(ip)) {
      return NextResponse.json(
        { ok: false, error: 'Too many attempts. Try again in 15 minutes.' },
        { status: 429 }
      );
    }

    // ── Super admin — server-side PIN check ───────────────────────────────────
    const norm_early = String((await req.clone().json()).email || '').trim().toLowerCase();
    if (isSuperAdmin(norm_early)) {
      const pin_early = String((await req.clone().json()).pin || '').trim();
      if (pin_early === '__check__') {
        return NextResponse.json({ ok: true, hasPinSet: true });
      }
      if (!superPinValid(pin_early)) {
        return NextResponse.json({ ok: false, error: 'Invalid PIN' }, { status: 401 });
      }
      return NextResponse.json({
        ok: true,
        user: {
          email: norm_early, name: 'Antony', brand: 'ANTCPU',
          trialStatus: 'team', role: 'super',
          membershipTier: 'team', streakDays: 0, country: '',
        }
      });
    }

    const body = await req.json();
    const { email, pin } = body;

    if (!email || !pin) {
      return NextResponse.json({ ok: false }, { status: 400 });
    }

    // ── Sanitise ──────────────────────────────────────────────────────────────
    const norm      = String(email).trim().toLowerCase().slice(0, 200);
    const cleanPin  = String(pin).trim().slice(0, 20);

    const { data } = await supabase
      .from('ad_signups')
      .select('pin, name, brand_name, status, role, last_login, created_at, points, promo_code, membership_tier, streak_days, country')
      .eq('email', norm)
      .maybeSingle();

    if (!data) {
      return NextResponse.json({ ok: false, error: 'User not found' }, { status: 404 });
    }

    // ── PIN check probe ───────────────────────────────────────────────────────
    if (cleanPin === '__check__') {
      if (!data.pin) return NextResponse.json({ ok: false, error: 'No PIN set' }, { status: 400 });
      return NextResponse.json({ ok: true, hasPinSet: true });
    }

    if (!data.pin) return NextResponse.json({ ok: false, error: 'No PIN set' }, { status: 400 });
    if (data.pin !== cleanPin) return NextResponse.json({ ok: false, error: 'Invalid PIN' }, { status: 401 });

    // ── Successful auth ───────────────────────────────────────────────────────
    const now       = new Date();
    const lastLogin = data.last_login ? new Date(data.last_login) : null;
    const createdAt = data.created_at ? new Date(data.created_at) : null;
    const daysSince = lastLogin
      ? (now.getTime() - lastLogin.getTime()) / 86_400_000
      : null;
    const isNewUser = createdAt
      ? (now.getTime() - createdAt.getTime()) < 86_400_000
      : false;
    const userPoints = data.points || 0;
    const firstName  = data.name?.split(' ')[0] || 'there';

    // ── Login nudges ──────────────────────────────────────────────────────────
    if (isNewUser && !lastLogin) {
      notify(norm, 'nudge',
        '🎉 You\'re in the Arena',
        `Welcome ${firstName}. Create your first ad and Aria will have it live within hours. Every share earns points — the ladder starts now.`
      );
    } else if (daysSince !== null && daysSince >= 7) {
      const days = Math.floor(daysSince);
      notify(norm, 'nudge',
        '👋 Welcome back to the Arena',
        `It's been ${days} day${days === 1 ? '' : 's'}, ${firstName}. Your brand has ${userPoints} pts. Share your ad today to climb the ranks.`
      );
    }

    // ── Update last_login — fire and forget ───────────────────────────────────
    void supabase
      .from('ad_signups')
      .update({ last_login: now.toISOString() })
      .eq('email', norm);

    return NextResponse.json({
      ok: true,
      user: {
        email:          norm,
        name:           data.name           || '',
        brand:          data.brand_name     || '',
        trialStatus:    data.status         || 'trial',
        role:           data.role           || 'user',
        membershipTier: data.membership_tier || 'trial',
        streakDays:     data.streak_days    || 0,
        country:        data.country        || '',
      }
    });

  } catch {
    return NextResponse.json({ ok: false, error: 'Bad request' }, { status: 400 });
  }
}
