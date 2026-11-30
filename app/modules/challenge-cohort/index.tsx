'use client';
// app/modules/challenge-cohort/index.tsx
// ── Challenge Cohort Module ───────────────────────────────────────────────────
// Shows live cohort status from /api/internship/health
// Renders in any arena via ModuleSlots — default on /arena/antcpu
// ─────────────────────────────────────────────────────────────────────────────

import { useState, useEffect } from 'react';
import type { ModuleContext }   from '../types';

const accent  = '#00e5ff';
const orange  = '#f0883e';
const green   = '#22c55e';
const red     = '#ef4444';
const gold    = '#D4AF37';
const card    = '#0d0d0d';
const border  = '#1a1a1a';
const muted   = '#555';

type HealthData = {
  calendar:    { day: number; week: number; week_name: string; cohort: string; is_active: boolean };
  next_cohort: { cohort: string; opens_in_days: number; signups: number } | null;
  cohort:      { total: number; avg_progress: number; tracks: { dev: number; marketing: number }; mood_summary: { flag: string; emoji: string; count: number }[] };
  challengers: { handle: string; first_name: string; track: string; progress: number; mood: string; flag: string }[];
  ai:          { needs_attention: { handle: string; first_name: string; progress: number }[]; shining: string[] };
};

export default function ChallengeCohortModule(_ctx: ModuleContext) {
  const [data,    setData]    = useState<HealthData | null>(null);
  const [loading, setLoading] = useState(true);
  const [open,    setOpen]    = useState(false);

  useEffect(() => {
    fetch('/api/internship/health')
      .then(r => r.json())
      .then(d => { setData(d); setLoading(false); })
      .catch(() => setLoading(false));
  }, []);

  if (loading) return (
    <div style={{ padding: '1rem', color: muted, fontSize: '0.82rem', textAlign: 'center' }}>
      Loading cohort...
    </div>
  );

  if (!data) return null;

  const { calendar, next_cohort, cohort, challengers, ai } = data;
  const atRisk   = ai?.needs_attention?.length ?? 0;
  const shining  = ai?.shining?.length ?? 0;
  const moodMap  = Object.fromEntries((cohort.mood_summary || []).map(m => [m.flag, m]));
  const isActive = calendar.is_active;

  return (
    <div style={{ fontFamily: 'system-ui, sans-serif' }}>

      {/* ── Header ── */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '0.75rem' }}>
        <div>
          <div style={{ fontWeight: 800, fontSize: '0.88rem', color: accent }}>
            ⚡ Human in the Loop Challenge
          </div>
          <div style={{ fontSize: '0.7rem', color: muted, marginTop: '0.1rem' }}>
            {isActive
              ? `Day ${calendar.day} · Week ${calendar.week} · ${calendar.week_name} · ${calendar.cohort}`
              : `${calendar.cohort} · Closed`}
          </div>
        </div>
        <a href="/office/Antony0" target="_blank" rel="noopener noreferrer"
          style={{ fontSize: '0.68rem', color: accent, border: `1px solid ${accent}40`,
            borderRadius: '6px', padding: '0.2rem 0.6rem', textDecoration: 'none', fontWeight: 700 }}>
          🏢 Office →
        </a>
      </div>

      {/* ── Stats row ── */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '0.5rem', marginBottom: '0.75rem' }}>
        {[
          { label: 'Challengers', value: cohort.total,                    color: accent  },
          { label: 'Avg Progress', value: `${cohort.avg_progress}%`,      color: orange  },
          { label: '🌟 Shining',   value: shining,                        color: gold    },
          { label: '😟 At Risk',   value: atRisk,                         color: atRisk > 0 ? red : muted },
        ].map(s => (
          <div key={s.label} style={{ background: card, border: `1px solid ${border}`,
            borderRadius: '8px', padding: '0.5rem', textAlign: 'center' }}>
            <div style={{ fontSize: '1.1rem', fontWeight: 800, color: s.color }}>{s.value}</div>
            <div style={{ fontSize: '0.58rem', color: muted, textTransform: 'uppercase',
              letterSpacing: '0.06em', marginTop: '0.15rem' }}>{s.label}</div>
          </div>
        ))}
      </div>

      {/* ── Track split ── */}
      <div style={{ display: 'flex', gap: '0.5rem', marginBottom: '0.75rem' }}>
        <div style={{ flex: 1, background: card, border: `1px solid ${border}`, borderRadius: '8px',
          padding: '0.5rem 0.75rem', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <span style={{ fontSize: '0.75rem', color: '#0070f3', fontWeight: 700 }}>💻 Dev</span>
          <span style={{ fontSize: '1rem', fontWeight: 800, color: '#0070f3' }}>{cohort.tracks?.dev ?? 0}</span>
        </div>
        <div style={{ flex: 1, background: card, border: `1px solid ${border}`, borderRadius: '8px',
          padding: '0.5rem 0.75rem', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <span style={{ fontSize: '0.75rem', color: orange, fontWeight: 700 }}>📣 Marketing</span>
          <span style={{ fontSize: '1rem', fontWeight: 800, color: orange }}>{cohort.tracks?.marketing ?? 0}</span>
        </div>
      </div>

      {/* ── Challenger list toggle ── */}
      <button onClick={() => setOpen(o => !o)}
        style={{ width: '100%', background: 'transparent', border: `1px solid ${border}`,
          borderRadius: '8px', padding: '0.5rem 0.75rem', color: muted, fontSize: '0.75rem',
          cursor: 'pointer', textAlign: 'left', marginBottom: open ? '0.5rem' : 0,
          display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <span>👥 {challengers.length} challengers</span>
        <span>{open ? '▲' : '▼'}</span>
      </button>

      {open && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.35rem', marginBottom: '0.75rem' }}>
          {challengers.map(c => (
            <a key={c.handle} href={`/office/${c.handle}`} target="_blank" rel="noopener noreferrer"
              style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', background: card,
                border: `1px solid ${border}`, borderRadius: '8px', padding: '0.5rem 0.75rem',
                textDecoration: 'none', transition: 'border-color 0.15s' }}
              onMouseEnter={e => (e.currentTarget.style.borderColor = accent + '60')}
              onMouseLeave={e => (e.currentTarget.style.borderColor = border)}>
              <span style={{ fontSize: '0.9rem' }}>{c.mood}</span>
              <span style={{ fontSize: '0.78rem', fontWeight: 700, color: '#fff', flex: 1 }}>{c.first_name}</span>
              <span style={{ fontSize: '0.65rem', color: c.track === 'dev' ? '#0070f3' : orange }}>
                {c.track === 'dev' ? '💻' : '📣'}
              </span>
              <div style={{ width: 60, height: 4, background: border, borderRadius: 2, overflow: 'hidden' }}>
                <div style={{ height: '100%', width: `${c.progress}%`,
                  background: c.flag === 'shining' ? green : c.flag === 'at-risk' ? red : accent,
                  borderRadius: 2 }} />
              </div>
              <span style={{ fontSize: '0.65rem', color: muted, minWidth: 28, textAlign: 'right' }}>{c.progress}%</span>
            </a>
          ))}
        </div>
      )}

      {/* ── Next cohort pill ── */}
      {next_cohort && (
        <div style={{ background: `${accent}08`, border: `1px solid ${accent}25`,
          borderRadius: '8px', padding: '0.6rem 0.85rem',
          display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div>
            <div style={{ fontSize: '0.72rem', fontWeight: 700, color: accent }}>
              🗓 {next_cohort.cohort}
            </div>
            <div style={{ fontSize: '0.65rem', color: muted, marginTop: '0.1rem' }}>
              {next_cohort.signups} signed up · opens in {next_cohort.opens_in_days}d
            </div>
          </div>
          <a href="https://antcpu.io/apply/" target="_blank" rel="noopener noreferrer"
            style={{ fontSize: '0.7rem', fontWeight: 800, color: '#000',
              background: accent, borderRadius: '6px', padding: '0.3rem 0.75rem',
              textDecoration: 'none' }}>
            Apply →
          </a>
        </div>
      )}
    </div>
  );
}
