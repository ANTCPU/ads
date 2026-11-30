'use client';
// app/agents/page.tsx
// ─── Agent Directory — public showcase of all ANTCPU ADS agents ───────────────

import { useState }              from 'react';
import { useRouter }             from 'next/navigation';
import ArenaNav                  from '../components/ArenaNav';
import ArenaFooter               from '../components/ArenaFooter';
import { AGENTS, CORE_AGENTS, CONTENT_AGENTS, type Agent } from '../lib/agentProfiles';

const bg     = '#0a0a0a';
const card   = '#111';
const border = '#1a1a1a';
const muted  = '#555';
const white  = '#fff';

const STATUS_PILL: Record<string, { label: string; color: string }> = {
  'active':       { label: '🟢 Active',      color: '#22c55e' },
  'beta':         { label: '🧪 Beta',         color: '#f0883e' },
  'idle':         { label: '⏸ Idle',          color: '#555'    },
  'coming-soon':  { label: '🔜 Coming Soon',  color: '#7928ca' },
};

function AgentCard({ agent, onClick }: { agent: Agent; onClick: () => void }) {
  const status = STATUS_PILL[agent.status] || STATUS_PILL['idle'];
  return (
    <div
      onClick={onClick}
      style={{
        background:   card,
        border:       `1px solid ${border}`,
        borderRadius: '14px',
        padding:      '1.25rem',
        cursor:       'pointer',
        transition:   'border-color 0.15s, transform 0.15s',
        position:     'relative',
        overflow:     'hidden',
      }}
      onMouseEnter={e => {
        e.currentTarget.style.borderColor = agent.color + '80';
        e.currentTarget.style.transform   = 'translateY(-2px)';
      }}
      onMouseLeave={e => {
        e.currentTarget.style.borderColor = border;
        e.currentTarget.style.transform   = 'translateY(0)';
      }}
    >
      {/* top accent */}
      <div style={{ position: 'absolute', top: 0, left: 0, right: 0, height: '2px',
        background: `linear-gradient(90deg, ${agent.color}, transparent)` }} />

      <div style={{ display: 'flex', alignItems: 'flex-start',
        justifyContent: 'space-between', marginBottom: '0.75rem' }}>
        <span style={{ fontSize: '2rem', lineHeight: 1 }}>{agent.icon}</span>
        <span style={{
          fontSize: '0.62rem', fontWeight: 700,
          color: status.color,
          background: status.color + '15',
          border: `1px solid ${status.color}30`,
          borderRadius: '999px', padding: '0.15rem 0.5rem',
        }}>
          {status.label}
        </span>
      </div>

      <div style={{ fontWeight: 800, fontSize: '1rem', color: white, marginBottom: '0.15rem' }}>
        {agent.name}
      </div>
      <div style={{ fontSize: '0.72rem', color: agent.color, fontWeight: 700, marginBottom: '0.5rem' }}>
        {agent.role}
      </div>
      <div style={{ fontSize: '0.78rem', color: muted, lineHeight: 1.5, marginBottom: '0.85rem' }}>
        {agent.tagline}
      </div>

      <div style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap', marginBottom: '0.85rem' }}>
        {agent.powers.slice(0, 2).map((p, i) => (
          <span key={i} style={{
            fontSize: '0.62rem', color: muted,
            background: '#1a1a1a', borderRadius: '6px',
            padding: '0.15rem 0.5rem',
          }}>
            {p.length > 32 ? p.slice(0, 32) + '…' : p}
          </span>
        ))}
      </div>

      <div style={{
        display: 'flex', alignItems: 'center', justifyContent: 'space-between',
        paddingTop: '0.75rem', borderTop: `1px solid ${border}`,
      }}>
        <span style={{ fontSize: '0.68rem', color: muted }}>
          {agent.form.fields.length} input{agent.form.fields.length !== 1 ? 's' : ''}
        </span>
        <span style={{
          fontSize: '0.72rem', fontWeight: 700,
          color: agent.color,
        }}>
          Talk to {agent.name} →
        </span>
      </div>
    </div>
  );
}

