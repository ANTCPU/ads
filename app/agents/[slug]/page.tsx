'use client';
// app/agents/[slug]/page.tsx
// ─── Agent Profile Page — /agents/mac, /agents/aria, /agents/ant-01 etc ───────

import { useState }           from 'react';
import { useParams, useRouter } from 'next/navigation';
import ArenaNav               from '../../components/ArenaNav';
import ArenaFooter            from '../../components/ArenaFooter';
import { getAgent, AGENTS, type Agent } from '../../lib/agentProfiles';

const bg     = '#0a0a0a';
const card   = '#111';
const border = '#1a1a1a';
const muted  = '#555';
const white  = '#fff';

type FormState = 'idle' | 'sending' | 'done' | 'error';

function AgentForm({ agent }: { agent: Agent }) {
  const [values,  setValues]  = useState<Record<string, string>>({});
  const [state,   setState]   = useState<FormState>('idle');
  const [result,  setResult]  = useState<string>('');
  const [errMsg,  setErrMsg]  = useState<string>('');

  const inp: React.CSSProperties = {
    width: '100%', background: '#0a0a0a',
    border: `1px solid ${border}`, borderRadius: '8px',
    padding: '0.65rem 0.85rem', color: white,
    fontSize: '0.85rem', outline: 'none',
    boxSizing: 'border-box', fontFamily: 'inherit',
    transition: 'border-color 0.15s',
  };

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setState('sending');
    setErrMsg('');
    setResult('');

    // Inject pod id for ANT agents
    const payload = { ...values };
    if (agent.slug.startsWith('ant-')) {
      payload.pod = agent.slug;
      payload.podName = agent.name;
      payload.podRole = agent.role;
    }

    try {
      const res  = await fetch(agent.form.endpoint, {
        method:  'POST',
        headers: { 'Content-Type': 'application/json' },
        body:    JSON.stringify(payload),
      });
      const data = await res.json();
      if (res.ok && (data.output || data.result || data.verdict || data.copy)) {
        setResult(data.output || data.result || data.verdict || data.copy || JSON.stringify(data, null, 2));
        setState('done');
      } else {
        setErrMsg(data.error || 'Something went wrong — try again.');
        setState('error');
      }
    } catch {
      setErrMsg('Network error — try again.');
      setState('error');
    }
  }

  if (state === 'done') return (
    <div>
      <div style={{ background: `${agent.color}10`, border: `1px solid ${agent.color}30`,
        borderRadius: '12px', padding: '1.25rem', marginBottom: '1rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.75rem' }}>
          <span style={{ fontSize: '1.2rem' }}>{agent.icon}</span>
          <span style={{ fontWeight: 700, fontSize: '0.85rem', color: agent.color }}>
            {agent.name} responded
          </span>
        </div>
        <pre style={{ fontSize: '0.82rem', color: '#ccc', lineHeight: 1.7,
          whiteSpace: 'pre-wrap', wordBreak: 'break-word', margin: 0,
          fontFamily: 'system-ui, sans-serif' }}>
          {result}
        </pre>
      </div>
      <button onClick={() => { setState('idle'); setResult(''); setValues({}); }}
        style={{ background: 'transparent', border: `1px solid ${border}`,
          borderRadius: '8px', color: muted, fontSize: '0.75rem',
          padding: '0.4rem 0.85rem', cursor: 'pointer' }}>
        ↺ Run again
      </button>
    </div>
  );

  return (
    <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
      {agent.form.fields.filter(f => f.key !== 'pod').map(field => (
        <div key={field.key}>
          <label style={{ fontSize: '0.72rem', color: muted, fontWeight: 700,
            textTransform: 'uppercase', letterSpacing: '0.08em',
            display: 'block', marginBottom: '0.35rem' }}>
            {field.label}{field.required && <span style={{ color: agent.color }}> *</span>}
          </label>
          {field.type === 'textarea' ? (
            <textarea
              value={values[field.key] || ''}
              onChange={e => setValues(v => ({ ...v, [field.key]: e.target.value }))}
              placeholder={field.placeholder}
              rows={4}
              required={field.required}
              style={{ ...inp, resize: 'vertical' }}
              onFocus={e  => (e.currentTarget.style.borderColor = agent.color + '80')}
              onBlur={e   => (e.currentTarget.style.borderColor = border)}
            />
          ) : field.type === 'select' ? (
            <select
              value={values[field.key] || ''}
              onChange={e => setValues(v => ({ ...v, [field.key]: e.target.value }))}
              required={field.required}
              style={{ ...inp, cursor: 'pointer' }}
              onFocus={e  => (e.currentTarget.style.borderColor = agent.color + '80')}
              onBlur={e   => (e.currentTarget.style.borderColor = border)}
            >
              <option value="">Select…</option>
              {field.options?.map(o => <option key={o} value={o}>{o}</option>)}
            </select>
          ) : (
            <input
              type={field.type}
              value={values[field.key] || ''}
              onChange={e => setValues(v => ({ ...v, [field.key]: e.target.value }))}
              placeholder={field.placeholder}
              required={field.required}
              style={inp}
              onFocus={e  => (e.currentTarget.style.borderColor = agent.color + '80')}
              onBlur={e   => (e.currentTarget.style.borderColor = border)}
            />
          )}
        </div>
      ))}

      {state === 'error' && (
        <div style={{ fontSize: '0.75rem', color: '#ef4444',
          background: '#ef444410', border: '1px solid #ef444430',
          borderRadius: '6px', padding: '0.5rem 0.75rem' }}>
          {errMsg}
        </div>
      )}

      <button type="submit" disabled={state === 'sending'}
        style={{ background: state === 'sending' ? muted : agent.color,
          border: 'none', borderRadius: '8px',
          color: '#000', fontWeight: 800, fontSize: '0.88rem',
          padding: '0.75rem', cursor: state === 'sending' ? 'wait' : 'pointer',
          transition: 'opacity 0.15s' }}>
        {state === 'sending' ? `${agent.icon} Working…` : agent.form.submitLabel}
      </button>
    </form>
  );
}

