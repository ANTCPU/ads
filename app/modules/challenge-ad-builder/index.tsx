'use client';
// app/modules/challenge-ad-builder/index.tsx
// ── Challenge Ad Builder Module ───────────────────────────────────────────────
// Quick ad submission form for challengers — submits to /api/internship/submit
// Reads antcpu_session for challenger identity
// ─────────────────────────────────────────────────────────────────────────────

import { useState } from 'react';
import type { ModuleContext } from '../types';

const accent = '#00e5ff';
const orange = '#f0883e';
const green  = '#22c55e';
const border = '#1a1a1a';
const muted  = '#555';
const card   = '#0d0d0d';

export default function ChallengeAdBuilderModule(_ctx: ModuleContext) {
  const [title,    setTitle]    = useState('');
  const [desc,     setDesc]     = useState('');
  const [url,      setUrl]      = useState('');
  const [state,    setState]    = useState<'idle'|'sending'|'done'|'error'>('idle');
  const [errMsg,   setErrMsg]   = useState('');

  function getSession() {
    try {
      const s = JSON.parse(localStorage.getItem('antcpu_session') || '{}');
      return {
        handle:    s?.handle    || localStorage.getItem('intern_handle') || '',
        intern_id: s?.intern_id || localStorage.getItem('intern_id')    || '',
        track:     s?.track     || 'dev',
      };
    } catch { return { handle: '', intern_id: '', track: 'dev' }; }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim() || !desc.trim() || !url.trim()) return;

    const session = getSession();
    if (!session.handle) {
      setErrMsg('Join the challenge to submit an ad.');
      setState('error');
      return;
    }

    setState('sending');
    setErrMsg('');

    try {
      const res = await fetch('/api/internship/submit', {
        method:  'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          intern_id:   session.intern_id,
          handle:      session.handle,
          track:       session.track,
          title:       title.trim(),
          description: desc.trim(),
          url:         url.trim(),
          type:        'ad',
        }),
      });

      if (res.ok) {
        setState('done');
        setTitle(''); setDesc(''); setUrl('');
      } else {
        const d = await res.json().catch(() => ({}));
        setErrMsg(d.error || 'Submission failed — try again.');
        setState('error');
      }
    } catch {
      setErrMsg('Network error — try again.');
      setState('error');
    }
  }

  if (state === 'done') return (
    <div style={{ background: `${green}10`, border: `1px solid ${green}40`,
      borderRadius: '10px', padding: '1.25rem', textAlign: 'center' }}>
      <div style={{ fontSize: '1.5rem', marginBottom: '0.5rem' }}>✅</div>
      <div style={{ fontWeight: 700, color: green, marginBottom: '0.25rem' }}>Ad submitted!</div>
      <div style={{ fontSize: '0.75rem', color: muted, marginBottom: '0.75rem' }}>
        Aria will review it shortly. Points awarded on approval.
      </div>
      <button onClick={() => setState('idle')}
        style={{ background: 'transparent', border: `1px solid ${border}`,
          borderRadius: '6px', color: muted, fontSize: '0.72rem',
          padding: '0.3rem 0.75rem', cursor: 'pointer' }}>
        Submit another
      </button>
    </div>
  );

  return (
    <div style={{ fontFamily: 'system-ui, sans-serif' }}>
      <div style={{ fontWeight: 800, fontSize: '0.88rem', color: orange, marginBottom: '0.1rem' }}>
        📢 Submit Your Ad
      </div>
      <div style={{ fontSize: '0.7rem', color: muted, marginBottom: '0.85rem' }}>
        Challengers — submit your brand ad to the Arena. Aria reviews within 24h.
      </div>

      <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '0.6rem' }}>
        <input
          value={title} onChange={e => setTitle(e.target.value)}
          placeholder="Ad title — short and punchy"
          maxLength={80}
          style={{ background: card, border: `1px solid ${border}`, borderRadius: '8px',
            padding: '0.6rem 0.75rem', color: '#fff', fontSize: '0.85rem', outline: 'none',
            width: '100%', boxSizing: 'border-box' }}
          onFocus={e => (e.currentTarget.style.borderColor = accent)}
          onBlur={e  => (e.currentTarget.style.borderColor = border)}
        />
        <textarea
          value={desc} onChange={e => setDesc(e.target.value)}
          placeholder="Description — what are you building or promoting?"
          maxLength={200} rows={3}
          style={{ background: card, border: `1px solid ${border}`, borderRadius: '8px',
            padding: '0.6rem 0.75rem', color: '#fff', fontSize: '0.82rem', outline: 'none',
            width: '100%', boxSizing: 'border-box', resize: 'vertical', fontFamily: 'inherit' }}
          onFocus={e => (e.currentTarget.style.borderColor = accent)}
          onBlur={e  => (e.currentTarget.style.borderColor = border)}
        />
        <input
          value={url} onChange={e => setUrl(e.target.value)}
          placeholder="https://your-link.com"
          type="url"
          style={{ background: card, border: `1px solid ${border}`, borderRadius: '8px',
            padding: '0.6rem 0.75rem', color: '#fff', fontSize: '0.85rem', outline: 'none',
            width: '100%', boxSizing: 'border-box' }}
          onFocus={e => (e.currentTarget.style.borderColor = accent)}
          onBlur={e  => (e.currentTarget.style.borderColor = border)}
        />

        {state === 'error' && (
          <div style={{ fontSize: '0.75rem', color: '#ef4444', padding: '0.4rem 0.6rem',
            background: '#ef444410', border: '1px solid #ef444430', borderRadius: '6px' }}>
            {errMsg || 'Something went wrong.'}
            {!getSession().handle && (
              <a href="https://antcpu.io/apply/" target="_blank" rel="noopener noreferrer"
                style={{ color: accent, marginLeft: '0.4rem', fontWeight: 700 }}>
                Apply →
              </a>
            )}
          </div>
        )}

        <button type="submit" disabled={state === 'sending' || !title.trim() || !desc.trim() || !url.trim()}
          style={{ background: state === 'sending' ? muted : orange, border: 'none',
            borderRadius: '8px', color: '#000', fontWeight: 800, fontSize: '0.85rem',
            padding: '0.65rem', cursor: state === 'sending' ? 'wait' : 'pointer',
            opacity: (!title.trim() || !desc.trim() || !url.trim()) ? 0.4 : 1,
            transition: 'opacity 0.15s' }}>
          {state === 'sending' ? 'Submitting...' : '🚀 Submit to Arena'}
        </button>
      </form>

      <div style={{ marginTop: '0.6rem', fontSize: '0.65rem', color: muted, textAlign: 'center' }}>
        Not a challenger yet?{' '}
        <a href="https://antcpu.io/apply/" target="_blank" rel="noopener noreferrer"
          style={{ color: accent, fontWeight: 700 }}>Apply free →</a>
      </div>
    </div>
  );
}
