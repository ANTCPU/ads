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

export default function ChallengeLeaderboardModule(_ctx: ModuleContext) {
  const [challengers, setChallengers] = useState<Challenger[]>([]);
  const [loading,     setLoading]     = useState(true);

  useEffect(() => {
    fetch('/api/internship/health')
      .then(r => r.json())
      .then(d => {
        const sorted = [...(d.challengers || [])].sort((a: Challenger, b: Challenger) =>
          b.progress - a.progress || b.gates_done - a.gates_done
        );
        setChallengers(sorted.slice(0, 10));
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, []);

  if (loading) return (
    <div style={{ padding: '1rem', color: muted, fontSize: '0.82rem', textAlign: 'center' }}>
      Loading leaderboard...
    </div>
  );

  return (
    <div style={{ fontFamily: 'system-ui, sans-serif' }}>
      <div style={{ fontWeight: 800, fontSize: '0.88rem', color: gold, marginBottom: '0.75rem' }}>
        🏆 Challenge Leaderboard
      </div>

      {challengers.length === 0 ? (
        <div style={{ color: muted, fontSize: '0.82rem', textAlign: 'center', padding: '1rem 0' }}>
          No challengers yet.
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.35rem' }}>
          {challengers.map((c, i) => (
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
                <div style={{ height: '100%', width: `${c.progress}%`,
                  background: c.progress >= 75 ? gold : c.progress >= 50 ? green : accent,
                  borderRadius: 2 }} />
              </div>
              <span style={{ fontSize: '0.7rem', fontWeight: 700,
                color: c.progress >= 75 ? gold : c.progress >= 50 ? green : accent,
                minWidth: 32, textAlign: 'right' }}>
                {c.progress}%
              </span>
            </a>
          ))}
        </div>
      )}

      <a href="https://antcpu.io/apply/" target="_blank" rel="noopener noreferrer"
        style={{ display: 'block', textAlign: 'center', marginTop: '0.75rem',
          fontSize: '0.72rem', color: accent, textDecoration: 'none', fontWeight: 700 }}>
        Join the next cohort →
      </a>
    </div>
  );
}