export default function AgentProfilePage() {
  const router = useRouter();
  const params = useParams();
  const slug   = (params?.slug as string) || '';
  const agent  = getAgent(slug);

  if (!agent) return (
    <div style={{ background: bg, minHeight: '100vh', color: white,
      fontFamily: 'system-ui, sans-serif', display: 'flex',
      alignItems: 'center', justifyContent: 'center', flexDirection: 'column', gap: '1rem' }}>
      <ArenaNav />
      <div style={{ textAlign: 'center', padding: '3rem' }}>
        <div style={{ fontSize: '2rem', marginBottom: '0.5rem' }}>🤖</div>
        <div style={{ color: muted, marginBottom: '1rem' }}>Agent not found: {slug}</div>
        <button onClick={() => router.push('/agents')}
          style={{ background: '#f0883e', border: 'none', borderRadius: '8px',
            color: '#000', fontWeight: 700, padding: '0.6rem 1.25rem', cursor: 'pointer' }}>
          ← All Agents
        </button>
      </div>
    </div>
  );

  const STATUS_COLOR: Record<string, string> = {
    'active': '#22c55e', 'beta': '#f0883e', 'idle': '#555', 'coming-soon': '#7928ca',
  };
  const STATUS_LABEL: Record<string, string> = {
    'active': '🟢 Active', 'beta': '🧪 Beta', 'idle': '⏸ Idle', 'coming-soon': '🔜 Coming Soon',
  };

  // Related agents — same category, exclude self
  const related = AGENTS.filter(a => a.category === agent.category && a.slug !== agent.slug).slice(0, 3);

  return (
    <div style={{ background: bg, minHeight: '100vh', color: white,
      fontFamily: 'system-ui, sans-serif' }}>
      <ArenaNav />

      <div style={{ maxWidth: '760px', margin: '0 auto', padding: '2rem 1.25rem' }}>

        <button onClick={() => router.push('/agents')}
          style={{ background: 'none', border: 'none', color: muted,
            cursor: 'pointer', fontSize: '0.78rem', padding: 0, marginBottom: '1.5rem' }}>
          ← All Agents
        </button>

        {/* ── Hero card ── */}
        <div style={{ background: card, border: `1px solid ${agent.color}30`,
          borderRadius: '16px', padding: '2rem', marginBottom: '1.25rem',
          position: 'relative', overflow: 'hidden' }}>
          <div style={{ position: 'absolute', top: 0, left: 0, right: 0, height: '3px',
            background: `linear-gradient(90deg, ${agent.color}, ${agent.color}44, transparent)` }} />

          <div style={{ display: 'flex', alignItems: 'flex-start',
            justifyContent: 'space-between', marginBottom: '1rem', flexWrap: 'wrap', gap: '0.75rem' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
              <div style={{ width: 64, height: 64, borderRadius: '16px',
                background: `${agent.color}15`, border: `1px solid ${agent.color}40`,
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                fontSize: '2rem', flexShrink: 0 }}>
                {agent.icon}
              </div>
              <div>
                <h1 style={{ margin: 0, fontSize: '1.5rem', fontWeight: 900, color: white }}>
                  {agent.name}
                </h1>
                <div style={{ fontSize: '0.82rem', color: agent.color, fontWeight: 700, marginTop: '0.2rem' }}>
                  {agent.role}
                </div>
              </div>
            </div>
            <span style={{ fontSize: '0.68rem', fontWeight: 700,
              color: STATUS_COLOR[agent.status],
              background: STATUS_COLOR[agent.status] + '15',
              border: `1px solid ${STATUS_COLOR[agent.status]}30`,
              borderRadius: '999px', padding: '0.25rem 0.75rem', flexShrink: 0 }}>
              {STATUS_LABEL[agent.status]}
            </span>
          </div>

          <p style={{ fontSize: '0.88rem', color: '#aaa', lineHeight: 1.7,
            margin: '0 0 1.25rem' }}>
            {agent.description}
          </p>

          <div style={{ background: `${agent.color}08`, border: `1px solid ${agent.color}20`,
            borderRadius: '10px', padding: '0.85rem 1rem' }}>
            <div style={{ fontSize: '0.65rem', color: muted, fontWeight: 700,
              textTransform: 'uppercase', letterSpacing: '0.1em', marginBottom: '0.6rem' }}>
              What {agent.name} does behind the scenes
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem' }}>
              {agent.powers.map((p, i) => (
                <div key={i} style={{ display: 'flex', alignItems: 'flex-start',
                  gap: '0.5rem', fontSize: '0.82rem', color: '#ccc' }}>
                  <span style={{ color: agent.color, flexShrink: 0, marginTop: '0.1rem' }}>→</span>
                  <span>{p}</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* ── Form card ── */}
        <div style={{ background: card, border: `1px solid ${border}`,
          borderRadius: '14px', padding: '1.5rem', marginBottom: '1.25rem' }}>
          <div style={{ marginBottom: '1.25rem' }}>
            <div style={{ fontWeight: 800, fontSize: '1rem', color: white, marginBottom: '0.3rem' }}>
              {agent.form.title}
            </div>
            <div style={{ fontSize: '0.78rem', color: muted, lineHeight: 1.5 }}>
              {agent.form.description}
            </div>
          </div>
          <AgentForm agent={agent} />
        </div>

        {/* ── Related agents ── */}
        {related.length > 0 && (
          <div>
            <div style={{ fontSize: '0.65rem', color: muted, fontWeight: 700,
              textTransform: 'uppercase', letterSpacing: '0.1em', marginBottom: '0.75rem' }}>
              More {agent.category === 'content' ? 'Content Pods' : 'Agents'}
            </div>
            <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
              {related.map(a => (
                <button key={a.slug} onClick={() => router.push(`/agents/${a.slug}`)}
                  style={{ background: card, border: `1px solid ${border}`,
                    borderRadius: '10px', padding: '0.6rem 0.85rem',
                    cursor: 'pointer', display: 'flex', alignItems: 'center',
                    gap: '0.5rem', transition: 'border-color 0.15s' }}
                  onMouseEnter={e => (e.currentTarget.style.borderColor = a.color + '60')}
                  onMouseLeave={e => (e.currentTarget.style.borderColor = border)}>
                  <span style={{ fontSize: '1rem' }}>{a.icon}</span>
                  <div style={{ textAlign: 'left' }}>
                    <div style={{ fontSize: '0.78rem', fontWeight: 700, color: white }}>{a.name}</div>
                    <div style={{ fontSize: '0.65rem', color: muted }}>{a.role}</div>
                  </div>
                </button>
              ))}
            </div>
          </div>
        )}

      </div>
      <ArenaFooter />
    </div>
  );
}
