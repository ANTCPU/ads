'use client';
// app/modules/challenge-leaderboard/index.tsx
// ── Challenge Leaderboard Module ─────────────────────────────────────────────
// Top challengers ranked by progress + arena pts
// ─────────────────────────────────────────────────────────────────────────────

import { useState, useEffect } from 'react';
import type { ModuleContext }   from '../types';

const accent = '#00e5ff';
const orange = '#f0883e';
const gold   = '#D4AF37';
const green  = '#22c55e';
const card   = '#0d0d0d';
const border = '#1a1a1a';
const muted  = '#555';

type Challenger = {
  handle: string; first_name: string; track: string;
  progress: number; mood: string; flag: string;
  gates_done: number; hrs_since: number;
};

const RANK_ICON = ['🥇','🥈','🥉'];
const KNOWN_COHORTS = ['november-2026', 'december-2026', 'january-2027'];

export default function ChallengeLeaderboardModule(_ctx: ModuleContext) {
  const [challengers, setChallengers] = useState<Challenger[]>([]);
  const [loading,     setLoading]     = useState(true);
  const [cohort,      setCohort]      = useState('december-2026');
  const [showAll,     setShowAll]     = useState(false);

  useEffect(() => {
    setLoading(true);
    fetch(`/api/internship/challengers?view=office&cohort=${cohort}`)
      .then(r => r.json())
      .then(d => {
        const sorted = [...(d.challengers || [])].sort((a: any, b: any) =>
          (b.progress ?? 0) - (a.progress ?? 0)
        );
        setChallengers(sorted);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, [cohort]);

  if (loading) return (
    <div style={{ padding: '1rem', color: muted, fontSize: '0.82rem', textAlign: 'center' }}>
      Loading leaderboard...
    </div>
  );

  return (
    <div style={{ fontFamily: 'system-ui, sans-serif' }}>
      {/* Header + cohort tabs */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between',
        marginBottom: '0.65rem', flexWrap: 'wrap', gap: '0.4rem' }}>
        <div style={{ fontWeight: 800, fontSize: '0.88rem', color: gold }}>
          🏆 Challenge Leaderboard
        </div>
        <div style={{ display: 'flex', gap: '0.3rem', flexWrap: 'wrap' }}>
          {KNOWN_COHORTS.map(c => (
            <button key={c} onClick={() => setCohort(c)}
              style={{ fontSize: '0.62rem', fontWeight: 700,
                padding: '0.15rem 0.5rem',
                background: cohort === c ? gold : 'transparent',
                border: `1px solid ${cohort === c ? gold : muted}`,
                borderRadius: 999, color: cohort === c ? '#000' : muted,
                cursor: 'pointer' }}>
              {c.split('-')[0].slice(0,3).toUpperCase()}
            </button>
          ))}
        </div>
      </div>

      {/* Stats row */}
      {!loading && challengers.length > 0 && (
        <div style={{ display: 'flex', gap: '0.75rem', marginBottom: '0.65rem' }}>
          {[
            { label: 'Total',    value: challengers.length },
            { label: 'Avg',      value: `${Math.round(challengers.reduce((s,c) => s+(c.progress??0),0)/challengers.length)}%` },
            { label: '🌟',       value: challengers.filter(c=>c.flag==='shining').length },
            { label: '😟 Risk',  value: challengers.filter(c=>c.flag==='at-risk'||c.flag==='stalled').length },
          ].map(s => (
            <div key={s.label} style={{ textAlign: 'center', flex: 1 }}>
              <div style={{ fontSize: '0.88rem', fontWeight: 800, color: gold }}>{s.value}</div>
              <div style={{ fontSize: '0.55rem', color: muted, textTransform: 'uppercase' }}>{s.label}</div>
            </div>
          ))}
        </div>
      )}

      {challengers.length === 0 ? (
        <div style={{ color: muted, fontSize: '0.82rem', textAlign: 'center', padding: '1rem 0' }}>
          No challengers yet.
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.35rem' }}>
          {(showAll ? challengers : challengers.slice(0, 10)).map((c, i) => (
            <a key={c.handle} href={`/office/${c.handle}`} target="_blank" rel="noopener noreferrer"
              style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', background: card,
                border: `1px solid ${i === 0 ? gold + '50' : border}`,
                borderRadius: '8px', padding: '0.55rem 0.75rem', textDecoration: 'none',
                transition: 'border-color 0.15s' }}
              onMouseEnter={e => (e.currentTarget.style.borderColor = accent + '60')}
              onMouseLeave={e => (e.currentTarget.style.borderColor = i === 0 ? gold + '50' : border)}>
              <span style={{ fontSize: '0.9rem', minWidth: '1.2rem', textAlign: 'center' }}>
                {RANK_ICON[i] ?? <span style={{ fontSize: '0.72rem', color: muted }}>#{i + 1}</span>}
              </span>
              <span style={{ fontSize: '0.9rem' }}>{c.mood}</span>
              <span style={{ fontSize: '0.8rem', fontWeight: 700, color: '#fff', flex: 1 }}>
                {c.first_name}
              </span>
              <span style={{ fontSize: '0.65rem', color: c.track === 'dev' ? '#0070f3' : orange }}>
                {c.track === 'dev' ? '💻' : '📣'}
              </span>
              <div style={{ width: 50, height: 4, background: border, borderRadius: 2, overflow: 'hidden' }}>
                <div style={{ height: '100%', width: `${(c.progress ?? 0)}%`,
                  background: (c.progress ?? 0) >= 75 ? gold : (c.progress ?? 0) >= 50 ? green : accent,
                  borderRadius: 2 }} />
              </div>
              <span style={{ fontSize: '0.7rem', fontWeight: 700,
                color: (c.progress ?? 0) >= 75 ? gold : (c.progress ?? 0) >= 50 ? green : accent,
                minWidth: 32, textAlign: 'right' }}>
                {(c.progress ?? 0)}%
              </span>
            </a>
          ))}
        </div>
      )}

      {challengers.length > 10 && (
        <button onClick={() => setShowAll(s => !s)}
          style={{ width: '100%', background: 'transparent',
            border: `1px solid ${muted}`, borderRadius: '6px',
            padding: '0.35rem', color: muted, fontSize: '0.7rem',
            cursor: 'pointer', marginBottom: '0.5rem' }}>
          {showAll ? `▲ Show top 10` : `▼ Show all ${challengers.length}`}
        </button>
      )}

      <a href="https://antcpu.io/apply/" target="_blank" rel="noopener noreferrer"
        style={{ display: 'block', textAlign: 'center', marginTop: '0.75rem',
          fontSize: '0.72rem', color: accent, textDecoration: 'none', fontWeight: 700 }}>
        Join the next cohort →
      </a>
    </div>
  );
}
