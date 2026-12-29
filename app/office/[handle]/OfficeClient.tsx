'use client';

import { useState, useEffect } from 'react';
import { pingActivity } from '../../../lib/pingActivity';
import {
  THEMES, BADGE_MAP, NODE_MAP, GATE_NEXT, COUNTRY_TZ,
  safeFlag, stripGithubUrl, relativeTime,
  tierLabel, localTime, formatBadge, getNextGate,
} from '../../../lib/officeConstants';
import type { OfficeData, NextCohort, TrackKey } from '../../../types/office';
import IdentityIsland from './IdentityIsland';
import OfficeBanner from './OfficeBanner';
import MentorDashboard from './MentorDashboard';
import FounderDashboard from './FounderDashboard';
import PeoplePanel from './PeoplePanel';





// ── Elevation Banner ──────────────────────────────────────────
function ElevationBanner({
  level, track, accent, border,
}: {
  level?: number; track: string;
  accent: string; border: string;
}) {
  if (!level || level < 2) return null;

  const isBuilder = level >= 3;
  const emoji = isBuilder ? '🔥' : '⬆️';
  const title = isBuilder
    ? 'Week 2 Builder — Selected'
    : 'Week 2 Contender — Watch List';
  const message = isBuilder
    ? "You've been selected as a potential Week 3 team lead. Gate d8 is open. Fork the repo, write your PLAN.md, reply to Issue #1. Your work gets reviewed by Arena4 personally."
    : "You're on the watch list. Hit d8 this week to move up to Builder status.";
  const mentor = track === 'marketing'
    ? 'Mohamed39, Marketing Lead'
    : 'Arena4, Dev Lead';

  return (
    <div
      className="rounded-lg p-4 mb-6"
      style={{
        border: `1px solid ${accent}`,
        background: 'rgba(255,255,255,0.03)',
      }}
    >
      <p
        className="text-xs font-bold uppercase tracking-wide mb-1"
        style={{ color: accent }}
      >
        {emoji} {title}
      </p>
      <p className="text-sm mb-2 leading-relaxed opacity-80">
        {message}
      </p>
      <p className="text-xs opacity-40">
        — {mentor} · antcpu.io
      </p>
    </div>
  );
}

