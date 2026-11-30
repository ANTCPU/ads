'use client';
// ── FounderDashboard.tsx ──────────────────────────────────────
// Founder-only platform status panel — fetches /api/internship/health
// Shows: cohort health, at-risk challengers, next cohort, actions
// ─────────────────────────────────────────────────────────────

import { useState, useEffect, useCallback } from 'react';

type HealthData = {
  status: string;
  response_ms: number;
  db_counts: {
    challengers: number;
    office_messages: number;
    direct_messages: number;
    badges_total: number;
    sessions_active_1h: number;
  };
  cohort: {
    total: number;
    avg_progress: number;
    tracks: { dev: number; marketing: number };
    mood_summary: { flag: string; emoji: string; count: number }[];
  };
  next_cohort: {
    cohort: string;
    opens_in_days: number;
    signups: number;
    apply_url: string;
  } | null;
  ai: {
    needs_attention: {
      handle: string;
      first_name: string;
      track: string;
      mood: string;
      progress: number;
      hrs_since: number;
      gates_done: number;
    }[];
    shining: string[];
    recommended_actions: string[];
  };
  routes: Record<string, string>;
};

export default function FounderDashboard({
  accent, border, subtext,
}: {
  accent: string; border: string; subtext: string;
}) {
  const [health, setHealth]   = useState<HealthData | null>(null);
  const [loading, setLoading] = useState(true);
  const [lastRefresh, setLastRefresh] = useState<Date | null>(null);

  const fetchHealth = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/internship/health', { cache: 'no-store' });
      const d   = await res.json();
      setHealth(d);
      setLastRefresh(new Date());
    } catch {}
    setLoading(false);
  }, []);

  useEffect(() => { fetchHealth(); }, [fetchHealth]);

  const healthy = health?.status?.includes('healthy');
  const moodMap = Object.fromEntries(
    (health?.cohort?.mood_summary ?? []).map(m => [m.flag, m])
  );

  return (
    <div className="mb-8 space-y-3">

      {/* ── Header ── */}
      <div className="flex items-center justify-between mb-1">
        <p style={{ fontSize: '0.65rem', fontWeight: 800, color: subtext, textTransform: 'uppercase', letterSpacing: '0.1em' }}>
          ⚡ Platform Status
        </p>
        <div className="flex items-center gap-2">
          {lastRefresh && (
            <span style={{ fontSize: '0.6rem', color: subtext, opacity: 0.5 }}>
              {lastRefresh.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
            </span>
          )}
          <button onClick={fetchHealth}
            style={{ fontSize: '0.65rem', color: accent, background: 'transparent', border: 'none', cursor: 'pointer', opacity: 0.7 }}>
            ↻
          </button>
        </div>
      </div>

      {loading && !health && (
        <div style={{ fontSize: '0.75rem', color: subtext, opacity: 0.4, padding: '1rem 0' }}>
          Loading platform data...
        </div>
      )}

      {health && (
        <>
          {/* ── Status + DB counts ── */}
          <div className="rounded-xl p-4" style={{ border: `1px solid ${border}`, background: 'rgba(255,255,255,0.02)' }}>
            <div className="flex items-center justify-between mb-3">
              <span style={{ fontSize: '0.8rem', fontWeight: 700, color: healthy ? '#22c55e' : '#f97316' }}>
                {health.status}
              </span>
              <span style={{ fontSize: '0.65rem', color: subtext, opacity: 0.5 }}>
                {health.response_ms}ms
              </span>
            </div>
            <div className="grid grid-cols-4 gap-2">
              {[
                { label: 'Challengers', value: health.db_counts.challengers, icon: '👥' },
                { label: 'Office Msgs', value: health.db_counts.office_messages, icon: '💬' },
                { label: 'DMs',         value: health.db_counts.direct_messages, icon: '📩' },
                { label: 'Badges',      value: health.db_counts.badges_total,    icon: '🎖' },
              ].map(({ label, value, icon }) => (
                <div key={label} className="rounded-lg p-2 text-center"
                  style={{ background: 'rgba(255,255,255,0.03)', border: `1px solid ${border}` }}>
                  <div style={{ fontSize: '1rem' }}>{icon}</div>
                  <div style={{ fontSize: '1.1rem', fontWeight: 800, color: accent }}>{value ?? '—'}</div>
                  <div style={{ fontSize: '0.55rem', color: subtext, opacity: 0.6, marginTop: 2 }}>{label}</div>
                </div>
              ))}
            </div>
          </div>

          {/* ── November cohort ── */}
          {health.cohort.total > 0 && (
            <div className="rounded-xl p-4" style={{ border: `1px solid ${border}`, background: 'rgba(255,255,255,0.02)' }}>
              <div className="flex items-center justify-between mb-3">
                <p style={{ fontSize: '0.7rem', fontWeight: 700, color: accent }}>
                  November 2026 · {health.cohort.total} active
                </p>
                <span style={{ fontSize: '0.65rem', color: subtext }}>
                  avg {health.cohort.avg_progress}% · 💻{health.cohort.tracks.dev} 📣{health.cohort.tracks.marketing}
                </span>
              </div>

              {/* Mood bar */}
              <div className="flex gap-2 mb-3 flex-wrap">
                {health.cohort.mood_summary.filter(m => m.count > 0).map(m => (
                  <span key={m.flag} style={{ fontSize: '0.7rem', color: subtext }}>
                    {m.emoji} {m.count}
                  </span>
                ))}
              </div>

              {/* Shining */}
              {health.ai.shining.length > 0 && (
                <div className="mb-3">
                  <p style={{ fontSize: '0.6rem', color: subtext, opacity: 0.5, marginBottom: 4 }}>🌟 SHINING</p>
                  <div className="flex flex-wrap gap-1">
                    {health.ai.shining.map(h => (
                      <a key={h} href={`/office/${h}`}
                        style={{ fontSize: '0.7rem', color: accent, textDecoration: 'none',
                          background: `${accent}15`, border: `1px solid ${accent}33`,
                          borderRadius: 6, padding: '2px 8px' }}>
                        {h}
                      </a>
                    ))}
                  </div>
                </div>
              )}

              {/* At-risk */}
              {health.ai.needs_attention.length > 0 && (
                <div>
                  <p style={{ fontSize: '0.6rem', color: '#f97316', opacity: 0.7, marginBottom: 4 }}>😟 NEEDS ATTENTION</p>
                  <div className="space-y-1">
                    {health.ai.needs_attention.map(c => (
                      <div key={c.handle} className="flex items-center justify-between rounded-lg px-3 py-2"
                        style={{ background: 'rgba(249,115,22,0.06)', border: '1px solid rgba(249,115,22,0.15)' }}>
                        <div className="flex items-center gap-2">
                          <a href={`/office/${c.handle}`}
                            style={{ fontSize: '0.75rem', fontWeight: 700, color: '#f97316', textDecoration: 'none' }}>
                            {c.handle}
                          </a>
                          <span style={{ fontSize: '0.65rem', color: subtext }}>
                            {c.track === 'marketing' ? '📣' : '💻'} · {c.progress}% · {c.gates_done} gates
                          </span>
                        </div>
                        <span style={{ fontSize: '0.6rem', color: subtext, opacity: 0.5 }}>
                          {c.hrs_since}h ago
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* ── December cohort ── */}
          {health.next_cohort && (
            <div className="rounded-xl p-4" style={{ border: `1px solid ${accent}44`, background: `${accent}08` }}>
              <div className="flex items-center justify-between mb-2">
                <p style={{ fontSize: '0.7rem', fontWeight: 700, color: accent }}>
                  🗓 December 2026 — Opens in {health.next_cohort.opens_in_days}d
                </p>
                <span style={{ fontSize: '0.7rem', fontWeight: 800, color: accent,
                  background: `${accent}22`, border: `1px solid ${accent}44`,
                  borderRadius: 20, padding: '2px 10px' }}>
                  {health.next_cohort.signups} signed up
                </span>
              </div>
              <div className="flex gap-2 mt-2">
                <a href="/office/Arena4"
                  style={{ fontSize: '0.7rem', color: accent, textDecoration: 'none',
                    background: `${accent}15`, border: `1px solid ${accent}33`,
                    borderRadius: 6, padding: '4px 10px', fontWeight: 600 }}>
                  💻 Hiro's Office
                </a>
                <a href="/office/Mohamed39"
                  style={{ fontSize: '0.7rem', color: accent, textDecoration: 'none',
                    background: `${accent}15`, border: `1px solid ${accent}33`,
                    borderRadius: 6, padding: '4px 10px', fontWeight: 600 }}>
                  📣 Mohamed's Office
                </a>
                <a href={health.next_cohort.apply_url} target="_blank" rel="noopener noreferrer"
                  style={{ fontSize: '0.7rem', color: '#000', textDecoration: 'none',
                    background: accent, borderRadius: 6, padding: '4px 10px', fontWeight: 700 }}>
                  Apply →
                </a>
              </div>
            </div>
          )}

          {/* ── Recommended actions ── */}
          {health.ai.recommended_actions.length > 0 && (
            <div className="rounded-xl p-4" style={{ border: `1px solid ${border}`, background: 'rgba(255,255,255,0.02)' }}>
              <p style={{ fontSize: '0.6rem', fontWeight: 800, color: subtext, textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: 8 }}>
                Recommended Actions
              </p>
              <ul className="space-y-1">
                {health.ai.recommended_actions.map((a, i) => (
                  <li key={i} style={{ fontSize: '0.72rem', color: subtext, paddingLeft: 8,
                    borderLeft: `2px solid ${accent}44`, lineHeight: 1.5 }}>
                    {a}
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* ── Route health ── */}
          <div className="rounded-xl p-3" style={{ border: `1px solid ${border}`, background: 'rgba(255,255,255,0.01)' }}>
            <p style={{ fontSize: '0.6rem', fontWeight: 800, color: subtext, textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: 6 }}>
              API Routes
            </p>
            <div className="flex flex-wrap gap-1">
              {Object.entries(health.routes).map(([k, v]) => (
                <span key={k} style={{ fontSize: '0.6rem', color: v.startsWith('✅') ? '#22c55e' : '#f97316',
                  background: v.startsWith('✅') ? 'rgba(34,197,94,0.08)' : 'rgba(249,115,22,0.08)',
                  border: `1px solid ${v.startsWith('✅') ? 'rgba(34,197,94,0.2)' : 'rgba(249,115,22,0.2)'}`,
                  borderRadius: 4, padding: '2px 6px' }}>
                  {v.startsWith('✅') ? '✅' : '❌'} {k}
                </span>
              ))}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
