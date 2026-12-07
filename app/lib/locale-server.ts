// app/lib/locale-server.ts
// ─── Server-side locale detection ────────────────────────────────────────────
// Reads Accept-Language header — no cookie, no client JS.
// Use in server components and route handlers only.
// Never import in 'use client' files.

import { headers }          from 'next/headers';
import { locales, Locale }  from './i18n/index';

export async function detectLocale(): Promise<Locale> {
  const h      = await headers();
  const accept = h.get('accept-language') ?? '';
  // "en-US,en;q=0.9,es;q=0.8" → "en"
  const lang   = accept.split(',')[0]?.split('-')[0]?.toLowerCase() ?? 'en';
  return (locales.includes(lang as Locale) ? lang : 'en') as Locale;
}