// ── Office Message Panel ──────────────────────────────────────
function OfficeMessagePanel({
  cohort, handle, track, accent, border, subtext, isElevated = false, myInternId = '', isFounder = false,
}: {
  cohort: string; handle: string; track: string;
  accent: string; border: string; subtext: string;
  isElevated?: boolean; myInternId?: string; isFounder?: boolean;
}) {
  const rooms = track === 'marketing'
    ? ['general', 'marketing', 'mentors', 'standups', 'people']
    : ['general', 'dev', 'mentors', 'standups', 'people'];

  const roomLabels: Record<string, string> = {
    general: '💬 General', dev: '💻 Dev', marketing: '📣 Marketing',
    standups: '📋 Standups', mentors: '🎓 Mentors', people: '👥 People',
  };

  const [activeRoom, setActiveRoom]       = useState(rooms[0]);
  const [messages, setMessages]           = useState<{ id: string; author_name: string; author_type: string; content: string; created_at: string }[]>([]);
  const [input, setInput]                 = useState('');
  const [sending, setSending]             = useState(false);
  const [loading, setLoading]             = useState(false);
  const [error, setError]                 = useState('');
  const [sessionHandle, setSessionHandle] = useState('');
  const [showJoinGate, setShowJoinGate]   = useState(false);

  // Resolve who is actually logged in (may differ from page owner).
  // Re-read on focus and at send time too: the parent's auto-session write
  // can land after this panel mounts, so a mount-only read can be stale.
  function readSessionHandle() {
    try {
      const s = JSON.parse(localStorage.getItem('antcpu_session') || '{}');
      return s?.handle || localStorage.getItem('intern_handle') || '';
    } catch { return ''; }
  }
  useEffect(() => { setSessionHandle(readSessionHandle()); }, []);

  // The office is the identity: mentor only when the poster IS this office.
  // A visitor (challenger, or a mentor from another office) posting here
  // posts as challenger — no gold, no Mentors-room post.
  const isPosterElevated = isElevated && sessionHandle === handle;

  const cohortSlug = cohort?.replace('-', '-') ?? 'nov';

  function fetchMessages() {
    setLoading(true);
    fetch(`/api/internship/office?cohort=${cohort}&room=${activeRoom}`)
      .then(r => r.json())
      .then(d => setMessages(d.messages ?? []))
      .catch(() => null)
      .finally(() => setLoading(false));
  }

  useEffect(() => { fetchMessages(); }, [activeRoom, cohort]);

  async function send() {
    if (!input.trim() || sending) return;
    // Fresh read at send time — the session may have landed after mount.
    const authorHandle = readSessionHandle() || sessionHandle;
    // Gate: must be a registered challenger to post
    if (!authorHandle) {
      setShowJoinGate(true);
      return;
    }
    setSessionHandle(authorHandle);
    setSending(true);
    setError('');
    const res = await fetch('/api/internship/office', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        cohort,
        room: activeRoom,
        author_id: authorHandle,
        author_type: (isElevated && authorHandle === handle) ? 'mentor' : 'challenger',
        content: input.trim(),
      }),
    }).catch(() => null);
    if (res && !res.ok) {
      const d = await res.json().catch(() => ({}));
      setError(d.error ?? 'Failed to send');
    } else {
      setInput('');
      fetchMessages();
    }
    setSending(false);
  }

  const canPost = (activeRoom !== 'mentors' && activeRoom !== 'people') || isPosterElevated;

  return (
    <div className="rounded-lg mb-6" style={{ border: `1px solid ${border}`, background: 'rgba(255,255,255,0.02)' }}>

      {/* Room tabs */}
      <div className="flex border-b" style={{ borderColor: border }}>
        {rooms.map(r => (
          <button key={r} onClick={() => setActiveRoom(r)}
            className="flex-1 text-xs py-2.5 font-semibold transition-colors"
            style={{
              color: activeRoom === r ? accent : subtext,
              borderBottom: activeRoom === r ? `2px solid ${accent}` : '2px solid transparent',
            }}>
            {roomLabels[r]}
          </button>
        ))}
      </div>

      {/* Standup banner */}
      {activeRoom === 'standups' && (
        <div className="mx-3 mt-3 rounded-lg p-3" style={{ background: 'rgba(0,230,118,0.06)', border: '1px solid rgba(0,230,118,0.18)' }}>
          <div className="flex items-center justify-between gap-3 flex-wrap">
            <div>
              <p className="text-xs font-bold" style={{ color: accent }}>📅 Friday Standup — {cohort}</p>
              <p className="text-xs mt-0.5" style={{ color: subtext }}>Join live or leave a message below — async standups count too.</p>
            </div>
            <a href={`https://tv-ten-psi.vercel.app/standup-room.html?room=${cohortSlug}&name=${encodeURIComponent(handle)}`}
              target="_blank" rel="noopener noreferrer"
              className="text-xs px-4 py-2 rounded-lg font-bold shrink-0 transition-opacity hover:opacity-80"
              style={{ background: accent, color: '#000' }}>
              ▶ Join Standup
            </a>
          </div>
          <p className="text-xs mt-2 pt-2" style={{ borderTop: '1px solid rgba(0,230,118,0.12)', color: subtext }}>
            <span style={{ color: accent }}>💡 Tip:</span> No one live? Drop your standup note below — what you built, what&apos;s next, any blockers.
          </p>
        </div>
      )}

      {/* Mentors room notice for challengers */}
      {activeRoom === 'mentors' && !isPosterElevated && (
        <div className="mx-3 mt-3 rounded-lg p-3 text-xs" style={{ background: 'rgba(255,255,255,0.03)', border: `1px solid ${border}`, color: subtext }}>
          🎓 Mentor room — read only. Messages from your mentors appear here.
        </div>
      )}

      {/* People tab */}
      {activeRoom === 'people' && (
        <PeoplePanel
          myInternId={myInternId}
          myHandle={handle}
          myCohort={cohort}
          myTrack={track as 'dev' | 'marketing'}
          isTeam={isPosterElevated}
          isFounder={isFounder}
          accent={accent}
          border={border}
          subtext={subtext}
        />
      )}

      {/* Messages */}
      <div className="p-3 space-y-3 min-h-[80px] max-h-[320px] overflow-y-auto" style={{ background: 'rgba(0,0,0,0.15)' }}>
        {loading ? (
          <p className="text-xs text-center py-4 opacity-40" style={{ color: subtext }}>Loading...</p>
        ) : messages.length === 0 ? (
          <p className="text-xs text-center py-4" style={{ color: subtext }}>No messages yet. Be the first.</p>
        ) : (
          messages.slice(0, 20).map((m) => (
            <div key={m.id} className="text-sm">
              <div className="flex items-center gap-2">
                <span className="font-semibold" style={{ color: m.author_type === 'mentor' ? '#ffd700' : m.author_type === 'system' ? subtext : accent }}>
                  {m.author_type === 'mentor' ? '🎓 ' : m.author_type === 'system' ? '⚡ ' : ''}{m.author_name}
                </span>
                <span className="text-xs opacity-40">{relativeTime(m.created_at)}</span>
              </div>
              <p className="opacity-80 mt-0.5">{m.content}</p>
            </div>
          ))
        )}
      </div>

      {/* Input — hidden for challengers in mentors room */}
      {canPost && (
        <div className="flex flex-col gap-1 p-3 border-t" style={{ borderColor: border }}>
          {/* Join gate — shown to public visitors with no session */}
          {showJoinGate && (
            <div className="rounded-lg p-3 mb-2 flex items-center justify-between gap-3 flex-wrap"
              style={{ background: `${accent}12`, border: `1px solid ${accent}44` }}>
              <p className="text-xs font-semibold" style={{ color: accent }}>
                ⚡ Join the challenge to post in the office.
              </p>
              <div className="flex gap-2">
                <a href="https://antcpu.io/"
                  target="_blank" rel="noopener noreferrer"
                  className="text-xs px-3 py-1 rounded font-bold"
                  style={{ background: accent, color: '#000' }}>
                  Apply →
                </a>
                <button onClick={() => setShowJoinGate(false)}
                  className="text-xs px-2 py-1 rounded"
                  style={{ border: `1px solid ${border}`, color: subtext }}>
                  ✕
                </button>
              </div>
            </div>
          )}
          {error && <p className="text-xs text-red-400">{error}</p>}
          {sessionHandle && <p className="text-xs opacity-50 mb-1">Posting as {sessionHandle}{isPosterElevated ? ' · 🎓 Mentor' : ' · Challenger'}</p>}
          <div className="flex gap-2">
            <input value={input} onChange={e => { setInput(e.target.value); setShowJoinGate(false); }}
              onFocus={() => setSessionHandle(readSessionHandle())}
              onKeyDown={e => e.key === 'Enter' && send()}
              placeholder={!sessionHandle ? 'Join the challenge to post...' : activeRoom === 'standups' ? `What you built, what's next, any blockers...` : `Message #${activeRoom}...`}
              className="flex-1 text-sm bg-transparent outline-none"
              style={{ color: '#ccc', opacity: !sessionHandle ? 0.5 : 1 }} />
            <button onClick={send} disabled={sending || !input.trim()}
              className="text-xs px-3 py-1 rounded font-semibold disabled:opacity-30"
              style={{ background: accent, color: '#000' }}>
              {sending ? '...' : 'Send'}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
function OfficeShareStrip({
  handle, name, track, accent, border, subtext, badges,
}: {
  handle: string; name: string; track: string;
  accent: string; border: string; subtext: string;
  badges: string[];
}) {
  const [copied, setCopied] = useState(false);
  const officeUrl = `https://antcpu-ads.vercel.app/office/${handle}`;
  const trackLabel = track === 'dev' ? '💻 Dev' : '📣 Marketing';
  const isFounder  = handle === 'Antony0';
  const isTeamMember = badges.includes('mentor');
  const shareText  = isTeamMember
    ? `${name} is on the antcpu team — building the Human in the Loop Challenge.\n\n${officeUrl}`
    : isFounder
    ? `Building the antcpu Arena — automated marketing for the next generation of brands.\n\n${officeUrl}`
    : `${name} is building in the antcpu internship challenge — ${trackLabel} track.\n\n${officeUrl}`;

  async function copyUrl() {
    await navigator.clipboard.writeText(officeUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  const platforms = [
    { label: 'WhatsApp',  icon: '💬', url: `https://wa.me/?text=${encodeURIComponent(shareText)}` },
    { label: 'X',         icon: '𝕏',  url: `https://twitter.com/intent/tweet?text=${encodeURIComponent(shareText)}` },
    { label: 'LinkedIn',  icon: 'in', url: `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(officeUrl)}` },
    { label: 'Bluesky',   icon: '🦋', url: `https://bsky.app/intent/compose?text=${encodeURIComponent(shareText)}` },
    { label: 'Pinterest', icon: '📌', url: `https://pinterest.com/pin/create/button/?url=${encodeURIComponent(officeUrl)}&description=${encodeURIComponent(shareText)}` },
    { label: 'Tumblr',    icon: '📝', url: `https://www.tumblr.com/share/link?url=${encodeURIComponent(officeUrl)}&description=${encodeURIComponent(shareText)}` },
    { label: 'Telegram',  icon: '✈️', url: `https://t.me/share/url?url=${encodeURIComponent(officeUrl)}&text=${encodeURIComponent(shareText)}` },
    { label: 'Reddit',    icon: '🔴', url: `https://reddit.com/submit?url=${encodeURIComponent(officeUrl)}&title=${encodeURIComponent(shareText)}` },
    { label: 'Facebook',  icon: '👤', url: `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(officeUrl)}` },
  ];

  return (
    <div className="rounded-lg p-4 mb-6" style={{ border: `1px solid ${border}` }}>
      <p className="text-xs font-bold uppercase tracking-wide mb-0.5" style={{ color: accent }}>
        📣 Share Your Office
      </p>
      <p className="text-xs mb-3" style={{ color: subtext }}>
        Show the world you're building.
      </p>
      <div className="flex items-center gap-2 mb-3">
        <span className="flex-1 text-xs truncate opacity-60 font-mono">{officeUrl}</span>
        <button
          onClick={copyUrl}
          className="text-xs px-3 py-1 rounded font-semibold transition-all"
          style={{
            background: copied ? accent : 'transparent',
            color: copied ? '#000' : accent,
            border: `1px solid ${accent}`,
          }}
        >
          {copied ? '✓ Copied' : 'Copy'}
        </button>
      </div>
      <div className="flex flex-wrap gap-2">
        {platforms.map((p) => (
          <a
            key={p.label}
            href={p.url}
            target="_blank"
            rel="noopener noreferrer"
            className="text-center text-xs py-2 px-3 rounded font-semibold"
            style={{ border: `1px solid ${border}`, color: accent }}
          >
            {p.icon} {p.label}
          </a>
        ))}
      </div>
    </div>
  );
}

// ── Next Action Bubble ───────────────
function NextActionPanel({
  progress, clock, handle, accent, border, subtext, brandSlug, completedGates, track,
  internId, cohort, isOwner,
}: {
  progress: number; clock: OfficeData['clock'];
  handle: string; accent: string; border: string; subtext: string;
  brandSlug?: string | null; completedGates: string[]; track: string;
  internId: string; cohort: string; isOwner: boolean;
}) {
  if (!clock) return null;

  const daysLeft  = clock.days_left_total ?? 0;
  const week      = clock.week ?? 1;
  const weekName  = clock.week_name ?? 'Explorer';
  const day       = clock.day ?? 1;
  const nextGate  = getNextGate(completedGates, track);
  const arenaHref = brandSlug
    ? `https://antcpu-ads.vercel.app/arena/${brandSlug}`
    : 'https://antcpu-ads.vercel.app/arena';

  const iconRow = (
    <div className="flex gap-2 mb-3 flex-wrap">
      <a href={arenaHref} target="_blank" rel="noopener noreferrer"
        className="text-xs px-2 py-1 rounded font-semibold"
        style={{ background: `${accent}22`, color: accent, border: `1px solid ${accent}44` }}>
        ⚡ Arena
      </a>
      <a href={`https://antcpu-ads.vercel.app/office/${handle}`} target="_blank" rel="noopener noreferrer"
        className="text-xs px-2 py-1 rounded font-semibold"
        style={{ background: `${accent}22`, color: accent, border: `1px solid ${accent}44` }}>
        🏢 Office
      </a>
      <a href="https://github.com/ANTCPU" target="_blank" rel="noopener noreferrer"
        className="text-xs px-2 py-1 rounded font-semibold"
        style={{ background: `${accent}22`, color: accent, border: `1px solid ${accent}44` }}>
        🐙 GitHub
      </a>
      <a href="https://antcpu.io" target="_blank" rel="noopener noreferrer"
        className="text-xs px-2 py-1 rounded font-semibold"
        style={{ background: `${accent}22`, color: accent, border: `1px solid ${accent}44` }}>
        🌐 antcpu.io
      </a>
    </div>
  );

  // 100% complete
  if (progress >= 99) {
    return (
      <div className="rounded-lg p-4 mt-4"
        style={{ border: `1px solid ${accent}`, background: 'rgba(255,255,255,0.03)' }}>
        <p className="text-xs font-bold uppercase tracking-wide mb-1" style={{ color: accent }}>
          🏆 Challenge Complete
        </p>
        <p className="text-sm font-semibold mb-3">
          Week {week} — {weekName} · {daysLeft} days left
        </p>
        <a href={`https://antcpu-ads.vercel.app/office/${handle}`}
          target="_blank" rel="noopener noreferrer"
          className="block text-center text-xs font-bold py-2 rounded transition-opacity hover:opacity-80"
          style={{ background: accent, color: '#000' }}>
          Share Your Office →
        </a>
        {iconRow}
      </div>
    );
  }

  // Active — in progress
  if (progress > 0) {
    return (
      <div className="rounded-lg p-4 mt-4"
        style={{ border: `1px solid ${accent}`, background: 'rgba(255,255,255,0.03)' }}>
        <p className="text-xs font-bold uppercase tracking-wide mb-1" style={{ color: accent }}>
          ⚡ Up Next
        </p>
        <p className="text-sm font-semibold mb-1">
          Week {week} — {weekName}
        </p>
        <p className="text-xs mb-3" style={{ color: subtext }}>
          Day {day} · {daysLeft} days left in the challenge
        </p>
        {/* Week 1 checklist — shown when on week 1 with incomplete gates */}
        {week === 1 && progress < 25 && (
          <div className="mb-4 rounded-xl overflow-hidden" style={{ border: `1px solid ${accent}33` }}>
            <div className="px-3 py-2" style={{ background: `${accent}12` }}>
              <p className="text-xs font-bold" style={{ color: accent }}>📋 Week 1 — Explorer Checklist</p>
            </div>
            {[
              { id: 'd1', pct: 5,  label: 'Register & Introduce Yourself',
                url: 'https://antcpu.io/apply/',
                urlMarketing: 'https://antcpu.io/apply/' },
              { id: 'd2', pct: 10, label: 'Complete Your Profile',
                url: 'https://antcpu.io/dashboard/',
                urlMarketing: 'https://antcpu.io/dashboard/' },
              { id: 'd3', pct: 15, label: 'Explore the Arena',
                url: 'https://github.com/ANTCPU/challenge',
                urlMarketing: 'https://antcpu-ads.vercel.app/arena' },
              { id: 'd4', pct: 20, label: 'First Action in the Arena',
                url: 'https://antcpu-ads.vercel.app/arena',
                urlMarketing: 'https://antcpu-ads.vercel.app/create-ad' },
              { id: 'd5', pct: 22, label: 'First Submission',
                url: 'https://antcpu.io/dev/',
                urlMarketing: 'https://antcpu-ads.vercel.app/create-ad' },
              { id: 'd6', pct: 24, label: 'Give Peer Feedback',
                url: 'https://antcpu.io/community/',
                urlMarketing: 'https://antcpu.io/community/' },
              { id: 'd7', pct: 25, label: 'Week 1 Reflection',
                url: 'https://antcpu.io/dev/',
                urlMarketing: 'https://antcpu.io/marketing/' },
            ].map(g => {
              const done = completedGates.includes(g.id);
              const isNext = !done && !completedGates.includes(g.id) && g.id === nextGate?.id;
              return (
                <div key={g.id} className="flex items-center gap-3 px-3 py-2"
                  style={{ borderTop: `1px solid ${accent}18`,
                    background: isNext ? `${accent}08` : 'transparent' }}>
                  <span style={{ fontSize: '1rem', flexShrink: 0 }}>
                    {done ? '✅' : isNext ? '⚡' : '○'}
                  </span>
                  <div className="flex-1 min-w-0">
                    {!done && (g.url || g.urlMarketing) ? (
                      <a
                        href={track === 'marketing' && g.urlMarketing ? g.urlMarketing : g.url}
                        target="_blank" rel="noopener noreferrer"
                        className="text-xs font-semibold truncate block"
                        style={{ color: isNext ? '#fff' : '#666', textDecoration: 'none' }}>
                        {g.label} →
                      </a>
                    ) : (
                      <p className="text-xs font-semibold truncate"
                        style={{ color: done ? accent : isNext ? '#fff' : '#666' }}>
                        {g.label}
                      </p>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* ── Bonus community post — Week 1 only, owner only ── */}
        {week === 1 && isOwner && (
          <CommunityPostButton
            handle={handle}
            internId={internId}
            cohort={cohort}
            accent={accent}
            border={border}
            subtext={subtext}
            completedGates={completedGates}
          />
        )}

        {nextGate && week > 1 && (
          <div className="mb-3 rounded p-3" style={{ background: 'rgba(255,255,255,0.04)', border: `1px solid ${accent}33` }}>
            <div className="text-xs font-bold mb-0.5" style={{ color: accent }}>
              {nextGate.id.toUpperCase()} · +{nextGate.pct}%
            </div>
            <div className="text-sm font-semibold">{nextGate.label}</div>
          </div>
        )}
        <a href={nextGate
            ? (track === 'marketing' && nextGate.urlMarketing ? nextGate.urlMarketing : nextGate.url)
            : 'https://antcpu.io/'}
          target="_blank" rel="noopener noreferrer"
          className="block text-center text-xs font-bold py-2 rounded transition-opacity hover:opacity-80"
          style={{ background: accent, color: '#000' }}>
          {nextGate ? `Start ${nextGate.id.toUpperCase()} →` : 'Go to Workspace →'}
        </a>
        {iconRow}
      </div>
    );
  }

  // Visitor / not yet started — next cohort
  const next = clock.next_cohort;
  if (!next) return null;
  const month = new Date(next.opens).toLocaleDateString('en', {
    month: 'long', year: 'numeric',
  });

  return (
    <div className="rounded-lg p-4 mt-4" style={{ border: `1px solid ${border}` }}>
      <div className="flex items-center justify-between mb-2">
        <p className="text-sm font-semibold">🗓 {month} Cohort</p>
        <span className="text-xs px-2 py-0.5 rounded-full font-bold"
          style={{ background: accent, color: '#000' }}>
          {next.opens_in_days}d
        </span>
      </div>
      {next.signups > 0 && (
        <p className="text-xs mb-3 font-semibold" style={{ color: '#aaa' }}>
          ⚡ {next.signups} already signed up
        </p>
      )}
      <a href={next.apply_url} target="_blank" rel="noopener noreferrer"
        className="block text-center text-xs font-bold py-2 rounded"
        style={{ background: accent, color: '#000' }}>
        Apply for {month} →
      </a>
    </div>
  );
}



// ── D15 Intro Button — owner only, Week 3, at 50% ────────────
function D15IntroButton({
  handle, internId, name, track, country, cohort, accent, border,
}: {
  handle: string; internId: string; name: string;
  track: string; country: string; cohort: string;
  accent: string; border: string;
}) {
  const storageKey = `d15_done_${handle}`;
  const [state, setState] = useState<'idle'|'loading'|'done'>(() => {
    try { return localStorage.getItem(storageKey) === '1' ? 'done' : 'idle'; }
    catch { return 'idle'; }
  });

  async function handleClick() {
    if (state !== 'idle') return;
    setState('loading');
    const trackEmoji = track === 'marketing' ? '📣 Marketing' : '💻 Dev';
    const msg = `👋 Hey team! I'm ${name} — ${trackEmoji} · ${country}. Ready to build. Check my office: https://antcpu-ads.vercel.app/office/${handle}`;
    await Promise.allSettled([
      fetch('/api/internship/office', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ cohort, room: 'general', author_id: handle, content: msg }),
      }),
      fetch('/api/internship/progress', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ intern_id: internId, gate_id: 'd15' }),
      }),
    ]);
    try { localStorage.setItem(storageKey, '1'); } catch {}
    setState('done');
  }

  if (state === 'done') {
    return (
      <div className="rounded-lg p-4 mb-4 text-sm font-bold flex items-center gap-2"
        style={{ background: `${accent}22`, border: `1px solid ${accent}`, color: accent }}>
        <span>✅ d15 complete — Team intro posted · 55% unlocked</span>
      </div>
    );
  }

  return (
    <button
      onClick={handleClick}
      disabled={state === 'loading'}
      className="w-full rounded-lg p-4 mb-4 text-sm font-bold text-left flex items-center justify-between disabled:opacity-50"
      style={{ background: accent, color: '#000', border: 'none', cursor: state === 'loading' ? 'wait' : 'pointer' }}
    >
      <span>{state === 'loading' ? 'Posting intro...' : '👋 Introduce Yourself to Your Team — d15'}</span>
      <span style={{ opacity: 0.7, fontSize: '0.72rem' }}>50% → 55%</span>
    </button>
  );
}



// ── Community Post Button — Week 1 bonus activity ───────────
function CommunityPostButton({
  handle, internId, cohort, accent, border, subtext, completedGates,
}: {
  handle: string; internId: string; cohort: string;
  accent: string; border: string; subtext: string;
  completedGates: string[];
}) {
  const storageKey = `d6b_done_${handle}`;
  const [state,   setState]   = useState<'idle'|'writing'|'sending'|'done'>(() => {
    try { return localStorage.getItem(storageKey) === '1' ? 'done' : 'idle'; } catch { return 'idle'; }
  });
  const [text, setText] = useState('');
  const alreadyDone = completedGates.includes('d6b');

  if (alreadyDone || state === 'done') {
    return (
      <div style={{ borderRadius: 10, padding: '0.85rem 1rem', marginBottom: '1rem',
        background: `${accent}12`, border: `1px solid ${accent}40`,
        display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
        <span>💛</span>
        <span style={{ fontSize: '0.82rem', fontWeight: 700, color: accent }}>
          Community post shared — bonus activity complete ✓
        </span>
      </div>
    );
  }

  if (state === 'idle') {
    return (
      <button
        onClick={() => setState('writing')}
        style={{ width: '100%', borderRadius: 10, padding: '0.85rem 1rem',
          marginBottom: '1rem', background: `${accent}10`,
          border: `1px dashed ${accent}60`, cursor: 'pointer',
          display: 'flex', alignItems: 'center', justifyContent: 'space-between',
          textAlign: 'left' }}>
        <div>
          <div style={{ fontSize: '0.82rem', fontWeight: 700, color: accent }}>
            💛 Bonus Activity — Community Post
          </div>
          <div style={{ fontSize: '0.72rem', color: subtext, marginTop: '0.2rem' }}>
            Share what you already like about the Human in the Loop Challenge
          </div>
        </div>
        <span style={{ fontSize: '0.75rem', color: accent, flexShrink: 0 }}>Start →</span>
      </button>
    );
  }

  return (
    <div style={{ borderRadius: 10, padding: '1rem', marginBottom: '1rem',
      border: `1px solid ${accent}50`, background: `${accent}08` }}>
      <div style={{ fontSize: '0.82rem', fontWeight: 700, color: accent, marginBottom: '0.5rem' }}>
        💛 What do you already like about the Human in the Loop Challenge?
      </div>
      <div style={{ fontSize: '0.72rem', color: subtext, marginBottom: '0.75rem', lineHeight: 1.5 }}>
        This posts to #general so the whole cohort can see. Be honest — your perspective matters.
      </div>
      <textarea
        value={text}
        onChange={e => setText(e.target.value)}
        placeholder="I like that it's real work from day one — not just tutorials..."
        rows={3}
        style={{ width: '100%', background: 'rgba(0,0,0,0.3)',
          border: `1px solid ${border}`, borderRadius: 8,
          color: '#ddd', fontSize: '0.82rem', padding: '0.65rem 0.85rem',
          resize: 'vertical', outline: 'none', boxSizing: 'border-box',
          lineHeight: 1.6, marginBottom: '0.65rem' }}
      />
      <div style={{ display: 'flex', gap: '0.5rem', justifyContent: 'flex-end' }}>
        <button onClick={() => { setState('idle'); setText(''); }}
          style={{ fontSize: '0.72rem', background: 'none', border: `1px solid ${border}`,
            borderRadius: 7, color: subtext, padding: '0.4rem 0.75rem', cursor: 'pointer' }}>
          Cancel
        </button>
        <button
          disabled={!text.trim() || state === 'sending'}
          onClick={async () => {
            if (!text.trim()) return;
            setState('sending');
            const msg = `💛 What I already like about the Human in the Loop Challenge:

"${text.trim()}"`;
            await Promise.allSettled([
              fetch('/api/internship/office', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                  cohort, room: 'general',
                  author_id: handle, author_type: 'challenger',
                  content: msg,
                }),
              }),
              fetch('/api/internship/progress', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ intern_id: internId, gate_id: 'd6b' }),
              }),
            ]);
            try { localStorage.setItem(storageKey, '1'); } catch {}
            setState('done');
          }}
          style={{ fontSize: '0.72rem', fontWeight: 700,
            background: text.trim() && state !== 'sending' ? accent : '#333',
            color: text.trim() && state !== 'sending' ? '#000' : '#666',
            border: 'none', borderRadius: 7,
            padding: '0.4rem 1rem', cursor: text.trim() ? 'pointer' : 'not-allowed' }}>
          {state === 'sending' ? 'Posting...' : '💛 Post to #general'}
        </button>
      </div>
    </div>
  );
}


// ── Weekly Task Strip ─────────────────────────────────────────
function WeeklyTaskStrip({
  progress, track, handle, accent, border, subtext
}: {
  progress: number; track: string; handle: string;
  accent: string; border: string; subtext: string;
}) {
  const gates = [
    { id: 'w-d1', pct: 15, label: 'Profile + Intro',    devUrl: `/office/${handle}`,                          mktUrl: `/office/${handle}` },
    { id: 'w-d2', pct: 35, label: 'Arena Action',        devUrl: 'https://github.com/ANTCPU/ads/pulls',        mktUrl: 'https://antcpu-ads.vercel.app/arena' },
    { id: 'w-d3', pct: 60, label: 'On a Team',           devUrl: 'https://antcpu-ads.vercel.app/office/',      mktUrl: 'https://antcpu-ads.vercel.app/office/' },
    { id: 'w-d4', pct: 80, label: 'Collab Done',         devUrl: 'https://github.com/ANTCPU/ads/pulls',        mktUrl: 'https://antcpu-ads.vercel.app/arena' },
    { id: 'w-d5', pct: 100, label: 'Showcase',           devUrl: 'https://github.com/ANTCPU/ads/pulls',        mktUrl: 'https://antcpu-ads.vercel.app/arena' },
  ];

  return (
    <div className="mb-5 rounded-xl overflow-hidden" style={{ border: `1px solid ${border}` }}>
      <div className="px-3 py-2 text-xs font-bold" style={{ background: 'rgba(255,255,255,0.04)', color: subtext, letterSpacing: '0.08em', textTransform: 'uppercase' }}>
        ⚡ Weekly Tasks
      </div>
      <div className="flex overflow-x-auto" style={{ scrollbarWidth: 'none' }}>
        {gates.map((g, i) => {
          const done   = progress >= g.pct;
          const active = !done && (i === 0 || progress >= gates[i - 1].pct);
          const url    = track === 'marketing' ? g.mktUrl : g.devUrl;
          const icon   = done ? '✅' : active ? '→' : '🔒';
          const bg     = done   ? `${accent}18` : active ? `${accent}30` : 'transparent';
          const col    = done   ? accent : active ? accent : subtext;
          const op     = (!done && !active) ? 0.4 : 1;
          return (
            <a key={g.id} href={active ? url : undefined}
              target={url?.startsWith('http') ? '_blank' : undefined}
              rel="noopener noreferrer"
              style={{
                flex: '0 0 auto', minWidth: 80, padding: '10px 8px',
                display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4,
                background: bg, borderRight: `1px solid ${border}`,
                textDecoration: 'none', opacity: op,
                cursor: active ? 'pointer' : 'default',
              }}>
              <span style={{ fontSize: '1rem' }}>{icon}</span>
              <span style={{ fontSize: '0.58rem', fontWeight: 700, color: col, textAlign: 'center', lineHeight: 1.3 }}>
                {g.label}
              </span>
            </a>
          );
        })}
      </div>
    </div>
  );
}

// ── Main Component ────────────────────────────────────────────

export default function OfficeClient({ data }: { data: OfficeData }) {
  // ── Route: non-owners see clean corporate profile ──
  const [isOwner, setIsOwner] = useState(false);



  const theme = THEMES[data.track] ?? THEMES.dev;
  const flag = safeFlag(data.flag);

  // ── Track bg — elevation 99 gets cream, marketing gets gradient, dev stays flat
  const isTeam = data.profile_type === 'team' ||
                 data.profile_type === 'founder' ||
                 data.badges.some((b: string) =>
                   b.toLowerCase().includes('mentor') ||
                   b.toLowerCase().includes('founder') ||
                   b.toLowerCase().includes('captain')
                 ) ||
                 data.handle === 'Antony0';
  const resolvedBg = (data.elevation_level ?? 0) >= 99
    ? 'linear-gradient(160deg, #1a1200 0%, #2a1800 30%, #1a0e00 60%, #0d0800 100%)'
    : isTeam
    ? 'linear-gradient(160deg, #0a0a0f 0%, #0f0f1a 40%, #080810 100%)'
    : data.track === 'marketing'
    ? 'linear-gradient(160deg, #0f0a00 0%, #1a1000 40%, #0a0800 100%)'
    : 'linear-gradient(160deg, #050810 0%, #080d18 40%, #050810 100%)';
  const githubHandle = stripGithubUrl(data.github_handle);
  const displayProgress = isTeam ? 100 : data.progress_pct;
  // Force 100% for mentor/team profiles


  const [mounted, setMounted] = useState(false);
  useEffect(() => { setMounted(true); }, []);

  // ── EDU progress — auto-fetched for owner ────────────────────────────────
  const [eduClasses,   setEduClasses]   = useState<any[]>([]);
  const [eduLoaded,    setEduLoaded]    = useState(false);
  const [eduMsgSent,   setEduMsgSent]   = useState(false);

  useEffect(() => {
    if (!isOwner || !data.email) return;
    fetch(`/api/edu/progress?email=${encodeURIComponent(data.email)}`)
      .then(r => r.json())
      .then(d => { setEduClasses(d.classes || []); setEduLoaded(true); })
      .catch(() => setEduLoaded(true));
  }, [isOwner, data.email]);

  // ── Inline CV edit state ──────────────────────────────────────────────────
  const [editingBio,      setEditingBio]      = useState(false);
  const [bioVal,          setBioVal]          = useState(data.bio || '');
  const [editingStack,    setEditingStack]    = useState(false);
  const [stackVal,        setStackVal]        = useState(data.stack || '');
  const [editingGithub,   setEditingGithub]   = useState(false);
  const [githubVal,       setGithubVal]       = useState(data.github_handle || '');
  const [editingChannels, setEditingChannels] = useState(false);
  const [channelsVal,     setChannelsVal]     = useState(data.channels || '');
  const [savingField,     setSavingField]     = useState('');

  async function saveField(field: string, value: string) {
    setSavingField(field);
    try {
      await fetch(`/api/office/${data.handle}`, {
        method:  'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body:    JSON.stringify({ [field]: value }),
      });
    } catch {}
    setSavingField('');
  }

  // ── Online count from presence ──
  const onlineCount = data.presence?.sessions_active_1h ?? 0;
  useEffect(() => {
    try {
      const s = JSON.parse(localStorage.getItem('antcpu_session') || '{}');

      // check all possible handle keys written by login/register
      const sessionHandle =
        s?.handle ||
        localStorage.getItem('intern_handle') ||
        '';

      if (sessionHandle && sessionHandle === data.handle) {
        setIsOwner(true);
        return;
      }

      // fallback: intern_id match (also reads the standalone key — PR #10)
      const sessionInternId = s?.intern_id || localStorage.getItem('intern_id') || '';
      if (sessionInternId && data.intern_id && sessionInternId === data.intern_id) {
        setIsOwner(true);
        return;
      }

      // auto-session: if no session exists at all and this is a founder/elevated profile,
      // write a minimal session from the already-public office API data
      const noSession = !s?.handle && !s?.intern_id
        && !localStorage.getItem('intern_handle')
        && !localStorage.getItem('intern_id');
      // PR #10: key the gate off the team definition the rest of the office
      // already uses, not the numeric elevation level.
      const isElevated = isTeam;
      if (noSession && isElevated && data.handle && data.intern_id) {
        const minimal = {
          handle:    data.handle,
          intern_id: data.intern_id,
          track:     data.track ?? 'dev',
        };
        localStorage.setItem('antcpu_session', JSON.stringify(minimal));
        localStorage.setItem('intern_handle',  data.handle);
        localStorage.setItem('intern_id',      data.intern_id);
        setIsOwner(true);
      }
    } catch {}
  }, [data.handle, data.intern_id]);

  // ── Workspace route by track ──
  const workspaceHref = data.track === 'marketing' ? '/marketing/' : '/dev/';
  const workspaceLabel = data.track === 'marketing' ? '📣 Go to Workspace' : '💻 Go to Workspace';

  // ── Week 2 deadline warning ──
  const daysLeftWeek = data.clock?.days_left_week ?? null;
  const showDeadlineBanner = daysLeftWeek !== null && daysLeftWeek <= 2 && (data.clock?.week ?? 0) === 2;

  // ── Session ping + doorbell — fires on mount ──────────────
  useEffect(() => {
    if (!data.handle) return;

    // Read session to identify visitor
    let visitorHandle = '';
    let visitorIsOwner = false;
    try {
      const s = JSON.parse(localStorage.getItem('antcpu_session') || '{}');
      visitorHandle  = s?.handle || localStorage.getItem('intern_handle') || '';
      visitorIsOwner = visitorHandle === data.handle;
    } catch {}

    // Doorbell — tell the server who is viewing
    const doorbellUrl = `/api/office/${data.handle}?visitor=${encodeURIComponent(visitorHandle || 'anonymous')}&is_owner=${visitorIsOwner}`;
    fetch(doorbellUrl, { method: 'GET' }).catch(() => {});

    // Activity ping — owner only
    if (visitorIsOwner) {
      pingActivity({ label: 'Viewed their office', icon: '🏢', type: 'nav' });
      fetch('/api/internship/session', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ intern_id: data.intern_id ?? data.handle }),
      }).catch(() => {});
    }
  }, [data.handle]);

  // ── Season emoji ─────────────────────────────────────────────────────────
  const [seasonEmoji, setSeasonEmoji] = useState('');
  useEffect(() => {
    const month = new Date().getMonth() + 1;
    if (month === 10)                    setSeasonEmoji('🎃');
    else if (month === 11 || month === 12 || month === 1) setSeasonEmoji('❄️');
    else if (month === 4)                setSeasonEmoji('🌸');
    else if (month >= 6 && month <= 8)   setSeasonEmoji('☀️');
  }, []);


  const tz = COUNTRY_TZ[data.country] ?? 'UTC';
  const tzName = tz.split('/').pop()?.replace('_', ' ') ?? 'UTC';

  return (
    <>
      <style>{`
        @keyframes pulse-glow {
          0%, 100% { box-shadow: ${theme.glow}; }
          50% { box-shadow: 0 0 32px ${theme.particle}55; }
        }
        @keyframes drift-particle {
          0% { transform: translateY(-20px) translateX(0px); opacity: 0; }
          10% { opacity: 0.6; }
          90% { opacity: 0.3; }
          100% { transform: translateY(110vh) translateX(40px); opacity: 0; }
        }
      `}</style>

      <div
        className="office-root"
        style={{
          background: resolvedBg,
          color: theme.text,
          minHeight: '100vh',
        }}>
        <div className="px-5 py-8 max-w-2xl mx-auto pb-20">

          {/* ── Header ── */}
          <div className="flex items-center gap-4 mb-6">
            <IdentityIsland
              data={data}
              isOwner={isOwner}
              isTeam={isTeam}
              accent={theme.accent}
              border={theme.border}
              theme={{ bg: theme.bg, text: theme.text, subtext: theme.subtext, accent: theme.accent, border: theme.border }}
            />
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h1 className="text-3xl font-black tracking-tight" style={{ textShadow: `0 2px 16px rgba(0,0,0,0.7)`, letterSpacing: '-0.02em' }}>{seasonEmoji ? `${seasonEmoji} ` : ''}{data.name}</h1>
                {data.is_captain && (
                  <span className="text-xs px-2 py-0.5 rounded-full bg-yellow-900 text-yellow-300">
                    ⚓ Captain
                  </span>
                )}
              </div>
              <p className="text-sm mt-0.5" style={{ color: theme.accent }}>
                {flag && <span className="mr-1">{flag}</span>}
                {data.country} · {theme.label}
              </p>
              <div className="flex items-center gap-2 flex-wrap mt-1 px-3 py-1.5 rounded-lg" style={{ background: '#1c1f26' }}>
                {isTeam ? (
                  <span
                    className="text-xs px-2 py-0.5 rounded-full font-bold"
                    style={{ background: theme.accent, color: '#000' }}
                  >
                    {data.profile_type === 'founder'
                      ? '⚡ antcpu Founder'
                      : data.track === 'dev'
                        ? '💻 antcpu Team · Dev'
                        : '📣 antcpu Team · Marketing'}
                  </span>
                ) : (
                  <span className="text-sm opacity-70">{data.role_title}</span>
                )}
                {data.arena?.is_champion && (
                  <span className="text-xs px-2 py-0.5 rounded-full bg-yellow-900 text-yellow-300">
                    🏆 Country Champion
                  </span>
                )}
                {data.arena?.tier && data.arena.tier !== 'trial' && (
                  <span
                    className="text-xs px-2 py-0.5 rounded-full"
                    style={{ border: `1px solid ${theme.border}`, color: theme.accent }}
                  >
                    {tierLabel(data.arena.tier)}
                  </span>
                )}
                {(data.elevation_level ?? 0) >= 99 && (
                  <span className="text-xs opacity-50">
                    Veteran-owned · United States
                  </span>
                )}
              {mounted && onlineCount > 0 && (
                <span className="flex items-center gap-1 text-xs" style={{ color: theme.subtext }}>
                  <span style={{ width: 6, height: 6, borderRadius: '50%', background: '#22c55e', display: 'inline-block' }} />
                  {onlineCount} online now
                </span>
              )}
              </div>
            </div>
          </div>

          
          {/* ── Welcome Banner — first visit, progress < 15% ── */}
          {isOwner && !isTeam && (data.progress_pct ?? 0) < 15 && mounted && (
            <div className="rounded-xl p-4 mb-5 relative overflow-hidden"
              style={{
                background: 'linear-gradient(135deg, #7928ca22 0%, #2563eb22 100%)',
                border: `1px solid ${theme.accent}40`,
              }}>
              <div style={{ position: 'absolute', top: -10, right: -10, fontSize: '5rem', opacity: 0.06, lineHeight: 1 }}>⚡</div>
              <div className="text-xs font-bold mb-1" style={{ color: theme.accent, letterSpacing: '0.1em', textTransform: 'uppercase' }}>
                Welcome to your office
              </div>
              <div className="text-base font-black mb-1" style={{ color: theme.text }}>
                This is your home base, {data.name.split(' ')[0]}.
              </div>
              <div className="text-xs mb-3" style={{ color: theme.subtext, lineHeight: 1.6 }}>
                {data.track === 'marketing'
                  ? 'Your Arena ad is being built. Complete your profile and post your first intro below.'
                  : 'Your Arena ad is being built. Complete your profile and post your first intro below.'}
              </div>
              <div className="flex gap-2 flex-wrap">
                <a href="https://antcpu-ads.vercel.app/agents/mac" target="_blank" rel="noopener noreferrer"
                  className="text-xs font-bold px-3 py-1.5 rounded-lg"
                  style={{ background: theme.accent, color: '#000', textDecoration: 'none' }}>
                  ⚡ Build Arena Ad →
                </a>
                <a href="https://antcpu.io/community/" target="_blank" rel="noopener noreferrer"
                  className="text-xs font-bold px-3 py-1.5 rounded-lg"
                  style={{ background: 'rgba(255,255,255,0.08)', color: theme.text, textDecoration: 'none', border: `1px solid ${theme.border}` }}>
                  💬 Community →
                </a>
              </div>
            </div>
          )}

          {/* ── Office Banner ── */}
          <OfficeBanner
            bannerUrl={data.banner_url}
            bannerLink={null}
            name={data.name}
            accent={theme.accent}
              border={theme.border}
            teamId={data.team_id}
            isCaptain={data.is_captain}
            captainTeam={data.captain_team}
            track={data.track}
            brandSlug={data.brand_slug}
            progressPct={data.progress_pct}
            bannerUnlocked={data.banner_unlocked ?? false}
            isOwner={isOwner}
            challengerId={data.id}
          />
          
          {/* ── D15 Intro Button — owner only, Week 3, at 50% ── */}
          {isOwner && !isTeam && data.progress_pct === 50 && (data.clock?.week ?? 0) >= 3 && data.team_id && (
            <D15IntroButton
              handle={data.handle}
              internId={data.intern_id}
              name={data.name}
              track={data.track}
              country={data.country}
              cohort={data.cohort}
              accent={theme.accent}
              border={theme.border}
            />
          )}

          {/* ── Progress ── */}
          {!isTeam && <div className="mb-6">
            <div className="flex justify-between text-sm mb-2">
              <span style={{ color: theme.subtext }}>
                {data.clock
                  ? `Day ${data.clock.day} · Week ${data.clock.week} · ${data.clock.week_name}`
                  : 'Progress'}
              </span>
              {data.clock?.week && (
                <a href={`/internship/week/${data.clock.week}`}
                  style={{ fontSize: '0.68rem', color: '#f97316',
                    textDecoration: 'none', marginLeft: '0.5rem', opacity: 0.85 }}>
                  Week {data.clock.week} tasks →
                </a>
              )}
              <span className="font-bold" style={{ color: theme.accent }}>
                {displayProgress}%
              </span>
            </div>
            <div className="h-4 rounded-full overflow-hidden" style={{ background: theme.border }}>
              <div
                className="h-4 rounded-full"
                style={{
                  width: mounted ? `${displayProgress}%` : '0%',
                  background: theme.accent,
                  boxShadow: data.progress_pct > 0 ? theme.glow : 'none',
                  transition: 'width 1s cubic-bezier(0.4, 0, 0.2, 1)',
                }}
              />
            </div>
          </div>}

          {/* ── Week 2 deadline banner ── */}
          {!isTeam && showDeadlineBanner && (
            <div
              className="rounded-lg p-3 mb-4 text-sm font-medium flex items-center gap-2"
              style={{ background: 'rgba(224,123,32,0.1)', border: `1px solid ${theme.accent}`, color: theme.accent }}
            >
              <span>⏳</span>
              <span>Week 2 closes in {daysLeftWeek} day{daysLeftWeek === 1 ? '' : 's'} — submit your build.</span>
            </div>
          )}

          {/* ── Workspace button — owner only ── */}
          {isOwner && !isTeam && (
            <a
              href={workspaceHref}
              className="flex items-center justify-between rounded-lg p-4 mb-4 text-sm font-bold"
              style={{ background: theme.accent, color: '#fff', textDecoration: 'none' }}
            >
              <span>{workspaceLabel} →</span>
              <span style={{ opacity: 0.7, fontSize: '0.72rem' }}>{data.progress_pct}% complete</span>
            </a>
          )}

          {/* ── Stats grid ── */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-8">
            {[
              { label: 'Tasks',     value: data.tasks_done,        icon: '✅' },
              { label: 'Submitted', value: data.submissions,       icon: '📤' },
              { label: 'Arena Pts', value: data.arena?.points ?? 0, icon: '⚡' },
              { label: 'Badges',    value: data.badges.length,     icon: '🎖' },
            ].map(({ label, value, icon }) => (
              <div
                key={label}
                className="rounded-xl p-4 text-center"
                style={{ border: `1px solid ${theme.border}` }}
              >
                <div className="text-2xl mb-1">{icon}</div>
                <div className="text-2xl font-black" style={{ color: theme.accent }}>{value}</div>
                <div className="text-xs opacity-50 mt-0.5">{label}</div>
              </div>
            ))}
          </div>

          {/* ── Elevation Banner ── */}
          {!isTeam && <ElevationBanner
            level={data.elevation_level}
            track={data.track}
            accent={theme.accent}
              border={theme.border}
          />}


          {/* ── Weekly Task Strip — shows when progress < 100% ── */}
          {!isTeam && (data.progress_pct ?? 0) < 100 && (
            <WeeklyTaskStrip
              progress={data.progress_pct ?? 0}
              track={data.track}
              handle={data.handle}
              accent={theme.accent}
              border={theme.border}
              subtext={theme.subtext}
            />
          )}

          {/* ── Message Panel ── */}
          <OfficeMessagePanel
            cohort={data.cohort}
            handle={data.handle}
            track={data.track}
            accent={theme.accent}
              border={theme.border}
            subtext={theme.subtext}
            isElevated={isTeam}
            myInternId={data.intern_id ?? ''}
            isFounder={isTeam && (data.profile_type === 'founder' || data.profile_type === 'founder')}
          />

          {/* ── Founder Dashboard — founder only ── */}
          {isTeam && data.profile_type === 'founder' && (
            <FounderDashboard
              accent={theme.accent}
              border={theme.border}
              subtext={theme.subtext}
            />
          )}

          {/* ── Mentor Dashboard — team (non-founder) only ── */}
          {isTeam && data.profile_type !== 'founder' && (
            <MentorDashboard
              data={data}
              accent={theme.accent}
              border={theme.border}
              subtext={theme.subtext}
              isFounder={false}
            />
          )}


          {/* ── Bio — inline editor for owner ── */}
          {isOwner && !isTeam ? (
            <div className="rounded-xl mb-6" style={{ border: `1px solid ${theme.border}` }}>
              <div className="flex items-center justify-between px-4 pt-3 pb-1">
                <span style={{ fontSize: '0.65rem', color: theme.subtext, fontWeight: 700,
                  textTransform: 'uppercase', letterSpacing: '0.1em' }}>Bio</span>
                {!editingBio ? (
                  <button onClick={() => setEditingBio(true)}
                    style={{ fontSize: '0.68rem', color: theme.accent, background: 'none',
                      border: `1px solid ${theme.accent}40`, borderRadius: 6,
                      padding: '0.15rem 0.5rem', cursor: 'pointer' }}>
                    ✏️ {bioVal ? 'Edit' : 'Add bio'}
                  </button>
                ) : (
                  <div style={{ display: 'flex', gap: '0.35rem' }}>
                    <button onClick={async () => { await saveField('bio', bioVal); setEditingBio(false); }}
                      disabled={savingField === 'bio'}
                      style={{ fontSize: '0.68rem', background: theme.accent, color: '#000',
                        border: 'none', borderRadius: 6, padding: '0.15rem 0.6rem', cursor: 'pointer' }}>
                      {savingField === 'bio' ? '...' : 'Save'}
                    </button>
                    <button onClick={() => { setBioVal(data.bio || ''); setEditingBio(false); }}
                      style={{ fontSize: '0.68rem', background: 'none', color: theme.subtext,
                        border: `1px solid ${theme.border}`, borderRadius: 6,
                        padding: '0.15rem 0.5rem', cursor: 'pointer' }}>✕</button>
                  </div>
                )}
              </div>
              {editingBio ? (
                <textarea value={bioVal} onChange={e => setBioVal(e.target.value)}
                  placeholder="Tell the community who you are and what you're building..."
                  rows={3}
                  style={{ width: '100%', background: 'transparent', border: 'none',
                    borderTop: `1px solid ${theme.border}`, color: theme.text,
                    fontSize: '0.85rem', padding: '0.75rem 1rem', resize: 'vertical',
                    outline: 'none', boxSizing: 'border-box', lineHeight: 1.6 }} />
              ) : bioVal ? (
                <p className="px-4 pb-4 text-sm leading-relaxed" style={{ color: theme.subtext }}>
                  {bioVal}
                </p>
              ) : (
                <p className="px-4 pb-4 text-sm" style={{ color: '#444' }}>
                  ✏️ Add your bio — tell the community who you are and what you're building.
                </p>
              )}
            </div>
          ) : data.bio ? (
            <div className="rounded-xl p-5 mb-6 text-sm leading-relaxed"
              style={{ border: `1px solid ${theme.border}`, color: theme.subtext }}>
              {data.bio}
            </div>
          ) : null}

          {/* ── EDU Progress — auto-tracked, owner sees tooltip ── */}
          {isOwner && !isTeam && (
            <div className="rounded-xl mb-6" style={{ border: `1px solid ${theme.border}` }}>
              <div className="flex items-center justify-between px-4 pt-3 pb-2">
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <span style={{ fontSize: '0.65rem', color: theme.subtext, fontWeight: 700,
                    textTransform: 'uppercase', letterSpacing: '0.1em' }}>🎓 EDU Progress</span>
                  <span title="Your antcpu EDU class completions appear here automatically. Complete a class at antcpu.com/edu to see it here."
                    style={{ fontSize: '0.65rem', color: '#555', cursor: 'help',
                      border: '1px solid #333', borderRadius: '50%',
                      width: 14, height: 14, display: 'inline-flex',
                      alignItems: 'center', justifyContent: 'center' }}>?</span>
                </div>
                <a href="https://antcpu.com/edu/" target="_blank" rel="noopener noreferrer"
                  style={{ fontSize: '0.68rem', color: theme.accent, textDecoration: 'none',
                    border: `1px solid ${theme.accent}40`, borderRadius: 6,
                    padding: '0.15rem 0.5rem' }}>
                  Browse Classes →
                </a>
              </div>
              {!eduLoaded ? (
                <p className="px-4 pb-3 text-xs" style={{ color: '#444' }}>Loading EDU progress...</p>
              ) : eduClasses.length > 0 ? (
                <div className="px-4 pb-4 flex flex-wrap gap-2">
                  {eduClasses.map((c: any) => (
                    <a key={c.class_slug}
                      href={`https://antcpu.com/edu/classes/${c.class_slug}/`}
                      target="_blank" rel="noopener noreferrer"
                      title={`${c.label} — ${c.lessons.length} lesson${c.lessons.length !== 1 ? 's' : ''} completed`}
                      style={{ fontSize: '0.72rem', fontWeight: 700,
                        background: `${theme.accent}15`,
                        border: `1px solid ${theme.accent}40`,
                        color: theme.accent, borderRadius: 999,
                        padding: '0.2rem 0.65rem', textDecoration: 'none',
                        display: 'flex', alignItems: 'center', gap: '0.3rem' }}>
                      {c.icon} {c.label}
                      <span style={{ fontSize: '0.6rem', opacity: 0.7 }}>
                        {c.lessons.length}✓
                      </span>
                    </a>
                  ))}
                </div>
              ) : (
                <div className="px-4 pb-4">
                  <p className="text-xs mb-2" style={{ color: '#555' }}>
                    Your completed EDU classes appear here automatically.
                  </p>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
                    <a href="https://antcpu.com/edu/" target="_blank" rel="noopener noreferrer"
                      style={{ fontSize: '0.72rem', color: theme.accent, textDecoration: 'none',
                        border: `1px solid ${theme.accent}40`, borderRadius: 6,
                        padding: '0.25rem 0.65rem', fontWeight: 700 }}>
                      Start a free class →
                    </a>
                    {!eduMsgSent ? (
                      <button
                        onClick={async () => {
                          await fetch('/api/internship/office', {
                            method: 'POST',
                            headers: { 'Content-Type': 'application/json' },
                            body: JSON.stringify({
                              cohort: data.cohort, room: 'general',
                              author_id: data.handle,
                              content: `Hey team — I completed EDU classes but they're not showing on my office. Can someone check? Handle: ${data.handle}`,
                            }),
                          }).catch(() => {});
                          setEduMsgSent(true);
                        }}
                        style={{ fontSize: '0.68rem', color: '#555', background: 'none',
                          border: '1px solid #333', borderRadius: 6,
                          padding: '0.2rem 0.5rem', cursor: 'pointer' }}>
                        Not showing? Message team
                      </button>
                    ) : (
                      <span style={{ fontSize: '0.68rem', color: '#22c55e' }}>✓ Message sent</span>
                    )}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* ── Dev extras — inline editor for owner ── */}
          {data.track === 'dev' && (isOwner ? true : (githubHandle || data.stack)) && (
            <div className="rounded-lg mb-4" style={{ border: `1px solid ${theme.border}` }}>
              <div className="flex items-center justify-between px-3 pt-2 pb-1">
                <span style={{ fontSize: '0.62rem', color: theme.subtext, fontWeight: 700,
                  textTransform: 'uppercase', letterSpacing: '0.1em' }}>Dev Profile</span>
                {isOwner && !editingGithub && !editingStack && (
                  <button onClick={() => { setEditingGithub(true); setEditingStack(true); }}
                    style={{ fontSize: '0.65rem', color: theme.accent, background: 'none',
                      border: `1px solid ${theme.accent}40`, borderRadius: 6,
                      padding: '0.12rem 0.45rem', cursor: 'pointer' }}>✏️ Edit</button>
                )}
                {isOwner && (editingGithub || editingStack) && (
                  <div style={{ display: 'flex', gap: '0.3rem' }}>
                    <button onClick={async () => {
                      await Promise.all([
                        saveField('github_handle', githubVal),
                        saveField('stack', stackVal),
                      ]);
                      setEditingGithub(false); setEditingStack(false);
                    }} style={{ fontSize: '0.65rem', background: theme.accent, color: '#000',
                      border: 'none', borderRadius: 6, padding: '0.12rem 0.5rem', cursor: 'pointer' }}>
                      Save
                    </button>
                    <button onClick={() => { setEditingGithub(false); setEditingStack(false); }}
                      style={{ fontSize: '0.65rem', background: 'none', color: theme.subtext,
                        border: `1px solid ${theme.border}`, borderRadius: 6,
                        padding: '0.12rem 0.4rem', cursor: 'pointer' }}>✕</button>
                  </div>
                )}
              </div>
              <div className="px-3 pb-3 flex flex-wrap gap-2">
                {editingGithub ? (
                  <input value={githubVal} onChange={e => setGithubVal(e.target.value)}
                    placeholder="github username or URL"
                    style={{ flex: 1, minWidth: 140, background: 'transparent',
                      border: `1px solid ${theme.border}`, borderRadius: 6,
                      color: theme.text, fontSize: '0.82rem', padding: '0.35rem 0.6rem',
                      outline: 'none' }} />
                ) : githubVal ? (
                  <a href={`https://github.com/${stripGithubUrl(githubVal)}`}
                    target="_blank" rel="noopener noreferrer"
                    style={{ color: theme.accent, fontSize: '0.85rem' }}>
                    🐙 {stripGithubUrl(githubVal)}
                  </a>
                ) : isOwner ? (
                  <span style={{ fontSize: '0.78rem', color: '#444' }}>🐙 Add GitHub handle</span>
                ) : null}
                {editingStack ? (
                  <input value={stackVal} onChange={e => setStackVal(e.target.value)}
                    placeholder="e.g. React, Node, Python"
                    style={{ flex: 1, minWidth: 140, background: 'transparent',
                      border: `1px solid ${theme.border}`, borderRadius: 6,
                      color: theme.text, fontSize: '0.82rem', padding: '0.35rem 0.6rem',
                      outline: 'none' }} />
                ) : stackVal ? (
                  <span style={{ color: theme.subtext, fontSize: '0.85rem' }}>🛠 {stackVal}</span>
                ) : isOwner ? (
                  <span style={{ fontSize: '0.78rem', color: '#444' }}>🛠 Add your stack</span>
                ) : null}
              </div>
            </div>
          )}

          {/* ── Marketer extras — inline editor for owner ── */}
          {data.track === 'marketing' && (isOwner ? true : data.channels) && (
            <div className="rounded-lg mb-4" style={{ border: `1px solid ${theme.border}` }}>
              <div className="flex items-center justify-between px-3 pt-2 pb-1">
                <span style={{ fontSize: '0.62rem', color: theme.subtext, fontWeight: 700,
                  textTransform: 'uppercase', letterSpacing: '0.1em' }}>Marketing Channels</span>
                {isOwner && !editingChannels && (
                  <button onClick={() => setEditingChannels(true)}
                    style={{ fontSize: '0.65rem', color: theme.accent, background: 'none',
                      border: `1px solid ${theme.accent}40`, borderRadius: 6,
                      padding: '0.12rem 0.45rem', cursor: 'pointer' }}>✏️ Edit</button>
                )}
                {isOwner && editingChannels && (
                  <div style={{ display: 'flex', gap: '0.3rem' }}>
                    <button onClick={async () => { await saveField('channels', channelsVal); setEditingChannels(false); }}
                      style={{ fontSize: '0.65rem', background: theme.accent, color: '#000',
                        border: 'none', borderRadius: 6, padding: '0.12rem 0.5rem', cursor: 'pointer' }}>
                      Save
                    </button>
                    <button onClick={() => setEditingChannels(false)}
                      style={{ fontSize: '0.65rem', background: 'none', color: theme.subtext,
                        border: `1px solid ${theme.border}`, borderRadius: 6,
                        padding: '0.12rem 0.4rem', cursor: 'pointer' }}>✕</button>
                  </div>
                )}
              </div>
              <div className="px-3 pb-3">
                {editingChannels ? (
                  <input value={channelsVal} onChange={e => setChannelsVal(e.target.value)}
                    placeholder="e.g. Instagram, TikTok, Twitter"
                    style={{ width: '100%', background: 'transparent',
                      border: `1px solid ${theme.border}`, borderRadius: 6,
                      color: theme.text, fontSize: '0.82rem', padding: '0.35rem 0.6rem',
                      outline: 'none', boxSizing: 'border-box' }} />
                ) : channelsVal ? (
                  <span style={{ color: theme.subtext, fontSize: '0.85rem' }}>📣 {channelsVal}</span>
                ) : (
                  <span style={{ fontSize: '0.78rem', color: '#444' }}>📣 Add your marketing channels</span>
                )}
              </div>
            </div>
          )}

          {/* ── Links ── */}
          {data.links && Object.keys(data.links).length > 0 && (
            <div className="flex flex-wrap gap-2 mb-4">
              {Object.entries(data.links)
                .filter(([, v]) => v)
                .map(([k, v]) => (
                  <a
                    key={k}
                    href={v}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-sm px-4 py-2 rounded-full font-semibold"
                    style={{ border: `1px solid ${theme.border}`, color: theme.accent }}
                  >
                    {k} →
                  </a>
                ))}
            </div>
          )}

          {/* ── Arena ad link ── */}
          {data.ad_id && (
            <a
              href={data.brand_slug ? `https://antcpu-ads.vercel.app/arena/${data.brand_slug}` : 'https://antcpu-ads.vercel.app/arena'}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center justify-between rounded-lg p-4 mb-4 text-sm font-medium"
              style={{ border: `1px solid ${theme.accent}`, color: theme.accent }}
            >
              <span>⚡ View Live Arena Ad</span>
              <span>→</span>
            </a>
          )}

          {/* ── Badges ── */}
          {data.badges.length > 0 && (
            <div className="mb-6">
              <p className="text-xs font-semibold uppercase tracking-wide opacity-50 mb-2">
                Badges
              </p>
              <div className="flex flex-wrap gap-2">
                {data.badges.map((b, i) => (
                  <span key={i} className={`text-xs px-2 py-1 rounded-full ${theme.badge}`}>
                    {formatBadge(b)}
                  </span>
                ))}
              </div>
            </div>
          )}

          {/* ── Share strip ── */}
          <div className="mb-2 text-xs font-bold" style={{ color: theme.subtext, letterSpacing: '0.08em', textTransform: 'uppercase' }}>
            📤 Share Your Office
          </div>
          <OfficeShareStrip
            handle={data.handle}
            name={data.name}
            track={data.track}
            accent={theme.accent}
              border={theme.border}
            subtext={theme.subtext}
            badges={data.badges}
          />

          {/* ── Recent activity ── */}
          {data.activity.length > 0 && (
            <div className="mb-6">
              <p className="text-xs font-semibold uppercase tracking-wide opacity-50 mb-2">
                Recent Activity
              </p>
              <ul className="space-y-2">
                {data.activity.map((a, i) => (
                  <li
                    key={i}
                    className="flex items-center justify-between text-sm py-2"
                    style={{ borderBottom: `1px solid ${theme.border}` }}
                  >
                    <span className="flex items-center gap-2">
                      <span>{a.icon}</span>
                      <span style={{ color: theme.subtext }}>{a.label}</span>
                    </span>
                    <span className="text-xs opacity-40">{relativeTime(a.created_at)}</span>
                  </li>
              ))}
              </ul>
            </div>
          )}

          {/* ── Next action / next cohort ── */}
          {!isTeam && (
          <NextActionPanel
            progress={data.progress_pct}
            clock={data.clock}
            handle={data.handle}
            accent={theme.accent}
            border={theme.border}
            subtext={theme.subtext}
            brandSlug={data.brand_slug}
            completedGates={data.completed_gates ?? []}
            track={data.track}
            internId={data.intern_id}
            cohort={data.cohort}
            isOwner={isOwner}
          />
          )}

          {/* ── Footer ── */}
          <div className="mt-6 text-center space-y-1">
            <p className="text-xs opacity-30">
              {data.clock
                ? `Day ${data.clock.day} · Week ${data.clock.week} · ${data.clock.week_name} · ${data.cohort}`
                : data.cohort}
            </p>
            <p className="text-xs opacity-20">
              {mounted ? localTime(data.country) : ''} · {tzName}
            </p>
          </div>

        </div>
      </div>


    </>
  );
}

              