export default function AgentsPage() {
  const router  = useRouter();
  const [filter, setFilter] = useState<'all' | 'core' | 'content'>('all');

  const visible = filter === 'core'    ? CORE_AGENTS
                : filter === 'content' ? CONTENT_AGENTS
                : AGENTS;

  return (
    <div style={{ background: bg, minHeight: '100vh', color: white,
      fontFamily: 'system-ui, sans-serif' }}>
      <ArenaNav />

      <div style={{ maxWidth: '960px', margin: '0 auto', padding: '2.5rem 1.25rem' }}>

        {/* Header */}
        <div style={{ textAlign: 'center', marginBottom: '2.5rem' }}>
          <div style={{ fontSize: '0.72rem', color: '#f0883e', fontWeight: 700,
            letterSpacing: '0.15em', textTransform: 'uppercase', marginBottom: '0.5rem' }}>
            ANTCPU ADS · Agent Network
          </div>
          <h1 style={{ fontSize: '2rem', fontWeight: 900, color: white,
            margin: '0 0 0.75rem', lineHeight: 1.2 }}>
            Meet the Agents
          </h1>
          <p style={{ fontSize: '0.88rem', color: muted, maxWidth: '480px',
            margin: '0 auto 1.5rem', lineHeight: 1.6 }}>
            {AGENTS.length} agents running behind every ad, every review, every point.
            Brief them. They build.
          </p>

          {/* Filter tabs */}
          <div style={{ display: 'flex', gap: '0.4rem', justifyContent: 'center', flexWrap: 'wrap' }}>
            {([
              { key: 'all',     label: `All (${AGENTS.length})`              },
              { key: 'core',    label: `Core (${CORE_AGENTS.length})`        },
              { key: 'content', label: `Content Pods (${CONTENT_AGENTS.length})` },
            ] as const).map(f => (
              <button key={f.key} onClick={() => setFilter(f.key)} style={{
                background:   filter === f.key ? '#f0883e' : 'transparent',
                border:       `1px solid ${filter === f.key ? '#f0883e' : border}`,
                borderRadius: '999px',
                color:        filter === f.key ? '#000' : muted,
                fontSize:     '0.78rem', fontWeight: 700,
                padding:      '0.35rem 1rem', cursor: 'pointer',
                transition:   'all 0.15s',
              }}>
                {f.label}
              </button>
            ))}
          </div>
        </div>

        {/* Core agents — larger cards */}
        {(filter === 'all' || filter === 'core') && (
          <div style={{ marginBottom: '2rem' }}>
            {filter === 'all' && (
              <div style={{ fontSize: '0.65rem', color: muted, fontWeight: 700,
                textTransform: 'uppercase', letterSpacing: '0.12em', marginBottom: '1rem' }}>
                Core Agents
              </div>
            )}
            <div style={{ display: 'grid',
              gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))',
              gap: '1rem' }}>
              {CORE_AGENTS.map(agent => (
                <AgentCard
                  key={agent.slug}
                  agent={agent}
                  onClick={() => router.push(`/agents/${agent.slug}`)}
                />
              ))}
            </div>
          </div>
        )}

        {/* Content pods — compact grid */}
        {(filter === 'all' || filter === 'content') && (
          <div>
            {filter === 'all' && (
              <div style={{ fontSize: '0.65rem', color: muted, fontWeight: 700,
                textTransform: 'uppercase', letterSpacing: '0.12em', marginBottom: '1rem' }}>
                ANT Content Pods
              </div>
            )}
            <div style={{ display: 'grid',
              gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))',
              gap: '0.75rem' }}>
              {CONTENT_AGENTS.map(agent => (
                <AgentCard
                  key={agent.slug}
                  agent={agent}
                  onClick={() => router.push(`/agents/${agent.slug}`)}
                />
              ))}
            </div>
          </div>
        )}

        {/* Bottom CTA */}
        <div style={{ marginTop: '3rem', textAlign: 'center',
          background: card, border: `1px solid ${border}`,
          borderRadius: '14px', padding: '2rem' }}>
          <div style={{ fontSize: '1.1rem', fontWeight: 800, color: white, marginBottom: '0.5rem' }}>
            🤖 Agents work 24/7
          </div>
          <div style={{ fontSize: '0.82rem', color: muted, marginBottom: '1.25rem', lineHeight: 1.6 }}>
            Every ad you submit gets reviewed by Aria, scored by Scout,<br />
            and promoted by Mac and the ANT pods — automatically.
          </div>
          <div style={{ display: 'flex', gap: '0.75rem', justifyContent: 'center', flexWrap: 'wrap' }}>
            <button onClick={() => router.push('/create-ad')}
              style={{ background: '#f0883e', border: 'none', borderRadius: '8px',
                color: '#000', fontWeight: 800, fontSize: '0.85rem',
                padding: '0.65rem 1.5rem', cursor: 'pointer' }}>
              📢 Submit an Ad →
            </button>
            <button onClick={() => router.push('/arena')}
              style={{ background: 'transparent', border: `1px solid ${border}`,
                borderRadius: '8px', color: muted, fontWeight: 700,
                fontSize: '0.85rem', padding: '0.65rem 1.5rem', cursor: 'pointer' }}>
              🏟 View the Arena
            </button>
          </div>
        </div>

      </div>
      <ArenaFooter />
    </div>
  );
}
